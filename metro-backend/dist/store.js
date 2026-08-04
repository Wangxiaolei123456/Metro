// 数据访问 facade（async，底层为 MySQL）。
// 仍对外暴露 db 对象，但所有方法返回 Promise，供 routes 异步调用。
// 保留 RootDB 类型用于迁移脚本与兼容，但运行期数据来自 MySQL。
import { getGraphs, getCityGraph, listCities, upsertLine, deleteLine, upsertStation, deleteStation, collectionListers, collectionUpserters, } from './db/repo.js';
export const db = {
    // H1 地铁数据（聚合）
    async getMetro() {
        return getGraphs();
    },
    async getCity(cityId) {
        return (await getCityGraph(cityId)) || undefined;
    },
    // 线路
    async upsertLine(line) {
        return upsertLine(line);
    },
    async deleteLine(id) {
        return deleteLine(id);
    },
    // 站点
    async upsertStation(st) {
        return upsertStation(st);
    },
    async deleteStation(id) {
        return deleteStation(id);
    },
    // H2–H6 通用集合
    async getCollection(name) {
        return collectionListers[name]();
    },
    async setCollectionItem(name, item) {
        return collectionUpserters[name](item);
    },
    // 兼容：列出城市（供 health 等）
    async listCities() {
        return listCities();
    },
};
