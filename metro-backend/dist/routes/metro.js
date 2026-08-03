// 地铁数据路由：H1 地铁数据管理 API。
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
import { Router } from 'express';
import { db } from '../store.js';
export const metroRouter = Router();
// ===== 转换器 =====
function toLineDTO(l) {
    return {
        id: l.id,
        cityId: l.cityId,
        name: l.name,
        nameEn: l.nameEn,
        color: l.color,
        stationIds: l.stationIds,
        segmentDistances: l.segmentDistances,
    };
}
function toStationDTO(s) {
    return {
        id: s.id,
        cityId: s.cityId,
        name: s.name,
        nameEn: s.nameEn,
        latitude: s.location.latitude,
        longitude: s.location.longitude,
        geofenceRadius: s.geofenceRadius,
        lineIds: s.lineIds,
        isTransfer: s.isTransfer,
    };
}
function cityFilter(cityId) {
    const all = db.getMetro();
    const cities = cityId ? [cityId] : Object.keys(all);
    return cities.map((id) => all[id]).filter(Boolean);
}
const q = (req) => typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
// ===== 城市 =====
metroRouter.get('/cities', (_req, res) => {
    const all = db.getMetro();
    const dtos = Object.values(all).map((g) => ({
        id: g.city.id,
        name: g.city.name,
        nameEn: g.city.nameEn,
        center: g.city.center,
        defaultGeofenceRadius: g.city.defaultGeofenceRadius,
        lineCount: g.lines.length,
        stationCount: g.stations.length,
    }));
    res.json(dtos);
});
// ===== 线路 =====
metroRouter.get('/lines', (req, res) => {
    const graphs = cityFilter(q(req));
    const lines = graphs.flatMap((g) => g.lines.map(toLineDTO));
    res.json(lines);
});
metroRouter.get('/lines/:id', (req, res) => {
    const id = req.params.id;
    for (const g of Object.values(db.getMetro())) {
        const l = g.lines.find((x) => x.id === id);
        if (l)
            return res.json(toLineDTO(l));
    }
    res.status(404).json({ message: 'line not found' });
});
metroRouter.post('/lines', (req, res) => {
    const body = req.body;
    if (!body.cityId || !body.name || !body.color) {
        return res.status(400).json({ message: 'cityId, name, color 必填' });
    }
    const graph = db.getCity(body.cityId);
    if (!graph)
        return res.status(404).json({ message: 'city not found' });
    const line = {
        id: body.id || `l_${Date.now()}`,
        cityId: body.cityId,
        name: body.name,
        nameEn: body.nameEn ?? body.name,
        color: body.color,
        stationIds: body.stationIds ?? [],
        segmentDistances: body.segmentDistances ?? [],
    };
    graph.lines.push(line);
    db.saveCity(graph.city.id, graph);
    res.status(201).json(toLineDTO(line));
});
metroRouter.put('/lines/:id', (req, res) => {
    const id = req.params.id;
    const body = req.body;
    for (const g of Object.values(db.getMetro())) {
        const l = g.lines.find((x) => x.id === id);
        if (l) {
            Object.assign(l, body, { id });
            db.saveCity(g.city.id, g);
            return res.json(toLineDTO(l));
        }
    }
    res.status(404).json({ message: 'line not found' });
});
metroRouter.delete('/lines/:id', (req, res) => {
    const id = req.params.id;
    for (const g of Object.values(db.getMetro())) {
        const idx = g.lines.findIndex((x) => x.id === id);
        if (idx >= 0) {
            g.lines.splice(idx, 1);
            db.saveCity(g.city.id, g);
            return res.status(204).end();
        }
    }
    res.status(404).json({ message: 'line not found' });
});
// ===== 站点 =====
metroRouter.get('/stations', (req, res) => {
    const graphs = cityFilter(q(req));
    const stations = graphs.flatMap((g) => g.stations.map(toStationDTO));
    res.json(stations);
});
metroRouter.get('/stations/:id', (req, res) => {
    const id = req.params.id;
    for (const g of Object.values(db.getMetro())) {
        const s = g.stations.find((x) => x.id === id);
        if (s)
            return res.json(toStationDTO(s));
    }
    res.status(404).json({ message: 'station not found' });
});
metroRouter.post('/stations', (req, res) => {
    const body = req.body;
    if (!body.cityId || !body.name || body.latitude == null || body.longitude == null) {
        return res.status(400).json({ message: 'cityId, name, latitude, longitude 必填' });
    }
    const graph = db.getCity(body.cityId);
    if (!graph)
        return res.status(404).json({ message: 'city not found' });
    const station = {
        id: body.id || `s_${Date.now()}`,
        cityId: body.cityId,
        name: body.name,
        nameEn: body.nameEn ?? body.name,
        location: { latitude: body.latitude, longitude: body.longitude },
        lineIds: body.lineIds ?? [],
        isTransfer: (body.lineIds ?? []).length > 1,
        geofenceRadius: body.geofenceRadius,
    };
    graph.stations.push(station);
    db.saveCity(graph.city.id, graph);
    res.status(201).json(toStationDTO(station));
});
metroRouter.put('/stations/:id', (req, res) => {
    const id = req.params.id;
    const body = req.body;
    for (const g of Object.values(db.getMetro())) {
        const s = g.stations.find((x) => x.id === id);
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
            db.saveCity(g.city.id, g);
            return res.json(toStationDTO(s));
        }
    }
    res.status(404).json({ message: 'station not found' });
});
metroRouter.delete('/stations/:id', (req, res) => {
    const id = req.params.id;
    for (const g of Object.values(db.getMetro())) {
        const idx = g.stations.findIndex((x) => x.id === id);
        if (idx >= 0) {
            g.stations.splice(idx, 1);
            db.saveCity(g.city.id, g);
            return res.status(204).end();
        }
    }
    res.status(404).json({ message: 'station not found' });
});
// ===== App 端聚合拉取（替代 metroData.ts 的 getCityGraph） =====
// GET /api/metro/graph?cityId=demo -> MetroGraph（App 直接消费）
metroRouter.get('/graph', (req, res) => {
    const cityId = q(req) ?? 'demo';
    const graph = db.getCity(cityId);
    if (!graph)
        return res.status(404).json({ message: 'city not found' });
    res.json(graph);
});
