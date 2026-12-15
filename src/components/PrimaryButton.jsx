import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../theme';

const VARIANTS = {
  filled: { bg: colors.primary, border: colors.primary, text: colors.textOnPrimary },
  outline: { bg: colors.surface, border: colors.primary, text: colors.primary },
  soft: { bg: colors.primaryLight, border: colors.primaryLight, text: colors.primaryDark },
  danger: { bg: colors.danger, border: colors.danger, text: colors.white },
  dangerOutline: { bg: colors.surface, border: colors.danger, text: colors.danger },
  ghost: { bg: 'transparent', border: 'transparent', text: colors.primary },
};

export default function PrimaryButton({
  title,
  onPress,
  variant = 'filled',
  size = 'md',
  icon: Icon,
  loading = false,
  disabled = false,
  style,
  testID,
}) {
  const v = VARIANTS[variant] || VARIANTS.filled;
  const inactive = disabled || loading;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.sm : styles.md,
        { backgroundColor: v.bg, borderColor: v.border },
        pressed && !inactive && styles.pressed,
        inactive && styles.disabled,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={v.text} />
      ) : (
        <View style={styles.row}>
          {Icon ? <Icon size={size === 'sm' ? 16 : 18} color={v.text} style={styles.icon} /> : null}
          <Text style={[styles.text, size === 'sm' && styles.textSm, { color: v.text }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1.5,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  md: {
    minHeight: 52,
    paddingHorizontal: spacing.xl,
  },
  sm: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: spacing.sm,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.55,
  },
  text: {
    fontSize: 16,
    fontWeight: '600',
  },
  textSm: {
    fontSize: 14,
  },
});
