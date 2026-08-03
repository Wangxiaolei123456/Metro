import React, {useEffect, useMemo, useState} from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {usePointsStore, selectPointsStats} from '@/store/usePointsStore';
import {useUserStore} from '@/store/useUserStore';
import {useWalletStore} from '@/store/useWalletStore';
import {checkAll, claimAirdrop} from '@/services/airdropService';
import {fetchAirdropRules} from '@/services/opsService';
import {SAMPLE_AIRDROPS} from '@/data/airdropSample';
import {colors, spacing, typography} from '@/theme/theme';
import {Button, Card, Chip, ScreenHeader} from '@/components/common';

export function AirdropScreen() {
  const navigation = useNavigation<any>();
  const stats = usePointsStore(selectPointsStats);
  const profile = useUserStore((s) => s.profile);
  const walletMeta = useWalletStore((s) => s.meta);
  const [claiming, setClaiming] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [rules, setRules] = useState(SAMPLE_AIRDROPS);

  // H4 空投规则：启动后从后端拉取，失败回落本地种子
  useEffect(() => {
    let alive = true;
    fetchAirdropRules().then((r) => alive && setRules(r));
    return () => {
      alive = false;
    };
  }, []);

  const activeDays = profile
    ? Math.max(1, Math.round((Date.now() - profile.createdAt) / 86400000))
    : 1;

  const eligibility = useMemo(
    () => checkAll({pointsBalance: stats.balance, totalStops: profile?.totalStops ?? 0, activeDays}, rules),
    [stats.balance, profile?.totalStops, activeDays, rules],
  );

  const handleClaim = async (ruleId: string) => {
    if (!walletMeta) {
      setResult('请先在「我的钱包」创建或导入 Uptick 钱包');
      return;
    }
    const rule = eligibility.find((e) => e.rule.id === ruleId)?.rule;
    if (!rule) return;
    setClaiming(ruleId);
    try {
      const r = await claimAirdrop(rule, walletMeta.address); // F2 链上签名领取
      setResult(`领取成功！+${r.amount} Token，交易：${r.txHash}`);
    } catch (e) {
      setResult('领取失败：' + (e as Error).message);
    } finally {
      setClaiming(null);
    }
  };

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
      <ScreenHeader title="空投广场" subtitle="F 积分换 Token，公平空投" />
      <ScrollView>
        {result && (
          <Card style={{backgroundColor: colors.success + '14'}}>
            <Text style={{color: colors.success, fontWeight: '600' }}>{result}</Text>
          </Card>
        )}

        {eligibility.map(({rule, eligible, reasons}) => {
          const pct = Math.round((rule.distributed / rule.totalAmount) * 100);
          return (
            <Card key={rule.id}>
              <View style={styles.head}>
                <Text style={{fontSize: typography.h2, fontWeight: '700', color: colors.text}}>{rule.name}</Text>
                <Chip text={eligible ? '可领取' : '未达标'} color={eligible ? colors.success : colors.danger} />
              </View>
              <Text style={{color: colors.textSub, fontSize: typography.sub, marginVertical: spacing.xs}}>
                每人 {rule.perUserAmount} Token · 需积分 {rule.minPoints} / 站数 {rule.minStops} / 活跃 {rule.minActiveDays} 天
              </Text>

              {/* F6 公示 */}
              <View style={styles.barBg}>
                <View style={[styles.bar, {width: `${pct}%`}]} />
              </View>
              <Text style={{fontSize: typography.caption, color: colors.textSub, marginTop: spacing.xs}}>
                已发放 {rule.distributed} / 总量 {rule.totalAmount}（{pct}%）
              </Text>

              {!eligible && reasons.length > 0 && (
                <Text style={{color: colors.danger, fontSize: typography.caption, marginTop: spacing.xs}}>
                  未达标：{reasons.join('，')}
                </Text>
              )}
              <Button
                title={claiming === rule.id ? '链上签名中…' : eligible ? '🎁 领取空投' : '未达标'}
                disabled={!eligible}
                loading={claiming === rule.id}
                onPress={() => handleClaim(rule.id)}
              />
            </Card>
          );
        })}

        <Button title="🏆 查看排行榜（F5）" variant="ghost" onPress={() => navigation.navigate('Rank')} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  head: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  barBg: {height: 8, backgroundColor: colors.border, borderRadius: 4, marginTop: spacing.sm, overflow: 'hidden' },
  bar: {height: 8, backgroundColor: colors.primary, borderRadius: 4 },
});
