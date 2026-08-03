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
