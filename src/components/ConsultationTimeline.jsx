import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme';
import { formatDate } from '../utils/date';

const painColor = score => (score >= 7 ? colors.danger : score >= 4 ? colors.warning : colors.success);

/**
 * Vertical timeline of consultations (newest first).
 * doctorsById: optional map to show the doctor's name.
 */
export default function ConsultationTimeline({ items = [], doctorsById = {}, onPressItem }) {
  return (
    <View>
      {items.map((c, index) => {
        const last = index === items.length - 1;
        return (
          <View key={c.id} style={styles.row}>
            <View style={styles.rail}>
              <View style={[styles.dot, index === 0 && styles.dotActive]} />
              {!last ? <View style={styles.line} /> : null}
            </View>
            <Pressable
              disabled={!onPressItem}
              onPress={() => onPressItem?.(c)}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
              <View style={styles.header}>
                <Text style={styles.date}>{formatDate(c.date)}</Text>
                <View style={styles.pain}>
                  <Text style={[styles.painText, { color: painColor(c.painScore) }]}>
                    Pain {c.painScore}/10
                  </Text>
                </View>
              </View>
              <Text style={styles.diagnosis}>{c.diagnosis}</Text>
              <Text style={styles.complaint} numberOfLines={2}>
                {c.chiefComplaints}
              </Text>
              {doctorsById[c.doctorId] ? (
                <Text style={styles.doctor}>{doctorsById[c.doctorId].name}</Text>
              ) : null}
              {c.version > 1 ? <Text style={styles.version}>Revised · v{c.version}</Text> : null}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  rail: {
    width: 24,
    alignItems: 'center',
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.border,
    marginTop: spacing.lg,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  dotActive: {
    backgroundColor: colors.primary,
  },
  line: {
    flex: 1,
    width: 2,
    backgroundColor: colors.border,
    marginTop: 2,
  },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginLeft: spacing.sm,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.9,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  date: {
    ...typography.small,
    color: colors.primaryDark,
    fontWeight: '700',
  },
  pain: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  painText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  diagnosis: {
    ...typography.bodyStrong,
    marginTop: spacing.xs,
  },
  complaint: {
    ...typography.caption,
    marginTop: 2,
  },
  doctor: {
    ...typography.small,
    marginTop: spacing.xs,
  },
  version: {
    fontSize: 11,
    color: colors.accent,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
});

