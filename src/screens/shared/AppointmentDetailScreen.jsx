import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CalendarDays, CalendarX, Clock, IndianRupee, FileText, Stethoscope, Pill, NotebookPen, Pencil, ShieldAlert, UserCheck, UserX } from 'lucide-react-native';
import {
  AppHeader,
  Screen,
  Card,
  InfoRow,
  StatusBadge,
  SectionHeader,
  PatientAssessmentSections,
  VisitVitals,
  PatientCard,
  DoctorCard,
  PrimaryButton,
  LoadingIndicator,
  ErrorState,
  EmptyState,
  ConsultationTimeline,
  PrescriptionCard,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useConfirm from '../../hooks/useConfirm';
import useToast from '../../hooks/useToast';
import useDetail from './useDetail';
import appointmentService from '../../services/appointmentService';
import consultationService, { CONSULTATION_STATUS } from '../../services/consultationService';
import prescriptionService from '../../services/prescriptionService';
import patientService from '../../services/patientService';
import doctorService from '../../services/doctorService';
import { PERMISSIONS } from '../../constants/permissions';
import { APPOINTMENT_STATUS } from '../../constants/appointmentStatus';
import { ROLES } from '../../constants/roles';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing, typography, radius } from '../../theme';
import { formatDate, formatTime, todayISO } from '../../utils/date';

/** Statuses a patient may still cancel (the server also enforces a cut-off before the start time). */
const PATIENT_CANCELLABLE = [APPOINTMENT_STATUS.PENDING, APPOINTMENT_STATUS.CONFIRMED];

/** Appointment statuses the server accepts a consultation for. */
const CONSULTABLE = [APPOINTMENT_STATUS.WAITING, APPOINTMENT_STATUS.IN_CONSULTATION, APPOINTMENT_STATUS.COMPLETED];
const AWAITING_CHECK_IN = [APPOINTMENT_STATUS.PENDING, APPOINTMENT_STATUS.CONFIRMED];

/** True once the visit's start time has passed (No Show is only allowed then; the server checks too). */
const hasStarted = appointment => {
  if (!appointment.date || !appointment.time) return false;
  const start = new Date(`${appointment.date}T${appointment.time}:00`);
  return !Number.isNaN(start.getTime()) && start.getTime() <= Date.now();
};

const consultationBadge = status =>
  status === CONSULTATION_STATUS.COMPLETED ? 'completed' : status === CONSULTATION_STATUS.DRAFT ? 'pending' : 'in_consultation';

