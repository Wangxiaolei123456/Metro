import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Text, View, ActivityIndicator} from 'react-native';
import {Activity} from '@/types';
import {DEFAULT_CITY_ID, getCityGraph} from '@/data/metroData';
import {useActivityStore} from '@/store/useActivityStore';
import {fetchActivities} from '@/services/opsService';
import {getCurrentLocation} from '@/services/location';
import {distanceTo} from '@/utils/geo';
import {colors, spacing, typography} from '@/theme/theme';
import {Button, Card, Chip, ScreenHeader} from '@/components/common';

const graph = getCityGraph(DEFAULT_CITY_ID);

export function ActivitiesScreen() {
  const {activities: seedActivities, enrolledIds, checkedInIds, enroll, checkin} = useActivityStore();
  const [activities, setActivities] = useState<Activity[]>(seedActivities);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // H2 周边活动：从后端拉取，失败回落本地种子
  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchActivities(DEFAULT_CITY_ID)
      .then((list) => alive && setActivities(list))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const handleCheckin = async (act: Activity) => {
    try {
      const loc = await getCurrentLocation();
      const d = distanceTo(loc, act.location);
      if (d > graph.city.defaultGeofenceRadius) {
        setMsg(`距离活动点约 ${Math.round(d)} 米，请进入围栏后再打卡（E3）`);
        return;
      }
      await checkin(act.id);
      setMsg(`打卡成功！获得 ${act.rewardPoints ?? 0} 积分${act.rewardToken ? ` + ${act.rewardToken} 代币` : ''}`);
    } catch {
      setMsg('无法获取定位，请开启定位权限');
    }
  };

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
      <ScreenHeader title="周边活动" subtitle="E 基于站点的线下活动与任务" />
      <ScrollView>
        {msg && (
          <Card style={{backgroundColor: colors.primary + '14'}}>
            <Text style={{color: colors.primary }}>{msg}</Text>
          </Card>
        )}
        {loading && (
          <View style={{padding: spacing.lg}}>
            <ActivityIndicator color={colors.primary} />
          </View>
        )}
        {activities.map((act) => {
          const enrolled = enrolledIds.includes(act.id);
          const checked = checkedInIds.includes(act.id);
          const station = act.stationId ? graph.stations.find((s) => s.id === act.stationId)?.name : '—';
          return (
            <Card key={act.id}>
              <View style={styles.head}>
                <Text style={{fontSize: typography.h2, fontWeight: '700', color: colors.text}}>{act.title}</Text>
                <Chip text={act.type} color={colors.primary} />
              </View>
              <Text style={{color: colors.textSub, fontSize: typography.sub, marginVertical: spacing.xs}}>
                📍 {station} · {new Date(act.startAt).toLocaleDateString()} ~ {new Date(act.endAt).toLocaleDateString()}
              </Text>
              <Text style={{color: colors.text, fontSize: typography.body}}>{act.description}</Text>
              {act.merchantName && (
                <Text style={{color: colors.textSub, fontSize: typography.sub, marginTop: spacing.xs}}>
                  商家：{act.merchantName}
                  {act.couponCode ? ` · 优惠码 ${act.couponCode}（E5）` : ''}
                </Text>
              )}
              <Text style={{color: colors.success, fontSize: typography.sub, marginTop: spacing.xs}}>
                奖励：{act.rewardPoints ?? 0} 积分{act.rewardToken ? ` + ${act.rewardToken} 代币` : ''}
                {act.capacity ? ` · 名额 ${act.enrolled ?? 0}/${act.capacity}` : ''}
              </Text>

              <View style={styles.btnRow}>
                <Button
                  title={enrolled ? '已报名' : '报名（E6）'}
                  variant="ghost"
                  disabled={enrolled}
                  onPress={() => enroll(act.id)}
                />
                <Button
                  title={checked ? '已打卡' : '到店打卡（E3）'}
                  disabled={checked}
                  onPress={() => handleCheckin(act)}
                />
              </View>
            </Card>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  head: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  btnRow: {flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
});
