import {APP_CONFIG} from '@/config/app';

const BASE = APP_CONFIG.metroApiBase;

/**
 * 通用 GET：从后端 /api/<resource> 拉取集合。
 * 后端不可用时（未配置 / 离线 / 404）抛出错误，调用方负责回落本地种子。
 */
export async function fetchCollection<T>(resource: string, query?: Record<string, string>): Promise<T[]> {
  if (!BASE) throw new Error('metroApiBase 未配置');
  const qs = query ? '?' + new URLSearchParams(query).toString() : '';
  const res = await fetch(`${BASE}/api/${resource}${qs}`, {headers: {'Content-Type': 'application/json'}});
  if (!res.ok) throw new Error(`GET /api/${resource} -> ${res.status}`);
  const body = (await res.json()) as {data?: T[]} | T[];
  return Array.isArray(body) ? body : ((body.data as T[]) ?? []);
}
