import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Pill, ChevronRight } from 'lucide-react-native';
import Card from './Card';
import { colors, radius, spacing, typography } from '../theme';
import { formatDate } from '../utils/date';

export default function PrescriptionCard({ prescription, doctor, patient, onPress, style }) {
  const names = prescription.items.map(i => i.name.split(' ')[0]).join(', ');
  return (
    <Card onPress={onPress} style={[styles.card, style]}>
      <View style={styles.row}>
        <View style={styles.iconWrap}>
          <Pill size={22} color={colors.primary} />
        </View>
        <View style={styles.info}>
          <Text style={styles.title}>
            {prescription.items.length} medicine{prescription.items.length === 1 ? '' : 's'}
            {prescription.version > 1 ? <Text style={styles.version}>  v{prescription.version}</Text> : null}
          </Text>
          <Text style={styles.names} numberOfLines={1}>
            {names}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {formatDate(prescription.date)}
            {doctor ? ` · ${doctor.name}` : ''}
            {patient ? ` · ${patient.name}` : ''}
          </Text>
        </View>
        {onPress ? <ChevronRight size={20} color={colors.textMuted} /> : null}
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
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    marginHorizontal: spacing.md,
  },
  title: {
    ...typography.title,
  },
  version: {
    fontSize: 12,
    color: colors.accent,
    fontWeight: '700',
  },
  names: {
    ...typography.body,
    fontSize: 13,
    marginTop: 2,
  },
  meta: {
    ...typography.small,
    marginTop: 3,
  },
});
