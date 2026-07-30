#!/usr/bin/env bash
#
# setup-native.sh — 一键把本工程变为可运行的原生 RN CLI 工程
# 用法（在 metro-app/ 目录内执行）：
#   ./setup-native.sh
# 脚本会在 metro-app 的【同级目录】生成 MetroChain/ 原生工程，并把本工程代码并入。
# 支持 macOS / Linux / WSL / Git Bash。Windows 用户请用 setup-native.ps1。
#
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
PARENT="$(dirname "$HERE")"
APP_NAME="MetroChain"
RN_VERSION="0.74.5"
TARGET="$PARENT/$APP_NAME"

if [ -d "$TARGET" ]; then
  echo "⚠️  $TARGET 已存在，请先删除或改名，避免覆盖。"
  exit 1
fi

echo "== 1/4 生成原生 RN CLI 工程 $APP_NAME (React Native $RN_VERSION) =="
cd "$PARENT"
npx --yes @react-native-community/cli init "$APP_NAME" --version "$RN_VERSION" --skip-install

echo "== 2/4 并入源码与工程配置 =="
cd "$TARGET"
cp "$HERE/package.json" .
cp "$HERE/app.json" .
cp "$HERE/babel.config.js" .
cp "$HERE/metro.config.js" .
cp "$HERE/tsconfig.json" .
cp "$HERE/index.js" .
cp "$HERE/App.tsx" .
rm -rf src
cp -R "$HERE/src" .

echo "== 3/4 安装 JS 依赖 =="
npm install --legacy-peer-deps

echo "== 4/4 iOS pods（仅 macOS） =="
if [ "$(uname)" = "Darwin" ]; then
  npx pod-install
fi

echo ""
echo "✅ 完成！接下来运行："
echo "   cd $APP_NAME"
echo "   npm run android        # Android（需 Android SDK / 模拟器或真机）"
[ "$(uname)" = "Darwin" ] && echo "   npm run ios            # iOS（需 Xcode）"
echo ""
echo "⚠️ 原生侧还需补两处（README 有详述）："
echo "   1) Google Maps Key：android/app/src/main/AndroidManifest.xml 加 geo.API_KEY；iOS 在 AppDelegate/Info.plist 配 GMSApiKey"
echo "   2) 定位权限：Android 加 ACCESS_FINE_LOCATION；iOS 在 Info.plist 加 NSLocationWhenInUseUsageDescription"
echo "   ⚠️ 无 Key/设备时可在 src/services/location.ts 把 LOCATION_MOCK=true 启用模拟轨迹演示"
