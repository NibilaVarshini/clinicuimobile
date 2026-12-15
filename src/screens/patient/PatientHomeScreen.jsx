import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CalendarClock, ClipboardList, Pill, CalendarHeart, Dumbbell } from 'lucide-react-native';
import DashboardHeader from '../shared/DashboardHeader';
import {
  Screen,
  Card,
  SectionHeader,
  AppointmentCard,
  PrescriptionCard,
  LoadingIndicator,
  ErrorState,
  EmptyState,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import { PERMISSIONS } from '../../constants/permissions';
import { getPatientDashboard } from '../../services/dashboardService';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';
import { formatDate } from '../../utils/date';

function InfoTile({ icon: Icon, label, value, sub, color = colors.primary, tint = colors.secondary }) {
  return (
    <Card style={styles.tile}>
      <View style={[styles.tileIcon, { backgroundColor: tint }]}>
        <Icon size={18} color={color} />
      </View>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue} numberOfLines={2}>
        {value}
      </Text>
      {sub ? <Text style={styles.tileSub} numberOfLines={1}>{sub}</Text> : null}
    </Card>
  );
}

export default function PatientHomeScreen({ navigation }) {
  const { user, can } = useAuth();
  const canBook = can(PERMISSIONS.APPOINTMENT_CREATE);
  const { data, loading, error, reload, refresh, refreshing } = useAsync(
    () => getPatientDashboard(user.patientId),
    [user.patientId],
  );
  const header = <DashboardHeader subtitle="How are you feeling today?" />;

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        {header}
        <LoadingIndicator />
      </View>
    );
  }
  if (error && !data) {
    return (
      <View style={styles.flex}>
        {header}
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const { nextAppointment, lastConsultation, recentPrescription, activePlan, nextFollowUp } = data;
  const doctorsById = Object.fromEntries(data.doctors.map(d => [d.id, d]));
  const progress = activePlan ? activePlan.completedSessions / activePlan.totalSessions : 0;

  return (
    <View style={styles.flex}>
      {header}
      <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={styles.content}>
        {activePlan ? (
          <Card style={styles.planCard}>
            <View style={styles.planTop}>
              <View style={styles.planIcon}>
                <Dumbbell size={22} color={colors.white} />
              </View>
              <View style={styles.flexText}>
                <Text style={styles.planLabel}>Active treatment plan</Text>
                <Text style={styles.planTitle}>{activePlan.title}</Text>
              </View>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${progress * 100}%` }]} />
            </View>
            <Text style={styles.planSub}>
              {activePlan.completedSessions} of {activePlan.totalSessions} sessions · {activePlan.frequency}
            </Text>
          </Card>
        ) : (
          <Card style={styles.planCard}>
            <Text style={styles.planTitle}>Welcome to PhysioCare</Text>
            <Text style={styles.planSub}>Your treatment plan will appear here after your first consultation.</Text>
          </Card>
        )}

        <SectionHeader
          title="Upcoming appointment"
          actionLabel="View all"
          onAction={() => navigation.getParent()?.navigate(ROUTES.TAB_APPOINTMENTS)}
        />
        {nextAppointment ? (
          <AppointmentCard
            appointment={nextAppointment}
            doctor={nextAppointment.doctor || doctorsById[nextAppointment.doctorId]}
            onPress={() => navigation.navigate(ROUTES.APPOINTMENT_DETAIL, { id: nextAppointment.id })}
          />
        ) : (
          <EmptyState
            icon={CalendarClock}
            title="No upcoming appointments"
            message={canBook ? 'Book your next visit in a few taps.' : 'Call the clinic to book your next visit.'}
            actionLabel={canBook ? 'Book appointment' : undefined}
            onAction={canBook ? () => navigation.navigate(ROUTES.ADD_APPOINTMENT) : undefined}
          />
        )}

        <View style={styles.tiles}>
          <InfoTile
            icon={ClipboardList}
            label="Last consultation"
            value={lastConsultation ? formatDate(lastConsultation.date) : 'None yet'}
            sub={lastConsultation?.diagnosis}
            color={colors.info}
            tint={colors.infoLight}
          />
          <InfoTile
            icon={CalendarHeart}
            label="Next follow-up"
            value={nextFollowUp ? formatDate(nextFollowUp) : 'Not scheduled'}
            sub={activePlan ? doctorsById[activePlan.doctorId]?.name : undefined}
            color={colors.warning}
            tint={colors.warningLight}
          />
        </View>

        <SectionHeader
          title="Recent prescription"
          actionLabel="History"
          onAction={() => navigation.getParent()?.navigate(ROUTES.TAB_PRESCRIPTIONS)}
        />
        {recentPrescription ? (
          <PrescriptionCard
            prescription={recentPrescription}
            doctor={doctorsById[recentPrescription.doctorId]}
            onPress={() => navigation.navigate(ROUTES.PRESCRIPTION_DETAIL, { id: recentPrescription.id })}
          />
        ) : (
          <EmptyState icon={Pill} title="No prescriptions yet" />
        )}

        {activePlan?.exercises?.length ? (
          <>
            <SectionHeader title="Today's exercises" />
            <Card padded={false}>
              {activePlan.exercises.map((ex, i) => (
                <View key={ex.exerciseId} style={[styles.exercise, i < activePlan.exercises.length - 1 && styles.divider]}>
                  <View style={styles.exerciseIcon}>
                    <Dumbbell size={16} color={colors.primary} />
                  </View>
                  <View style={styles.flexText}>
                    <Text style={styles.exerciseName}>{ex.name}</Text>
                    <Text style={styles.exerciseReps}>
                      {ex.reps}
                      {ex.instructions ? ` · ${ex.instructions}` : ''}
                    </Text>
                  </View>
                </View>
              ))}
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
  flexText: {
    flex: 1,
  },
  content: {
    paddingTop: spacing.md,
  },
  planCard: {
    backgroundColor: colors.primary,
  },
  planTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  planIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  planLabel: {
    color: colors.primaryLight,
    fontSize: 12,
    fontWeight: '600',
  },
  planTitle: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 2,
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginTop: spacing.lg,
    overflow: 'hidden',
  },
  fill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.white,
  },
  planSub: {
    color: colors.primaryLight,
    fontSize: 13,
    marginTop: spacing.sm,
  },
  tiles: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  tile: {
    flex: 1,
  },
  tileIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  tileLabel: {
    ...typography.small,
  },
  tileValue: {
    ...typography.title,
    marginTop: 2,
  },
  tileSub: {
    ...typography.small,
    marginTop: 2,
  },
  exercise: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  exerciseIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  exerciseName: {
    ...typography.bodyStrong,
  },
  exerciseReps: {
    ...typography.caption,
    marginTop: 2,
  },
});
