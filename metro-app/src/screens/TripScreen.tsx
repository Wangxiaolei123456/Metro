import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {Trip} from '@/types';
import {DEFAULT_CITY_ID, getCityGraph} from '@/data/metroData';
import {watchLocation} from '@/services/location';
import {useTripStore} from '@/store/useTripStore';
import {useUserStore} from '@/store/useUserStore';
import {computeTripPoints} from '@/services/pointsEngine';
import {colors, spacing, typography} from '@/theme/theme';
import {Button, Card, Chip, Empty, ScreenHeader} from '@/components/common';

const graph = getCityGraph(DEFAULT_CITY_ID);
const stationName = (id: string) => graph.stations.find((s) => s.id === id)?.name ?? id;

export function TripScreen() {
  const navigation = useNavigation<any>();
  const active = useTripStore((s) => s.active);
  const history = useTripStore((s) => s.history);
  const start = useTripStore((s) => s.start);
  const onGps = useTripStore((s) => s.onGps);
  const finish = useTripStore((s) => s.finish);
  const profile = useUserStore((s) => s.profile);

  const [, setTick] = useState(0);
  const [finished, setFinished] = useState<Trip | null>(null);

  // 实时定位驱动进站识别与逐站计数
  useEffect(() => {
    if (!active) return;
    const w = watchLocation((p) => {
      onGps(p);
      setTick((t) => t + 1);
    });
    return () => w.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id]);

  const handleStart = () => {
    const uid = profile?.id ?? 'me';
    start(uid, DEFAULT_CITY_ID);
  };

  const handleFinish = async () => {
    await finish();
    setFinished(useTripStore.getState().history[0] ?? null);
  };

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
      <ScreenHeader title="乘车打卡" subtitle="进入围栏自动进站，离开自动结算" />
      <ScrollView>
        {!active ? (
          <Card>
            <Text style={{color: colors.textSub, marginBottom: spacing.md}}>
              点击下方按钮手动开始行程；进入地铁站地理围栏将自动识别进站（B1）。
            </Text>
            <Button title="🚇 开始行程" onPress={handleStart} />
            {finished && <FinishedCard trip={finished} />}
          </Card>
        ) : (
          <Card>
            <View style={styles.liveRow}>
              <Text style={{fontSize: 40, fontWeight: '800', color: colors.primary}}>
                {active.passedStations.filter((p) => p.valid).length - 1 < 0
                  ? 0
                  : active.passedStations.filter((p) => p.valid).length - 1}
              </Text>
              <Text style={{color: colors.textSub, marginTop: spacing.xs}}>已途经站数</Text>
            </View>
            <Text style={{fontSize: typography.sub, color: colors.textSub}}>
              起始站：{active.startStationId ? stationName(active.startStationId) : '定位中…'}
            </Text>
            <View style={{marginTop: spacing.md}}>
              {active.passedStations.map((p) => (
                <View key={p.stationId + p.enteredAt} style={styles.stationRow}>
                  <View style={[styles.dot, {backgroundColor: colors.success}]} />
                  <Text style={{color: colors.text}}>{stationName(p.stationId)}</Text>
                  <Chip text={p.valid ? '有效' : '异常'} color={p.valid ? colors.success : colors.danger} />
                </View>
              ))}
            </View>
            <Button title="🏁 结束并结算" variant="danger" onPress={handleFinish} />
            <Text style={{fontSize: typography.caption, color: colors.textSub, textAlign: 'center'}}>
              防作弊已开启：速度/轨迹/站间时间校验
            </Text>
          </Card>
        )}

        <Text style={{fontSize: typography.h2, fontWeight: '700', margin: spacing.lg, color: colors.text}}>
          历史行程（{history.length}）
        </Text>
        {history.length === 0 ? (
          <Empty text="还没有行程记录，去乘坐第一程吧" />
        ) : (
          history.map((t) => (
            <Card key={t.id} style={{marginHorizontal: spacing.lg}}>
              <View style={styles.histHead}>
                <Text style={{fontWeight: '700', color: colors.text}}>
                  {t.startStationId ? stationName(t.startStationId) : '—'} →{' '}
                  {t.endStationId ? stationName(t.endStationId) : '—'}
                </Text>
                <Chip
                  text={t.status === 'completed' ? '正常' : t.status === 'abnormal' ? '异常' : '进行中'}
                  color={t.status === 'completed' ? colors.success : colors.danger}
                />
              </View>
              {t.summary && (
                <Text style={{color: colors.textSub, fontSize: typography.sub, marginTop: spacing.xs}}>
                  {t.summary.stationCount} 站 · {(t.summary.distance / 1000).toFixed(1)}km ·{' '}
                  {Math.round(t.summary.durationMs / 60000)} 分
                </Text>
              )}
              {t.abnormalReasons && t.abnormalReasons.length > 0 && (
                <Text style={{color: colors.danger, fontSize: typography.caption, marginTop: spacing.xs}}>
                  ⚠ {t.abnormalReasons.join('；')}
                </Text>
              )}
            </Card>
          ))
        )}

        <Button title="📊 查看我的积分" variant="ghost" onPress={() => navigation.navigate('Points')} />
      </ScrollView>
    </View>
  );
}

function FinishedCard({trip}: {trip: Trip}) {
  const calc = trip.summary ? computeTripPoints(trip.summary) : null;
  return (
    <View style={{marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border}}>
      <Text style={{fontSize: typography.h2, fontWeight: '700', color: colors.text}}>本次行程报告</Text>
      {trip.summary && calc && (
        <View style={{marginTop: spacing.sm}}>
          <Text style={{color: colors.textSub}}>途经 {trip.summary.stationCount} 站，里程 {(trip.summary.distance / 1000).toFixed(1)} km</Text>
          <Text style={{color: colors.textSub}}>耗时 {Math.round(trip.summary.durationMs / 60000)} 分钟</Text>
          <Text style={{color: colors.primary, fontWeight: '700', marginTop: spacing.xs}}>
            获得积分：{calc.total}（基础 {calc.base} + 换乘 {calc.transferBonus} + 长途 {calc.longBonus}）
          </Text>
        </View>
      )}
      {trip.abnormalReasons && trip.abnormalReasons.length > 0 && (
        <Text style={{color: colors.danger, fontSize: typography.caption, marginTop: spacing.xs}}>
          ⚠ 异常：{trip.abnormalReasons.join('；')}（积分未计入）
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  liveRow: {alignItems: 'center'},
  stationRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs},
  dot: {width: 8, height: 8, borderRadius: 4},
  histHead: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
});
