import React from 'react';
import {ScrollView, StyleSheet, Switch, Text, View} from 'react-native';
import {useSettingsStore} from '@/store/useSettingsStore';
import {colors, spacing, typography} from '@/theme/theme';
import {Card, ScreenHeader} from '@/components/common';

export function SettingsScreen() {
  const {notification, privacy, setNotification, setPrivacy} = useSettingsStore();

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
      <ScreenHeader title="设置" />
      <ScrollView>
        <Text style={styles.group}>通知设置（G3）</Text>
        <Card style={{paddingVertical: spacing.sm}}>
          <Toggle label="行程提醒" value={notification.tripAlert} onToggle={(v) => setNotification({tripAlert: v})} />
          <Toggle label="活动推送" value={notification.activityPush} onToggle={(v) => setNotification({activityPush: v})} />
          <Toggle label="空投提醒" value={notification.airdropAlert} onToggle={(v) => setNotification({airdropAlert: v})} />
        </Card>

        <Text style={styles.group}>隐私设置（G4）</Text>
        <Card style={{paddingVertical: spacing.sm}}>
          <Toggle label="定位权限（用于进站识别）" value={privacy.locationEnabled} onToggle={(v) => setPrivacy({locationEnabled: v})} />
          <Toggle label="数据共享偏好" value={privacy.dataSharing} onToggle={(v) => setPrivacy({dataSharing: v})} />
        </Card>
        <Text style={{fontSize: typography.caption, color: colors.textSub, margin: spacing.lg}}>
          定位数据仅用于行程识别与积分发放，可在本地关闭。详见隐私政策。
        </Text>
      </ScrollView>
    </View>
  );
}

function Toggle({label, value, onToggle}: {label: string; value: boolean; onToggle: (v: boolean) => void}) {
  return (
    <View style={styles.toggleRow}>
      <Text style={{flex: 1, color: colors.text, fontSize: typography.body}}>{label}</Text>
      <Switch value={value} onValueChange={onToggle} thumbColor={value ? colors.primary : '#ccc'} />
    </View>
  );
}

const styles = StyleSheet.create({
  group: {fontSize: typography.sub, color: colors.textSub, marginHorizontal: spacing.lg, marginVertical: spacing.sm, fontWeight: '600' },
  toggleRow: {flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
});
