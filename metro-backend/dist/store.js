// 极简 JSON 文件存储：内存缓存 + 落盘到 data/db.json。
// 适合运营后台规模（数据量小、单机）。生产可替换为数据库。
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSeedGraphs, buildSeedCollections } from './seed.js';
const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = resolve(__dirname, '../data/db.json');
let cache = null;
function buildSeed() {
    return {
        metro: buildSeedGraphs(),
        ...buildSeedCollections(),
    };
}
function load() {
    if (cache)
        return cache;
    if (existsSync(DB_PATH)) {
        try {
            const parsed = JSON.parse(readFileSync(DB_PATH, 'utf-8'));
            // 容错：缺集合时补默认（parsed 覆盖默认）
            const defaults = {
                metro: {},
                activities: [],
                airdrops: [],
                users: [],
                metrics: [],
                pushes: [],
            };
            cache = { ...defaults, ...parsed };
            return cache;
        }
        catch {
            /* 损坏则重建 */
        }
    }
    cache = buildSeed();
    persist();
    return cache;
}
function persist() {
    if (!cache)
        return;
    mkdirSync(dirname(DB_PATH), { recursive: true });
    writeFileSync(DB_PATH, JSON.stringify(cache, null, 2), 'utf-8');
}
export const db = {
    root() {
        return load();
    },
    // H1 地铁数据
    getMetro() {
        return load().metro;
    },
    getCity(cityId) {
        return load().metro[cityId];
    },
    saveCity(cityId, graph) {
        load().metro[cityId] = graph;
        persist();
    },
    // H2–H6 通用集合读写
    getCollection(name) {
        return load()[name];
    },
    setCollection(name, items) {
        load()[name] = items;
        persist();
    },
    reset() {
        cache = buildSeed();
        persist();
    },
};
