// 从 MetroApp 的真实静态线网数据生成后端的 metro 集合，写入 data/db.json。
// 数据源：/Users/starrymedia/work/MetroApp/src/data/metroData.ts 的 CITIES（上海 + 香港真实线网）。
// 用法：在 metro-backend 目录下运行 `npx tsx scripts/seedMetro.ts`
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, resolve} from 'node:path';
import {build} from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const APP_METRO = resolve(__dirname, '../../../MetroApp/src/data/metroData.ts');
const APP_SRC = resolve(__dirname, '../../../MetroApp/src');
const DB_PATH = resolve(__dirname, '../data/db.json');

// 用 esbuild 把 MetroApp 的 metroData.ts 转译为单文件 CJS，并把 react-native 等运行时依赖 stub 掉
const result = await build({
  entryPoints: [APP_METRO],
  bundle: true,
  format: 'cjs',
  platform: 'node',
  write: false,
  alias: {'@': APP_SRC},
  plugins: [
    {
      name: 'stub-rn',
      setup(b) {
        b.onResolve({filter: /^(react-native|@react-native|expo|haversine)/}, () => ({
          path: 'rn-stub',
          namespace: 'stub',
        }));
        b.onLoad({filter: /.*/, namespace: 'stub'}, () => ({
          contents: 'module.exports = {};',
          loader: 'js',
        }));
      },
    },
  ],
});

const code = result.outputFiles[0].text;
const mod = {exports: {} as any};
const fn = new Function('module', 'exports', 'require', code);
fn(mod, mod.exports, () => ({}));
const CITIES: Record<string, any> = mod.exports.CITIES;

// 城市元信息（与 MetroApp SUPPORTED_CITIES 对齐）
const CITY_META: Record<string, {name: string; nameEn: string; center: {latitude: number; longitude: number}; defaultGeofenceRadius: number}> = {
  demo: {name: '上海', nameEn: 'Shanghai', center: {latitude: 31.2304, longitude: 121.4737}, defaultGeofenceRadius: 120},
  hk: {name: '香港', nameEn: 'Hong Kong', center: {latitude: 22.284, longitude: 114.1588}, defaultGeofenceRadius: 120},
};

const metro: Record<string, any> = {};
for (const [cityId, graph] of Object.entries(CITIES)) {
  const meta = CITY_META[cityId] ?? {name: graph.city?.name ?? cityId, nameEn: graph.city?.nameEn ?? cityId, center: graph.city?.center ?? {latitude: 0, longitude: 0}, defaultGeofenceRadius: 120};
  metro[cityId] = {
    city: {id: cityId, ...meta},
    lines: graph.lines,
    stations: graph.stations,
  };
}

// 合并进现有 db.json（保留 activities/airdrops/users/metrics/pushes）
let db: any = {};
try {
  db = JSON.parse(readFileSync(DB_PATH, 'utf-8'));
} catch {
  db = {};
}
db.metro = metro;
writeFileSync(DB_PATH, JSON.stringify(db, null, 2) + '\n', 'utf-8');

const summary = Object.entries(metro)
  .map(([id, g]) => `${id}: ${g.lines.length} 线 / ${g.stations.length} 站`)
  .join('，');
console.log(`✅ 已写入地铁线网到 ${DB_PATH}`);
console.log(`   城市：${summary}`);
