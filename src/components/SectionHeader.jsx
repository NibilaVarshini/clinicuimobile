import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { colors, spacing, typography } from '../theme';

/**
 * `onAdd` shows a round icon button: `addIcon` defaults to Plus; pass Pencil
 * (with addLabel "Edit") for a section whose button edits existing data.
 */
export default function SectionHeader({ title, actionLabel, onAction, onAdd, addIcon: AddIcon = Plus, addLabel = 'Add', style }) {
  return (
    <View style={[styles.row, style]}>
      <Text style={styles.title}>{title}</Text>
      {onAdd ? (
        <Pressable onPress={onAdd} hitSlop={8} accessibilityLabel={`${addLabel} ${title}`} style={styles.add}>
          <AddIcon size={18} color={colors.primary} />
        </Pressable>
      ) : actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.action}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xxl,
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h3,
  },
  action: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  add: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
