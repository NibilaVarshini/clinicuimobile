import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ChevronRight, Phone } from 'lucide-react-native';
import Card from './Card';
import Avatar from './Avatar';
import { colors, spacing, typography } from '../theme';
import { ageFromDOB } from '../utils/date';

export default function PatientCard({ patient, onPress, right, style }) {
  return (
    <Card onPress={onPress} style={[styles.card, style]}>
      <View style={styles.row}>
        <Avatar name={patient.name} size={48} />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {patient.name}
          </Text>
          <Text style={styles.sub} numberOfLines={1}>
            {patient.patientCode} · {patient.gender}, {ageFromDOB(patient.dob)} yrs
          </Text>
          <View style={styles.meta}>
            <Phone size={12} color={colors.textMuted} />
            <Text style={styles.metaText}>{patient.phone}</Text>
          </View>
          {patient.condition ? (
            <Text style={styles.condition} numberOfLines={1}>
              {patient.condition}
            </Text>
          ) : null}
        </View>
        {right || (onPress ? <ChevronRight size={20} color={colors.textMuted} /> : null)}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    marginHorizontal: spacing.md,
  },
  name: {
    ...typography.title,
  },
  sub: {
    ...typography.caption,
    marginTop: 2,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  metaText: {
    ...typography.small,
    marginLeft: 5,
  },
  condition: {
    fontSize: 12,
    color: colors.primaryDark,
    fontWeight: '600',
    marginTop: 4,
  },
});
