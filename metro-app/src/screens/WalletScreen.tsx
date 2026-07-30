import React, {useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {ChainEnv} from '@/types';
import {useWalletStore} from '@/store/useWalletStore';
import {UPTICK_CONFIG} from '@/config/app';
import {colors, spacing, typography} from '@/theme/theme';
import {Button, Card, Chip, ScreenHeader} from '@/components/common';

export function WalletScreen() {
  const navigation = useNavigation<any>();
  const {meta, balances, nfts, txs, loading, error, create, import: importWallet, switchEnv, refresh} =
    useWalletStore();
  const [mnemonic, setMnemonic] = useState('');
  const [showImport, setShowImport] = useState(false);

  if (!meta) {
    return (
      <View style={{flex: 1, backgroundColor: colors.background}}>
        <ScreenHeader title="Uptick 钱包" subtitle="D1 创建或导入兼容钱包" />
        <ScrollView>
          <Card>
            <Text style={{color: colors.textSub, marginBottom: spacing.md}}>
              私钥将使用系统级加密存储（iOS Keychain / Android Keystore），绝不离开本机（D6）。
            </Text>
            <Button title={loading ? '创建中…' : '✨ 创建新钱包'} loading={loading} onPress={() => create('testnet')} />
            <Button title="🔑 导入助记词" variant="ghost" onPress={() => setShowImport((v) => !v)} />
            {showImport && (
              <View style={{marginTop: spacing.md}}>
                <TextInput
                  placeholder="输入 12 词助记词，空格分隔"
                  value={mnemonic}
                  onChangeText={setMnemonic}
                  multiline
                  style={styles.input}
                />
                {error && <Text style={{color: colors.danger, fontSize: typography.sub}}>{error}</Text>}
                {error && <Text style={{color: colors.danger, fontSize: typography.sub}}>{error}</Text>}
                <Button
                  title="导入"
                  loading={loading}
                  onPress={() => importWallet(mnemonic, 'testnet')}
                />
              </View>
            )}
          </Card>
        </ScrollView>
      </View>
    );
  }

  const cfg = UPTICK_CONFIG[meta.env];

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
      <ScreenHeader title="Uptick 钱包" subtitle="D3 资产管理" />
      <ScrollView>
        <Card>
          <View style={styles.headRow}>
            <Chip text={meta.env === 'testnet' ? '测试网' : '主网'} color={cfg ? colors.warning : colors.success} />
            <Button title="刷新" variant="ghost" onPress={() => refresh()} />
          </View>
          <Text style={{fontSize: typography.caption, color: colors.textSub}}>钱包地址（D2 已绑定账户）</Text>
          <Text style={{fontWeight: '700', color: colors.text, marginTop: spacing.xs}} numberOfLines={2}>
            {meta.address}
          </Text>

          {/* D5 网络切换 */}
          <View style={styles.switchRow}>
            {(['testnet', 'mainnet'] as ChainEnv[]).map((e) => (
              <PressableChip
                key={e}
                text={e === 'testnet' ? '测试网' : '主网'}
                active={meta.env === e}
                onPress={async () => {
                  if (e === meta.env) return;
                  await switchEnv(e);
                }}
              />
            ))}
          </View>
        </Card>

        <Card>
          <Text style={{fontWeight: '700', color: colors.text, marginBottom: spacing.sm}}>Token 余额</Text>
          {balances.map((b) => (
            <View key={b.denom} style={styles.balRow}>
              <Text style={{color: colors.textSub}}>{b.symbol}</Text>
              <Text style={{fontWeight: '700', color: colors.text}}>{b.amount}</Text>
            </View>
          ))}
        </Card>

        <Card>
          <Text style={{fontWeight: '700', color: colors.text, marginBottom: spacing.sm}}>NFT 持仓</Text>
          {nfts.length === 0 ? (
            <Text style={{color: colors.textSub}}>暂无 NFT</Text>
          ) : (
            nfts.map((n) => (
              <Text key={n.id} style={{color: colors.text}}>
                🖼 {n.name} · {n.collection} #{n.tokenId}
              </Text>
            ))
          )}
        </Card>

        <Card>
          <Text style={{fontWeight: '700', color: colors.text, marginBottom: spacing.sm}}>交易记录</Text>
          {txs.length === 0 ? (
            <Text style={{color: colors.textSub}}>暂无交易</Text>
          ) : (
            txs.map((t) => (
              <Text key={t.hash} style={{color: colors.textSub, fontSize: typography.sub}}>
                {t.type} · {t.status} · {new Date(t.time).toLocaleDateString()}
              </Text>
            ))
          )}
        </Card>

        <Button title="🎁 前往空投领取" onPress={() => navigation.navigate('Airdrop')} />
        <Button title="✍️ 链上签名授权（D4 演示）" variant="ghost" onPress={() => navigation.navigate('Me')} />
      </ScrollView>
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
  headRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm},
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
    color: colors.text,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: spacing.sm,
  },
  switchRow: {flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  chip: {paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 999, borderWidth: 1 },
  balRow: {flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs },
});
