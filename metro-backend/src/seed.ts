// 种子数据：示例城市 demo 的真实 MetroGraph（与移动端一致）。
// 用于首次启动时写入 data/db.json。新增城市只需在此追加 createXxxGraph()。
import {MetroGraph} from './types.js';

function mkStation(
  id: string,
  name: string,
  latitude: number,
  longitude: number,
  lineIds: string[],
) {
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

const stations = [
  // Line 1 (红) 横向
  mkStation('l1s1', '西站', 31.2304, 121.44, ['l1']),
  mkStation('l1s2', '人民广场西', 31.2304, 121.448, ['l1']),
  mkStation('l1s3', '文化宫', 31.2304, 121.456, ['l1']),
  mkStation('T1', '中央枢纽', 31.2304, 121.464, ['l1', 'l2']),
  mkStation('T2', '滨江枢纽', 31.2304, 121.472, ['l1', 'l3']),
  mkStation('l1s6', '科技园', 31.2304, 121.48, ['l1']),
  mkStation('l1s7', '大学城', 31.2304, 121.488, ['l1']),
  mkStation('l1s8', '东站', 31.2304, 121.496, ['l1']),
  // Line 2 (蓝) 纵向
  mkStation('l2s1', '北苑', 31.19, 121.464, ['l2']),
  mkStation('l2s2', '体育馆', 31.2, 121.464, ['l2']),
  mkStation('l2s3', '图书馆', 31.21, 121.464, ['l2']),
  mkStation('l2s4', '医院', 31.22, 121.464, ['l2']),
  mkStation('l2s6', '会展中心', 31.24, 121.464, ['l2']),
  mkStation('l2s7', '软件园', 31.25, 121.464, ['l2']),
  mkStation('l2s8', '南港', 31.26, 121.464, ['l2']),
  // Line 3 (绿) 纵向
  mkStation('l3s1', '机场', 31.195, 121.472, ['l3']),
  mkStation('l3s2', '新区', 31.205, 121.472, ['l3']),
  mkStation('l3s3', '金融街', 31.215, 121.472, ['l3']),
  mkStation('l3s4', '江畔', 31.225, 121.472, ['l3']),
  mkStation('l3s6', '艺术区', 31.245, 121.472, ['l3']),
  mkStation('l3s7', '奥体', 31.255, 121.472, ['l3']),
];

const lines = [
  {
    id: 'l1',
    cityId: 'demo',
    name: '1号线',
    nameEn: 'Line 1',
    color: '#e3342f',
    stationIds: ['l1s1', 'l1s2', 'l1s3', 'T1', 'T2', 'l1s6', 'l1s7', 'l1s8'],
    segmentDistances: [880, 880, 880, 880, 880, 880, 880],
  },
  {
    id: 'l2',
    cityId: 'demo',
    name: '2号线',
    nameEn: 'Line 2',
    color: '#3490dc',
    stationIds: ['l2s1', 'l2s2', 'l2s3', 'l2s4', 'T1', 'l2s6', 'l2s7', 'l2s8'],
    segmentDistances: [1000, 1000, 1000, 1000, 1000, 1000, 1000],
  },
  {
    id: 'l3',
    cityId: 'demo',
    name: '3号线',
    nameEn: 'Line 3',
    color: '#38c172',
    stationIds: ['l3s1', 'l3s2', 'l3s3', 'l3s4', 'T2', 'l3s6', 'l3s7'],
    segmentDistances: [1000, 1000, 1000, 1000, 1000, 1000],
  },
];

export function buildSeedGraphs(): Record<string, MetroGraph> {
  const demoGraph: MetroGraph = {
    city: {
      id: 'demo',
      name: '演示城',
      nameEn: 'Demo City',
      center: {latitude: 31.2304, longitude: 121.4737},
      defaultGeofenceRadius: 120,
    },
    lines,
    stations,
  };
  return {demo: demoGraph};
}

// ===== H2–H6 运营数据种子（与后台展示模型一致） =====
import type {AdminActivity, AdminAirdrop, AdminUser, DailyMetric, PushTask} from './types.js';

export interface Collections {
  activities: AdminActivity[];
  airdrops: AdminAirdrop[];
  users: AdminUser[];
  metrics: DailyMetric[];
  pushes: PushTask[];
}

export function buildSeedCollections(): Collections {
  return {
    activities: [
      {id: 'act1', title: '科技园咖啡 8 折', type: 'merchant', city: '演示城', status: 'online', rewardPoints: 20, enrolled: 132, capacity: 500},
      {id: 'act2', title: '滨江艺术展', type: 'exhibition', city: '演示城', status: 'online', rewardPoints: 50, enrolled: 47, capacity: 200},
      {id: 'act3', title: '机场快闪市集', type: 'popup', city: '演示城', status: 'online', rewardPoints: 0, enrolled: 12, capacity: 100},
    ],
    airdrops: [
      {id: 'air1', name: '首发乘车空投', totalAmount: 100000, distributed: 12000, status: 'active', minPoints: 100, minStops: 10, minActiveDays: 3},
      {id: 'air2', name: '邀请裂变空投', totalAmount: 50000, distributed: 3000, status: 'active', minPoints: 50, minStops: 5, minActiveDays: 1},
    ],
    users: [
      {id: 'u_001', name: '地铁侠', totalStops: 432, totalRides: 88, risk: 'normal', wallet: 'uptick1...abc'},
      {id: 'u_002', name: '通勤王', totalStops: 388, totalRides: 76, risk: 'normal', wallet: 'uptick1...def'},
      {id: 'u_003', name: 'CryptoLin', totalStops: 311, totalRides: 60, risk: 'warn', wallet: 'uptick1...ghi'},
      {id: 'u_009', name: '异常账号', totalStops: 999, totalRides: 2, risk: 'blocked', wallet: 'uptick1...xyz'},
    ],
    metrics: [
      {date: '07-21', dau: 1200, rides: 3400, points: 42000, claims: 120},
      {date: '07-22', dau: 1320, rides: 3700, points: 46000, claims: 150},
      {date: '07-23', dau: 1410, rides: 4010, points: 50000, claims: 180},
      {date: '07-24', dau: 1380, rides: 3900, points: 49000, claims: 165},
      {date: '07-25', dau: 1550, rides: 4300, points: 54000, claims: 210},
      {date: '07-26', dau: 1620, rides: 4500, points: 56000, claims: 230},
      {date: '07-27', dau: 1700, rides: 4800, points: 60000, claims: 260},
    ],
    pushes: [
      {id: 'p1', title: '周末乘车挑战', target: '演示城', channel: 'activity', sent: 12000, status: 'sent'},
      {id: 'p2', title: '空投领取提醒', target: '标签:高积分', channel: 'airdrop', sent: 0, status: 'scheduled'},
      {id: 'p3', title: '系统维护通知', target: '全部用户', channel: 'notice', sent: 0, status: 'draft'},
    ],
  };
}

