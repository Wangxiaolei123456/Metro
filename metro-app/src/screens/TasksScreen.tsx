import React from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {useTaskStore} from '@/store/useTaskStore';
import {TASK_DEFS} from '@/data/mockData';
import {colors, spacing, typography} from '@/theme/theme';
import {Button, Card, Chip, ScreenHeader} from '@/components/common';

const TYPE_LABEL: Record<string, string> = {daily: '每日', weekly: '每周', newbie: '新手'};

export function TasksScreen() {
  const tasks = useTaskStore((s) => s.tasks);
  const tickMetric = useTaskStore((s) => s.tickMetric);
  const claim = useTaskStore((s) => s.claim);

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
      <ScreenHeader title="任务中心" subtitle="E4 完成任务赚积分/代币" />
      <ScrollView>
        {TASK_DEFS.map((def) => {
          const ut = tasks.find((t) => t.taskId === def.id);
          const progress = ut?.progress ?? 0;
          const pct = Math.min(100, Math.round((progress / def.target) * 100));
          const status = ut?.status ?? 'in_progress';
          return (
            <Card key={def.id}>
              <View style={styles.head}>
                <Text style={{fontSize: typography.body, fontWeight: '700', color: colors.text}}>{def.title}</Text>
                <Chip text={TYPE_LABEL[def.type]} />
              </View>
              <Text style={{color: colors.textSub, fontSize: typography.sub, marginVertical: spacing.xs}}>
                {def.description} · 奖励 {def.rewardPoints} 积分{def.rewardToken ? ` + ${def.rewardToken} 代币` : ''}
              </Text>
              <View style={styles.barBg}>
                <View style={[styles.bar, {width: `${pct}%`}]} />
              </View>
              <Text style={{fontSize: typography.caption, color: colors.textSub, marginVertical: spacing.xs}}>
                {progress} / {def.target}
              </Text>
              {status === 'in_progress' && (
                <Button title="模拟进度 +1" variant="ghost" onPress={() => tickMetric(def.metric as any, 1)} />
              )}
              {status === 'completed' && (
                <Button title="领取奖励" onPress={() => claim(def.id)} />
              )}
              {status === 'claimed' && <Text style={{color: colors.success, textAlign: 'center' }}>已领取 ✓</Text>}
            </Card>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  head: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  barBg: {height: 8, backgroundColor: colors.border, borderRadius: 4, marginTop: spacing.xs, overflow: 'hidden' },
  bar: {height: 8, backgroundColor: colors.primary, borderRadius: 4 },
});
