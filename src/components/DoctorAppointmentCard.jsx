import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CalendarDays, Clock } from 'lucide-react-native';
import Card from './Card';
import StatusBadge from './StatusBadge';
import { colors, spacing, typography } from '../theme';
import { formatDate, formatTime } from '../utils/date';

/**
 * Doctor appointment list card:
 * Patient Name - Issue, then date and timing.
 */
export default function DoctorAppointmentCard({ appointment, patient, onPress, style }) {
  const name = patient?.name || 'Patient';
  const issue = appointment.reason || 'Appointment';
  const timeLabel = appointment.endTime
    ? `${formatTime(appointment.time)} – ${formatTime(appointment.endTime)}`
    : formatTime(appointment.time);

  return (
    <Card onPress={onPress} style={[styles.card, style]}>
      <View style={styles.top}>
        <Text style={styles.title} numberOfLines={2}>
          {name} - {issue}
        </Text>
        <StatusBadge status={appointment.status} />
      </View>
      <View style={styles.metaRow}>
        <CalendarDays size={14} color={colors.textMuted} />
        <Text style={styles.meta}>{formatDate(appointment.date)}</Text>
      </View>
      <View style={styles.metaRow}>
        <Clock size={14} color={colors.textMuted} />
        <Text style={styles.meta}>{timeLabel}</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.bodyStrong,
    fontSize: 16,
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 8,
  },
  meta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