export default function AppointmentDetailScreen({ navigation, route }) {
  const { user, can } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();
  const [cancelling, setCancelling] = useState(false);
  const [statusBusy, setStatusBusy] = useState(null); // 'checkIn' | 'confirm' | 'noShow'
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

    const patientId = appointment.patient?.id || appointment.patientId;
    const canSeeClinical = user.role === ROLES.DOCTOR || user.role === ROLES.ADMIN;
    const [patientRecord, consultations, prescriptions, doctors] = await Promise.all([
      patientId ? patientService.get(patientId).catch(() => appointment.patient || null) : Promise.resolve(appointment.patient || null),
      canSeeClinical && patientId ? consultationService.listByPatient(patientId).catch(() => []) : Promise.resolve([]),
      canSeeClinical && patientId ? prescriptionService.listByPatient(patientId).catch(() => []) : Promise.resolve([]),
      canSeeClinical ? doctorService.list().catch(() => []) : Promise.resolve([]),
    ]);

    return {
      appointment,
      consultation,
      patient: patientRecord || appointment.patient,
      doctor: appointment.doctor,
      consultations,
      prescriptions,
      doctorsById: Object.fromEntries(doctors.map(d => [d.id, d])),
    };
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

  const { appointment, consultation, patient, doctor, consultations = [], prescriptions = [], doctorsById = {} } = data;
  const isDoctorView = user.role === ROLES.DOCTOR;
  const isNurse = user.role === ROLES.NURSE;
  // Vitals: the nurse records them after check-in, before the consultation starts
  // (the server enforces this); afterwards the doctor adjusts them in the notes.
  const vitals = appointment.vitals;
  const consultationStarted = !!(appointment.consultation || consultation);
  const canEditVitals =
    can(PERMISSIONS.VITALS_EDIT) && appointment.status === APPOINTMENT_STATUS.WAITING && !consultationStarted;
  const showVitals =
    (isNurse || isDoctorView || user.role === ROLES.ADMIN) &&
    (!!vitals || CONSULTABLE.includes(appointment.status) || (isNurse && AWAITING_CHECK_IN.includes(appointment.status)));
  let vitalsLockedHint = '';
  if (isNurse && !canEditVitals) {
    vitalsLockedHint = AWAITING_CHECK_IN.includes(appointment.status)
      ? 'Vitals can be recorded once the front desk checks the patient in.'
      : consultationStarted
        ? 'The consultation has started. The doctor updates vitals in the consultation notes.'
        : '';
  }
  const saveVitals = async values => {
    await appointmentService.saveVitals(appointment.id, values);
    toast.success('Vitals saved');
    reload();
  };
  const medicalHistory = patient?.medicalHistory || [];
  const allergies = patient?.allergies || [];
  const documents = patient?.documents || [];
  const notes = consultations
    .map(c => ({
      id: c.id,
      date: c.date,
      text: [c.doctorNotes, c.observations, c.recommendations].filter(Boolean).join(' · '),
    }))
    .filter(n => n.text);
  if (consultation?.doctorNotes && !notes.some(n => n.id === consultation.id)) {
    notes.unshift({
      id: consultation.id,
      date: consultation.date,
      text: consultation.doctorNotes,
    });
  }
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

  // Front desk workflow (server rules): Booked -> Confirmed (staff, own doctor) ->
  // Checked In (staff, from the visit day); No Show (staff, own doctor) after the start time.
  const isStaff = user.role === ROLES.ADMIN || user.role === ROLES.RECEPTIONIST;
  const isOwnDoctor =
    user.role === ROLES.DOCTOR && user.doctorId != null && String(user.doctorId) === appointment.doctorId;
  const awaitingCheckIn = AWAITING_CHECK_IN.includes(appointment.status);
  const onVisitDay = !!appointment.date && appointment.date <= todayISO();
  const canCheckIn = isStaff && awaitingCheckIn && onVisitDay;
  const canConfirm = (isStaff || isOwnDoctor) && appointment.status === APPOINTMENT_STATUS.PENDING;
  const canNoShow = (isStaff || isOwnDoctor) && awaitingCheckIn && hasStarted(appointment);
  const showFrontDesk = canCheckIn || canConfirm || canNoShow || (isStaff && awaitingCheckIn);

  const runStatus = async (key, action, message) => {
    if (statusBusy) return;
    setStatusBusy(key);
    try {
      await action();
      toast.success(message);
    } catch (e) {
      toast.error(e.message || 'Could not update the appointment');
    } finally {
      setStatusBusy(null);
      // Also after a failure: a Booked check-in may have been confirmed before the second step failed.
      reload();
    }
  };

  const checkIn = () =>
    runStatus('checkIn', () => appointmentService.checkIn(appointment.id, appointment.status), 'Patient checked in');

  const confirmVisit = () =>
    runStatus(
      'confirm',
      () => appointmentService.setStatus(appointment.id, APPOINTMENT_STATUS.CONFIRMED),
      'Appointment confirmed',
    );

  const markNoShow = async () => {
    const ok = await confirm({
      title: 'Mark as no show?',
      message: `${appointment.patient?.name || 'The patient'} did not come for the visit at ${formatTime(appointment.time)}.`,
      confirmText: 'Mark no show',
      destructive: true,
    });
    if (!ok) return;
    runStatus('noShow', () => appointmentService.setStatus(appointment.id, APPOINTMENT_STATUS.NO_SHOW), 'Marked as no show');
  };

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

        {showVitals ? (
          <>
            <SectionHeader title="Vitals" />
            <VisitVitals vitals={vitals} canEdit={canEditVitals} onSave={saveVitals} lockedHint={vitalsLockedHint} />
          </>
        ) : null}

        {showFrontDesk ? (
          <>
            <SectionHeader title="Front desk" />
            <Card>
              {isStaff && awaitingCheckIn && !onVisitDay ? (
                <Text style={styles.hint}>Check-in opens on the day of the visit.</Text>
              ) : null}
              {canCheckIn ? (
                <PrimaryButton
                  title="Check in"
                  icon={UserCheck}
                  onPress={checkIn}
                  loading={statusBusy === 'checkIn'}
                  disabled={!!statusBusy && statusBusy !== 'checkIn'}
                  testID="appointment-check-in"
                />
              ) : null}
              {canConfirm || canNoShow ? (
                <View style={styles.buttonRow}>
                  {canConfirm ? (
                    <PrimaryButton
                      title="Confirm"
                      variant="outline"
                      size="sm"
                      onPress={confirmVisit}
                      loading={statusBusy === 'confirm'}
                      disabled={!!statusBusy && statusBusy !== 'confirm'}
                      style={styles.flexButton}
                      testID="appointment-confirm"
                    />
                  ) : null}
                  {canNoShow ? (
                    <PrimaryButton
                      title="No show"
                      icon={UserX}
                      variant="dangerOutline"
                      size="sm"
                      onPress={markNoShow}
                      loading={statusBusy === 'noShow'}
                      disabled={!!statusBusy && statusBusy !== 'noShow'}
                      style={styles.flexButton}
                      testID="appointment-no-show"
                    />
                  ) : null}
                </View>
              ) : null}
            </Card>
          </>
        ) : null}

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

        {isDoctorView && patient?.id ? (
          // The patient's chart: complaints, history, examination (incl. palpation), diagnosis.
          <PatientAssessmentSections patientId={patient.id} canEdit={isDoctorView} />
        ) : null}

        {isDoctorView && patient ? (
          <>
            <SectionHeader title="Medical history" />
            <Card>
              {medicalHistory.length ? (
                medicalHistory.map(h => (
                  <View key={h} style={styles.bullet}>
                    <View style={styles.dot} />
                    <Text style={styles.bulletText}>{h}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.hint}>No past medical history recorded.</Text>
              )}
              <View style={styles.allergy}>
                <ShieldAlert size={16} color={allergies.length ? colors.danger : colors.textMuted} />
                <Text style={[styles.allergyText, allergies.length ? styles.allergyRed : null]}>
                  Allergies: {allergies.length ? allergies.join(', ') : 'None known'}
                </Text>
              </View>
            </Card>

            <SectionHeader title="Consultation history" />
            {consultations.length ? (
              <ConsultationTimeline
                items={consultations}
                doctorsById={doctorsById}
                onPressItem={c => navigation.push(ROUTES.CONSULTATION, { appointmentId: c.appointmentId })}
              />
            ) : (
              <EmptyState title="No consultations yet" />
            )}

            <SectionHeader title="Overall prescriptions" />
            {prescriptions.length ? (
              prescriptions.map(rxItem => (
                <PrescriptionCard
                  key={rxItem.id}
                  prescription={rxItem}
                  doctor={doctorsById[rxItem.doctorId]}
                  onPress={() => navigation.push(ROUTES.PRESCRIPTION_DETAIL, { id: rxItem.id })}
                />
              ))
            ) : (
              <EmptyState title="No prescriptions yet" />
            )}

            <SectionHeader title="Patient notes" />
            {notes.length ? (
              notes.map(n => (
                <Card key={n.id} style={styles.noteCard}>
                  <Text style={styles.noteDate}>{n.date ? formatDate(n.date) : 'Note'}</Text>
                  <Text style={styles.noteText}>{n.text}</Text>
                </Card>
              ))
            ) : (
              <Card>
                <Text style={styles.hint}>No clinical notes recorded for this patient yet.</Text>
              </Card>
            )}

            <SectionHeader title="Medical documents" />
            <Card padded={false}>
              {documents.length ? (
                documents.map((d, i) => (
                  <View key={d.id || `${d.name}-${i}`} style={[styles.doc, i < documents.length - 1 && styles.docDivider]}>
                    <View style={styles.docIcon}>
                      <FileText size={18} color={colors.accent} />
                    </View>
                    <View style={styles.docText}>
                      <Text style={styles.docName}>{d.name}</Text>
                      <Text style={styles.hint}>Uploaded {d.uploadedOn ? formatDate(d.uploadedOn) : '—'}</Text>
                    </View>
                  </View>
                ))
              ) : (
                <Text style={[styles.hint, styles.docEmpty]}>No documents uploaded.</Text>
              )}
            </Card>
          </>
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
  bullet: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginRight: spacing.sm,
  },
  bulletText: {
    ...typography.body,
    fontSize: 14,
    flex: 1,
  },
  allergy: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  allergyText: {
    marginLeft: spacing.sm,
    ...typography.caption,
    flex: 1,
  },
  allergyRed: {
    color: colors.danger,
    fontWeight: '600',
  },
  noteCard: {
    marginBottom: spacing.sm,
  },
  noteDate: {
    ...typography.caption,
    marginBottom: 4,
  },
  noteText: {
    ...typography.body,
    fontSize: 14,
  },
  doc: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
  },
  docDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  docIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.infoLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  docText: {
    flex: 1,
  },
  docName: {
    ...typography.bodyStrong,
    fontSize: 14,
  },
  docEmpty: {
    padding: spacing.lg,
  },
});
