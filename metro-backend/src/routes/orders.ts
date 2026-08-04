import {Router} from 'express';
import {createOrder, getOrder, listOrdersByUser, updateOrderPayment, getProduct} from '../db/repo.js';
import type {Order, PayMethod} from '../types.js';
import {createPayment, queryPayment} from '../uptick/client.js';

export const ordersRouter = Router();

function genOrderId(): string {
  return `o_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function getUserId(req: any): string {
  // 移动端当前以 x-user-id 头传递用户标识（与既有约定一致）。
  return (req.header('x-user-id') as string) || 'anonymous';
}

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: 获取我的订单列表
 *     tags: [Orders]
 *     parameters:
 *       - in: header
 *         name: x-user-id
 *         schema: {type: string}
 *         description: 用户标识
 *     responses:
 *       200:
 *         description: 订单列表
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: {$ref: '#/components/schemas/Order'}
 *   post:
 *     summary: 创建商城订单
 *     tags: [Orders]
 *     parameters:
 *       - in: header
 *         name: x-user-id
 *         schema: {type: string}
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [productId, payMethod]
 *             properties:
 *               productId: {type: string, example: p_coffee_hk}
 *               payMethod: {type: string, enum: [points, usd], example: usd}
 *               quantity: {type: integer, example: 1}
 *               returnUrl: {type: string, description: 支付完成回跳地址（usd 收银台用）}
 *     responses:
 *       201:
 *         description: 订单创建成功；usd 支付时返回 upCheckoutUrl
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Order'}
 *       400:
 *         description: 参数或库存/支付方式不合法
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *       500:
 *         description: 服务错误（含 Uptick 调用失败）
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
ordersRouter.get('/', async (req, res) => {
  try {
    const items = await listOrdersByUser(getUserId(req));
    res.json(items);
  } catch (e: any) {
    res.status(500).json({message: e?.message ?? 'db error'});
  }
});

ordersRouter.post('/', async (req, res) => {
  try {
    const {productId, payMethod, quantity = 1, returnUrl} = req.body as {
      productId: string;
      payMethod: PayMethod;
      quantity?: number;
      returnUrl?: string;
    };
    if (!productId || !payMethod) {
      return res.status(400).json({message: 'productId & payMethod required'});
    }
    if (payMethod !== 'points' && payMethod !== 'usd') {
      return res.status(400).json({message: 'invalid payMethod'});
    }

    const product = await getProduct(productId);
    if (!product) return res.status(400).json({message: 'product not found'});
    if (product.status !== 'online') return res.status(400).json({message: 'product offline'});
    if (!product.payMethods.includes(payMethod)) {
      return res.status(400).json({message: `product does not support ${payMethod}`});
    }
    const qty = Math.max(1, Number(quantity) || 1);
    if (product.stock > 0 && product.stock < qty) {
      return res.status(400).json({message: 'insufficient stock'});
    }

    const userId = getUserId(req);
    const orderId = genOrderId();
    const base: Order = {
      id: orderId,
      userId,
      cityId: product.cityId ?? null,
      merchantId: null,
      productId,
      quantity: qty,
      payMethod,
      totalPoint: payMethod === 'points' ? product.pricePoints * qty : 0,
      totalUsd: payMethod === 'usd' ? product.priceUsd * qty : 0,
      status: 'created',
      createdAt: new Date().toISOString(),
    };

    if (payMethod === 'points') {
      // 积分支付：本地即时扣减（与积分账本对接处，当前标记 paid）
      base.status = 'paid';
      await createOrder(base);
      return res.status(201).json(base);
    }

    // USD 支付：调用 Uptick 创建收款单（FIAT 走 Stripe 收银台）
    // 注意：当前采用「App 内轮询查单」方案，不依赖 Uptick 异步回调，
    // 因此 callbackUrl 仅作为占位，不再指向任何内网穿透隧道（避免隧道失效污染收银台）。
    const notifyUrl = process.env.UPTICK_NOTIFY_URL || 'https://example.com/api/uptick/notify';
    const subject = product.titleEn || product.title;
    const resp = await createPayment({
      payType: 'FIAT',
      amount: base.totalUsd,
      currency: 'USD',
      idempotencyKey: orderId,
      clientOrderNo: orderId,
      callbackUrl: notifyUrl,
      title: subject,
      // Stripe/Uptick 要求 https 回跳；自定义 scheme 会被忽略。App WebView 拦截该 URL 后关收银台并轮询。
      returnUrl: returnUrl || 'https://example.com/metro/pay/result',
    });
    // Uptick 约定：code=200 表示成功（接入手册 1.1）
    if (resp.code !== 200 || !resp.data?.orderId) {
      return res.status(502).json({message: `Uptick error: ${resp.message}`, code: resp.code});
    }
    base.upOrderNo = resp.data.orderId ?? null;
    base.upCheckoutUrl = resp.data.payUrl ?? null;
    await createOrder(base);
    return res.status(201).json(base);
  } catch (e: any) {
    res.status(500).json({message: e?.message ?? 'server error'});
  }
});

/**
 * @swagger
 * /api/orders/{id}:
 *   get:
 *     summary: 获取订单详情（含 Uptick 收银台地址与最新支付状态）
 *     tags: [Orders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *     responses:
 *       200:
 *         description: 订单详情
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Order'}
 *       404:
 *         description: 未找到
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
ordersRouter.get('/:id', async (req, res) => {
  try {
    const order = await getOrder(req.params.id);
    if (!order) return res.status(404).json({message: 'not found'});
    // 若仍待支付且为 usd，主动查一次 Uptick 最新状态
    if (order.status === 'created' && order.payMethod === 'usd' && order.upOrderNo) {
      try {
        const q = await queryPayment(order.upOrderNo as string);
        if (q.code === 200 && (q.data?.status === 'COMPLETED' || q.data?.status === 'PAID')) {
          const doneAt = q.data?.completedAt ? new Date(q.data.completedAt) : new Date();
          await updateOrderPayment(order.id, {status: 'paid', paidAt: doneAt});
          order.status = 'paid';
          order.paidAt = doneAt.toISOString();
        }
      } catch {
        /* 查询失败不影响返回已有订单 */
      }
    }
    res.json(order);
  } catch (e: any) {
    res.status(500).json({message: e?.message ?? 'db error'});
  }
});
