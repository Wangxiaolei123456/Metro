import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {useUserStore} from '@/store/useUserStore';
import {colors, spacing, typography} from '@/theme/theme';
import {Button, Card, ScreenHeader} from '@/components/common';

const MENU: {label: string; target: string; icon: string}[] = [
  {label: '积分中心', target: 'Points', icon: '🏅' },
  {label: '我的钱包', target: 'Wallet', icon: '👛' },
  {label: '空投广场', target: 'Airdrop', icon: '🎁' },
  {label: '任务中心', target: 'Tasks', icon: '📋' },
  {label: '周边活动', target: 'Activities', icon: '📍' },
  {label: '排行榜', target: 'Rank', icon: '🏆' },
  {label: '运营看板', target: 'Dashboard', icon: '📊' },
  {label: '设置', target: 'Settings', icon: '⚙️' },
  {label: '帮助与客服', target: 'Help', icon: '💬' },
];

export function MeScreen() {
  const navigation = useNavigation<any>();
  const profile = useUserStore((s) => s.profile);
  const login = useUserStore((s) => s.login);
  const logout = useUserStore((s) => s.logout);
  const inviteCode = (profile?.id ?? 'METRO').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
      <ScreenHeader title="我的" />
      <ScrollView>
        <Card style={{backgroundColor: colors.primary}}>
          {!profile ? (
            <>
              <Text style={{color: colors.white, fontSize: typography.h2, fontWeight: '700'}}>未登录</Text>
              <Text style={{color: colors.white, opacity: 0.9, marginVertical: spacing.sm}}>
                登录以同步行程、积分与钱包
              </Text>
              <View style={styles.btnRow}>
                <Button title="游客登录" onPress={() => login('guest')} />
                <Button title="手机号登录" variant="ghost" onPress={() => login('phone', {phone: '138****0000', name: '手机用户'})} />
              </View>
            </>
          ) : (
            <>
              <Text style={{color: colors.white, fontSize: typography.h2, fontWeight: '700'}}>
                {profile.name}
              </Text>
              <Text style={{color: colors.white, opacity: 0.9, marginTop: spacing.xs}}>
                {profile.provider === 'guest' ? '游客模式' : '已登录'} · 乘坐 {profile.totalStops} 站 / {profile.totalRides} 程
              </Text>
              <Text style={{color: colors.white, opacity: 0.9, marginTop: spacing.xs, fontSize: typography.caption}}>
                {profile.walletAddress ? '🔗 钱包已绑定' : '未绑定钱包'}
              </Text>
            </>
          )}
        </Card>

        {profile && (
          <Card>
            <Text style={{fontWeight: '700', color: colors.text}}>邀请码（F3）</Text>
            <View style={styles.inviteBox}>
              <Text style={{fontSize: 24, fontWeight: '800', color: colors.primary, letterSpacing: 2}}>
                {inviteCode}
              </Text>
            </View>
            <Text style={{color: colors.textSub, fontSize: typography.caption}}>
              好友用此码注册并完成首乘，双方各得奖励
            </Text>
          </Card>
        )}

        {MENU.map((m) => (
          <PressableRow key={m.target} icon={m.icon} label={m.label} onPress={() => navigation.navigate(m.target)} />
        ))}

        {profile && (
          <Button title="退出登录" variant="danger" onPress={() => logout()} />
        )}
      </ScrollView>
    </View>
  );
}

function PressableRow({icon, label, onPress}: {icon: string; label: string; onPress: () => void}) {
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <Text style={{fontSize: 20}}>{icon}</Text>
      <Text style={{flex: 1, marginLeft: spacing.md, color: colors.text, fontSize: typography.body}}>{label}</Text>
      <Text style={{color: colors.textSub}}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btnRow: {marginTop: spacing.sm},
  inviteBox: {padding: spacing.md, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 12, alignItems: 'center', marginVertical: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
});
