import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, shadows, spacing, typography } from '../theme';

export default function DashboardStatCard({
  icon: Icon,
  label,
  value,
  color = colors.primary,
  tint = colors.primaryLight,
  onPress,
  style,
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${label}: ${value}`}>
      <View style={[styles.iconWrap, { backgroundColor: tint }]}>
        {Icon ? <Icon size={20} color={color} /> : null}
      </View>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.label} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Lays stat cards out in a responsive 2- or 3-column grid. */
export function StatGrid({ children, columns = 2 }) {
  const items = React.Children.toArray(children);
  return (
    <View style={styles.grid}>
      {items.map((child, i) => (
        <View key={i} style={{ width: `${100 / columns}%`, padding: spacing.xs + 1 }}>
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    minHeight: 118,
    ...shadows.sm,
  },
  pressed: {
    opacity: 0.9,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  value: {
    ...typography.h2,
  },
  label: {
    ...typography.caption,
    marginTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -(spacing.xs + 1),
  },
});
