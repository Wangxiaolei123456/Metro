// 数据访问 facade（async，底层为 MySQL）。
// 仍对外暴露 db 对象，但所有方法返回 Promise，供 routes 异步调用。
// 保留 RootDB 类型用于迁移脚本与兼容，但运行期数据来自 MySQL。
import {
  getGraphs,
  getCityGraph,
  listCities,
  upsertLine,
  deleteLine,
  upsertStation,
  deleteStation,
  collectionListers,
  collectionUpserters,
  type CollectionName,
} from './db/repo.js';
import type {MetroGraph} from './types.js';

export interface RootDB {
  metro: Record<string, MetroGraph>;
  activities: any[];
  airdrops: any[];
  users: any[];
  metrics: any[];
  pushes: any[];
}

export const db = {
  // H1 地铁数据（聚合）
  async getMetro(): Promise<Record<string, MetroGraph>> {
    return getGraphs();
  },
  async getCity(cityId: string): Promise<MetroGraph | undefined> {
    return (await getCityGraph(cityId)) || undefined;
  },
  // 线路
  async upsertLine(line: any): Promise<void> {
    return upsertLine(line);
  },
  async deleteLine(id: string): Promise<boolean> {
    return deleteLine(id);
  },
  // 站点
  async upsertStation(st: any): Promise<void> {
    return upsertStation(st);
  },
  async deleteStation(id: string): Promise<boolean> {
    return deleteStation(id);
  },
  // H2–H6 通用集合
  async getCollection(name: CollectionName): Promise<any[]> {
    return collectionListers[name]();
  },
  async setCollectionItem(name: CollectionName, item: any): Promise<void> {
    return collectionUpserters[name](item);
  },
  // 兼容：列出城市（供 health 等）
  async listCities() {
    return listCities();
  },
};

export type {CollectionName};
