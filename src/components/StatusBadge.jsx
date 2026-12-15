import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { STATUS_META } from '../constants/appointmentStatus';
import { colors, radius } from '../theme';

export default function StatusBadge({ status, label, style }) {
  const meta = STATUS_META[status] || { label: status, color: colors.textMuted, bg: colors.surfaceAlt };
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }, style]}>
      <View style={[styles.dot, { backgroundColor: meta.color }]} />
      <Text style={[styles.text, { color: meta.color }]}>{label || meta.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});
