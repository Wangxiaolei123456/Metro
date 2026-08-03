import {fetchCollection} from './backendApi';
import {Activity, AirdropRule, RankUser, UserTask} from '@/types';
import {SAMPLE_ACTIVITIES} from '@/data/mockData';
import {SAMPLE_AIRDROPS} from '@/data/airdropSample';
import {SAMPLE_RANK_USERS} from '@/data/rankSample';
import {SAMPLE_METRICS, SAMPLE_PUSHES, MetricPoint, PushItem} from '@/data/opsSample';
import {getCityGraph} from '@/data/metroData';

// 后端模型（与 metro-backend 对齐，仅取 App 端关心的字段）
interface BackendActivity {
  id: string;
  title: string;
  type: string;
  city: string;
  status: string;
  rewardPoints: number;
  enrolled: number;
  capacity: number;
}
interface BackendAirdrop {
  id: string;
  name: string;
  totalAmount: number;
  distributed: number;
  status: string;
  minPoints: number;
  minStops: number;
  minActiveDays: number;
}
interface BackendUser {
  id: string;
  name: string;
  totalStops: number;
  totalRides: number;
  risk: string;
}

function locate(cityId: string, title: string): {latitude: number; longitude: number} {
  const g = getCityGraph(cityId);
  const s = g?.stations.find((x) => title.includes(x.name)) ?? g?.stations[0];
  return s?.location ?? g?.city.center ?? {latitude: 31.2304, longitude: 121.4737};
}

/** 拉取活动；后端不可用时回落本地种子 */
export async function fetchActivities(cityId = 'demo'): Promise<Activity[]> {
  try {
    const list = await fetchCollection<BackendActivity>('activities', {city: '演示城'});
    const online = list.filter((a) => a.status !== 'offline');
    if (online.length === 0) return SAMPLE_ACTIVITIES;
    return online.map((a) => ({
      id: a.id,
      cityId,
      type: (a.type as Activity['type']) ?? 'merchant',
      title: a.title,
      description: '',
      location: locate(cityId, a.title),
      startAt: Date.now(),
      endAt: Date.now() + 7 * 86400000,
      rewardPoints: a.rewardPoints,
      capacity: a.capacity,
      enrolled: a.enrolled,
      status: a.status === 'online' ? 'online' : 'offline',
    }));
  } catch {
    return SAMPLE_ACTIVITIES;
  }
}

/** 拉取空投规则；后端不可用时回落本地种子 */
export async function fetchAirdropRules(): Promise<AirdropRule[]> {
  try {
    const list = await fetchCollection<BackendAirdrop>('airdrops');
    const active = list.filter((a) => a.status === 'active');
    if (active.length === 0) return SAMPLE_AIRDROPS;
    const now = Date.now();
    return active.map((a) => ({
      id: a.id,
      name: a.name,
      totalAmount: a.totalAmount,
      distributed: a.distributed,
      perUserAmount: Math.max(1, Math.floor((a.totalAmount - a.distributed) / 1000)),
      startAt: now,
      endAt: now + 30 * 24 * 3600 * 1000,
      minPoints: a.minPoints,
      minStops: a.minStops,
      minActiveDays: a.minActiveDays,
    }));
  } catch {
    return SAMPLE_AIRDROPS;
  }
}

/** 拉取用户排行榜；后端不可用时回落本地种子 */
export async function fetchRankUsers(): Promise<RankUser[]> {
  try {
    const list = await fetchCollection<BackendUser>('users');
    if (list.length === 0) return SAMPLE_RANK_USERS;
    return list
      .filter((u) => u.risk !== 'blocked')
      .sort((a, b) => b.totalStops - a.totalStops)
      .map((u, i) => ({
        id: u.id,
        name: u.name,
        totalStops: u.totalStops,
        totalRides: u.totalRides,
        rank: i + 1,
      }));
  } catch {
    return SAMPLE_RANK_USERS;
  }
}

/** 任务为本地行为（乘车指标驱动），不接后端；保留原样 */
export async function fetchTasks(): Promise<UserTask[]> {
  return [];
}

/** App 启动时预热 H2–H6 运营数据（best-effort，失败静默） */
export async function refreshOps(): Promise<void> {
  await Promise.all([fetchActivities(), fetchAirdropRules(), fetchRankUsers()]).catch(() => {});
}

/** 拉取运营看板指标(H3)；后端不可用时回落本地种子 */
export async function fetchMetrics(): Promise<MetricPoint[]> {
  try {
    const list = await fetchCollection<MetricPoint>('metrics');
    return list.length ? list : SAMPLE_METRICS;
  } catch {
    return SAMPLE_METRICS;
  }
}

/** 拉取推送任务(H3)；后端不可用时回落本地种子 */
export async function fetchPushes(): Promise<PushItem[]> {
  try {
    const list = await fetchCollection<PushItem>('pushes');
    return list.length ? list : SAMPLE_PUSHES;
  } catch {
    return SAMPLE_PUSHES;
  }
}
