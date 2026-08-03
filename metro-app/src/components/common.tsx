import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import {colors, radius, spacing, typography} from '@/theme/theme';

export function ScreenHeader({title, subtitle}: {title: string; subtitle?: string}) {
  return (
    <View style={{padding: spacing.lg, paddingBottom: spacing.sm}}>
      <Text style={{fontSize: typography.title, fontWeight: '700', color: colors.text}}>
        {title}
      </Text>
      {subtitle && (
        <Text style={{fontSize: typography.sub, color: colors.textSub, marginTop: spacing.xs}}>
          {subtitle}
        </Text>
      )}
    </View>
  );
}

export function Card({
  children,
  style,
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          backgroundColor: colors.card,
          borderRadius: radius.lg,
          padding: spacing.lg,
          marginHorizontal: spacing.lg,
          marginBottom: spacing.md,
          borderWidth: 1,
          borderColor: colors.border,
        },
        style,
      ]}>
      {children}
    </View>
  );
}

export function SectionTitle({children}: {children: React.ReactNode}) {
  return (
    <Text
      style={{
        fontSize: typography.h2,
        fontWeight: '600',
        color: colors.text,
        marginHorizontal: spacing.lg,
        marginVertical: spacing.sm,
      }}>
      {children}
    </Text>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
}) {
  const bg =
    variant === 'primary'
      ? colors.primary
      : variant === 'danger'
      ? colors.danger
      : colors.white;
  const fg = variant === 'ghost' ? colors.primary : colors.white;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={{
        backgroundColor: bg,
        borderRadius: radius.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl,
        borderWidth: variant === 'ghost' ? 1 : 0,
        borderColor: colors.primary,
        opacity: disabled ? 0.5 : 1,
        alignItems: 'center',
        marginHorizontal: spacing.lg,
        marginBottom: spacing.md,
      }}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text style={{color: fg, fontWeight: '600', fontSize: typography.body}}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Row({
  label,
  value,
  style,
}: {
  label: string;
  value?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingVertical: spacing.sm,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        style,
      ]}>
      <Text style={{fontSize: typography.body, color: colors.textSub}}>{label}</Text>
      {typeof value === 'string' || typeof value === 'number' ? (
        <Text style={{fontSize: typography.body, color: colors.text, fontWeight: '600'}}>
          {value}
        </Text>
      ) : (
        value
      )}
    </View>
  );
}

export function Empty({text}: {text: string}) {
  return (
    <View style={{padding: spacing.xxl, alignItems: 'center'}}>
      <Text style={{color: colors.textSub, fontSize: typography.sub}}>{text}</Text>
    </View>
  );
}

export function Chip({
  text,
  color = colors.primary,
}: {
  text: string;
  color?: string;
}) {
  return (
    <View
      style={{
        backgroundColor: color + '18',
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: radius.sm,
        alignSelf: 'flex-start',
      }}>
      <Text style={{color, fontSize: typography.caption, fontWeight: '600' }}>{text}</Text>
    </View>
  );
}

export function Text_({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}) {
  return <Text style={[{color: colors.text}, style]}>{children}</Text>;
}
