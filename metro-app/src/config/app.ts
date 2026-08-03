import {ChainEnv} from '@/types';

// ===== 应用级配置（集中管理，便于后台下发/替换） =====

export const APP_CONFIG = {
  /**
   * 地铁数据后端地址（替代内置 metroData.ts 静态文件）。
   * 管理员在 metro-admin 维护的线路/站点经此后端下发给 App。
   * 留空（''）时 refreshCityGraph 会请求失败并回退到本地种子。
   * 开发期模拟器可填 'http://10.0.2.2:3000/api'（Android）或 'http://localhost:3000/api'（iOS）。
   */
  metroApiBase: (process.env.METRO_API_BASE as string) || '',

  /** C1 基础积分：每站固定积分 */
  pointsPerStop: 10,
  /** 换乘加成（每次换乘额外积分） */
  transferBonus: 15,
  /** 长途加成门槛（站数）与每站额外积分 */
  longDistanceThreshold: 12,
  longDistancePerStopBonus: 2,

  /** 防作弊阈值（B4） */
  antiCheat: {
    /** 单点瞬时速度上限（米/秒），地铁约 < 33 m/s */
    maxPlausibleSpeed: 40,
    /** 两站最小合理时间间隔（毫秒），过短视为瞬移 */
    minStationIntervalMs: 20_000,
    /** 轨迹最大断点间隔（毫秒），超过视为定位丢失/异常 */
    maxTrackGapMs: 120_000,
  },

  /** 默认链上环境 */
  chainEnv: 'testnet' as ChainEnv,
};

// ===== Uptick Origin 链上接入配置 =====
// 真实接入时替换为官方 RPC / Chain ID；此处为占位。
export const UPTICK_CONFIG: Record<ChainEnv, {
  chainId: string;
  rpc: string;
  rest: string;
  denom: string;
  coinSymbol: string;
  explorer: string;
}> = {
  testnet: {
    chainId: 'uptick_7776-1',
    rpc: 'https://rpc.uptick.testnet.example',
    rest: 'https://rest.uptick.testnet.example',
    denom: 'aupt',
    coinSymbol: 'UPT',
    explorer: 'https://explorer.uptick.testnet.example',
  },
  mainnet: {
    chainId: 'uptick_1184-1',
    rpc: 'https://rpc.uptick.example',
    rest: 'https://rest.uptick.example',
    denom: 'upt',
    coinSymbol: 'UPT',
    explorer: 'https://explorer.uptick.example',
  },
};
