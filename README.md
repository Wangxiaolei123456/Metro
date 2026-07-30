# MetroChain · 地铁乘车积分 Web3 应用

一个基于 **纯 React Native CLI** 的移动端 App + **React + Vite** 运营后台，覆盖地铁导航、乘车打卡、链上积分、Uptick Origin 钱包、周边活动、空投裂变与用户运营等完整业务（需求 A–H）。

> 说明：本仓库是**可运行、核心逻辑真实落地**的工程骨架。地图/钱包/活动/用户的“数据来源”默认使用本地 Mock，但**最关键的算法与链上逻辑均已真实实现**（地铁换乘寻路、地理围栏判定、防作弊校验、积分引擎、Uptick 钱包创建/导入/签名）。把 Mock 数据层替换为真实后端 API / Uptick RPC 即可上线。

---

## 目录结构

```
.
├── metro-app/          # React Native CLI 移动端（A–G 全部模块）
│   └── src/
│       ├── config/     # 全局配置（积分规则 / Uptick 链上接入参数）
│       ├── types/      # 全部领域模型 TS 类型
│       ├── data/       # 可配置多城市的地铁数据 + 活动/任务/空投 Mock
│       ├── services/   # 核心服务：寻路 / 围栏 / 行程 / 积分 / 钱包 / 空投
│       ├── store/      # zustand 状态管理（用户/行程/积分/钱包/活动/任务/设置）
│       ├── navigation/ # 底部 Tab + 栈导航
│       ├── screens/    # 各功能页面（按 A–H 分组）
│       ├── components/ # 通用 UI 组件
│       └── utils/      # 地理计算（距离/围栏/速度）
└── metro-admin/        # React + Vite 运营后台（H1–H6）
    └── src/
        ├── pages/      # 看板 / 地铁数据 / 活动 / 空投 / 用户风控 / 推送
        ├── components/ # 侧边栏 / 卡片 / 柱状图 / 徽标
        └── data/       # 后台 Mock 数据
```

---

## 需求覆盖矩阵（A–H）

| 模块 | 关键能力 | 实现状态 |
|------|----------|----------|
| **A 地图导航** | Google Maps 底图、站点/线路/换乘数据、路线规划、实时定位、到站提醒、离线降级 | 寻路/围栏/定位**真实**；底图接 `react-native-maps` |
| **B 乘车打卡** | 围栏进站识别、逐站计数、出站结算、防作弊、历史行程 | 进站/计数/结算/防作弊**真实算法** |
| **C 积分体系** | 按站积分、余额/累计、明细流水、映射 Token/NFT、有效期锁定、等级勋章 | 计算引擎**真实**；链上映射预留接口 |
| **D Web3 钱包** | 创建/导入 Uptick 钱包、地址绑定、资产查看、链上签名、测试/主网切换、私钥加密 | 创建/导入/签名**真实**（Cosmjs）；资产查询走 Mock/可切真实 RPC |
| **E 周边活动** | 站点周边活动、详情、到店打卡、任务体系、商家联动、报名 | 打卡围栏校验**真实**；数据 Mock |
| **F 空投裂变** | 资格配置、领取、邀请码、新用户奖励、排行榜、公示 | 资格计算/领取签名**真实**；数据 Mock |
| **G 账户设置** | 注册登录(含游客)、钱包绑定、通知/隐私设置、帮助 | 本地账户**真实** |
| **H 运营后台** | 地铁数据、活动配置、空投管理、用户风控、数据看板、内容推送 | 页面与交互**真实**（数据 Mock） |

---

## 快速开始

### 移动端（metro-app）

本工程交付的是 **JS/TS 源码 + RN CLI 配置**（纯原生 RN，非 Expo）。`ios/`、`android/` 原生宿主工程由官方脚手架生成后并入，已提供一键脚本：

```bash
cd metro-app
./setup-native.sh        # macOS / Linux / WSL / Git Bash
# 或 Windows： .\setup-native.ps1
```

脚本会：① 生成 `MetroChain/` 原生工程（RN 0.74.5）② 并入本工程源码与配置 ③ `npm install --legacy-peer-deps` ④ macOS 下 `pod-install`。随后：

```bash
cd MetroChain
npm run android / npm run ios
npm run typecheck                   # tsc --noEmit，已通过
```

**必须的原生配置**
1. **Google Maps Key**：在 `android/app/src/main/AndroidManifest.xml` 添加
   `<meta-data android:name="com.google.android.geo.API_KEY" android:value="YOUR_KEY"/>`；
   iOS 在 `AppDelegate` / `Info.plist` 配置 `GMSApiKey`。
2. **定位权限**：Android 需 `ACCESS_FINE_LOCATION`；iOS 需 `NSLocationWhenInUseUsageDescription`（在 `Info.plist`）。
3. **依赖**：`react-native-maps`、`react-native-geolocation-service`、`react-native-encrypted-storage`、`@react-native-async-storage/async-storage` 已写入 `package.json`，按 RN 官方文档完成原生链接。

> 无设备/Key 时，可在 `src/services/location.ts` 将 `LOCATION_MOCK = true` 启用模拟轨迹演示进站与逐站计数。

### 运营后台（metro-admin）

```bash
cd metro-admin
npm install --legacy-peer-deps
npm run dev        # http://localhost:5173
npm run build      # 已验证可构建
```

---

## 核心算法都在哪

- **地铁换乘寻路**：`src/services/metroRouting.ts`（基于 Dijkstra，状态 = 站点+线路，换乘加惩罚权重，输出换乘段/站数/里程/耗时）
- **地理围栏判定**：`src/services/geofence.ts` + `src/utils/geo.ts`（haversine 距离 + 半径判定，驱动进站/到站提醒）
- **行程结算与防作弊**：`src/services/tripEngine.ts`（基于轨迹连续性、单点速度、站间时间差识别异常）
- **积分引擎**：`src/services/pointsEngine.ts`（基础/换乘/长途加成、活动周期锁定释放）
- **Uptick 钱包**：`src/services/walletService.ts`（bip39 助记词 → Cosmos 地址、Keychain/Keystore 加密存储、signDirect 链上签名）

---

## 接入真实后端 / 链上

- **Uptick Origin**：在 `src/config/app.ts` 的 `UPTICK_CONFIG` 填入官方 RPC / Chain ID / REST；`walletService` 中 `WALLET_MOCK=false` 即走真实查询与广播。
- **业务数据**：`src/data/*` 与 `src/services/*` 的 Mock 函数即替换点，统一改为 `fetch` 后端 API 即可。建议后端提供：地铁数据 CRUD（H1）、活动/任务（H2）、空投池（H3）、用户/风控（H4）、看板指标（H5）、推送（H6）。
- **多城市**：在 `src/data/metroData.ts` 的 `CITIES` 追加城市线路/站点数据即可，App 自动支持。

---

## 技术栈

- 移动端：React Native 0.74（CLI）+ TypeScript + React Navigation v6 + zustand
- 链上：@cosmjs/proto-signing + @cosmjs/stargate + bip39（Uptick 为 Cosmos SDK 链，地址前缀 `uptick`）
- 后台：React 18 + Vite + TypeScript + React Router
