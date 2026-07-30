import React from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {SAMPLE_RANK_POINTS, SAMPLE_RANK_STOPS} from '@/data/mockData';
import {useUserStore} from '@/store/useUserStore';
import {usePointsStore, selectPointsStats} from '@/store/usePointsStore';
import {colors, spacing, typography} from '@/theme/theme';
import {Card, Chip, ScreenHeader} from '@/components/common';

export function RankScreen() {
  const profile = useUserStore((s) => s.profile);
  const stats = usePointsStore(selectPointsStats);

  const stops = [
    ...SAMPLE_RANK_STOPS,
    ...(profile ? [{userId: profile.id, name: profile.name, value: profile.totalStops}] : []),
  ]
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

  const points = [
    ...SAMPLE_RANK_POINTS,
    ...(profile ? [{userId: profile.id, name: profile.name, value: stats.balance}] : []),
  ]
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
      <ScreenHeader title="排行榜" subtitle="F5 乘车站数 / 积分竞争" />
      <ScrollView>
        <Text style={{fontSize: typography.h2, fontWeight: '700', margin: spacing.lg, color: colors.text}}>
          🚇 乘车站数榜
        </Text>
        <Card>
          {stops.map((r, i) => (
            <RankRow key={r.userId} rank={i + 1} name={r.name} value={`${r.value} 站`} me={r.userId === profile?.id} />
          ))}
        </Card>
        <Text style={{fontSize: typography.h2, fontWeight: '700', margin: spacing.lg, color: colors.text}}>
          🏅 积分榜
        </Text>
        <Card>
          {points.map((r, i) => (
            <RankRow key={r.userId} rank={i + 1} name={r.name} value={`${r.value}`} me={r.userId === profile?.id} />
          ))}
        </Card>
      </ScrollView>
    </View>
  );
}

function RankRow({rank, name, value, me}: {rank: number; name: string; value: string; me?: boolean}) {
  return (
    <View style={[styles.row, me && styles.meRow]}>
      <Text style={[styles.rank, rank <= 3 ? {color: colors.warning} : {}]}>{rank}</Text>
      <Text style={{flex: 1, color: me ? colors.primary : colors.text, fontWeight: me ? '700' : '400' }}>{name}{me && '（我）'}</Text>
      <Chip text={value} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  meRow: {backgroundColor: colors.primary + '10', marginHorizontal: -spacing.md, paddingHorizontal: spacing.md, borderRadius: 8 },
  rank: {width: 24, fontWeight: '800', color: colors.textSub, fontSize: typography.body },
});
