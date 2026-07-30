# setup-native.ps1 — Windows 一键原生化（PowerShell）
# 用法（在 metro-app\ 目录内执行）：
#   .\setup-native.ps1
# 会在 metro-app 的【同级目录】生成 MetroChain\ 原生工程并入代码。iOS 需 macOS，此处仅初始化 + 安装依赖（用于 Android）。

$ErrorActionPreference = "Stop"
$HERE = Split-Path -Parent $MyInvocation.MyCommand.Path
$PARENT = Split-Path -Parent $HERE
$APP_NAME = "MetroChain"
$RN_VERSION = "0.74.5"
$TARGET = Join-Path $PARENT $APP_NAME

if (Test-Path $TARGET) {
  Write-Host "⚠️  $TARGET 已存在，请先删除或改名，避免覆盖。" -ForegroundColor Yellow
  exit 1
}

Write-Host "== 1/4 生成原生 RN CLI 工程 $APP_NAME (React Native $RN_VERSION) =="
Set-Location $PARENT
npx --yes @react-native-community/cli init $APP_NAME --version $RN_VERSION --skip-install

Write-Host "== 2/4 并入源码与工程配置 =="
Set-Location $TARGET
Copy-Item "$HERE\package.json" .
Copy-Item "$HERE\app.json" .
Copy-Item "$HERE\babel.config.js" .
Copy-Item "$HERE\metro.config.js" .
Copy-Item "$HERE\tsconfig.json" .
Copy-Item "$HERE\index.js" .
Copy-Item "$HERE\App.tsx" .
Remove-Item -Recurse -Force src
Copy-Item -Recurse "$HERE\src" .

Write-Host "== 3/4 安装 JS 依赖 =="
npm install --legacy-peer-deps

Write-Host ""
Write-Host "✅ 完成！接下来运行：" -ForegroundColor Green
Write-Host "   cd $APP_NAME"
Write-Host "   npm run android        # 需要 Android SDK / 模拟器或真机"
Write-Host ""
Write-Host "⚠️ 原生侧还需补：Google Maps Key 与定位权限（见 README）。无 Key/设备时可在 src/services/location.ts 把 LOCATION_MOCK=true 启用模拟轨迹。"
