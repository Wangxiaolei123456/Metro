// 后台管理领域模型（与移动端共享概念，独立维护以便解耦部署）
export interface AdminLine {
  id: string;
  name: string;
  color: string;
  stationCount: number;
  status: 'online' | 'offline';
}

export interface AdminStation {
  id: string;
  name: string;
  lineNames: string[];
  geofenceRadius: number;
  isTransfer: boolean;
  latitude: number;
  longitude: number;
  firstTrain?: {up?: string; down?: string};
  lastTrain?: {up?: string; down?: string};
  exits?: {id: string; name: string}[];
}

export interface AdminActivity {
  id: string;
  title: string;
  type: string;
  city: string;
  status: 'online' | 'offline';
  rewardPoints: number;
  enrolled: number;
  capacity: number;
}

export interface AdminAirdrop {
  id: string;
  name: string;
  totalAmount: number;
  distributed: number;
  status: 'pending' | 'active' | 'finished';
  // 领取门槛（与后端对齐）
  minPoints?: number;
  minStops?: number;
  minActiveDays?: number;
}

export interface AdminUser {
  id: string;
  name: string;
  totalStops: number;
  totalRides: number;
  risk: 'normal' | 'warn' | 'blocked';
  wallet?: string;
}

export interface DailyMetric {
  date: string;
  dau: number;
  rides: number;
  points: number;
  claims: number;
}

export interface PushTask {
  id: string;
  title: string;
  target: string; // 城市或用户标签
  channel: 'activity' | 'airdrop' | 'notice';
  sent: number;
  status: 'draft' | 'scheduled' | 'sent';
}

// ===== 商城商品（metro-admin 配置，MetroApp 消费） =====
export type PayMethod = 'points' | 'usd';

export interface AdminProduct {
  id: string;
  title: string;
  titleEn?: string;
  description?: string;
  imageUrl?: string;
  /** 积分价 */
  pricePoints: number;
  /** 美元价（预留 USD 支付，后期接 UptickPay） */
  priceUsd: number;
  /** 支持的支付方式 */
  payMethods: PayMethod[];
  /** 关联城市，空字符串表示全城市通用 */
  cityId?: string | null;
  /** 库存，0 表示不限 */
  stock: number;
  status: 'online' | 'offline';
}
