// 数据访问层：替代原 JSON store，全部基于 MySQL（async）。
// 对外提供与领域模型一致的读取/写入方法，供 routes 与迁移脚本复用。
import {pool} from './pool.js';
import type {
  City,
  MetroLine,
  Station,
  MetroGraph,
  AdminActivity,
  AdminAirdrop,
  AdminUser,
  DailyMetric,
  PushTask,
  Product,
  Order,
  OrderStatus,
} from '../types.js';

type Row = Record<string, any>;

// ===================== 城市 / 线路 / 站点 =====================

export async function listCities(): Promise<City[]> {
  const [rows] = await pool.query('SELECT * FROM cities ORDER BY id');
  return (rows as Row[]).map(r => ({
    id: r.id,
    name: r.name,
    nameEn: r.name_en,
    center: {latitude: Number(r.center_latitude), longitude: Number(r.center_longitude)},
    defaultGeofenceRadius: r.default_geofence_radius,
  }));
}

export async function getCityGraph(cityId: string): Promise<MetroGraph | null> {
  const [cities] = await pool.query('SELECT * FROM cities WHERE id = ?', [cityId]);
  const cityRow = (cities as Row[])[0];
  if (!cityRow) return null;

  const city: City = {
    id: cityRow.id,
    name: cityRow.name,
    nameEn: cityRow.name_en,
    center: {latitude: Number(cityRow.center_latitude), longitude: Number(cityRow.center_longitude)},
    defaultGeofenceRadius: cityRow.default_geofence_radius,
  };

  const [lineRows] = await pool.query('SELECT * FROM metro_lines WHERE city_id = ?', [cityId]);
  const lines: MetroLine[] = [];
  for (const lr of lineRows as Row[]) {
    const [lsRows] = await pool.query(
      'SELECT station_id FROM line_stations WHERE line_id = ? ORDER BY seq',
      [lr.id],
    );
    lines.push({
      id: lr.id,
      cityId: lr.city_id,
      name: lr.name,
      nameEn: lr.name_en,
      color: lr.color,
      stationIds: (lsRows as Row[]).map(x => x.station_id),
      segmentDistances:
        typeof lr.segment_distances === 'string'
          ? JSON.parse(lr.segment_distances)
          : lr.segment_distances || [],
    });
  }

  const [stationRows] = await pool.query('SELECT * FROM stations WHERE city_id = ?', [cityId]);
  const stations: Station[] = [];
  for (const sr of stationRows as Row[]) {
    const [tRows] = await pool.query(
      'SELECT direction, first_train, last_train FROM station_trains WHERE station_id = ?',
      [sr.id],
    );
    const firstTrain: any = {};
    const lastTrain: any = {};
    for (const tr of tRows as Row[]) {
      firstTrain[tr.direction] = tr.first_train;
      lastTrain[tr.direction] = tr.last_train;
    }
    const [eRows] = await pool.query(
      'SELECT exit_id, name, latitude, longitude FROM station_exits WHERE station_id = ?',
      [sr.id],
    );
    stations.push({
      id: sr.id,
      cityId: sr.city_id,
      name: sr.name,
      nameEn: sr.name_en,
      location: {latitude: Number(sr.latitude), longitude: Number(sr.longitude)},
      lineIds: [],
      isTransfer: !!sr.is_transfer,
      geofenceRadius: sr.geofence_radius ?? undefined,
      firstTrain: Object.keys(firstTrain).length ? firstTrain : undefined,
      lastTrain: Object.keys(lastTrain).length ? lastTrain : undefined,
      exits: (eRows as Row[]).map(e => ({
        id: e.exit_id,
        name: e.name,
        location: e.latitude != null ? {latitude: Number(e.latitude), longitude: Number(e.longitude)} : undefined,
      })),
    });
  }

  // 聚合 lineIds（来自 line_stations）
  const [lsAll] = await pool.query(
    `SELECT ls.line_id, ls.station_id, l.city_id
     FROM line_stations ls JOIN metro_lines l ON l.id = ls.line_id
     WHERE l.city_id = ?`,
    [cityId],
  );
  const lineByStation = new Map<string, string[]>();
  for (const r of lsAll as Row[]) {
    const arr = lineByStation.get(r.station_id) || [];
    arr.push(r.line_id);
    lineByStation.set(r.station_id, arr);
  }
  for (const s of stations) {
    const ids = lineByStation.get(s.id) || [];
    s.lineIds = ids;
    s.isTransfer = ids.length > 1;
  }

  return {city, lines, stations};
}

