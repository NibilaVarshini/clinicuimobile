import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Star, Clock } from 'lucide-react-native';
import Card from './Card';
import Avatar from './Avatar';
import StatusBadge from './StatusBadge';
import { colors, spacing, typography } from '../theme';
import { formatTime } from '../utils/date';

export default function DoctorCard({ doctor, onPress, showAvailability = true, selected = false, style }) {
  return (
    <Card onPress={onPress} style={[styles.card, selected && styles.selected, style]}>
      <View style={styles.row}>
        <Avatar name={doctor.name} size={52} />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {doctor.name}
          </Text>
          <Text style={styles.spec} numberOfLines={1}>
            {doctor.specialization}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.meta}>
              <Star size={12} color={colors.warning} fill={colors.warning} />
              <Text style={styles.metaText}>{doctor.rating}</Text>
            </View>
            <Text style={styles.dot}>•</Text>
            <Text style={styles.metaText}>{doctor.experienceYears} yrs exp</Text>
            <Text style={styles.dot}>•</Text>
            <View style={styles.meta}>
              <Clock size={12} color={colors.textMuted} />
              <Text style={styles.metaText}>
                {formatTime(doctor.startTime)}–{formatTime(doctor.endTime)}
              </Text>
            </View>
          </View>
        </View>
      </View>
      {showAvailability ? (
        <View style={styles.badges}>
          <StatusBadge status={doctor.status === 'inactive' ? 'inactive' : doctor.availability} />
          <Text style={styles.days}>{doctor.workingDays.join(' · ')}</Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  selected: {
    borderColor: colors.primary,
    backgroundColor: colors.secondary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    marginLeft: spacing.md,
  },
  name: {
    ...typography.title,
  },
  spec: {
    fontSize: 13,
    color: colors.primaryDark,
    fontWeight: '500',
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    ...typography.small,
    marginLeft: 3,
  },
  dot: {
    color: colors.textMuted,
    marginHorizontal: 6,
    fontSize: 10,
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  days: {
    ...typography.small,
  },
});
