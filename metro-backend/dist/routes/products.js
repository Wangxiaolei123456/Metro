import { Router } from 'express';
import { listProducts, getProduct, upsertProduct, deleteProduct } from '../db/repo.js';
export const productsRouter = Router();
/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: 获取商品列表（MetroApp 商城消费）
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: cityId
 *         schema: {type: string}
 *         description: 城市 ID；传则同时返回该城市与全城市通用的商品
 *     responses:
 *       200:
 *         description: 上架商品列表
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: {$ref: '#/components/schemas/Product'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *   post:
 *     summary: 新增商品（metro-admin 配置）
 *     tags: [Products]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/Product'}
 *     responses:
 *       201:
 *         description: 创建成功
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Product'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
productsRouter.get('/', async (req, res) => {
    try {
        const city = typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
        const items = await listProducts(city);
        res.json(items);
    }
    catch (e) {
        res.status(500).json({ message: e?.message ?? 'db error' });
    }
});
productsRouter.post('/', async (req, res) => {
    try {
        const p = req.body;
        if (!p.id || !p.title)
            return res.status(400).json({ message: 'id & title required' });
        await upsertProduct(p);
        res.status(201).json(p);
    }
    catch (e) {
        res.status(500).json({ message: e?.message ?? 'db error' });
    }
});
/**
 * @swagger
 * /api/products/{id}:
 *   get:
 *     summary: 获取单个商品
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *     responses:
 *       200:
 *         description: 商品详情
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Product'}
 *       404:
 *         description: 未找到
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *   put:
 *     summary: 更新商品
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/Product'}
 *     responses:
 *       200:
 *         description: 更新后的商品
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Product'}
 *       404:
 *         description: 未找到
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *   delete:
 *     summary: 删除商品
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *     responses:
 *       204:
 *         description: 删除成功（无内容）
 *       404:
 *         description: 未找到
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
productsRouter.get('/:id', async (req, res) => {
    try {
        const item = await getProduct(req.params.id);
        if (!item)
            return res.status(404).json({ message: 'not found' });
        res.json(item);
    }
    catch (e) {
        res.status(500).json({ message: e?.message ?? 'db error' });
    }
});
productsRouter.put('/:id', async (req, res) => {
    try {
        const p = { ...req.body, id: req.params.id };
        const existing = await getProduct(req.params.id);
        if (!existing)
            return res.status(404).json({ message: 'not found' });
        await upsertProduct(p);
        res.json(p);
    }
    catch (e) {
        res.status(500).json({ message: e?.message ?? 'db error' });
    }
});
productsRouter.delete('/:id', async (req, res) => {
    try {
        const ok = await deleteProduct(req.params.id);
        if (!ok)
            return res.status(404).json({ message: 'not found' });
        res.status(204).end();
    }
    catch (e) {
        res.status(500).json({ message: e?.message ?? 'db error' });
    }
});
