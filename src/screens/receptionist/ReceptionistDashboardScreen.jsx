import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { CalendarDays, Armchair, CalendarCheck, CircleCheckBig, CircleX, Stethoscope } from 'lucide-react-native';
import DashboardHeader from '../shared/DashboardHeader';
import QuickActions from '../shared/QuickActions';
import {
  Screen,
  DashboardStatCard,
  StatGrid,
  SectionHeader,
  AppointmentCard,
  Avatar,
  StatusBadge,
  LoadingIndicator,
  ErrorState,
  EmptyState,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import { getReceptionistDashboard } from '../../services/dashboardService';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, shadows, spacing, typography } from '../../theme';

export default function ReceptionistDashboardScreen({ navigation }) {
  const { data, loading, error, reload, refresh, refreshing } = useAsync(getReceptionistDashboard);
  const goTab = tab => navigation.getParent()?.navigate(tab);
  const header = <DashboardHeader subtitle="Front desk" />;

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

  const { stats, todays, doctors } = data;
  const patientsById = Object.fromEntries(data.patients.map(p => [p.id, p]));
  const doctorsById = Object.fromEntries(doctors.map(d => [d.id, d]));
  const queue = todays.filter(a => ['waiting', 'confirmed', 'pending'].includes(a.status));

  return (
    <View style={styles.flex}>
      {header}
      <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={styles.content}>
        <StatGrid columns={3}>
          <DashboardStatCard icon={CalendarDays} label="Today" value={stats.today} onPress={() => goTab(ROUTES.TAB_APPOINTMENTS)} />
          <DashboardStatCard icon={Armchair} label="Waiting" value={stats.waiting} color={colors.primaryDark} tint={colors.secondary} />
          <DashboardStatCard icon={CalendarCheck} label="Confirmed" value={stats.confirmed} color={colors.info} tint={colors.infoLight} />
          <DashboardStatCard icon={CircleCheckBig} label="Completed" value={stats.completed} color={colors.success} tint={colors.successLight} />
          <DashboardStatCard icon={CircleX} label="Cancelled" value={stats.cancelled} color={colors.danger} tint={colors.dangerLight} />
          <DashboardStatCard icon={Stethoscope} label="Doctors available" value={stats.availableDoctors} color="#7B4FCF" tint="#F1E8FD" />
        </StatGrid>

        <QuickActions />

        <SectionHeader title="Doctor availability" />
        <FlatList
          horizontal
          data={doctors}
          keyExtractor={d => d.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.doctorList}
          renderItem={({ item }) => (
            <Pressable style={styles.doctor} onPress={() => navigation.navigate(ROUTES.DOCTOR_DETAIL, { id: item.id })}>
              <Avatar name={item.name} size={44} />
              <Text style={styles.doctorName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.doctorSpec} numberOfLines={1}>
                {item.specialization.split(' ')[0]}
              </Text>
              <StatusBadge status={item.availability} style={styles.doctorBadge} />
            </Pressable>
          )}
        />

        <SectionHeader title="Today's queue" actionLabel="All appointments" onAction={() => goTab(ROUTES.TAB_APPOINTMENTS)} />
        {queue.length ? (
          queue.map(a => (
            <AppointmentCard
              key={a.id}
              appointment={a}
              patient={patientsById[a.patientId]}
              doctor={doctorsById[a.doctorId]}
              onPress={() => navigation.navigate(ROUTES.APPOINTMENT_DETAIL, { id: a.id })}
            />
          ))
        ) : (
          <EmptyState icon={Armchair} title="Queue is clear" message="No patients are waiting right now." />
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingTop: spacing.md,
  },
  doctorList: {
    gap: spacing.md,
    paddingBottom: spacing.sm,
    paddingHorizontal: 2,
  },
  doctor: {
    width: 128,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    ...shadows.sm,
  },
  doctorName: {
    ...typography.label,
    fontSize: 13,
    marginTop: spacing.sm,
  },
  doctorSpec: {
    ...typography.small,
    marginTop: 2,
  },
  doctorBadge: {
    alignSelf: 'center',
    marginTop: spacing.sm,
  },
});
