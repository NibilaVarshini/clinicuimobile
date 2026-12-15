import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import {
  Phone,
  Mail,
  Droplet,
  MapPin,
  HeartPulse,
  FileText,
  ShieldAlert,
  Calendar,
  CalendarPlus,
  UserRound,
  Pencil,
} from 'lucide-react-native';
import {
  AppHeader,
  HeaderIconButton,
  Screen,
  Card,
  Avatar,
  InfoRow,
  SectionHeader,
  AppointmentCard,
  PrescriptionCard,
  ConsultationTimeline,
  LoadingIndicator,
  ErrorState,
  EmptyState,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import useDetail from './useDetail';
import patientService from '../../services/patientService';
import appointmentService from '../../services/appointmentService';
import consultationService from '../../services/consultationService';
import prescriptionService from '../../services/prescriptionService';
import doctorService from '../../services/doctorService';
import { PERMISSIONS } from '../../constants/permissions';
import { ROLES } from '../../constants/roles';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';
import { ageFromDOB, formatDate } from '../../utils/date';

export default function PatientDetailScreen({ navigation, route }) {
  const { user, can } = useAuth();
  const toast = useToast();
  const canSeeClinical = can(PERMISSIONS.CONSULTATION_VIEW);
  const canSeeRx = can(PERMISSIONS.PRESCRIPTION_VIEW);

  const { data, loading, error, reload } = useDetail(route, async id => {
    // Patients may only open their own record.
    if (user.role === ROLES.PATIENT && String(id) !== String(user.patientId)) {
      throw new Error('You do not have access to this record.');
    }
    const [patient, appointments, consultations, prescriptions, doctors] = await Promise.all([
      patientService.get(id),
      appointmentService.listByPatient(id),
      canSeeClinical ? consultationService.listByPatient(id) : Promise.resolve([]),
      canSeeRx ? prescriptionService.listByPatient(id) : Promise.resolve([]),
      doctorService.list(),
    ]);
    return { patient, appointments, consultations, prescriptions, doctorsById: Object.fromEntries(doctors.map(d => [d.id, d])) };
  });

  const call = async phone => {
    try {
      await Linking.openURL(`tel:${phone.replace(/\s/g, '')}`);
    } catch (e) {
      toast.error('Calling is not available on this device');
    }
  };

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Patient" back />
        <LoadingIndicator />
      </View>
    );
  }
  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Patient" back />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const { patient, appointments, consultations, prescriptions, doctorsById } = data;
  const assigned = doctorsById[patient.assignedDoctorId];
  const recentAppointments = [...appointments].reverse().slice(0, 4);
  // Records added by staff may leave these optional fields empty.
  const medicalHistory = patient.medicalHistory || [];
  const allergies = patient.allergies || [];
  const emergency = patient.emergencyContact || {};

  return (
    <View style={styles.flex}>
      <AppHeader
        title={patient.name}
        subtitle={patient.patientCode}
        back
        right={
          <>
            {can(PERMISSIONS.PATIENT_MANAGE) ? (
              <HeaderIconButton
                icon={Pencil}
                label="Edit patient"
                onPress={() => navigation.navigate(ROUTES.EDIT_PATIENT, { id: patient.id })}
                color={colors.primary}
              />
            ) : null}
            {can(PERMISSIONS.APPOINTMENT_CREATE) ? (
              <HeaderIconButton
                icon={CalendarPlus}
                label="Book appointment"
                onPress={() => navigation.navigate(ROUTES.ADD_APPOINTMENT, { patientId: patient.id })}
                color={colors.primary}
              />
            ) : null}
            <HeaderIconButton icon={Phone} label="Call patient" onPress={() => call(patient.phone)} color={colors.primary} />
          </>
        }
      />
      <Screen>
        <Card style={styles.hero}>
          <Avatar name={patient.name} size={64} />
          <View style={styles.heroText}>
            <Text style={styles.name}>{patient.name}</Text>
            <Text style={styles.sub}>
              {[patient.gender, `${ageFromDOB(patient.dob)} yrs`, patient.bloodGroup].filter(Boolean).join(' · ')}
            </Text>
            {patient.condition ? (
              <View style={styles.condition}>
                <HeartPulse size={14} color={colors.primaryDark} />
                <Text style={styles.conditionText} numberOfLines={2}>
                  {patient.condition}
                </Text>
              </View>
            ) : null}
          </View>
        </Card>

        <SectionHeader title="Personal information" />
        <Card>
          <InfoRow icon={Phone} label="Phone" value={patient.phone} />
          <InfoRow icon={Mail} label="Email" value={patient.email} />
          <InfoRow icon={Calendar} label="Date of birth" value={formatDate(patient.dob)} />
          <InfoRow icon={Droplet} label="Blood group" value={patient.bloodGroup} />
          <InfoRow icon={MapPin} label="Address" value={patient.address} />
          <InfoRow icon={UserRound} label="Assigned doctor" value={assigned?.name} />
          <InfoRow label="Registered" value={formatDate(patient.registeredOn)} last />
        </Card>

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
            <Text style={styles.muted}>No past medical history recorded.</Text>
          )}
          <View style={styles.allergy}>
            <ShieldAlert size={16} color={allergies.length ? colors.danger : colors.textMuted} />
            <Text style={[styles.allergyText, allergies.length ? styles.allergyRed : null]}>
              Allergies: {allergies.length ? allergies.join(', ') : 'None known'}
            </Text>
          </View>
        </Card>

        <SectionHeader title="Emergency contact" />
        <Card>
          <InfoRow
            label="Name"
            value={emergency.name ? (emergency.relation ? `${emergency.name} (${emergency.relation})` : emergency.name) : ''}
          />
          <InfoRow label="Phone" value={emergency.phone} last />
        </Card>

        {canSeeClinical ? (
          <>
            <SectionHeader title="Consultation history" />
            {consultations.length ? (
              <ConsultationTimeline items={consultations} doctorsById={doctorsById} />
            ) : (
              <EmptyState title="No consultations yet" />
            )}
          </>
        ) : null}

        {canSeeRx ? (
          <>
            <SectionHeader title="Prescriptions" />
            {prescriptions.length ? (
              prescriptions.map(rx => (
                <PrescriptionCard
                  key={rx.id}
                  prescription={rx}
                  doctor={doctorsById[rx.doctorId]}
                  onPress={() => navigation.navigate(ROUTES.PRESCRIPTION_DETAIL, { id: rx.id })}
                />
              ))
            ) : (
              <EmptyState title="No prescriptions yet" />
            )}
          </>
        ) : null}

        <SectionHeader title="Recent appointments" />
        {recentAppointments.length ? (
          recentAppointments.map(a => (
            <AppointmentCard
              key={a.id}
              appointment={a}
              doctor={doctorsById[a.doctorId]}
              onPress={() => navigation.push(ROUTES.APPOINTMENT_DETAIL, { id: a.id })}
            />
          ))
        ) : (
          <EmptyState title="No appointments yet" />
        )}

        {canSeeClinical ? (
          <>
            <SectionHeader title="Medical documents" />
            <Card padded={false}>
              {patient.documents.length ? (
                patient.documents.map((d, i) => (
                  <View key={d.id} style={[styles.doc, i < patient.documents.length - 1 && styles.docDivider]}>
                    <View style={styles.docIcon}>
                      <FileText size={18} color={colors.accent} />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.docName}>{d.name}</Text>
                      <Text style={styles.muted}>Uploaded {formatDate(d.uploadedOn)}</Text>
                    </View>
                  </View>
                ))
              ) : (
                <Text style={[styles.muted, styles.docEmpty]}>No documents uploaded.</Text>
              )}
            </Card>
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
  flex1: {
    flex: 1,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroText: {
    flex: 1,
    marginLeft: spacing.lg,
  },
  name: {
    ...typography.h3,
  },
  sub: {
    ...typography.caption,
    marginTop: 2,
  },
  condition: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    backgroundColor: colors.secondary,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  conditionText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryDark,
    flexShrink: 1,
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
  },
  muted: {
    ...typography.caption,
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
  },
  allergyRed: {
    color: colors.danger,
    fontWeight: '600',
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
  docName: {
    ...typography.bodyStrong,
    fontSize: 14,
  },
  docEmpty: {
    padding: spacing.lg,
  },
});
