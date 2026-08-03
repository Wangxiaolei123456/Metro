// H2–H6 运营数据 CRUD 路由工厂。
// 集合映射：
//   /api/activities  -> activities (H2 活动/任务)
//   /api/airdrops    -> airdrops   (H3 空投)
//   /api/users       -> users      (H4 用户与风控)
//   /api/metrics     -> metrics    (H5 数据看板)
//   /api/pushes      -> pushes     (H6 内容推送)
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
for (const { path, col } of RESOURCES) {
    const r = Router();
    const idKey = col === 'airdrops' ? 'id' : col === 'pushes' ? 'id' : col === 'metrics' ? 'date' : 'id';
    // 列表
    r.get('/', (_req, res) => res.json(db.getCollection(col)));
    // 详情
    r.get(`/:key`, (req, res) => {
        const items = db.getCollection(col);
        const item = items.find((x) => String(x[idKey]) === String(req.params.key));
        if (!item)
            return res.status(404).json({ message: 'not found' });
        res.json(item);
    });
    // 新增
    r.post('/', (req, res) => {
        const items = db.getCollection(col);
        const body = req.body;
        // 生成主键（metrics 用 date，其余用 id）
        const pk = idKey === 'date' ? `d_${Date.now()}` : `${col[0]}_${Date.now()}`;
        const created = { ...body, [idKey]: body[idKey] ?? pk };
        items.push(created);
        db.setCollection(col, items);
        res.status(201).json(created);
    });
    // 更新
    r.put('/:key', (req, res) => {
        const items = db.getCollection(col);
        const idx = items.findIndex((x) => String(x[idKey]) === String(req.params.key));
        if (idx < 0)
            return res.status(404).json({ message: 'not found' });
        items[idx] = { ...items[idx], ...req.body, [idKey]: items[idx][idKey] };
        db.setCollection(col, items);
        res.json(items[idx]);
    });
    // 删除
    r.delete('/:key', (req, res) => {
        const items = db.getCollection(col);
        const idx = items.findIndex((x) => String(x[idKey]) === String(req.params.key));
        if (idx < 0)
            return res.status(404).json({ message: 'not found' });
        items.splice(idx, 1);
        db.setCollection(col, items);
        res.status(204).end();
    });
    collectionsRouter.use(path, r);
}