export async function getGraphs(): Promise<Record<string, MetroGraph>> {
  const cities = await listCities();
  const out: Record<string, MetroGraph> = {};
  for (const c of cities) {
    const g = await getCityGraph(c.id);
    if (g) out[c.id] = g;
  }
  return out;
}

// ---- 线路写 ----
export async function upsertLine(line: MetroLine): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query(
      `INSERT INTO metro_lines (id, city_id, name, name_en, color, segment_distances)
       VALUES (?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE name=VALUES(name), name_en=VALUES(name_en),
         color=VALUES(color), segment_distances=VALUES(segment_distances)`,
      [line.id, line.cityId, line.name, line.nameEn, line.color, JSON.stringify(line.segmentDistances || [])],
    );
    await conn.query('DELETE FROM line_stations WHERE line_id = ?', [line.id]);
    for (let i = 0; i < line.stationIds.length; i++) {
      await conn.query(
        'INSERT IGNORE INTO line_stations (line_id, station_id, seq) VALUES (?,?,?)',
        [line.id, line.stationIds[i], i],
      );
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function deleteLine(id: string): Promise<boolean> {
  const [r] = await pool.query('DELETE FROM metro_lines WHERE id = ?', [id]);
  return (r as any).affectedRows > 0;
}

// ---- 站点写 ----
export async function upsertStation(st: Station): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query(
      `INSERT INTO stations (id, city_id, name, name_en, latitude, longitude, geofence_radius, is_transfer)
       VALUES (?,?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE name=VALUES(name), name_en=VALUES(name_en),
         latitude=VALUES(latitude), longitude=VALUES(longitude),
         geofence_radius=VALUES(geofence_radius), is_transfer=VALUES(is_transfer)`,
      [
        st.id, st.cityId, st.name, st.nameEn,
        st.location.latitude, st.location.longitude,
        st.geofenceRadius ?? null, st.isTransfer ? 1 : 0,
      ],
    );
    // 首末班车
    await conn.query('DELETE FROM station_trains WHERE station_id = ?', [st.id]);
    if (st.firstTrain) {
      for (const dir of ['up', 'down'] as const) {
        const ft = (st.firstTrain as any)[dir];
        const lt = (st.lastTrain as any)?.[dir];
        if (ft || lt) {
          await conn.query(
            'INSERT INTO station_trains (station_id, direction, first_train, last_train) VALUES (?,?,?,?)',
            [st.id, dir, ft ?? null, lt ?? null],
          );
        }
      }
    }
    // 出入口
    await conn.query('DELETE FROM station_exits WHERE station_id = ?', [st.id]);
    for (const e of st.exits || []) {
      const exitId = `${st.id}_${e.id}`;
      await conn.query(
        'INSERT INTO station_exits (id, station_id, exit_id, name, latitude, longitude) VALUES (?,?,?,?,?,?)',
        [
          exitId, st.id, e.id, e.name,
          e.location?.latitude ?? null, e.location?.longitude ?? null,
        ],
      );
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function deleteStation(id: string): Promise<boolean> {
  const [r] = await pool.query('DELETE FROM stations WHERE id = ?', [id]);
  return (r as any).affectedRows > 0;
}

// ===================== 运营集合（H2–H6） =====================

export async function listActivities(): Promise<AdminActivity[]> {
  const [rows] = await pool.query('SELECT * FROM activities');
  return (rows as Row[]).map(r => ({
    id: r.id, title: r.title, type: r.type, city: r.city,
    status: r.status, rewardPoints: r.reward_points,
    enrolled: r.enrolled, capacity: r.capacity,
  }));
}
export async function upsertActivity(a: AdminActivity): Promise<void> {
  await pool.query(
    `INSERT INTO activities (id,title,type,city,status,reward_points,enrolled,capacity)
     VALUES (?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE title=VALUES(title),type=VALUES(type),city=VALUES(city),
       status=VALUES(status),reward_points=VALUES(reward_points),
       enrolled=VALUES(enrolled),capacity=VALUES(capacity)`,
    [a.id, a.title, a.type, a.city, a.status, a.rewardPoints, a.enrolled, a.capacity],
  );
}

export async function listAirdrops(): Promise<AdminAirdrop[]> {
  const [rows] = await pool.query('SELECT * FROM airdrops');
  return (rows as Row[]).map(r => ({
    id: r.id, name: r.name, totalAmount: r.total_amount, distributed: r.distributed,
    status: r.status, minPoints: r.min_points ?? undefined,
    minStops: r.min_stops ?? undefined, minActiveDays: r.min_active_days ?? undefined,
  }));
}
export async function upsertAirdrop(a: AdminAirdrop): Promise<void> {
  await pool.query(
    `INSERT INTO airdrops (id,name,total_amount,distributed,status,min_points,min_stops,min_active_days)
     VALUES (?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE name=VALUES(name),total_amount=VALUES(total_amount),
       distributed=VALUES(distributed),status=VALUES(status),
       min_points=VALUES(min_points),min_stops=VALUES(min_stops),
       min_active_days=VALUES(min_active_days)`,
    [a.id, a.name, a.totalAmount, a.distributed, a.status, a.minPoints ?? null, a.minStops ?? null, a.minActiveDays ?? null],
  );
}

export async function listUsers(): Promise<AdminUser[]> {
  const [rows] = await pool.query('SELECT * FROM users');
  return (rows as Row[]).map(r => ({
    id: r.id, name: r.name, totalStops: r.total_stops, totalRides: r.total_rides,
    risk: r.risk, wallet: r.wallet ?? undefined,
  }));
}
export async function upsertUser(u: AdminUser): Promise<void> {
  await pool.query(
    `INSERT INTO users (id,name,wallet,total_stops,total_rides,risk)
     VALUES (?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE name=VALUES(name),wallet=VALUES(wallet),
       total_stops=VALUES(total_stops),total_rides=VALUES(total_rides),risk=VALUES(risk)`,
    [u.id, u.name, u.wallet ?? null, u.totalStops, u.totalRides, u.risk],
  );
}

export async function listMetrics(): Promise<DailyMetric[]> {
  const [rows] = await pool.query('SELECT * FROM daily_metrics ORDER BY date');
  return (rows as Row[]).map(r => ({
    date: r.date, dau: r.dau, rides: r.rides, points: r.points, claims: r.claims,
  }));
}
export async function upsertMetric(m: DailyMetric): Promise<void> {
  await pool.query(
    `INSERT INTO daily_metrics (date,dau,rides,points,claims)
     VALUES (?,?,?,?,?)
     ON DUPLICATE KEY UPDATE dau=VALUES(dau),rides=VALUES(rides),points=VALUES(points),claims=VALUES(claims)`,
    [m.date, m.dau, m.rides, m.points, m.claims],
  );
}

export async function listPushes(): Promise<PushTask[]> {
  const [rows] = await pool.query('SELECT * FROM push_tasks');
  return (rows as Row[]).map(r => ({
    id: r.id, title: r.title, target: r.target, channel: r.channel, sent: r.sent, status: r.status,
  }));
}
export async function upsertPush(p: PushTask): Promise<void> {
  await pool.query(
    `INSERT INTO push_tasks (id,title,target,channel,sent,status)
     VALUES (?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE title=VALUES(title),target=VALUES(target),
       channel=VALUES(channel),sent=VALUES(sent),status=VALUES(status)`,
    [p.id, p.title, p.target, p.channel, p.sent, p.status],
  );
}

// 通用：写一条业务表集合项（H2–H6 统一入口，供迁移/集合路由复用）
export type CollectionName = 'activities' | 'airdrops' | 'users' | 'metrics' | 'pushes';
export const collectionUpserters: Record<CollectionName, (item: any) => Promise<void>> = {
  activities: upsertActivity,
  airdrops: upsertAirdrop,
  users: upsertUser,
  metrics: upsertMetric,
  pushes: upsertPush,
};
export const collectionListers: Record<CollectionName, () => Promise<any[]>> = {
  activities: listActivities,
  airdrops: listAirdrops,
  users: listUsers,
  metrics: listMetrics,
  pushes: listPushes,
};

// ===================== 商城商品 =====================

function mapProductRow(r: Row): Product {
  let payMethods: Product['payMethods'] = ['points'];
  if (r.pay_methods) {
    try {
      const p = typeof r.pay_methods === 'string' ? JSON.parse(r.pay_methods) : r.pay_methods;
      if (Array.isArray(p)) payMethods = p as Product['payMethods'];
    } catch {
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

export async function listProducts(cityId?: string): Promise<Product[]> {
  let sql = 'SELECT * FROM products';
  const params: any[] = [];
  if (cityId) {
    sql += ' WHERE city_id = ? OR city_id IS NULL';
    params.push(cityId);
  }
  sql += ' ORDER BY created_at DESC';
  const [rows] = await pool.query(sql, params);
  return (rows as Row[]).map(mapProductRow);
}

export async function getProduct(id: string): Promise<Product | undefined> {
  const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
  const arr = rows as Row[];
  return arr[0] ? mapProductRow(arr[0]) : undefined;
}

export async function upsertProduct(p: Product): Promise<void> {
  await pool.query(
    `INSERT INTO products (id,title,title_en,description,image_url,price_points,price_usd,pay_methods,city_id,stock,status)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE title=VALUES(title),title_en=VALUES(title_en),description=VALUES(description),
       image_url=VALUES(image_url),price_points=VALUES(price_points),price_usd=VALUES(price_usd),
       pay_methods=VALUES(pay_methods),city_id=VALUES(city_id),stock=VALUES(stock),status=VALUES(status)`,
    [
      p.id, p.title, p.titleEn ?? '', p.description ?? null, p.imageUrl ?? null,
      p.pricePoints, p.priceUsd, JSON.stringify(p.payMethods ?? ['points']),
      p.cityId ?? null, p.stock, p.status,
    ],
  );
}

export async function deleteProduct(id: string): Promise<boolean> {
  const [r] = await pool.query('DELETE FROM products WHERE id = ?', [id]);
  return (r as any).affectedRows > 0;
}

// ===================== 商城订单 =====================

function mapOrderRow(r: Row): Order {
  return {
    id: r.id,
    userId: r.user_id,
    cityId: r.city_id ?? null,
    merchantId: r.merchant_id ?? null,
    productId: r.product_id ?? null,
    quantity: r.quantity,
    payMethod: r.pay_method,
    totalPoint: r.total_point,
    totalUsd: Number(r.total_usd) || 0,
    status: r.status,
    upOrderNo: r.up_order_no ?? null,
    upCheckoutUrl: r.up_checkout_url ?? null,
    paidAt: r.paid_at ? String(r.paid_at) : null,
    createdAt: String(r.created_at),
  };
}

export async function createOrder(o: Order): Promise<Order> {
  await pool.query(
    `INSERT INTO orders
       (id,user_id,city_id,merchant_id,product_id,quantity,pay_method,total_point,total_usd,status,up_order_no,up_checkout_url)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      o.id, o.userId, o.cityId ?? null, o.merchantId ?? null, o.productId ?? null,
      o.quantity, o.payMethod, o.totalPoint, o.totalUsd, o.status,
      o.upOrderNo ?? null, o.upCheckoutUrl ?? null,
    ],
  );
  return o;
}

export async function getOrder(id: string): Promise<Order | undefined> {
  const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
  const arr = rows as Row[];
  return arr[0] ? mapOrderRow(arr[0]) : undefined;
}

export async function listOrdersByUser(userId: string): Promise<Order[]> {
  const [rows] = await pool.query(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
    [userId],
  );
  return (rows as Row[]).map(mapOrderRow);
}

export async function updateOrderPayment(
  id: string,
  patch: {status?: OrderStatus; upOrderNo?: string; upCheckoutUrl?: string; paidAt?: Date | null},
): Promise<void> {
  const sets: string[] = [];
  const params: any[] = [];
  if (patch.status !== undefined) { sets.push('status = ?'); params.push(patch.status); }
  if (patch.upOrderNo !== undefined) { sets.push('up_order_no = ?'); params.push(patch.upOrderNo); }
  if (patch.upCheckoutUrl !== undefined) { sets.push('up_checkout_url = ?'); params.push(patch.upCheckoutUrl); }
  if (patch.paidAt !== undefined) { sets.push('paid_at = ?'); params.push(patch.paidAt); }
  if (sets.length === 0) return;
  sets.push('updated_at = NOW()');
  params.push(id);
  await pool.query(`UPDATE orders SET ${sets.join(', ')} WHERE id = ?`, params);
}

// ===================== 用户（积分账户） =====================

// 确保用户存在（不存在则插入默认行），并返回最新行
export async function ensureUser(userId: string, name?: string): Promise<Row> {
  await pool.query(
    `INSERT IGNORE INTO users (id, name, balance) VALUES (?, ?, 0)`,
    [userId, name ?? ''],
  );
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
  return (rows as Row[])[0];
}

export async function getUser(userId: string): Promise<Row | undefined> {
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
  return (rows as Row[])[0];
}

// 原子增减积分，并写流水。返回最新余额
export async function addPoints(
  userId: string,
  type: string,
  amount: number,
  opts: {refId?: string; remark?: string} = {},
): Promise<number> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [u] = await conn.query('SELECT balance FROM users WHERE id = ? FOR UPDATE', [userId]);
    const cur = (u as Row[])[0]?.balance ?? 0;
    const next = cur + amount;
    await conn.query('UPDATE users SET balance = ? WHERE id = ?', [next, userId]);
    await conn.query(
      `INSERT INTO point_transactions (user_id, type, amount, balance_after, ref_id, remark)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, type, amount, next, opts.refId ?? null, opts.remark ?? null],
    );
    await conn.commit();
    return next;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function listPointTransactions(userId: string, limit = 50): Promise<Row[]> {
  const [rows] = await pool.query(
    'SELECT * FROM point_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT ?',
    [userId, limit],
  );
  return rows as Row[];
}

// ===================== 任务 =====================

export async function listTaskDefs(): Promise<Row[]> {
  const [rows] = await pool.query("SELECT * FROM task_defs WHERE status = 'online' ORDER BY sort_order");
  return rows as Row[];
}

export async function getTaskDef(taskId: string): Promise<Row | undefined> {
  const [rows] = await pool.query('SELECT * FROM task_defs WHERE id = ?', [taskId]);
  return (rows as Row[])[0];
}

export async function ensureUserTask(userId: string, taskId: string): Promise<Row> {
  await pool.query(
    `INSERT IGNORE INTO user_tasks (user_id, task_id, progress) VALUES (?, ?, 0)`,
    [userId, taskId],
  );
  const [rows] = await pool.query('SELECT * FROM user_tasks WHERE user_id = ? AND task_id = ?', [userId, taskId]);
  return (rows as Row[])[0];
}

export async function listUserTasks(userId: string): Promise<Row[]> {
  const [rows] = await pool.query('SELECT * FROM user_tasks WHERE user_id = ?', [userId]);
  return rows as Row[];
}

export async function bumpUserTask(
  userId: string,
  taskId: string,
  progress: number,
): Promise<Row> {
  await pool.query(
    `INSERT INTO user_tasks (user_id, task_id, progress)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE progress = GREATEST(progress, VALUES(progress))`,
    [userId, taskId, progress],
  );
  return ensureUserTask(userId, taskId);
}

export async function claimUserTask(userId: string, taskId: string): Promise<void> {
  await pool.query(
    'UPDATE user_tasks SET reward_claimed = TRUE WHERE user_id = ? AND task_id = ?',
    [userId, taskId],
  );
}

// ===================== 签到 =====================

export async function listCheckins(userId: string): Promise<Row[]> {
  const [rows] = await pool.query(
    'SELECT * FROM checkins WHERE user_id = ? ORDER BY checkin_date DESC',
    [userId],
  );
  return rows as Row[];
}

// 签到：同一天幂等；返回 {isNew, streak, rewardPoints}
export async function doCheckin(userId: string, dateStr: string): Promise<{isNew: boolean; streak: number; rewardPoints: number}> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [exist] = await conn.query('SELECT id FROM checkins WHERE user_id = ? AND checkin_date = ?', [userId, dateStr]);
    let isNew = false;
    let rewardPoints = 0;
    if ((exist as Row[]).length === 0) {
      // 计算连续天数：看昨天是否签到
      const yesterday = new Date(dateStr + 'T00:00:00Z');
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);
      const yStr = yesterday.toISOString().slice(0, 10);
      const [y] = await conn.query('SELECT id FROM checkins WHERE user_id = ? AND checkin_date = ?', [userId, yStr]);
      const streakBefore = (y as Row[]).length > 0 ? await computeStreak(conn, userId, yStr) : 0;
      const streak = streakBefore + 1;
      rewardPoints = streakReward(streak);
      await conn.query(
        'INSERT INTO checkins (user_id, checkin_date, reward_points) VALUES (?, ?, ?)',
        [userId, dateStr, rewardPoints],
      );
      isNew = true;
    }
    await conn.commit();
    const streak = await computeStreak(conn, userId, dateStr);
    return {isNew, streak, rewardPoints};
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

async function computeStreak(conn: any, userId: string, dateStr: string): Promise<number> {
  let streak = 0;
  let cur = new Date(dateStr + 'T00:00:00Z');
  while (true) {
    const d = cur.toISOString().slice(0, 10);
    const [r] = await conn.query('SELECT id FROM checkins WHERE user_id = ? AND checkin_date = ?', [userId, d]);
    if ((r as Row[]).length === 0) break;
    streak++;
    cur.setUTCDate(cur.getUTCDate() - 1);
  }
  return streak;
}

// 连续签到奖励：每满 7 天循环（7→50, 其余递增）
function streakReward(streak: number): number {
  const cycle = ((streak - 1) % 7) + 1;
  if (cycle === 7) return 50;
  return 5 + (cycle - 1) * 5; // 1:5,2:10,...6:30
}

// ===================== 活动报名 / 空投领取 =====================

export async function signupActivity(userId: string, activityId: string): Promise<{isNew: boolean}> {
  const [r] = await pool.query(
    'INSERT IGNORE INTO activity_signups (user_id, activity_id) VALUES (?, ?)',
    [userId, activityId],
  );
  return {isNew: (r as any).affectedRows > 0};
}

export async function listUserActivitySignups(userId: string): Promise<string[]> {
  const [rows] = await pool.query('SELECT activity_id FROM activity_signups WHERE user_id = ?', [userId]);
  return (rows as Row[]).map((r: Row) => r.activity_id);
}

export async function claimAirdrop(userId: string, airdropId: string, amount: number): Promise<{isNew: boolean}> {
  const [r] = await pool.query(
    'INSERT IGNORE INTO airdrop_claims (user_id, airdrop_id, amount) VALUES (?, ?, ?)',
    [userId, airdropId, amount],
  );
  return {isNew: (r as any).affectedRows > 0};
}

export async function listUserAirdropClaims(userId: string): Promise<string[]> {
  const [rows] = await pool.query('SELECT airdrop_id FROM airdrop_claims WHERE user_id = ?', [userId]);
  return (rows as Row[]).map((r: Row) => r.airdrop_id);
}

// ===================== 排行榜 =====================

export async function pointsRanking(limit = 20): Promise<Row[]> {
  const [rows] = await pool.query(
    'SELECT id, name, balance, total_stops, total_rides FROM users ORDER BY balance DESC LIMIT ?',
    [limit],
  );
  return rows as Row[];
}

// 行程是否已发放过乘车积分（幂等）
export async function isRideRecorded(userId: string, tripId: string): Promise<boolean> {
  const [rows] = await pool.query(
    'SELECT id FROM point_transactions WHERE user_id = ? AND ref_id = ? AND type = ? LIMIT 1',
    [userId, tripId, 'ride'],
  );
  return (rows as Row[]).length > 0;
}

// 累计乘车数据（用于排行榜/等级）
export async function addRideStats(userId: string, stops: number, rides: number): Promise<void> {
  await pool.query(
    'UPDATE users SET total_stops = total_stops + ?, total_rides = total_rides + ? WHERE id = ?',
    [stops, rides, userId],
  );
}
