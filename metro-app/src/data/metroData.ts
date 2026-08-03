import {City, MetroLine, MetroGraph, Station} from '@/types';
import {haversine} from '@/utils/geo';

export const DEFAULT_CITY_ID = 'demo';

// ===== 示例城市 1：Demo City =====
const demoCity: City = {
  id: 'demo',
  name: '演示城',
  nameEn: 'Demo City',
  center: {latitude: 31.2304, longitude: 121.4737},
  defaultGeofenceRadius: 120,
};

// 站点坐标（lat, lng）
const stations: Station[] = [
  // Line 1 (红) 横向
  mkStation('l1s1', '西站', 31.2304, 121.44, ['l1']),
  mkStation('l1s2', '人民广场西', 31.2304, 121.448, ['l1']),
  mkStation('l1s3', '文化宫', 31.2304, 121.456, ['l1']),
  mkStation('T1', '中央枢纽', 31.2304, 121.464, ['l1', 'l2']), // 换乘 L1/L2
  mkStation('T2', '滨江枢纽', 31.2304, 121.472, ['l1', 'l3']), // 换乘 L1/L3
  mkStation('l1s6', '科技园', 31.2304, 121.48, ['l1']),
  mkStation('l1s7', '大学城', 31.2304, 121.488, ['l1']),
  mkStation('l1s8', '东站', 31.2304, 121.496, ['l1']),
  // Line 2 (蓝) 纵向，经 T1
  mkStation('l2s1', '北苑', 31.19, 121.464, ['l2']),
  mkStation('l2s2', '体育馆', 31.2, 121.464, ['l2']),
  mkStation('l2s3', '图书馆', 31.21, 121.464, ['l2']),
  mkStation('l2s4', '医院', 31.22, 121.464, ['l2']),
  // T1 已定义
  mkStation('l2s6', '会展中心', 31.24, 121.464, ['l2']),
  mkStation('l2s7', '软件园', 31.25, 121.464, ['l2']),
  mkStation('l2s8', '南港', 31.26, 121.464, ['l2']),
  // Line 3 (绿) 经 T2
  mkStation('l3s1', '机场', 31.195, 121.472, ['l3']),
  mkStation('l3s2', '新区', 31.205, 121.472, ['l3']),
  mkStation('l3s3', '金融街', 31.215, 121.472, ['l3']),
  mkStation('l3s4', '江畔', 31.225, 121.472, ['l3']),
  // T2 已定义
  mkStation('l3s6', '艺术区', 31.245, 121.472, ['l3']),
  mkStation('l3s7', '奥体', 31.255, 121.472, ['l3']),
];

function mkStation(
  id: string,
  name: string,
  latitude: number,
  longitude: number,
  lineIds: string[],
): Station {
  return {
    id,
    cityId: 'demo',
    name,
    nameEn: name,
    location: {latitude, longitude},
    lineIds,
    isTransfer: lineIds.length > 1,
  };
}

const lines: MetroLine[] = [
  {
    id: 'l1',
    cityId: 'demo',
    name: '1 号线',
    nameEn: 'Line 1',
    color: '#E53935',
    stationIds: ['l1s1', 'l1s2', 'l1s3', 'T1', 'T2', 'l1s6', 'l1s7', 'l1s8'],
    segmentDistances: [],
  },
  {
    id: 'l2',
    cityId: 'demo',
    name: '2 号线',
    nameEn: 'Line 2',
    color: '#1E88E5',
    stationIds: ['l2s1', 'l2s2', 'l2s3', 'l2s4', 'T1', 'l2s6', 'l2s7', 'l2s8'],
    segmentDistances: [],
  },
  {
    id: 'l3',
    cityId: 'demo',
    name: '3 号线',
    nameEn: 'Line 3',
    color: '#43A047',
    stationIds: ['l3s1', 'l3s2', 'l3s3', 'l3s4', 'T2', 'l3s6', 'l3s7'],
    segmentDistances: [],
  },
];

/** 根据相邻站点坐标计算每段站间距 */
function fillDistances(lines: MetroLine[], stations: Station[]): MetroLine[] {
  const map = new Map(stations.map((s) => [s.id, s]));
  return lines.map((line) => {
    const seg: number[] = [];
    for (let i = 0; i < line.stationIds.length - 1; i++) {
      const a = map.get(line.stationIds[i])!;
      const b = map.get(line.stationIds[i + 1])!;
      seg.push(Math.round(haversine(a.location, b.location)));
    }
    return {...line, segmentDistances: seg};
  });
}

const demoGraph: MetroGraph = {
  city: demoCity,
  lines: fillDistances(lines, stations),
  stations,
};

// ===== 可扩展：更多城市在此追加 =====
export const CITIES: Record<string, MetroGraph> = {
  demo: demoGraph,
};

// 运行期缓存：初始为内置种子；App 启动后由 refreshCityGraph 从后端覆盖。
// 这样既保留同步 getCityGraph 接口（不破坏现有调用点），又实现了"替代静态文件"。
const GRAPH_CACHE: Record<string, MetroGraph> = {...CITIES};

export function getCityGraph(cityId: string): MetroGraph {
  return GRAPH_CACHE[cityId] ?? demoGraph;
}

/**
 * 从后端拉取地铁数据并覆盖本地缓存（替代 metmetroData.ts 静态文件）。
 * - 成功：用后端数据（管理员在 metro-admin 维护的最新线路/站点/围栏）。
 * - 失败（离线 / 后端未启动）：静默保留内置种子，保证离线可用。
 * 建议在 App 启动时调用，不阻塞首屏。
 */
export async function refreshCityGraph(cityId = DEFAULT_CITY_ID): Promise<void> {
  try {
    const base = (await import('@/config/app')).APP_CONFIG.metroApiBase;
    const url = `${base}/metro/graph?cityId=${encodeURIComponent(cityId)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const graph = (await res.json()) as MetroGraph;
    if (graph?.city?.id && Array.isArray(graph.lines) && Array.isArray(graph.stations)) {
      GRAPH_CACHE[graph.city.id] = graph;
      console.log('[metroData] 已从后端加载城市', graph.city.id);
    }
  } catch (e) {
    console.warn('[metroData] 后端地铁数据不可用，使用本地种子：', (e as Error).message);
  }
}
