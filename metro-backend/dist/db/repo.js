// 数据访问层：替代原 JSON store，全部基于 MySQL（async）。
// 对外提供与领域模型一致的读取/写入方法，供 routes 与迁移脚本复用。
import { pool } from './pool.js';
// ===================== 城市 / 线路 / 站点 =====================
export async function listCities() {
    const [rows] = await pool.query('SELECT * FROM cities ORDER BY id');
    return rows.map(r => ({
        id: r.id,
        name: r.name,
        nameEn: r.name_en,
        center: { latitude: Number(r.center_latitude), longitude: Number(r.center_longitude) },
        defaultGeofenceRadius: r.default_geofence_radius,
    }));
}
export async function getCityGraph(cityId) {
    const [cities] = await pool.query('SELECT * FROM cities WHERE id = ?', [cityId]);
    const cityRow = cities[0];
    if (!cityRow)
        return null;
    const city = {
        id: cityRow.id,
        name: cityRow.name,
        nameEn: cityRow.name_en,
        center: { latitude: Number(cityRow.center_latitude), longitude: Number(cityRow.center_longitude) },
        defaultGeofenceRadius: cityRow.default_geofence_radius,
    };
    const [lineRows] = await pool.query('SELECT * FROM metro_lines WHERE city_id = ?', [cityId]);
    const lines = [];
    for (const lr of lineRows) {
        const [lsRows] = await pool.query('SELECT station_id FROM line_stations WHERE line_id = ? ORDER BY seq', [lr.id]);
        lines.push({
            id: lr.id,
            cityId: lr.city_id,
            name: lr.name,
            nameEn: lr.name_en,
            color: lr.color,
            stationIds: lsRows.map(x => x.station_id),
            segmentDistances: typeof lr.segment_distances === 'string'
                ? JSON.parse(lr.segment_distances)
                : lr.segment_distances || [],
        });
    }
    const [stationRows] = await pool.query('SELECT * FROM stations WHERE city_id = ?', [cityId]);
    const stations = [];
    for (const sr of stationRows) {
        const [tRows] = await pool.query('SELECT direction, first_train, last_train FROM station_trains WHERE station_id = ?', [sr.id]);
        const firstTrain = {};
        const lastTrain = {};
        for (const tr of tRows) {
            firstTrain[tr.direction] = tr.first_train;
            lastTrain[tr.direction] = tr.last_train;
        }
        const [eRows] = await pool.query('SELECT exit_id, name, latitude, longitude FROM station_exits WHERE station_id = ?', [sr.id]);
        stations.push({
            id: sr.id,
            cityId: sr.city_id,
            name: sr.name,
            nameEn: sr.name_en,
            location: { latitude: Number(sr.latitude), longitude: Number(sr.longitude) },
            lineIds: [],
            isTransfer: !!sr.is_transfer,
            geofenceRadius: sr.geofence_radius ?? undefined,
            firstTrain: Object.keys(firstTrain).length ? firstTrain : undefined,
            lastTrain: Object.keys(lastTrain).length ? lastTrain : undefined,
            exits: eRows.map(e => ({
                id: e.exit_id,
                name: e.name,
                location: e.latitude != null ? { latitude: Number(e.latitude), longitude: Number(e.longitude) } : undefined,
            })),
        });
    }
    // 聚合 lineIds（来自 line_stations）
    const [lsAll] = await pool.query(`SELECT ls.line_id, ls.station_id, l.city_id
     FROM line_stations ls JOIN metro_lines l ON l.id = ls.line_id
     WHERE l.city_id = ?`, [cityId]);
    const lineByStation = new Map();
    for (const r of lsAll) {
        const arr = lineByStation.get(r.station_id) || [];
        arr.push(r.line_id);
        lineByStation.set(r.station_id, arr);
    }
    for (const s of stations) {
        const ids = lineByStation.get(s.id) || [];
        s.lineIds = ids;
        s.isTransfer = ids.length > 1;
    }
    return { city, lines, stations };
}
export async function getGraphs() {
    const cities = await listCities();
    const out = {};
    for (const c of cities) {
        const g = await getCityGraph(c.id);
        if (g)
            out[c.id] = g;
    }
    return out;
}
// ---- 线路写 ----
export async function upsertLine(line) {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        await conn.query(`INSERT INTO metro_lines (id, city_id, name, name_en, color, segment_distances)
       VALUES (?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE name=VALUES(name), name_en=VALUES(name_en),
         color=VALUES(color), segment_distances=VALUES(segment_distances)`, [line.id, line.cityId, line.name, line.nameEn, line.color, JSON.stringify(line.segmentDistances || [])]);
        await conn.query('DELETE FROM line_stations WHERE line_id = ?', [line.id]);
        for (let i = 0; i < line.stationIds.length; i++) {
            await conn.query('INSERT IGNORE INTO line_stations (line_id, station_id, seq) VALUES (?,?,?)', [line.id, line.stationIds[i], i]);
        }
        await conn.commit();
    }
    catch (e) {
        await conn.rollback();
        throw e;
    }
    finally {
        conn.release();
    }
}
export async function deleteLine(id) {
    const [r] = await pool.query('DELETE FROM metro_lines WHERE id = ?', [id]);
    return r.affectedRows > 0;
}
// ---- 站点写 ----
export async function upsertStation(st) {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        await conn.query(`INSERT INTO stations (id, city_id, name, name_en, latitude, longitude, geofence_radius, is_transfer)
       VALUES (?,?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE name=VALUES(name), name_en=VALUES(name_en),
         latitude=VALUES(latitude), longitude=VALUES(longitude),
         geofence_radius=VALUES(geofence_radius), is_transfer=VALUES(is_transfer)`, [
            st.id, st.cityId, st.name, st.nameEn,
            st.location.latitude, st.location.longitude,
            st.geofenceRadius ?? null, st.isTransfer ? 1 : 0,
        ]);
        // 首末班车
        await conn.query('DELETE FROM station_trains WHERE station_id = ?', [st.id]);
        if (st.firstTrain) {
            for (const dir of ['up', 'down']) {
                const ft = st.firstTrain[dir];
                const lt = st.lastTrain?.[dir];
                if (ft || lt) {
                    await conn.query('INSERT INTO station_trains (station_id, direction, first_train, last_train) VALUES (?,?,?,?)', [st.id, dir, ft ?? null, lt ?? null]);
                }
            }
        }
        // 出入口
        await conn.query('DELETE FROM station_exits WHERE station_id = ?', [st.id]);
        for (const e of st.exits || []) {
            const exitId = `${st.id}_${e.id}`;
            await conn.query('INSERT INTO station_exits (id, station_id, exit_id, name, latitude, longitude) VALUES (?,?,?,?,?,?)', [
                exitId, st.id, e.id, e.name,
                e.location?.latitude ?? null, e.location?.longitude ?? null,
            ]);
        }
        await conn.commit();
    }
    catch (e) {
        await conn.rollback();
        throw e;
    }
    finally {
        conn.release();
    }
}
export async function deleteStation(id) {
    const [r] = await pool.query('DELETE FROM stations WHERE id = ?', [id]);
    return r.affectedRows > 0;
}
// ===================== 运营集合（H2–H6） =====================
export async function listActivities() {
    const [rows] = await pool.query('SELECT * FROM activities');
    return rows.map(r => ({
        id: r.id, title: r.title, type: r.type, city: r.city,
        status: r.status, rewardPoints: r.reward_points,
        enrolled: r.enrolled, capacity: r.capacity,
    }));
}
export async function upsertActivity(a) {
    await pool.query(`INSERT INTO activities (id,title,type,city,status,reward_points,enrolled,capacity)
     VALUES (?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE title=VALUES(title),type=VALUES(type),city=VALUES(city),
       status=VALUES(status),reward_points=VALUES(reward_points),
       enrolled=VALUES(enrolled),capacity=VALUES(capacity)`, [a.id, a.title, a.type, a.city, a.status, a.rewardPoints, a.enrolled, a.capacity]);
}
export async function listAirdrops() {
    const [rows] = await pool.query('SELECT * FROM airdrops');
    return rows.map(r => ({
        id: r.id, name: r.name, totalAmount: r.total_amount, distributed: r.distributed,
        status: r.status, minPoints: r.min_points ?? undefined,
        minStops: r.min_stops ?? undefined, minActiveDays: r.min_active_days ?? undefined,
    }));
}
export async function upsertAirdrop(a) {
    await pool.query(`INSERT INTO airdrops (id,name,total_amount,distributed,status,min_points,min_stops,min_active_days)
     VALUES (?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE name=VALUES(name),total_amount=VALUES(total_amount),
       distributed=VALUES(distributed),status=VALUES(status),
       min_points=VALUES(min_points),min_stops=VALUES(min_stops),
       min_active_days=VALUES(min_active_days)`, [a.id, a.name, a.totalAmount, a.distributed, a.status, a.minPoints ?? null, a.minStops ?? null, a.minActiveDays ?? null]);
}
export async function listUsers() {
    const [rows] = await pool.query('SELECT * FROM users');
    return rows.map(r => ({
        id: r.id, name: r.name, totalStops: r.total_stops, totalRides: r.total_rides,
        risk: r.risk, wallet: r.wallet ?? undefined,
    }));
}
export async function upsertUser(u) {
    await pool.query(`INSERT INTO users (id,name,wallet,total_stops,total_rides,risk)
     VALUES (?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE name=VALUES(name),wallet=VALUES(wallet),
       total_stops=VALUES(total_stops),total_rides=VALUES(total_rides),risk=VALUES(risk)`, [u.id, u.name, u.wallet ?? null, u.totalStops, u.totalRides, u.risk]);
}
export async function listMetrics() {
    const [rows] = await pool.query('SELECT * FROM daily_metrics ORDER BY date');
    return rows.map(r => ({
        date: r.date, dau: r.dau, rides: r.rides, points: r.points, claims: r.claims,
    }));
}
export async function upsertMetric(m) {
    await pool.query(`INSERT INTO daily_metrics (date,dau,rides,points,claims)
     VALUES (?,?,?,?,?)
     ON DUPLICATE KEY UPDATE dau=VALUES(dau),rides=VALUES(rides),points=VALUES(points),claims=VALUES(claims)`, [m.date, m.dau, m.rides, m.points, m.claims]);
}
export async function listPushes() {
    const [rows] = await pool.query('SELECT * FROM push_tasks');
    return rows.map(r => ({
        id: r.id, title: r.title, target: r.target, channel: r.channel, sent: r.sent, status: r.status,
    }));
}
export async function upsertPush(p) {
    await pool.query(`INSERT INTO push_tasks (id,title,target,channel,sent,status)
     VALUES (?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE title=VALUES(title),target=VALUES(target),
       channel=VALUES(channel),sent=VALUES(sent),status=VALUES(status)`, [p.id, p.title, p.target, p.channel, p.sent, p.status]);
}
export const collectionUpserters = {
    activities: upsertActivity,
    airdrops: upsertAirdrop,
    users: upsertUser,
    metrics: upsertMetric,
    pushes: upsertPush,
};
export const collectionListers = {
    activities: listActivities,
    airdrops: listAirdrops,
    users: listUsers,
    metrics: listMetrics,
    pushes: listPushes,
};
// ===================== 商城商品 =====================
function mapProductRow(r) {
    let payMethods = ['points'];
    if (r.pay_methods) {
        try {
            const p = typeof r.pay_methods === 'string' ? JSON.parse(r.pay_methods) : r.pay_methods;
            if (Array.isArray(p))
                payMethods = p;
        }
        catch {
            /* ignore */
        }
    }
    return {
        id: r.id,
        title: r.title,
        titleEn: r.title_en || undefined,
        description: r.description ?? undefined,
        imageUrl: r.image_url ?? undefined,
        pricePoints: r.price_points,
        priceUsd: Number(r.price_usd) || 0,
        payMethods,
        cityId: r.city_id ?? null,
        stock: r.stock,
        status: r.status,
    };
}
export async function listProducts(cityId) {
    let sql = 'SELECT * FROM products';
    const params = [];
    if (cityId) {
        sql += ' WHERE city_id = ? OR city_id IS NULL';
        params.push(cityId);
    }
    sql += ' ORDER BY created_at DESC';
    const [rows] = await pool.query(sql, params);
    return rows.map(mapProductRow);
}
export async function getProduct(id) {
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    const arr = rows;
    return arr[0] ? mapProductRow(arr[0]) : undefined;
}
export async function upsertProduct(p) {
    await pool.query(`INSERT INTO products (id,title,title_en,description,image_url,price_points,price_usd,pay_methods,city_id,stock,status)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE title=VALUES(title),title_en=VALUES(title_en),description=VALUES(description),
       image_url=VALUES(image_url),price_points=VALUES(price_points),price_usd=VALUES(price_usd),
       pay_methods=VALUES(pay_methods),city_id=VALUES(city_id),stock=VALUES(stock),status=VALUES(status)`, [
        p.id, p.title, p.titleEn ?? '', p.description ?? null, p.imageUrl ?? null,
        p.pricePoints, p.priceUsd, JSON.stringify(p.payMethods ?? ['points']),
        p.cityId ?? null, p.stock, p.status,
    ]);
}
export async function deleteProduct(id) {
    const [r] = await pool.query('DELETE FROM products WHERE id = ?', [id]);
    return r.affectedRows > 0;
}
