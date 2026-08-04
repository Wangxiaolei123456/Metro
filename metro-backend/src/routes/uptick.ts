import {Router, raw, type Request, type Response} from 'express';
import {getOrder, updateOrderPayment} from '../db/repo.js';
import {verifyNotify, type UptickNotifyBody} from '../uptick/client.js';

export const uptickRouter = Router();

// 回调验签需要「原始请求体文本」（接入手册 5.2：按字段字典序拼接后 HMAC）。
// 用 raw 中间件保留 buffer，再手动解析为 JSON，确保与 Uptick 发送体完全一致。
uptickRouter.post(
  '/notify',
  raw({type: '*/*'}),
  async (req: Request, res: Response) => {
    const buf = req.body as Buffer;
    const rawBody = buf ? buf.toString('utf-8') : '';

    if (!verifyNotify(rawBody)) {
      return res.status(401).json({code: 1, message: 'signature verify failed'});
    }

    let body: UptickNotifyBody;
    try {
      body = JSON.parse(rawBody) as UptickNotifyBody;
    } catch {
      return res.status(400).json({code: 1, message: 'invalid body'});
    }

    // orderNo 为客户端订单号（clientOrderNo）；回退用平台 orderId 查库需先映射
    const merchantOrderNo = body.orderNo || body.orderId || '';
    if (!merchantOrderNo) {
      return res.status(400).json({code: 1, message: 'missing orderNo'});
    }

    try {
      const order = await getOrder(merchantOrderNo);
      if (!order) return res.status(404).json({code: 1, message: 'order not found'});

      const status = (body.status || '').toUpperCase();
      if (status === 'COMPLETED' || status === 'PAID' || status === 'SUCCESS') {
        if (order.status !== 'paid') {
          await updateOrderPayment(order.id, {
            status: 'paid',
            upOrderNo: (typeof body.orderId === 'string' ? body.orderId : order.upOrderNo) ?? undefined,
            paidAt: body.timestamp ? new Date(Number(body.timestamp)) : new Date(),
          });
        }
      } else if (status === 'CANCELLED' || status === 'EXPIRED' || status === 'FAILED') {
        if (order.status === 'created') {
          await updateOrderPayment(order.id, {status: 'cancelled'});
        }
      }

      // 按接入手册要求返回成功（code=0），避免 Uptick 重复重试。
      return res.json({code: 0, message: 'success'});
    } catch (e: any) {
      return res.status(500).json({code: 1, message: e?.message ?? 'server error'});
    }
  },
);
