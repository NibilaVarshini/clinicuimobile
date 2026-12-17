import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Card from './Card';
import { colors, spacing, typography } from '../theme';

/**
 * Record table for the patient module.
 * columns: [{ key, label, width }]
 * rows: objects keyed by column.key
 * onPressRow: optional; makes each row tappable (receives the row)
 */
export default function RecordTable({ columns = [], rows = [], empty = 'No records yet.', fit = false, onPressRow }) {
  const minWidth = fit ? undefined : columns.reduce((sum, col) => sum + (col.width || 140), 0);

  const table = (
    <View style={fit ? styles.fit : { minWidth }}>
      <View style={[styles.row, styles.head]}>
        {columns.map(col => (
          <Text
            key={col.key}
            style={[styles.cell, styles.headText, fit && col.flex ? { flex: col.flex } : { width: col.width || 140 }]}>
            {col.label}
          </Text>
        ))}
      </View>
      {rows.length ? (
        rows.map((row, index) => {
          const cells = columns.map(col => (
            <Text
              key={col.key}
              style={[
                styles.cell,
                fit && col.flex ? { flex: col.flex } : { width: col.width || 140 },
                onPressRow && col === columns[0] && styles.link,
              ]}>
              {row[col.key] || '—'}
            </Text>
          ));
          const rowStyle = [styles.row, index < rows.length - 1 && styles.divider];
          return onPressRow ? (
            <Pressable
              key={row.id || `${index}`}
              onPress={() => onPressRow(row)}
              accessibilityRole="button"
              style={({ pressed }) => [...rowStyle, pressed && styles.pressed]}>
              {cells}
            </Pressable>
          ) : (
            <View key={row.id || `${index}`} style={rowStyle}>
              {cells}
            </View>
          );
        })
      ) : (
        <Text style={styles.empty}>{empty}</Text>
      )}
    </View>
  );

  return (
    <Card padded={false} style={styles.card}>
      {fit ? table : <ScrollView horizontal showsHorizontalScrollIndicator={false}>{table}</ScrollView>}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  fit: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  head: {
    backgroundColor: colors.secondary,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cell: {
    ...typography.caption,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  headText: {
    fontWeight: '700',
    color: colors.primaryDark,
  },
  empty: {
    ...typography.caption,
    padding: spacing.lg,
  },
  link: {
    color: colors.primaryDark,
    fontWeight: '600',
  },
  pressed: {
    backgroundColor: colors.secondary,
  },
});
