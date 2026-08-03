// 极简 JSON 文件存储：内存缓存 + 落盘到 data/db.json。
// 适合运营后台规模（数据量小、单机）。生产可替换为数据库。
import {readFileSync, writeFileSync, existsSync, mkdirSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {MetroGraph} from './types.js';
import {buildSeedGraphs, buildSeedCollections} from './seed.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = resolve(__dirname, '../data/db.json');

export interface RootDB {
  metro: Record<string, MetroGraph>; // H1 地铁数据
  activities: any[]; // H2
  airdrops: any[]; // H3
  users: any[]; // H4
  metrics: any[]; // H5
  pushes: any[]; // H6
}

let cache: RootDB | null = null;

function buildSeed(): RootDB {
  return {
    metro: buildSeedGraphs(),
    ...buildSeedCollections(),
  };
}

function load(): RootDB {
  if (cache) return cache;
  if (existsSync(DB_PATH)) {
    try {
      const parsed = JSON.parse(readFileSync(DB_PATH, 'utf-8')) as RootDB;
      // 容错：缺集合时补默认（parsed 覆盖默认）
      const defaults: RootDB = {
        metro: {},
        activities: [],
        airdrops: [],
        users: [],
        metrics: [],
        pushes: [],
      };
      cache = {...defaults, ...parsed};
      return cache;
    } catch {
      /* 损坏则重建 */
    }
  }
  cache = buildSeed();
  persist();
  return cache;
}

function persist() {
  if (!cache) return;
  mkdirSync(dirname(DB_PATH), {recursive: true});
  writeFileSync(DB_PATH, JSON.stringify(cache, null, 2), 'utf-8');
}

export const db = {
  root(): RootDB {
    return load();
  },
  // H1 地铁数据
  getMetro(): Record<string, MetroGraph> {
    return load().metro;
  },
  getCity(cityId: string): MetroGraph | undefined {
    return load().metro[cityId];
  },
  saveCity(cityId: string, graph: MetroGraph): void {
    load().metro[cityId] = graph;
    persist();
  },
  // H2–H6 通用集合读写
  getCollection(name: keyof RootDB): any[] {
    return load()[name] as any[];
  },
  setCollection(name: keyof RootDB, items: any[]): void {
    (load()[name] as any[]) = items;
    persist();
  },
  reset(): void {
    cache = buildSeed();
    persist();
  },
};
