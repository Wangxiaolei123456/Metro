// 地铁数据服务：从真实后端读取/维护线路与站点。
// 后端契约对齐移动端 MetroGraph（见 MetroApp/src/types/index.ts）：
//   GET    /api/metro/lines        -> LineDTO[]
//   POST   /api/metro/lines        -> LineDTO
//   PUT    /api/metro/lines/:id    -> LineDTO
//   DELETE /api/metro/lines/:id    -> 204
//   GET    /api/metro/stations     -> StationDTO[]
//   POST   /api/metro/stations     -> StationDTO
//   PUT    /api/metro/stations/:id -> StationDTO
//   DELETE /api/metro/stations/:id -> 204
//
// 当 VITE_API_BASE 未配置或请求失败（后端未就绪）时，回落到本地 mock，
// 保证后台页面在开发期始终可用；一旦后端上线，设置 VITE_API_BASE 即可无缝切换。

import api, {ApiError} from './api';
import {LINES as MOCK_LINES, STATIONS as MOCK_STATIONS} from '@/data/mock';
import type {AdminLine, AdminStation} from '@/types';

// ===== 后端 DTO（与移动端 MetroLine / Station 对齐） =====
export interface LineDTO {
  id: string;
  cityId: string;
  name: string;
  nameEn: string;
  color: string;
  stationIds: string[];
  segmentDistances: number[];
  status?: 'online' | 'offline';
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
  exits?: {id: string; name: string}[];
}

// ===== 后台展示模型 <-> DTO 转换 =====
function toAdminLine(d: LineDTO): AdminLine {
  return {
    id: d.id,
    name: d.name,
    color: d.color,
    stationCount: d.stationIds.length,
    status: 'online', // 后端若无状态字段，默认 online
  };
}

function toAdminStation(d: StationDTO): AdminStation {
  return {
    id: d.id,
    name: d.name,
    lineNames: d.lineIds, // 后台用 lineIds 作为归属线路标识
    geofenceRadius: d.geofenceRadius ?? 120,
    isTransfer: d.isTransfer,
    latitude: d.latitude,
    longitude: d.longitude,
    firstTrain: d.firstTrain,
    lastTrain: d.lastTrain,
    exits: d.exits,
  };
}

// ===== 读取（带 mock 兜底，可按城市过滤） =====
export async function fetchLines(cityId?: string): Promise<AdminLine[]> {
  try {
    const url = cityId ? `/metro/lines?cityId=${encodeURIComponent(cityId)}` : '/metro/lines';
    const dtos = await api.get<LineDTO[]>(url);
    return dtos.map(toAdminLine);
  } catch (e) {
    if (e instanceof ApiError) {
      console.warn('[metroService] 后端不可用，回落本地 mock:', e.message);
      return [...MOCK_LINES];
    }
    throw e;
  }
}

export async function fetchStations(cityId?: string): Promise<AdminStation[]> {
  try {
    const url = cityId ? `/metro/stations?cityId=${encodeURIComponent(cityId)}` : '/metro/stations';
    const dtos = await api.get<StationDTO[]>(url);
    return dtos.map(toAdminStation);
  } catch (e) {
    if (e instanceof ApiError) {
      console.warn('[metroService] 后端不可用，回落本地 mock:', e.message);
      return [...MOCK_STATIONS];
    }
    throw e;
  }
}

// ===== 写入（直接打后端；后端未就绪时抛错，由页面提示） =====
export async function createStation(input: Omit<StationDTO, 'id'>): Promise<AdminStation> {
  const d = await api.post<StationDTO>('/metro/stations', input);
  return toAdminStation(d);
}

export async function updateStation(id: string, patch: Partial<StationDTO>): Promise<AdminStation> {
  const d = await api.put<StationDTO>(`/metro/stations/${id}`, patch);
  return toAdminStation(d);
}

export async function deleteStation(id: string): Promise<void> {
  await api.del(`/metro/stations/${id}`);
}

export async function createLine(
  input: Partial<Omit<LineDTO, 'id'>> & {cityId: string; name: string; color: string},
): Promise<AdminLine> {
  const d = await api.post<LineDTO>('/metro/lines', input);
  return toAdminLine(d);
}

export async function updateLine(id: string, patch: Partial<LineDTO>): Promise<AdminLine> {
  const d = await api.put<LineDTO>(`/metro/lines/${id}`, patch);
  return toAdminLine(d);
}

export async function deleteLine(id: string): Promise<void> {
  await api.del(`/metro/lines/${id}`);
}
