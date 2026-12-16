import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Share2, Activity, Pencil } from 'lucide-react-native';
import { AppHeader, HeaderIconButton, Screen, Card, PrimaryButton, LoadingIndicator, ErrorState } from '../../components';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import useDetail from './useDetail';
import prescriptionService from '../../services/prescriptionService';
import { ROLES } from '../../constants/roles';
import { PERMISSIONS } from '../../constants/permissions';
import { CLINIC } from '../../constants/config';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';
import { formatDate, ageFromDOB } from '../../utils/date';

/** Prescription preview laid out like a printed Rx pad, with Share. */
export default function PrescriptionDetailScreen({ navigation, route }) {
  const { user, can } = useAuth();
  const toast = useToast();
  const [sharing, setSharing] = useState(false);

  const { data, loading, error, reload } = useDetail(route, async id => {
    if (!can(PERMISSIONS.PRESCRIPTION_VIEW)) throw new Error('You do not have access to prescriptions.');
    const rx = await prescriptionService.get(id);
    if (user.role === ROLES.PATIENT && rx.patientId !== String(user.patientId)) {
      throw new Error('You do not have access to this prescription.');
    }
    // The API includes the patient and doctor, so no extra lookups are needed.
    return { rx, patient: rx.patient || {}, doctor: rx.doctor || {} };
  });

  const share = async () => {
    setSharing(true);
    try {
      await prescriptionService.share(data.rx, { patient: data.patient, doctor: data.doctor });
    } catch (e) {
      toast.error(e.message || 'Could not share prescription');
    } finally {
      setSharing(false);
    }
  };

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Prescription" back />
        <LoadingIndicator />
      </View>
    );
  }
  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Prescription" back />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const { rx, patient, doctor } = data;
  // Admin may edit any prescription; a doctor only their own (the server checks too).
  const canEdit =
    can(PERMISSIONS.PRESCRIPTION_EDIT) &&
    !!rx.consultationId &&
    (user.role === ROLES.ADMIN || (user.doctorId != null && String(user.doctorId) === rx.doctorId));

  return (
    <View style={styles.flex}>
      <AppHeader
        title="Prescription"
        subtitle={formatDate(rx.date)}
        back
        right={
          canEdit ? (
            <HeaderIconButton
              icon={Pencil}
              label="Edit prescription"
              color={colors.primary}
              onPress={() => navigation.navigate(ROUTES.EDIT_PRESCRIPTION, { consultationId: rx.consultationId })}
            />
          ) : null
        }
      />
      <Screen
        footer={
          <View style={styles.footer}>
            <PrimaryButton title="Share prescription" icon={Share2} onPress={share} loading={sharing} />
          </View>
        }>
        <Card style={styles.pad}>
          <View style={styles.padHeader}>
            <View style={styles.logo}>
              <Activity size={22} color={colors.white} />
            </View>
            <View style={styles.flex1}>
              <Text style={styles.clinic}>{CLINIC.name}</Text>
              <Text style={styles.clinicSub}>{CLINIC.address}</Text>
              <Text style={styles.clinicSub}>{CLINIC.phone}</Text>
            </View>
          </View>

          <View style={styles.meta}>
            <View style={styles.flex1}>
              <Text style={styles.metaLabel}>Doctor</Text>
              <Text style={styles.metaValue}>{doctor.name}</Text>
              <Text style={styles.metaSub}>{doctor.qualification}</Text>
            </View>
            <View style={styles.flex1}>
              <Text style={styles.metaLabel}>Patient</Text>
              <Text style={styles.metaValue}>{patient.name}</Text>
              <Text style={styles.metaSub}>
                {[patient.patientCode, patient.gender, patient.dob ? `${ageFromDOB(patient.dob)} yrs` : null]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
          </View>
          <Text style={styles.date}>
            Date: {formatDate(rx.date)}
            {rx.version > 1 ? `  ·  Revision v${rx.version}` : ''}
          </Text>

          <Text style={styles.rx}>℞</Text>
          {rx.items.map((item, i) => (
            <View key={`${item.medicineId}-${i}`} style={styles.item}>
              <Text style={styles.itemName}>
                {i + 1}. {item.name}
              </Text>
              <Text style={styles.itemDose}>
                {item.dosage} · {item.frequency} · {item.duration}
              </Text>
              {item.instructions ? <Text style={styles.itemNote}>{item.instructions}</Text> : null}
            </View>
          ))}

          {rx.notes ? (
            <View style={styles.notes}>
              <Text style={styles.metaLabel}>Notes</Text>
              <Text style={styles.notesText}>{rx.notes}</Text>
            </View>
          ) : null}

          <View style={styles.sign}>
            <View style={styles.signLine} />
            <Text style={styles.metaSub}>{doctor.name}</Text>
          </View>
        </Card>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex1: {
    flex: 1,
  },
  pad: {
    padding: spacing.xl,
  },
  padHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: spacing.lg,
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  clinic: {
    ...typography.h3,
    color: colors.primaryDark,
  },
  clinicSub: {
    ...typography.small,
    marginTop: 1,
  },
  meta: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.lg,
  },
  metaLabel: {
    ...typography.small,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metaValue: {
    ...typography.bodyStrong,
    marginTop: 2,
  },
  metaSub: {
    ...typography.small,
    marginTop: 1,
  },
  date: {
    ...typography.caption,
    marginTop: spacing.md,
  },
  rx: {
    fontSize: 30,
    fontWeight: '700',
    color: colors.primary,
    marginTop: spacing.lg,
  },
  item: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemName: {
    ...typography.bodyStrong,
  },
  itemDose: {
    ...typography.body,
    fontSize: 14,
    marginTop: 2,
  },
  itemNote: {
    ...typography.caption,
    fontStyle: 'italic',
    marginTop: 2,
  },
  notes: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.secondary,
  },
  notesText: {
    ...typography.body,
    fontSize: 14,
    marginTop: 4,
  },
  sign: {
    alignItems: 'flex-end',
    marginTop: spacing.xxxl,
  },
  signLine: {
    width: 140,
    height: 1,
    backgroundColor: colors.textMuted,
    marginBottom: spacing.xs,
  },
  footer: {
    padding: spacing.xl,
    paddingTop: spacing.md,
    backgroundColor: colors.background,
  },
});
