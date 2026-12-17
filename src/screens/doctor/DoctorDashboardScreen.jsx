import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CalendarDays, CalendarClock, Users, CircleCheckBig, Hourglass } from 'lucide-react-native';
import DashboardHeader from '../shared/DashboardHeader';
import {
  Screen,
  Card,
  DashboardStatCard,
  StatGrid,
  SectionHeader,
  BarChart,
  LoadingIndicator,
  ErrorState,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import { getDoctorDashboard } from '../../services/dashboardService';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing, typography } from '../../theme';

export default function DoctorDashboardScreen({ navigation }) {
  const { user } = useAuth();
  const { data, loading, error, reload, refresh, refreshing } = useAsync(
    () => getDoctorDashboard(user.doctorId),
    [user.doctorId],
  );

  const goTab = tab => navigation.getParent()?.navigate(tab);
  const openAppointments = when =>
    navigation.getParent()?.navigate(ROUTES.TAB_APPOINTMENTS, {
      screen: ROUTES.APPOINTMENT_LIST,
      params: { when },
    });
  const header = <DashboardHeader subtitle={user.title} previewPhoto />;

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

  const { stats, weekly } = data;

  return (
    <View style={styles.flex}>
      {header}
      <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={styles.content}>
        <Pressable onPress={() => openAppointments('today')}>
          <Card style={styles.hero}>
            <Text style={styles.heroLabel}>Today's schedule</Text>
            <Text style={styles.heroValue}>
              {stats.today} appointment{stats.today === 1 ? '' : 's'}
            </Text>
            <Text style={styles.heroSub}>
              {stats.pending} pending · {stats.today - stats.pending} done
            </Text>
          </Card>
        </Pressable>

        <StatGrid columns={2}>
          <DashboardStatCard
            icon={CalendarDays}
            label="Today's Appointments"
            value={stats.today}
            onPress={() => openAppointments('today')}
          />
          <DashboardStatCard
            icon={CalendarClock}
            label="Upcoming Appointments"
            value={stats.upcoming}
            color={colors.info}
            tint={colors.infoLight}
            onPress={() => openAppointments('later')}
          />
          <DashboardStatCard
            icon={Users}
            label="Total Patients"
            value={stats.patients}
            color="#7B4FCF"
            tint="#F1E8FD"
            onPress={() => goTab(ROUTES.TAB_PATIENTS)}
          />
          <DashboardStatCard
            icon={CircleCheckBig}
            label="Completed Consultations"
            value={stats.completed}
            color={colors.success}
            tint={colors.successLight}
          />
        </StatGrid>
        <View style={styles.pendingRow}>
          <DashboardStatCard
            icon={Hourglass}
            label="Pending Consultations today"
            value={stats.pending}
            color={colors.warning}
            tint={colors.warningLight}
            onPress={() => openAppointments('today')}
          />
        </View>

        <SectionHeader title="Your week" />
        <Card>
          <Text style={styles.chartTitle}>Appointments in the last 7 days</Text>
          <BarChart data={weekly} height={160} />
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
  content: {
    paddingTop: spacing.md,
  },
  hero: {
    backgroundColor: colors.primary,
    marginBottom: spacing.md,
  },
  heroLabel: {
    color: colors.primaryLight,
    fontSize: 13,
    fontWeight: '500',
  },
  heroValue: {
    color: colors.white,
    fontSize: 26,
    fontWeight: '800',
    marginTop: 2,
  },
  heroSub: {
    color: colors.primaryLight,
    fontSize: 13,
    marginTop: spacing.xs,
  },
  pendingRow: {
    marginTop: spacing.xs,
  },
  chartTitle: {
    ...typography.label,
    marginBottom: spacing.md,
  },
});
