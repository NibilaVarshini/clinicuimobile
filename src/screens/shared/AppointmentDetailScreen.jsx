import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CalendarDays, CalendarX, Clock, IndianRupee, FileText } from 'lucide-react-native';
import {
  AppHeader,
  Screen,
  Card,
  InfoRow,
  StatusBadge,
  SectionHeader,
  PatientCard,
  DoctorCard,
  PrimaryButton,
  LoadingIndicator,
  ErrorState,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useConfirm from '../../hooks/useConfirm';
import useToast from '../../hooks/useToast';
import useDetail from './useDetail';
import appointmentService from '../../services/appointmentService';
import { APPOINTMENT_STATUS } from '../../constants/appointmentStatus';
import { ROLES } from '../../constants/roles';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing, typography } from '../../theme';
import { formatDate, formatTime } from '../../utils/date';

/** Statuses a patient may still cancel (the server also enforces a cut-off before the start time). */
const PATIENT_CANCELLABLE = [APPOINTMENT_STATUS.PENDING, APPOINTMENT_STATUS.CONFIRMED];

export default function AppointmentDetailScreen({ navigation, route }) {
  const { user } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();
  const [cancelling, setCancelling] = useState(false);
  const isPatient = user.role === ROLES.PATIENT;

  // The server only returns appointments the user may see (404 otherwise),
  // and includes the patient and doctor.
  const { data, loading, error, reload } = useDetail(route, async id => {
    const appointment = await appointmentService.get(id);
    return { appointment, patient: appointment.patient, doctor: appointment.doctor };
  });

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Appointment" back />
        <LoadingIndicator />
      </View>
    );
  }
  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Appointment" back />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const { appointment, patient, doctor } = data;
  const canCancel = isPatient && PATIENT_CANCELLABLE.includes(appointment.status);

  const cancel = async () => {
    const ok = await confirm({
      title: 'Cancel appointment?',
      message: `Your visit on ${formatDate(appointment.date)} at ${formatTime(appointment.time)} will be cancelled.`,
      confirmText: 'Cancel appointment',
      cancelText: 'Keep it',
      destructive: true,
    });
    if (!ok) return;
    setCancelling(true);
    try {
      await appointmentService.cancel(appointment.id, 'Cancelled by the patient from the app');
      toast.success('Appointment cancelled');
      reload();
    } catch (e) {
      toast.error(e.message || 'Could not cancel the appointment');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <View style={styles.flex}>
      <AppHeader title="Appointment" subtitle={formatDate(appointment.date)} back />
      <Screen>
        <Card style={styles.hero}>
          <StatusBadge status={appointment.status} />
          <Text style={styles.reason}>{appointment.reason || 'Appointment'}</Text>
          <View style={styles.when}>
            <CalendarDays size={16} color={colors.primary} />
            <Text style={styles.whenText}>{formatDate(appointment.date)}</Text>
            <Clock size={16} color={colors.primary} style={styles.gap} />
            <Text style={styles.whenText}>
              {formatTime(appointment.time)}
              {appointment.endTime ? ` – ${formatTime(appointment.endTime)}` : ''}
            </Text>
          </View>
        </Card>

        <SectionHeader title="Details" />
        <Card>
          <InfoRow icon={FileText} label="Reason" value={appointment.reason || '—'} />
          <InfoRow icon={IndianRupee} label="Fee" value={appointment.fee ? `₹${appointment.fee}` : '—'} />
          {appointment.cancellationReason ? (
            <InfoRow label="Cancellation reason" value={appointment.cancellationReason} />
          ) : null}
          <InfoRow label="Booked on" value={appointment.createdAt ? formatDate(appointment.createdAt) : '—'} last />
        </Card>

        {canCancel ? (
          <PrimaryButton
            title="Cancel appointment"
            icon={CalendarX}
            variant="dangerOutline"
            onPress={cancel}
            loading={cancelling}
            style={styles.cancel}
            testID="appointment-cancel"
          />
        ) : null}

        {!isPatient && patient ? (
          <>
            <SectionHeader title="Patient" />
            <PatientCard patient={patient} onPress={() => navigation.push(ROUTES.PATIENT_DETAIL, { id: patient.id })} />
          </>
        ) : null}

        {doctor ? (
          <>
            <SectionHeader title="Doctor" />
            <DoctorCard doctor={doctor} onPress={() => navigation.push(ROUTES.DOCTOR_DETAIL, { id: doctor.id })} />
          </>
        ) : null}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  hero: {
    paddingVertical: spacing.xl,
  },
  reason: {
    ...typography.h2,
    marginTop: spacing.md,
  },
  when: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  whenText: {
    ...typography.bodyStrong,
    marginLeft: 6,
  },
  gap: {
    marginLeft: spacing.lg,
  },
  cancel: {
    marginTop: spacing.lg,
  },
});
