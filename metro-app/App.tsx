import React, {useEffect, useState} from 'react';
import {ActivityIndicator, StatusBar, View} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {RootNavigator} from '@/navigation/RootNavigator';
import {useUserStore} from '@/store/useUserStore';
import {usePointsStore} from '@/store/usePointsStore';
import {useTripStore} from '@/store/useTripStore';
import {useWalletStore} from '@/store/useWalletStore';
import {useSettingsStore} from '@/store/useSettingsStore';
import {refreshCityGraph} from '@/data/metroData';
import {refreshOps} from '@/services/opsService';
import {colors} from '@/theme/theme';

export default function App() {
  const [ready, setReady] = useState(false);
  const initUser = useUserStore((s) => s.init);
  const initPoints = usePointsStore((s) => s.load);
  const initTrip = useTripStore((s) => s.init);
  const initWallet = useWalletStore((s) => s.init);
  const initSettings = useSettingsStore((s) => s.init);

  useEffect(() => {
    (async () => {
      await Promise.all([initUser(), initPoints(), initTrip(), initWallet(), initSettings()]);
      setReady(true);
    })();
    // 后台拉取最新地铁数据（线路/站点/围栏），失败则保留本地种子，不阻塞首屏
    refreshCityGraph();
    // 后台预热 H2–H6 运营数据（活动/空投/排行榜），失败静默
    refreshOps();
  }, []);

  if (!ready) {
    return (
      <View style={{flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background}}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <RootNavigator />
    </NavigationContainer>
  );
}
