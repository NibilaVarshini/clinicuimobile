import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Clock, Stethoscope, User } from 'lucide-react-native';
import Card from './Card';
import StatusBadge from './StatusBadge';
import { colors, radius, spacing, typography } from '../theme';
import { dayAndMonth, formatTime } from '../utils/date';

/**
 * Shows an appointment. Pass `patient` and/or `doctor` objects to show names.
 * `footer` renders action buttons under the card body.
 */
export default function AppointmentCard({ appointment, patient, doctor, onPress, footer, style }) {
  const { day, month } = dayAndMonth(appointment.date);
  return (
    <Card onPress={onPress} style={[styles.card, style]}>
      <View style={styles.row}>
        <View style={styles.dateBox}>
          <Text style={styles.day}>{day}</Text>
          <Text style={styles.month}>{month}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.reason} numberOfLines={1}>
            {appointment.reason || 'Appointment'}
          </Text>
          {patient ? (
            <View style={styles.meta}>
              <User size={13} color={colors.textMuted} />
              <Text style={styles.metaText} numberOfLines={1}>
                {patient.name}
              </Text>
            </View>
          ) : null}
          {doctor ? (
            <View style={styles.meta}>
              <Stethoscope size={13} color={colors.textMuted} />
              <Text style={styles.metaText} numberOfLines={1}>
                {doctor.name}
              </Text>
            </View>
          ) : null}
          <View style={styles.meta}>
            <Clock size={13} color={colors.textMuted} />
            <Text style={styles.metaText}>{formatTime(appointment.time)}</Text>
          </View>
        </View>
        <StatusBadge status={appointment.status} />
      </View>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  dateBox: {
    width: 54,
    height: 58,
    borderRadius: radius.md,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  day: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  month: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  info: {
    flex: 1,
    marginRight: spacing.sm,
  },
  reason: {
    ...typography.title,
    marginBottom: 4,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  metaText: {
    ...typography.caption,
    marginLeft: 6,
    flexShrink: 1,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
