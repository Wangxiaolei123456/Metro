// 地铁数据路由：H1 地铁数据管理 API（底层已迁移至 MySQL，API 契约不变）。
// 端点（与前端 metroService 契约一致）：
//   GET    /api/metro/cities            -> CityDTO[]
//   GET    /api/metro/lines             -> LineDTO[]      （可选 ?cityId=demo）
//   GET    /api/metro/lines/:id         -> LineDTO
//   POST   /api/metro/lines             -> LineDTO
//   PUT    /api/metro/lines/:id         -> LineDTO
//   DELETE /api/metro/lines/:id         -> 204
//   GET    /api/metro/stations          -> StationDTO[]   （可选 ?cityId=demo）
//   GET    /api/metro/stations/:id      -> StationDTO
//   POST   /api/metro/stations          -> StationDTO
//   PUT    /api/metro/stations/:id      -> StationDTO
//   DELETE /api/metro/stations/:id      -> 204
//   GET    /api/metro/graph?cityId=     -> MetroGraph（App 直接消费）
import { Router } from 'express';
import { db } from '../store.js';
export const metroRouter = Router();
function toLineDTO(l) {
    return {
        id: l.id, cityId: l.cityId, name: l.name, nameEn: l.nameEn,
        color: l.color, stationIds: l.stationIds, segmentDistances: l.segmentDistances,
    };
}
function toStationDTO(s) {
    return {
        id: s.id, cityId: s.cityId, name: s.name, nameEn: s.nameEn,
        latitude: s.location.latitude, longitude: s.location.longitude,
        geofenceRadius: s.geofenceRadius, lineIds: s.lineIds, isTransfer: s.isTransfer,
        firstTrain: s.firstTrain, lastTrain: s.lastTrain, exits: s.exits,
    };
}
const q = (req) => typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
// ===== 城市 =====
/**
 * @swagger
 * /api/metro/cities:
 *   get:
 *     summary: 获取所有城市概览
 *     tags: [Metro]
 *     responses:
 *       200:
 *         description: 城市列表（含线路数/站点数统计）
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: {$ref: '#/components/schemas/CityDTO'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
metroRouter.get('/cities', async (_req, res) => {
    try {
        const all = await db.getMetro();
        const dtos = Object.values(all).map((g) => ({
            id: g.city.id, name: g.city.name, nameEn: g.city.nameEn,
            center: g.city.center, defaultGeofenceRadius: g.city.defaultGeofenceRadius,
            lineCount: g.lines.length, stationCount: g.stations.length,
        }));
        res.json(dtos);
    }
    catch (e) {
        res.status(500).json({ message: e?.message || 'db error' });
    }
});
// ===== 线路 =====
/**
 * @swagger
 * /api/metro/lines:
 *   get:
 *     summary: 获取线路列表
 *     tags: [Metro]
 *     parameters:
 *       - in: query
 *         name: cityId
 *         schema: {type: string}
 *         description: 城市 ID（如 demo/hk/th/sg），不传则返回全部城市
 *     responses:
 *       200:
 *         description: 线路列表
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: {$ref: '#/components/schemas/LineDTO'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
metroRouter.get('/lines', async (req, res) => {
    try {
        const all = await db.getMetro();
        const cityId = q(req);
        const graphs = cityId ? [all[cityId]] : Object.values(all);
        const lines = graphs.filter(Boolean).flatMap((g) => g.lines.map(toLineDTO));
        res.json(lines);
    }
    catch (e) {
        res.status(500).json({ message: e?.message || 'db error' });
    }
});
/**
 * @swagger
 * /api/metro/lines/{id}:
 *   get:
 *     summary: 获取单条线路详情
 *     tags: [Metro]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *         description: 线路 ID
 *     responses:
 *       200:
 *         description: 线路详情
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/LineDTO'}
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
metroRouter.get('/lines/:id', async (req, res) => {
    try {
        const all = await db.getMetro();
        for (const g of Object.values(all)) {
            const l = g.lines.find((x) => x.id === req.params.id);
            if (l)
                return res.json(toLineDTO(l));
        }
        res.status(404).json({ message: 'line not found' });
    }
    catch (e) {
        res.status(500).json({ message: e?.message || 'db error' });
    }
});
/**
 * @swagger
 * /api/metro/lines:
 *   post:
 *     summary: 新建线路
 *     tags: [Metro]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [cityId, name, color]
 *             properties:
 *               id: {type: string}
 *               cityId: {type: string, example: 'hk'}
 *               name: {type: string, example: '东涌线'}
 *               nameEn: {type: string, example: 'Tung Chung Line'}
 *               color: {type: string, example: '#f4a300'}
 *               stationIds: {type: array, items: {type: string}}
 *               segmentDistances: {type: array, items: {type: number}}
 *     responses:
 *       201:
 *         description: 创建成功
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/LineDTO'}
 *       400:
 *         description: 参数缺失
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *       404:
 *         description: 城市不存在
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
metroRouter.post('/lines', async (req, res) => {
    try {
        const body = req.body;
        if (!body.cityId || !body.name || !body.color) {
            return res.status(400).json({ message: 'cityId, name, color 必填' });
        }
        const graph = await db.getCity(body.cityId);
        if (!graph)
            return res.status(404).json({ message: 'city not found' });
        const line = {
            id: body.id || `l_${Date.now()}`,
            cityId: body.cityId, name: body.name, nameEn: body.nameEn ?? body.name,
            color: body.color, stationIds: body.stationIds ?? [], segmentDistances: body.segmentDistances ?? [],
        };
        await db.upsertLine(line);
        res.status(201).json(toLineDTO(line));
    }
    catch (e) {
        res.status(500).json({ message: e?.message || 'db error' });
    }
});
/**
 * @swagger
 * /api/metro/lines/{id}:
 *   put:
 *     summary: 更新线路
 *     tags: [Metro]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/LineDTO'}
 *     responses:
 *       200:
 *         description: 更新后的线路
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/LineDTO'}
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
metroRouter.put('/lines/:id', async (req, res) => {
    try {
        const body = req.body;
        const graph = await db.getCity(body.cityId || '');
        const all = await db.getMetro();
        for (const g of Object.values(all)) {
            const l = g.lines.find((x) => x.id === req.params.id);
            if (l) {
                Object.assign(l, body, { id: req.params.id });
                await db.upsertLine(l);
                return res.json(toLineDTO(l));
            }
        }
        res.status(404).json({ message: 'line not found' });
    }
    catch (e) {
        res.status(500).json({ message: e?.message || 'db error' });
    }
});
/**
 * @swagger
 * /api/metro/lines/{id}:
 *   delete:
 *     summary: 删除线路
 *     tags: [Metro]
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
metroRouter.delete('/lines/:id', async (req, res) => {
    try {
        const ok = await db.deleteLine(req.params.id);
        if (!ok)
            return res.status(404).json({ message: 'line not found' });
        res.status(204).end();
    }
    catch (e) {
        res.status(500).json({ message: e?.message || 'db error' });
    }
});
// ===== 站点 =====
/**
 * @swagger
 * /api/metro/stations:
 *   get:
 *     summary: 获取站点列表
 *     tags: [Metro]
 *     parameters:
 *       - in: query
 *         name: cityId
 *         schema: {type: string}
 *         description: 城市 ID，不传则返回全部城市
 *     responses:
 *       200:
 *         description: 站点列表
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: {$ref: '#/components/schemas/StationDTO'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
metroRouter.get('/stations', async (req, res) => {
    try {
        const all = await db.getMetro();
        const cityId = q(req);
        const graphs = cityId ? [all[cityId]] : Object.values(all);
        const stations = graphs.filter(Boolean).flatMap((g) => g.stations.map(toStationDTO));
        res.json(stations);
    }
    catch (e) {
        res.status(500).json({ message: e?.message || 'db error' });
    }
});
/**
 * @swagger
 * /api/metro/stations/{id}:
 *   get:
 *     summary: 获取单个站点详情
 *     tags: [Metro]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *     responses:
 *       200:
 *         description: 站点详情（含首末班车与出入口）
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/StationDTO'}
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
metroRouter.get('/stations/:id', async (req, res) => {
    try {
        const all = await db.getMetro();
        for (const g of Object.values(all)) {
            const s = g.stations.find((x) => x.id === req.params.id);
            if (s)
                return res.json(toStationDTO(s));
        }
        res.status(404).json({ message: 'station not found' });
    }
    catch (e) {
        res.status(500).json({ message: e?.message || 'db error' });
    }
});
/**
 * @swagger
 * /api/metro/stations:
 *   post:
 *     summary: 新建站点
 *     tags: [Metro]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [cityId, name, latitude, longitude]
 *             properties:
 *               id: {type: string}
 *               cityId: {type: string, example: 'hk'}
 *               name: {type: string, example: '中环'}
 *               nameEn: {type: string, example: 'Central'}
 *               latitude: {type: number, example: 22.2819}
 *               longitude: {type: number, example: 114.1588}
 *               geofenceRadius: {type: integer, example: 120}
 *               lineIds: {type: array, items: {type: string}}
 *               firstTrain: {$ref: '#/components/schemas/TrainTime'}
 *               lastTrain: {$ref: '#/components/schemas/TrainTime'}
 *               exits: {type: array, items: {$ref: '#/components/schemas/StationExit'}}
 *     responses:
 *       201:
 *         description: 创建成功
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/StationDTO'}
 *       400:
 *         description: 参数缺失
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
metroRouter.post('/stations', async (req, res) => {
    try {
        const body = req.body;
        if (!body.cityId || !body.name || body.latitude == null || body.longitude == null) {
            return res.status(400).json({ message: 'cityId, name, latitude, longitude 必填' });
        }
        const station = {
            id: body.id || `s_${Date.now()}`, cityId: body.cityId, name: body.name,
            nameEn: body.nameEn ?? body.name,
            location: { latitude: body.latitude, longitude: body.longitude },
            lineIds: body.lineIds ?? [], isTransfer: (body.lineIds ?? []).length > 1,
            geofenceRadius: body.geofenceRadius, firstTrain: body.firstTrain,
            lastTrain: body.lastTrain, exits: body.exits,
        };
        await db.upsertStation(station);
        res.status(201).json(toStationDTO(station));
    }
    catch (e) {
        res.status(500).json({ message: e?.message || 'db error' });
    }
});
/**
 * @swagger
 * /api/metro/stations/{id}:
 *   put:
 *     summary: 更新站点
 *     tags: [Metro]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: {type: string}
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/StationDTO'}
 *     responses:
 *       200:
 *         description: 更新后的站点
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/StationDTO'}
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
metroRouter.put('/stations/:id', async (req, res) => {
    try {
        const body = req.body;
        const all = await db.getMetro();
        for (const g of Object.values(all)) {
            const s = g.stations.find((x) => x.id === req.params.id);
            if (s) {
                if (body.name != null)
                    s.name = body.name;
                if (body.nameEn != null)
                    s.nameEn = body.nameEn;
                if (body.latitude != null)
                    s.location.latitude = body.latitude;
                if (body.longitude != null)
                    s.location.longitude = body.longitude;
                if (body.lineIds != null) {
                    s.lineIds = body.lineIds;
                    s.isTransfer = body.lineIds.length > 1;
                }
                if (body.geofenceRadius != null)
                    s.geofenceRadius = body.geofenceRadius;
                if (body.firstTrain != null)
                    s.firstTrain = body.firstTrain;
                if (body.lastTrain != null)
                    s.lastTrain = body.lastTrain;
                if (body.exits != null)
                    s.exits = body.exits;
                await db.upsertStation(s);
                return res.json(toStationDTO(s));
            }
        }
        res.status(404).json({ message: 'station not found' });
    }
    catch (e) {
        res.status(500).json({ message: e?.message || 'db error' });
    }
});
/**
 * @swagger
 * /api/metro/stations/{id}:
 *   delete:
 *     summary: 删除站点
 *     tags: [Metro]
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
metroRouter.delete('/stations/:id', async (req, res) => {
    try {
        const ok = await db.deleteStation(req.params.id);
        if (!ok)
            return res.status(404).json({ message: 'station not found' });
        res.status(204).end();
    }
    catch (e) {
        res.status(500).json({ message: e?.message || 'db error' });
    }
});
// ===== App 端聚合拉取 =====
/**
 * @swagger
 * /api/metro/graph:
 *   get:
 *     summary: 获取城市地铁聚合图（App 直接消费）
 *     tags: [Metro]
 *     parameters:
 *       - in: query
 *         name: cityId
 *         schema: {type: string}
 *         description: 城市 ID，默认 demo
 *     responses:
 *       200:
 *         description: 城市完整地铁图（城市+线路+站点）
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/MetroGraph'}
 *       404:
 *         description: 城市不存在
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
metroRouter.get('/graph', async (req, res) => {
    try {
        const cityId = q(req) ?? 'demo';
        const graph = await db.getCity(cityId);
        if (!graph)
            return res.status(404).json({ message: 'city not found' });
        res.json(graph);
    }
    catch (e) {
        res.status(500).json({ message: e?.message || 'db error' });
    }
});
