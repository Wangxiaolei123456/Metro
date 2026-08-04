// H2–H6 运营数据 CRUD 路由（底层已迁移至 MySQL，API 契约不变）。
import { Router } from 'express';
import { db } from '../store.js';
const RESOURCES = [
    { path: '/activities', col: 'activities' },
    { path: '/airdrops', col: 'airdrops' },
    { path: '/users', col: 'users' },
    { path: '/metrics', col: 'metrics' },
    { path: '/pushes', col: 'pushes' },
];
export const collectionsRouter = Router();
/**
 * 以下为运营数据（H2–H6）通用 CRUD 的 Swagger 注解。
 * 5 个资源共享同一套 CRUD 语义，逐一展开以便文档正确引用各实体 Schema。
 * 路由为循环生成，但 swagger-jsdoc 仅扫描本文件中的静态 @swagger 注释，
 * 路径与运行时挂载的一致（/api/activities 等）。
 */
// ===== Activities =====
/**
 * @swagger
 * /api/activities:
 *   get:
 *     summary: 获取活动列表
 *     tags: [Activities]
 *     responses:
 *       200:
 *         description: 活动集合
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: {$ref: '#/components/schemas/Activity'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *   post:
 *     summary: 新增活动
 *     tags: [Activities]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/Activity'}
 *     responses:
 *       201:
 *         description: 创建成功
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Activity'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
/**
 * @swagger
 * /api/activities/{id}:
 *   get:
 *     summary: 获取单个活动
 *     tags: [Activities]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *     responses:
 *       200:
 *         description: 活动详情
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Activity'}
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
 *     summary: 更新活动
 *     tags: [Activities]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/Activity'}
 *     responses:
 *       200:
 *         description: 更新后的活动
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Activity'}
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
 *     summary: 删除活动
 *     tags: [Activities]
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
// ===== Airdrops =====
/**
 * @swagger
 * /api/airdrops:
 *   get:
 *     summary: 获取空投列表
 *     tags: [Airdrops]
 *     responses:
 *       200:
 *         description: 空投集合
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: {$ref: '#/components/schemas/Airdrop'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *   post:
 *     summary: 新增空投
 *     tags: [Airdrops]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/Airdrop'}
 *     responses:
 *       201:
 *         description: 创建成功
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Airdrop'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
/**
 * @swagger
 * /api/airdrops/{id}:
 *   get:
 *     summary: 获取单个空投
 *     tags: [Airdrops]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *     responses:
 *       200:
 *         description: 空投详情
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Airdrop'}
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
 *     summary: 更新空投
 *     tags: [Airdrops]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/Airdrop'}
 *     responses:
 *       200:
 *         description: 更新后的空投
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Airdrop'}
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
 *     summary: 删除空投
 *     tags: [Airdrops]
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
// ===== Users =====
/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: 获取用户列表
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: 用户集合
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: {$ref: '#/components/schemas/User'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *   post:
 *     summary: 新增用户
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/User'}
 *     responses:
 *       201:
 *         description: 创建成功
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/User'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     summary: 获取单个用户
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *     responses:
 *       200:
 *         description: 用户详情
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/User'}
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
 *     summary: 更新用户
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/User'}
 *     responses:
 *       200:
 *         description: 更新后的用户
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/User'}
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
 *     summary: 删除用户
 *     tags: [Users]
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
// ===== Metrics（主键为 date） =====
/**
 * @swagger
 * /api/metrics:
 *   get:
 *     summary: 获取每日指标列表
 *     tags: [Metrics]
 *     responses:
 *       200:
 *         description: 指标集合
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: {$ref: '#/components/schemas/DailyMetric'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *   post:
 *     summary: 新增每日指标
 *     tags: [Metrics]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/DailyMetric'}
 *     responses:
 *       201:
 *         description: 创建成功
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/DailyMetric'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
/**
 * @swagger
 * /api/metrics/{date}:
 *   get:
 *     summary: 获取单日指标
 *     tags: [Metrics]
 *     parameters:
 *       - in: path
 *         name: date
 *         required: true
 *         schema: {type: string}
 *         description: 日期主键，如 2026-08-04
 *     responses:
 *       200:
 *         description: 指标详情
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/DailyMetric'}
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
 *     summary: 更新单日指标
 *     tags: [Metrics]
 *     parameters:
 *       - in: path
 *         name: date
 *         required: true
 *         schema: {type: string}
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/DailyMetric'}
 *     responses:
 *       200:
 *         description: 更新后的指标
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/DailyMetric'}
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
 *     summary: 删除单日指标
 *     tags: [Metrics]
 *     parameters:
 *       - in: path
 *         name: date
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
// ===== Pushes =====
/**
 * @swagger
 * /api/pushes:
 *   get:
 *     summary: 获取推送任务列表
 *     tags: [Pushes]
 *     responses:
 *       200:
 *         description: 推送任务集合
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: {$ref: '#/components/schemas/PushTask'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *   post:
 *     summary: 新增推送任务
 *     tags: [Pushes]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/PushTask'}
 *     responses:
 *       201:
 *         description: 创建成功
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/PushTask'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
/**
 * @swagger
 * /api/pushes/{id}:
 *   get:
 *     summary: 获取单个推送任务
 *     tags: [Pushes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *     responses:
 *       200:
 *         description: 推送任务详情
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/PushTask'}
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
 *     summary: 更新推送任务
 *     tags: [Pushes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/PushTask'}
 *     responses:
 *       200:
 *         description: 更新后的推送任务
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/PushTask'}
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
 *     summary: 删除推送任务
 *     tags: [Pushes]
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
for (const { path, col } of RESOURCES) {
    const r = Router();
    const idKey = col === 'metrics' ? 'date' : 'id';
    // 列表
    r.get('/', async (_req, res) => {
        try {
            res.json(await db.getCollection(col));
        }
        catch (e) {
            res.status(500).json({ message: e?.message || 'db error' });
        }
    });
    // 详情
    r.get(`/:key`, async (req, res) => {
        try {
            const items = await db.getCollection(col);
            const item = items.find((x) => String(x[idKey]) === String(req.params.key));
            if (!item)
                return res.status(404).json({ message: 'not found' });
            res.json(item);
        }
        catch (e) {
            res.status(500).json({ message: e?.message || 'db error' });
        }
    });
    // 新增
    r.post('/', async (req, res) => {
        try {
            const body = req.body;
            const pk = idKey === 'date' ? `d_${Date.now()}` : `${col[0]}_${Date.now()}`;
            const created = { ...body, [idKey]: body[idKey] ?? pk };
            await db.setCollectionItem(col, created);
            res.status(201).json(created);
        }
        catch (e) {
            res.status(500).json({ message: e?.message || 'db error' });
        }
    });
    // 更新
    r.put('/:key', async (req, res) => {
        try {
            const items = await db.getCollection(col);
            const idx = items.findIndex((x) => String(x[idKey]) === String(req.params.key));
            if (idx < 0)
                return res.status(404).json({ message: 'not found' });
            items[idx] = { ...items[idx], ...req.body, [idKey]: items[idx][idKey] };
            await db.setCollectionItem(col, items[idx]);
            res.json(items[idx]);
        }
        catch (e) {
            res.status(500).json({ message: e?.message || 'db error' });
        }
    });
    // 删除（按主键删除，需先取全表定位行）
    r.delete('/:key', async (req, res) => {
        try {
            // 简单实现：重新 upsert 不含该项的集合——但 MySQL 表无整体覆盖语义，
            // 这里改为按集合删除具体主键。为通用性，约定各表主键列与 idKey 对应。
            const { pool } = await import('../db/pool.js');
            const table = col; // 表名与集合名一致
            const [r2] = await pool.query(`DELETE FROM ${table} WHERE \`${idKey}\` = ?`, [req.params.key]);
            if (r2.affectedRows === 0)
                return res.status(404).json({ message: 'not found' });
            res.status(204).end();
        }
        catch (e) {
            res.status(500).json({ message: e?.message || 'db error' });
        }
    });
    collectionsRouter.use(path, r);
}
