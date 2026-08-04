import {
  AdminActivity,
  AdminAirdrop,
  AdminLine,
  AdminStation,
  AdminUser,
  DailyMetric,
  PushTask,
  AdminProduct,
} from '@/types';

export const LINES: AdminLine[] = [
  {id: 'l1', name: '1 号线', color: '#E53935', stationCount: 8, status: 'online'},
  {id: 'l2', name: '2 号线', color: '#1E88E5', stationCount: 8, status: 'online'},
  {id: 'l3', name: '3 号线', color: '#43A047', stationCount: 7, status: 'online'},
];

export const STATIONS: AdminStation[] = [
  {id: 'T1', name: '中央枢纽', lineNames: ['1 号线', '2 号线'], geofenceRadius: 120, isTransfer: true, latitude: 31.2304, longitude: 121.4737, firstTrain: {up: '05:30', down: '05:35'}, lastTrain: {up: '22:30', down: '22:50'}, exits: [{id: '1', name: '1号口-南京东路'}, {id: '2', name: '2号口-河南中路'}]},
  {id: 'T2', name: '滨江枢纽', lineNames: ['1 号线', '3 号线'], geofenceRadius: 120, isTransfer: true, latitude: 31.245, longitude: 121.472, firstTrain: {up: '05:40', down: '05:45'}, lastTrain: {up: '22:40', down: '23:00'}, exits: [{id: 'A', name: 'A口-滨江观光走廊'}]},
  {id: 'l1s1', name: '西站', lineNames: ['1 号线'], geofenceRadius: 110, isTransfer: false, latitude: 31.2, longitude: 121.45, firstTrain: {up: '05:30'}, lastTrain: {up: '23:00'}, exits: [{id: '1', name: '1号口-西广场'}]},
  {id: 'l2s1', name: '北苑', lineNames: ['2 号线'], geofenceRadius: 110, isTransfer: false, latitude: 31.31, longitude: 121.4737, exits: []},
  {id: 'l3s1', name: '机场', lineNames: ['3 号线'], geofenceRadius: 130, isTransfer: false, latitude: 31.195, longitude: 121.472, lastTrain: {up: '22:00', down: '22:30'}, exits: [{id: '1', name: '1号口-航站楼'}]},
];

export const ACTIVITIES: AdminActivity[] = [
  {id: 'act1', title: '科技园咖啡 8 折', type: 'merchant', city: '演示城', status: 'online', rewardPoints: 20, enrolled: 132, capacity: 500},
  {id: 'act2', title: '滨江艺术展', type: 'exhibition', city: '演示城', status: 'online', rewardPoints: 50, enrolled: 47, capacity: 200},
  {id: 'act3', title: '机场快闪市集', type: 'popup', city: '演示城', status: 'online', rewardPoints: 0, enrolled: 12, capacity: 100},
];

export const AIRDROPS: AdminAirdrop[] = [
  {id: 'air1', name: '首发乘车空投', totalAmount: 100000, distributed: 12000, status: 'active'},
  {id: 'air2', name: '邀请裂变空投', totalAmount: 50000, distributed: 3000, status: 'active'},
];

export const USERS: AdminUser[] = [
  {id: 'u_001', name: '地铁侠', totalStops: 432, totalRides: 88, risk: 'normal', wallet: 'uptick1...abc'},
  {id: 'u_002', name: '通勤王', totalStops: 388, totalRides: 76, risk: 'normal', wallet: 'uptick1...def'},
  {id: 'u_003', name: 'CryptoLin', totalStops: 311, totalRides: 60, risk: 'warn', wallet: 'uptick1...ghi'},
  {id: 'u_009', name: '异常账号', totalStops: 999, totalRides: 2, risk: 'blocked', wallet: 'uptick1...xyz'},
];

export const METRICS: DailyMetric[] = [
  {date: '07-21', dau: 1200, rides: 3400, points: 42000, claims: 120},
  {date: '07-22', dau: 1320, rides: 3700, points: 46000, claims: 150},
  {date: '07-23', dau: 1410, rides: 4010, points: 50000, claims: 180},
  {date: '07-24', dau: 1380, rides: 3900, points: 49000, claims: 165},
  {date: '07-25', dau: 1550, rides: 4300, points: 54000, claims: 210},
  {date: '07-26', dau: 1620, rides: 4500, points: 56000, claims: 230},
  {date: '07-27', dau: 1700, rides: 4800, points: 60000, claims: 260},
];

export const PUSHES: PushTask[] = [
  {id: 'p1', title: '周末乘车挑战', target: '演示城', channel: 'activity', sent: 12000, status: 'sent'},
  {id: 'p2', title: '空投领取提醒', target: '标签:高积分', channel: 'airdrop', sent: 0, status: 'scheduled'},
  {id: 'p3', title: '系统维护通知', target: '全部用户', channel: 'notice', sent: 0, status: 'draft'},
];

export const PRODUCTS: AdminProduct[] = [
  {id: 'p_metro_card', title: '地铁纪念卡', titleEn: 'Metro Souvenir Card', description: '限量版城市地铁纪念卡，线下门店核销。', imageUrl: 'https://cdn.grandmetroclub.com/mall/metro-card.png', pricePoints: 1200, priceUsd: 16.99, payMethods: ['points', 'usd'], cityId: null, stock: 500, status: 'online'},
  {id: 'p_coffee_hk', title: '联名咖啡券', titleEn: 'Coffee Voucher', description: '香港地区指定门店兑换中杯咖啡一杯。', imageUrl: 'https://cdn.grandmetroclub.com/mall/coffee.png', pricePoints: 500, priceUsd: 6.99, payMethods: ['points', 'usd'], cityId: 'hk', stock: 1000, status: 'online'},
  {id: 'p_ride_pass', title: '一日乘车通', titleEn: 'One-day Ride Pass', description: '全城市地铁不限次乘坐一日券。', imageUrl: 'https://cdn.grandmetroclub.com/mall/ride-pass.png', pricePoints: 800, priceUsd: 9.99, payMethods: ['points', 'usd'], cityId: null, stock: 0, status: 'online'},
];
