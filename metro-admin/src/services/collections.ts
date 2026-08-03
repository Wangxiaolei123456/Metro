// 通用集合服务：对接后端 H2–H6 运营数据 CRUD。
// 后端端点：/api/{resource}（activities/airdrops/users/metrics/pushes）
// 当后端未就绪时回落到本地 mock，保证页面可用。
import api, {ApiError} from './api';
import {
  ACTIVITIES,
  AIRDROPS,
  USERS,
  METRICS,
  PUSHES,
} from '@/data/mock';

const MOCK_BY_RESOURCE: Record<string, unknown[]> = {
  activities: ACTIVITIES,
  airdrops: AIRDROPS,
  users: USERS,
  metrics: METRICS,
  pushes: PUSHES,
};

export interface CollectionItem {
  [k: string]: unknown;
}

async function fallback<T>(resource: string): Promise<T[]> {
  return (MOCK_BY_RESOURCE[resource] ?? []) as T[];
}

export async function fetchCollection<T>(resource: string): Promise<T[]> {
  try {
    return await api.get<T[]>(`/${resource}`);
  } catch (e) {
    if (e instanceof ApiError) {
      console.warn(`[collections] ${resource} 后端不可用，回落 mock:`, e.message);
      return (await fallback<T>(resource)) as T[];
    }
    throw e;
  }
}

export async function createItem<T>(resource: string, input: Record<string, unknown>): Promise<T> {
  return api.post<T>(`/${resource}`, input);
}

export async function updateItem<T>(resource: string, key: string, patch: Partial<T>): Promise<T> {
  return api.put<T>(`/${resource}/${key}`, patch);
}

export async function deleteItem(resource: string, key: string): Promise<void> {
  await api.del(`/${resource}/${key}`);
}
