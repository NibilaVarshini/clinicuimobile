import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Phone, Mail, Briefcase, BadgeCheck, Clock, IndianRupee, Star, CalendarDays, Pencil } from 'lucide-react-native';
import {
  AppHeader,
  HeaderIconButton,
  Screen,
  Card,
  Avatar,
  InfoRow,
  StatusBadge,
  SectionHeader,
  AppointmentCard,
  LoadingIndicator,
  ErrorState,
  EmptyState,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import useDetail from './useDetail';
import doctorService from '../../services/doctorService';
import appointmentService from '../../services/appointmentService';
import patientService from '../../services/patientService';
import { PERMISSIONS, canEditSchedule } from '../../constants/permissions';
import { ROLES } from '../../constants/roles';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';
import { todayISO } from '../../utils/date';
import { DAY_SHORT, WEEK_ORDER, emptyWeek, isWorkingDay, summarizeDay } from '../../utils/schedule';

export default function DoctorDetailScreen({ navigation, route }) {
  const { user, can } = useAuth();
  const toast = useToast();
  const showSchedule = user.role !== ROLES.PATIENT;

  const { data, loading, error, reload } = useDetail(route, async id => {
    const [doctor, week, appointments, patients] = await Promise.all([
      doctorService.get(id),
      // A missing schedule (e.g. 404 for an inactive doctor) must not block the page.
      doctorService.getSchedule(id).catch(() => emptyWeek()),
      showSchedule ? appointmentService.listByDoctor(id) : Promise.resolve([]),
      showSchedule ? patientService.list() : Promise.resolve([]),
    ]);
    const today = todayISO();
    return {
      doctor,
      week,
      todays: appointments.filter(a => a.date === today && a.status !== 'cancelled'),
      patientsById: Object.fromEntries(patients.map(p => [p.id, p])),
    };
  });

  const open = async url => {
    try {
      await Linking.openURL(url);
    } catch (e) {
      toast.error('No app available for this action');
    }
  };

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Doctor" back />
        <LoadingIndicator />
      </View>
    );
  }
  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Doctor" back />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const { doctor, week, todays, patientsById } = data;
  const workingDays = WEEK_ORDER.filter(d => isWorkingDay(week[d]));

  return (
    <View style={styles.flex}>
      <AppHeader
        title={doctor.name}
        subtitle={doctor.specialization}
        back
        right={
          <>
            {can(PERMISSIONS.DOCTOR_MANAGE) ? (
              <HeaderIconButton
                icon={Pencil}
                label="Edit doctor"
                color={colors.primary}
                onPress={() => navigation.navigate(ROUTES.EDIT_DOCTOR, { id: doctor.id })}
              />
            ) : null}
            {doctor.phone ? (
              <HeaderIconButton
                icon={Phone}
                label="Call doctor"
                color={colors.primary}
                onPress={() => open(`tel:${doctor.phone.replace(/\s/g, '')}`)}
              />
            ) : null}
          </>
        }
      />
      <Screen>
        <Card style={styles.hero}>
          <Avatar name={doctor.name} size={80} />
          <Text style={styles.name}>{doctor.name}</Text>
          <Text style={styles.spec}>{doctor.specialization}</Text>
          <View style={styles.heroRow}>
            <StatusBadge status={doctor.status === 'inactive' ? 'inactive' : doctor.availability} />
            <View style={styles.rating}>
              <Star size={14} color={colors.warning} fill={colors.warning} />
              <Text style={styles.ratingText}>{doctor.rating}</Text>
            </View>
          </View>
        </Card>

        <SectionHeader title="Details" />
        <Card>
          <InfoRow icon={BadgeCheck} label="Qualification" value={doctor.qualification} />
          <InfoRow icon={Briefcase} label="Experience" value={`${doctor.experienceYears} years`} />
          <InfoRow icon={IndianRupee} label="Consultation fee" value={`₹${doctor.consultationFee}`} />
          <InfoRow icon={Phone} label="Phone" value={doctor.phone} />
          <InfoRow icon={Mail} label="Email" value={doctor.email} last />
        </Card>

        <SectionHeader
          title="Weekly schedule"
          actionLabel={canEditSchedule(user, can, doctor.id) ? 'Edit' : undefined}
          onAction={() => navigation.navigate(ROUTES.EDIT_DOCTOR_SCHEDULE, { id: doctor.id, name: doctor.name })}
        />
        <Card>
          <View style={styles.days}>
            {WEEK_ORDER.map(d => {
              const on = isWorkingDay(week[d]);
              return (
                <View key={d} style={[styles.day, on && styles.dayOn]}>
                  <Text style={[styles.dayText, on && styles.dayTextOn]}>{DAY_SHORT[d]}</Text>
                </View>
              );
            })}
          </View>
          {workingDays.length ? (
            workingDays.map(d => (
              <View key={d} style={styles.hours}>
                <Clock size={16} color={colors.primary} />
                <Text style={styles.hoursDay}>{DAY_SHORT[d]}</Text>
                <Text style={styles.hoursText}>{summarizeDay(week[d])}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.noHours}>No working hours set yet.</Text>
          )}
        </Card>

        {showSchedule ? (
          <>
            <SectionHeader title={`Today's appointments (${todays.length})`} />
            {todays.length ? (
              todays.map(a => (
                <AppointmentCard
                  key={a.id}
                  appointment={a}
                  patient={patientsById[a.patientId]}
                  onPress={() => navigation.push(ROUTES.APPOINTMENT_DETAIL, { id: a.id })}
                />
              ))
            ) : (
              <EmptyState icon={CalendarDays} title="No appointments today" />
            )}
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
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  name: {
    ...typography.h2,
    marginTop: spacing.md,
  },
  spec: {
    color: colors.primaryDark,
    fontWeight: '600',
    marginTop: 2,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    marginLeft: 4,
    fontWeight: '700',
    color: colors.text,
  },
  days: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  day: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayOn: {
    backgroundColor: colors.primary,
  },
  dayText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  dayTextOn: {
    color: colors.white,
  },
  hours: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: spacing.md,
  },
  hoursDay: {
    ...typography.body,
    fontSize: 14,
    fontWeight: '700',
    width: 40,
    marginLeft: spacing.sm,
  },
  hoursText: {
    ...typography.body,
    fontSize: 14,
    flex: 1,
  },
  noHours: {
    ...typography.small,
    marginTop: spacing.lg,
  },
});
