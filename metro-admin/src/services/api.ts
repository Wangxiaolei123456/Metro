// 轻量 REST client：统一管理 baseURL、错误处理、JSON 序列化。
// baseURL 通过 Vite 环境变量 VITE_API_BASE 配置，未配置时默认走同源 /api（开发期可配 vite 代理）。
// 当后端未就绪或请求失败时，调用方（如 metroService）可选择回落到本地 mock，保证页面可运行。

const BASE_URL: string =
  (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') || '/api';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    headers: {'Content-Type': 'application/json', ...(init?.headers || {})},
    ...init,
  });
  if (!res.ok) {
    let detail = '';
    try {
      detail = (await res.json())?.message ?? '';
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, `请求失败 (${res.status}): ${detail || res.statusText}`);
  }
  // 204 No Content
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  baseUrl: BASE_URL,
  get: <T>(path: string) => request<T>(path, {method: 'GET'}),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, {method: 'POST', body: JSON.stringify(body)}),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, {method: 'PUT', body: JSON.stringify(body)}),
  del: <T>(path: string) => request<T>(path, {method: 'DELETE'}),
};

export default api;
