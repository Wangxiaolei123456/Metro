import React, {useMemo, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {DEFAULT_CITY_ID, getCityGraph} from '@/data/metroData';
import {planRoute} from '@/services/metroRouting';
import {colors, spacing, typography} from '@/theme/theme';
import {Button, Card, Chip, ScreenHeader} from '@/components/common';

const graph = getCityGraph(DEFAULT_CITY_ID);

export function RoutePlanScreen() {
  const navigation = useNavigation<any>();
  const [fromId, setFromId] = useState(graph.stations[0].id);
  const [toId, setToId] = useState(graph.stations[graph.stations.length - 1].id);

  const plan = useMemo(
    () => (fromId && toId && fromId !== toId ? planRoute(graph, fromId, toId) : null),
    [fromId, toId],
  );

  const stationName = (id: string) => graph.stations.find((s) => s.id === id)?.name ?? '';

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
      <ScreenHeader title="路线规划" subtitle="输入起点/终点，获取最优换乘方案" />
      <ScrollView>
        <Card>
          <Text style={styles.label}>起点</Text>
          <View style={styles.chips}>
            {graph.stations.map((s) => (
              <PressableChip key={s.id} active={s.id === fromId} text={s.name} onPress={() => setFromId(s.id)} />
            ))}
          </View>
          <Text style={[styles.label, {marginTop: spacing.md}]}>终点</Text>
          <View style={styles.chips}>
            {graph.stations.map((s) => (
              <PressableChip key={s.id} active={s.id === toId} text={s.name} onPress={() => setToId(s.id)} />
            ))}
          </View>
          <Button
            title="🔄 交换起终点"
            variant="ghost"
            onPress={() => {
              setFromId(toId);
              setToId(fromId);
            }}
          />
        </Card>

        {plan ? (
          <Card>
            <View style={styles.summaryRow}>
              <Metric value={String(plan.totalStops)} label="站数" />
              <Metric value={String(plan.transferCount)} label="换乘" />
              <Metric value={(plan.totalDistance / 1000).toFixed(1) + 'km'} label="里程" />
              <Metric value={plan.estimatedMinutes + '分'} label="预计" />
            </View>
            {plan.legs.map((leg, i) => (
              <View key={i} style={styles.leg}>
                <View style={styles.legHead}>
                  <View style={[styles.lineDot, {backgroundColor: leg.lineColor}]} />
                  <Text style={{fontWeight: '700', color: colors.text}}>{leg.lineName}</Text>
                  <Chip text={`${leg.stopCount} 站`} color={leg.lineColor} />
                </View>
                <Text style={{color: colors.textSub, fontSize: typography.sub, marginTop: spacing.xs}}>
                  {leg.stationIds.map(stationName).join(' → ')}
                </Text>
              </View>
            ))}
            <Button title="🚇 按此行程开始" onPress={() => navigation.navigate('Trip')} />
          </Card>
        ) : (
          <Card>
            <Text style={{color: colors.textSub}}>请选择不同的起点和终点。</Text>
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

function Metric({value, label}: {value: string; label: string}) {
  return (
    <View style={{alignItems: 'center', flex: 1}}>
      <Text style={{fontSize: 20, fontWeight: '800', color: colors.primary}}>{value}</Text>
      <Text style={{fontSize: typography.caption, color: colors.textSub}}>{label}</Text>
    </View>
  );
}

function PressableChip({text, active, onPress}: {text: string; active: boolean; onPress: () => void}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {backgroundColor: active ? colors.primary : colors.white, borderColor: active ? colors.primary : colors.border},
      ]}>
      <Text style={{color: active ? colors.white : colors.textSub, fontSize: typography.sub}}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: {fontSize: typography.sub, color: colors.textSub, marginBottom: spacing.xs},
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs},
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: spacing.xs,
    marginBottom: spacing.xs,
  },
  summaryRow: {flexDirection: 'row', marginBottom: spacing.md},
  leg: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: spacing.md,
  },
  legHead: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  lineDot: {width: 12, height: 12, borderRadius: 6},
});
