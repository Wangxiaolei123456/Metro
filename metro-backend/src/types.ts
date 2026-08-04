// 领域模型：与移动端 MetroGraph（MetroApp/src/types/index.ts）对齐。
// 后端以 Line / Station 两个实体持久化，City 作为聚合根。

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface City {
  id: string;
  name: string;
  nameEn: string;
  center: GeoPoint;
  defaultGeofenceRadius: number;
}

export interface Station {
  id: string;
  cityId: string;
  name: string;
  nameEn: string;
  location: GeoPoint;
  lineIds: string[];
  isTransfer: boolean;
  geofenceRadius?: number;
  /** 首末班车时间（HH:mm），按上下行拆分 */
  firstTrain?: {up?: string; down?: string};
  lastTrain?: {up?: string; down?: string};
  /** 出入口列表 */
  exits?: {id: string; name: string; location?: GeoPoint}[];
}

export interface MetroLine {
  id: string;
  cityId: string;
  name: string;
  nameEn: string;
  color: string; // 16 进制色值，如 #e3342f
  stationIds: string[]; // 按线路顺序排列
  segmentDistances: number[]; // 相邻站间距（米），长度 = stationIds.length - 1
}

export interface MetroGraph {
  city: City;
  lines: MetroLine[];
  stations: Station[];
}

// ===== 传输 DTO（API 对外形态，admin / app 共用） =====
export interface LineDTO {
  id: string;
  cityId: string;
  name: string;
  nameEn: string;
  color: string;
  stationIds: string[];
  segmentDistances: number[];
}

export interface StationDTO {
  id: string;
  cityId: string;
  name: string;
  nameEn: string;
  latitude: number;
  longitude: number;
  geofenceRadius?: number;
  lineIds: string[];
  isTransfer: boolean;
  firstTrain?: {up?: string; down?: string};
  lastTrain?: {up?: string; down?: string};
  exits?: {id: string; name: string; location?: GeoPoint}[];
}

// ===== 商城商品 DTO（metro-admin 配置 / MetroApp 消费） =====
export type PayMethod = 'points' | 'usd';

export interface Product {
  id: string;
  title: string;
  titleEn?: string;
  description?: string;
  imageUrl?: string;
  /** 积分价 */
  pricePoints: number;
  /** 美元价（预留 USD 支付，后期接 UptickPay） */
  priceUsd: number;
  /** 支持的支付方式，如 ["points"] / ["points","usd"] */
  payMethods: PayMethod[];
  /** 关联城市，空表示全城市通用 */
  cityId?: string | null;
  /** 库存，0 表示不限 */
  stock: number;
  status: 'online' | 'offline';
}

export type OrderStatus = 'created' | 'paid' | 'cancelled' | 'done';

export interface Order {
  id: string;
  userId: string;
  cityId?: string | null;
  merchantId?: string | null;
  productId?: string | null;
  quantity: number;
  payMethod: PayMethod;
  /** 积分支付金额（payMethod=points 时有效） */
  totalPoint: number;
  /** 美元支付金额（payMethod=usd 时有效，两位小数） */
  totalUsd: number;
  status: OrderStatus;
  /** Uptick 支付单号（usd 支付） */
  upOrderNo?: string | null;
  /** Uptick 收银台跳转地址（usd 支付，下单后回填） */
  upCheckoutUrl?: string | null;
  /** 实际支付完成时间 */
  paidAt?: string | null;
  createdAt: string;
}

export interface CityDTO {
  id: string;
  name: string;
  nameEn: string;
  center: GeoPoint;
  defaultGeofenceRadius: number;
  lineCount: number;
  stationCount: number;
}

// ===== 活动 / 任务（H2） =====
export interface AdminActivity {
  id: string;
  title: string;
  type: string; // merchant / exhibition / popup / daily / newcomer ...
  city: string;
  status: 'online' | 'offline';
  rewardPoints: number;
  enrolled: number;
  capacity: number;
}

// ===== 空投（H3） =====
export interface AdminAirdrop {
  id: string;
  name: string;
  totalAmount: number;
  distributed: number;
  status: 'pending' | 'active' | 'finished';
  // 领取门槛（与 App 端 airdropService 对齐）
  minPoints?: number;
  minStops?: number;
  minActiveDays?: number;
}

// ===== 用户与风控（H4） =====
export interface AdminUser {
  id: string;
  name: string;
  totalStops: number;
  totalRides: number;
  risk: 'normal' | 'warn' | 'blocked';
  wallet?: string;
}

// ===== 数据看板（H5） =====
export interface DailyMetric {
  date: string;
  dau: number;
  rides: number;
  points: number;
  claims: number;
}

// ===== 内容推送（H6） =====
export interface PushTask {
  id: string;
  title: string;
  target: string; // 城市或用户标签
  channel: 'activity' | 'airdrop' | 'notice';
  sent: number;
  status: 'draft' | 'scheduled' | 'sent';
}
