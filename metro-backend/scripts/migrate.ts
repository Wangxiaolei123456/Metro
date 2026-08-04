// 数据库迁移 + 种子脚本。
// 步骤：
//   1. 用管理连接创建数据库（若不存在）
//   2. 执行 src/db/schema.sql 建表
//   3. 从 data/db.json 灌入 seed（地铁 + 运营集合）
// 运行：yarn migrate   （需先在 .env 配置 DB 凭证）
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import 'dotenv/config';
import {adminPool} from '../src/db/pool.js';
import {
  upsertLine, upsertStation,
  upsertActivity, upsertAirdrop, upsertUser, upsertMetric, upsertPush,
} from '../src/db/repo.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_NAME = process.env.DB_NAME || 'metro_chain';
const ROOT = resolve(__dirname, '..');

async function main() {
  // 1. 建库（迁移脚本语义：从干净状态重建。先 DROP 再 CREATE，避免历史残缺表干扰）
  await adminPool.query(`DROP DATABASE IF EXISTS \`${DB_NAME}\``);
  await adminPool.query(`CREATE DATABASE \`${DB_NAME}\` CHARACTER SET utf8mb4`);
  console.log(`[migrate] database '${DB_NAME}' recreated`);

  // 2. 建表（切换到目标库后用业务连接执行 schema）
  const schema = readFileSync(resolve(ROOT, 'src/db/schema.sql'), 'utf-8');
  // 业务连接池已指定 database；保险起见先 USE 一次目标库。
  const {pool} = await import('../src/db/pool.js');
  await pool.query(`USE \`${DB_NAME}\``);
  // 逐条执行（按 ; 切分，去掉注释行与空语句）。
  // 注释以 -- 开头；先按行过滤注释，再按 ; 拼接保证多行语句完整。
  const cleaned = schema
    .split('\n')
    .map((line) => {
      // 去掉整行注释（行首 --）与行内注释（ -- 之后的内容）。
      // MySQL 仅把 "-- "（双横线+空格）视作行内注释，这里统一删除避免歧义。
      const withoutInline = line.replace(/--.*$/, '');
      return withoutInline;
    })
    .filter((line) => line.trim().length > 0)
    .join('\n');
  const statements = cleaned
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  for (const st of statements) {
    await pool.query(st);
  }
  console.log(`[migrate] executed ${statements.length} schema statements`);

  // 3. 灌种子
  const dbJson = JSON.parse(readFileSync(resolve(ROOT, 'data/db.json'), 'utf-8'));
  const metro = dbJson.metro || {};
  for (const cityId of Object.keys(metro)) {
    const g = metro[cityId];
    // 写入城市
    await pool.query(
      `INSERT INTO cities (id,name,name_en,center_latitude,center_longitude,default_geofence_radius)
       VALUES (?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE name=VALUES(name),name_en=VALUES(name_en),
         center_latitude=VALUES(center_latitude),center_longitude=VALUES(center_longitude),
         default_geofence_radius=VALUES(default_geofence_radius)`,
      [g.city.id, g.city.name, g.city.nameEn,
        g.city.center.latitude, g.city.center.longitude, g.city.defaultGeofenceRadius],
    );
    // 先写站点（line_stations 外键引用 stations），再写线路与顺序关联
    for (const s of g.stations) await upsertStation(s);
    for (const l of g.lines) await upsertLine(l);
    console.log(`[migrate] city ${cityId}: ${g.lines.length} lines, ${g.stations.length} stations`);
  }

  const coll = dbJson;
  for (const a of coll.activities || []) await upsertActivity(a);
  for (const a of coll.airdrops || []) await upsertAirdrop(a);
  for (const u of coll.users || []) await upsertUser(u);
  for (const m of coll.metrics || []) await upsertMetric(m);
  for (const p of coll.pushes || []) await upsertPush(p);
  console.log('[migrate] seed collections done');

  // 商城商品种子（由 metro-admin 维护，这里仅初始化示例数据）
  const {upsertProduct} = await import('../src/db/repo.js');
  const productSeeds = [
    {
      id: 'p_metro_card', title: '地铁纪念卡', titleEn: 'Metro Souvenir Card',
      description: '限量版城市地铁纪念卡，线下门店核销。',
      imageUrl: 'https://cdn.grandmetroclub.com/mall/metro-card.png',
      pricePoints: 1200, priceUsd: 16.99, payMethods: ['points', 'usd'],
      cityId: null, stock: 500, status: 'online',
    },
    {
      id: 'p_coffee_hk', title: '联名咖啡券', titleEn: 'Coffee Voucher',
      description: '香港地区指定门店兑换中杯咖啡一杯。',
      imageUrl: 'https://cdn.grandmetroclub.com/mall/coffee.png',
      pricePoints: 500, priceUsd: 6.99, payMethods: ['points', 'usd'],
      cityId: 'hk', stock: 1000, status: 'online',
    },
    {
      id: 'p_ride_pass', title: '一日乘车通', titleEn: 'One-day Ride Pass',
      description: '全城市地铁不限次乘坐一日券。',
      imageUrl: 'https://cdn.grandmetroclub.com/mall/ride-pass.png',
      pricePoints: 800, priceUsd: 9.99, payMethods: ['points', 'usd'],
      cityId: null, stock: 0, status: 'online',
    },
  ];
  for (const p of productSeeds) await upsertProduct(p as any);
  console.log(`[migrate] seeded ${productSeeds.length} products`);

  await adminPool.end();
  console.log('[migrate] completed');
}

main().catch((e) => {
  console.error('[migrate] failed:', e);
  process.exit(1);
});
