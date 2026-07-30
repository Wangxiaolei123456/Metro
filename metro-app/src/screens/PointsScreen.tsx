import React from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {usePointsStore, selectPointsStats} from '@/store/usePointsStore';
import {useUserStore} from '@/store/useUserStore';
import {currentLevel, nextLevel} from '@/services/pointsEngine';
import {BADGES} from '@/data/mockData';
import {PointsSource} from '@/types';
import {colors, spacing, typography} from '@/theme/theme';
import {Card, Chip, Empty, ScreenHeader} from '@/components/common';

const SOURCE_LABEL: Record<PointsSource, string> = {
  ride: '乘车',
  transfer: '换乘',
  long_distance: '长途',
  activity_checkin: '活动',
  task: '任务',
  invite: '邀请',
  newbie: '新手',
  airdrop_exchange: '兑换',
};

export function PointsScreen() {
  const stats = usePointsStore(selectPointsStats);
  const txs = usePointsStore((s) => s.txs);
  const profile = useUserStore((s) => s.profile);
  const level = currentLevel(profile?.totalStops ?? 0);
  const next = nextLevel(profile?.totalStops ?? 0);
  const progress = next
    ? Math.min(100, Math.round(((profile?.totalStops ?? 0) / next.minTotalStops) * 100))
    : 100;

  const badges = BADGES.map((b) => ({
    ...b,
    unlocked:
      (b.id === 'b_first' && (profile?.totalRides ?? 0) > 0) ||
      (b.id === 'b_transfer') ||
      (b.id === 'b_10' && (profile?.totalStops ?? 0) >= 10) ||
      (b.id === 'b_wallet' && !!profile?.walletAddress) ||
      (b.id === 'b_invite'),
  }));

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
      <ScreenHeader title="积分中心" subtitle="链上/链下双层积分" />
      <ScrollView>
        <Card style={{backgroundColor: colors.primary}}>
          <Text style={{color: colors.white, fontSize: typography.sub, opacity: 0.9}}>当前可用积分</Text>
          <Text style={{color: colors.white, fontSize: 40, fontWeight: '800'}}>{stats.balance}</Text>
          <View style={styles.row}>
            <Text style={{color: colors.white, opacity: 0.9, fontSize: typography.sub}}>
              累计 {stats.totalEarned}
            </Text>
            <Text style={{color: colors.white, opacity: 0.9, fontSize: typography.sub}}>
              已锁定 {stats.lockedBalance}
            </Text>
          </View>
        </Card>

        <Card>
          <View style={styles.levelHead}>
            <Text style={{fontSize: typography.h2, fontWeight: '700', color: colors.text}}>
              Lv.{level.level} {level.name}
            </Text>
            {next && <Chip text={`下一等级 ${next.name}`} />}
          </View>
          <View style={styles.barBg}>
            <View style={[styles.bar, {width: `${progress}%`}]} />
          </View>
          <Text style={{fontSize: typography.caption, color: colors.textSub, marginTop: spacing.xs}}>
            累计 {profile?.totalStops ?? 0} 站
            {next ? ` / 需 ${next.minTotalStops} 站` : '（已满级）'}
          </Text>
        </Card>

        <Card>
          <Text style={{fontWeight: '700', color: colors.text, marginBottom: spacing.sm}}>勋章</Text>
          <View style={styles.badgeRow}>
            {badges.map((b) => (
              <View key={b.id} style={styles.badge}>
                <Text style={{fontSize: 28, opacity: b.unlocked ? 1 : 0.3}}>{b.icon}</Text>
                <Text style={{fontSize: typography.caption, color: b.unlocked ? colors.text : colors.textSub}}>
                  {b.name}
                </Text>
              </View>
            ))}
          </View>
        </Card>

        <Text style={{fontSize: typography.h2, fontWeight: '700', margin: spacing.lg, color: colors.text}}>
          积分明细（{txs.length}）
        </Text>
        {txs.length === 0 ? (
          <Empty text="暂无积分变动，去乘车赚积分吧" />
        ) : (
          txs
            .slice()
            .reverse()
            .map((t) => (
              <Card key={t.id} style={{marginHorizontal: spacing.lg, padding: spacing.md}}>
                <View style={styles.txRow}>
                  <View>
                    <Text style={{color: colors.text, fontWeight: '600'}}>{t.note ?? SOURCE_LABEL[t.source]}</Text>
                    <Text style={{color: colors.textSub, fontSize: typography.caption}}>
                      {new Date(t.createdAt).toLocaleString()}
                      {t.locked ? ' · 锁定中' : ''}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontWeight: '800',
                      color: t.amount > 0 ? colors.success : colors.danger,
                    }}>
                    {t.amount > 0 ? '+' : ''}
                    {t.amount}
                  </Text>
                </View>
              </Card>
            ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs},
  levelHead: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  barBg: {height: 8, backgroundColor: colors.border, borderRadius: 4, marginTop: spacing.sm, overflow: 'hidden' },
  bar: {height: 8, backgroundColor: colors.primary, borderRadius: 4 },
  badgeRow: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  badge: {alignItems: 'center', width: 64 },
  txRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
});
