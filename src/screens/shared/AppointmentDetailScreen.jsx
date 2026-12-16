import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CalendarDays, CalendarX, Clock, IndianRupee, FileText, Stethoscope, Pill, NotebookPen, Pencil } from 'lucide-react-native';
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
import consultationService, { CONSULTATION_STATUS } from '../../services/consultationService';
import { PERMISSIONS } from '../../constants/permissions';
import { APPOINTMENT_STATUS } from '../../constants/appointmentStatus';
import { ROLES } from '../../constants/roles';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing, typography } from '../../theme';
import { formatDate, formatTime } from '../../utils/date';

/** Statuses a patient may still cancel (the server also enforces a cut-off before the start time). */
const PATIENT_CANCELLABLE = [APPOINTMENT_STATUS.PENDING, APPOINTMENT_STATUS.CONFIRMED];

/** Appointment statuses the server accepts a consultation for. */
const CONSULTABLE = [APPOINTMENT_STATUS.WAITING, APPOINTMENT_STATUS.IN_CONSULTATION, APPOINTMENT_STATUS.COMPLETED];
const AWAITING_CHECK_IN = [APPOINTMENT_STATUS.PENDING, APPOINTMENT_STATUS.CONFIRMED];

const consultationBadge = status =>
  status === CONSULTATION_STATUS.COMPLETED ? 'completed' : status === CONSULTATION_STATUS.DRAFT ? 'pending' : 'in_consultation';

export default function AppointmentDetailScreen({ navigation, route }) {
  const { user, can } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();
  const [cancelling, setCancelling] = useState(false);
  const isPatient = user.role === ROLES.PATIENT;

  // The server only returns appointments the user may see (404 otherwise),
  // and includes the patient and doctor.
  const { data, loading, error, reload } = useDetail(route, async id => {
    const appointment = await appointmentService.get(id);
    // Patients only receive a consultation once it is completed. A failed load
    // must not hide the appointment itself.
    const consultation = appointment.consultation?.id
      ? await consultationService.get(appointment.consultation.id).catch(() => null)
      : null;
    return { appointment, consultation, patient: appointment.patient, doctor: appointment.doctor };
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

  const { appointment, consultation, patient, doctor } = data;
  const canCancel = isPatient && PATIENT_CANCELLABLE.includes(appointment.status);
  // Admin may document any visit; a doctor only their own (the server checks too).
  const canWriteNotes =
    can(PERMISSIONS.CONSULTATION_EDIT) &&
    (user.role === ROLES.ADMIN || (user.doctorId != null && String(user.doctorId) === appointment.doctorId));
  const canWriteRx = canWriteNotes && can(PERMISSIONS.PRESCRIPTION_EDIT);
  const rx = consultation?.prescription;
  const openNotes = () => navigation.navigate(ROUTES.CONSULTATION, { appointmentId: appointment.id });
  const openRx = () => navigation.push(ROUTES.PRESCRIPTION_DETAIL, { id: rx.id });
  const editRx = () => navigation.navigate(ROUTES.EDIT_PRESCRIPTION, { consultationId: consultation.id });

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

        {canWriteNotes ? (
          <>
            <SectionHeader title="Consultation" />
            {consultation ? (
              <Card>
                <View style={styles.consultHeader}>
                  <StatusBadge status={consultationBadge(consultation.status)} label={consultation.status} />
                  {consultation.version > 1 ? <Text style={styles.version}>v{consultation.version}</Text> : null}
                </View>
                <InfoRow icon={FileText} label="Chief complaint" value={consultation.chiefComplaint || '—'} />
                <InfoRow icon={Stethoscope} label="Diagnosis" value={consultation.diagnosis || '—'} last />
                <PrimaryButton
                  title={consultation.status === CONSULTATION_STATUS.COMPLETED ? 'Open notes' : 'Continue notes'}
                  icon={NotebookPen}
                  variant="outline"
                  size="sm"
                  onPress={openNotes}
                  style={styles.cardButton}
                  testID="appointment-open-notes"
                />
              </Card>
            ) : CONSULTABLE.includes(appointment.status) ? (
              <Card>
                <Text style={styles.hint}>No notes have been recorded for this visit yet.</Text>
                <PrimaryButton
                  title="Start consultation"
                  icon={Stethoscope}
                  onPress={openNotes}
                  style={styles.cardButton}
                  testID="appointment-start-consultation"
                />
              </Card>
            ) : AWAITING_CHECK_IN.includes(appointment.status) ? (
              <Card>
                <Text style={styles.hint}>
                  The patient needs to be checked in at the front desk before the consultation.
                </Text>
              </Card>
            ) : null}

            {consultation && canWriteRx ? (
              <>
                <SectionHeader title="Prescription" />
                <Card>
                  {rx ? (
                    <>
                      <View style={styles.rxRow}>
                        <Pill size={20} color={colors.primary} />
                        <Text style={styles.rxText}>
                          {rx.itemCount != null
                            ? `${rx.itemCount} medicine${rx.itemCount === 1 ? '' : 's'} prescribed`
                            : 'Prescription written'}
                        </Text>
                      </View>
                      <View style={styles.buttonRow}>
                        <PrimaryButton title="View" variant="outline" size="sm" onPress={openRx} style={styles.flexButton} />
                        <PrimaryButton title="Edit" icon={Pencil} size="sm" onPress={editRx} style={styles.flexButton} />
                      </View>
                    </>
                  ) : consultation.status === CONSULTATION_STATUS.DRAFT ? (
                    <Text style={styles.hint}>Save the notes as in progress before writing a prescription.</Text>
                  ) : (
                    <>
                      <Text style={styles.hint}>No prescription yet.</Text>
                      <PrimaryButton
                        title="Add prescription"
                        icon={Pill}
                        onPress={editRx}
                        style={styles.cardButton}
                        testID="appointment-add-prescription"
                      />
                    </>
                  )}
                </Card>
              </>
            ) : null}
          </>
        ) : null}

        {isPatient && consultation ? (
          <>
            <SectionHeader title="Doctor's notes" />
            <Card>
              {consultation.chiefComplaint ? (
                <InfoRow icon={FileText} label="Your complaint" value={consultation.chiefComplaint} />
              ) : null}
              <InfoRow icon={Stethoscope} label="Diagnosis" value={consultation.diagnosis || '—'} />
              <InfoRow
                icon={NotebookPen}
                label="Treatment advice"
                value={consultation.recommendations || '—'}
                last
              />
              {rx ? (
                <PrimaryButton
                  title="View prescription"
                  icon={Pill}
                  variant="outline"
                  size="sm"
                  onPress={openRx}
                  style={styles.cardButton}
                  testID="appointment-view-prescription"
                />
              ) : null}
            </Card>
          </>
        ) : null}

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
  consultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  version: {
    ...typography.small,
  },
  hint: {
    ...typography.body,
    fontSize: 14,
  },
  cardButton: {
    marginTop: spacing.md,
  },
  rxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rxText: {
    ...typography.bodyStrong,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  flexButton: {
    flex: 1,
  },
});
