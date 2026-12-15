import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme';
import { formatTime } from '../utils/date';
import LoadingIndicator from './LoadingIndicator';

/** slots: [{ time: 'HH:mm', available: boolean }] */
export default function TimeSlotSelector({ slots = [], value, onChange, loading, emptyText }) {
  if (loading) return <LoadingIndicator fullScreen={false} label="Checking availability…" />;
  if (!slots.length) {
    return <Text style={styles.empty}>{emptyText || 'No slots available on this day.'}</Text>;
  }
  return (
    <View style={styles.grid}>
      {slots.map(slot => {
        const active = slot.time === value;
        return (
          <Pressable
            key={slot.time}
            disabled={!slot.available}
            onPress={() => onChange(slot.time)}
            style={[styles.slot, active && styles.slotActive, !slot.available && styles.slotDisabled]}
            accessibilityState={{ selected: active, disabled: !slot.available }}>
            <Text
              style={[
                styles.text,
                active && styles.textActive,
                !slot.available && styles.textDisabled,
              ]}>
              {formatTime(slot.time)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -spacing.xs,
  },
  slot: {
    width: '31.3%',
    margin: '1%',
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  slotActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  slotDisabled: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.surfaceAlt,
  },
  text: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  textActive: {
    color: colors.white,
  },
  textDisabled: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  empty: {
    ...typography.caption,
    paddingVertical: spacing.lg,
    textAlign: 'center',
  },
});
