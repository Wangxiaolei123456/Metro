import React, {useState} from 'react';
import {ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {colors, spacing, typography} from '@/theme/theme';
import {Button, Card, ScreenHeader} from '@/components/common';

const FAQ = [
  {q: '积分有什么用？', a: '积分可按规则映射/兑换 Uptick Origin 的 Token 或 NFT，并参与空投（C4）。'},
  {q: '进站如何识别？', a: '进入地铁站地理围栏自动触发进站记录，也可手动开始行程（B1）。'},
  {q: '私钥安全吗？', a: '助记词/私钥仅以系统级加密存储于本机，绝不离开设备（D6）。'},
  {q: '防作弊如何运作？', a: '结合定位轨迹连续性、移动速度、站点时间差做异常识别（B4）。'},
  {q: '当前接入哪条链？', a: '默认 Uptick Origin 测试网，已预留主网切换开关（D5）。'},
];

export function HelpScreen() {
  const [feedback, setFeedback] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
      <ScreenHeader title="帮助与客服" subtitle="G5 FAQ / 反馈 / 文档" />
      <ScrollView>
        <Card>
          {FAQ.map((f, i) => (
            <View key={i} style={styles.faq}>
              <Text style={{fontWeight: '700', color: colors.text }}>Q：{f.q}</Text>
              <Text style={{color: colors.textSub, fontSize: typography.sub, marginTop: spacing.xs}}>A：{f.a}</Text>
            </View>
          ))}
        </Card>

        <Card>
          <Text style={{fontWeight: '700', color: colors.text, marginBottom: spacing.sm}}>问题反馈</Text>
          <TextInput
            editable
            multiline
            style={styles.input}
            value={feedback}
            onChangeText={setFeedback}
            placeholder="描述你遇到的问题…"
          />
          <Button
            title={sent ? '已提交 ✓' : '提交反馈'}
            disabled={sent || !feedback}
            onPress={() => setSent(true)}
          />
        </Card>

        <Card>
          <Text style={{fontWeight: '700', color: colors.text }}>接入文档</Text>
          <Text style={{color: colors.primary, fontSize: typography.sub, marginTop: spacing.xs }} onPress={() => {}}>
            查看开发者文档 / API 说明（占位链接）
          </Text>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  faq: {paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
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
});
