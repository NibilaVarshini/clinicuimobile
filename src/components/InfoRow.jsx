import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../theme';

export default function InfoRow({ label, value, icon: Icon, last = false }) {
  return (
    <View style={[styles.row, !last && styles.divider]}>
      {Icon ? <Icon size={18} color={colors.primary} style={styles.icon} /> : null}
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value || '—'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  icon: {
    marginRight: spacing.md,
  },
  label: {
    ...typography.caption,
    marginRight: spacing.md,
  },
  value: {
    flex: 1,
    textAlign: 'right',
    ...typography.bodyStrong,
    fontSize: 14,
  },
});
