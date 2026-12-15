import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Users,
  Stethoscope,
  Headset,
  CalendarDays,
  CircleCheckBig,
  Hourglass,
  IndianRupee,
} from 'lucide-react-native';
import DashboardHeader from '../shared/DashboardHeader';
import QuickActions from '../shared/QuickActions';
import {
  Screen,
  Card,
  DashboardStatCard,
  StatGrid,
  SectionHeader,
  AppointmentCard,
  PatientCard,
  LineChart,
  BarChart,
  DonutChart,
  LoadingIndicator,
  ErrorState,
  EmptyState,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import { getAdminDashboard } from '../../services/dashboardService';
import { STATUS_META } from '../../constants/appointmentStatus';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing, typography } from '../../theme';

const rupees = n => `₹${n.toLocaleString('en-IN')}`;
const compactRupees = n => (n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : `₹${Math.round(n / 1000)}k`);

export default function AdminDashboardScreen({ navigation }) {
  const { data, loading, error, reload, refresh, refreshing } = useAsync(getAdminDashboard);

  const goTab = tab => navigation.getParent()?.navigate(tab);

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <DashboardHeader subtitle="Clinic overview" />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <DashboardHeader subtitle="Clinic overview" />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const { stats, revenue, weekly, statusBreakdown, recentAppointments, recentPatients } = data;
  const patientsById = Object.fromEntries(data.patients.map(p => [p.id, p]));
  const doctorsById = Object.fromEntries(data.doctors.map(d => [d.id, d]));

  return (
    <View style={styles.flex}>
      <DashboardHeader subtitle="Clinic overview" />
      <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={styles.content}>
        <Card style={styles.revenueCard}>
          <View style={styles.revenueTop}>
            <View>
              <Text style={styles.revenueLabel}>Revenue this month</Text>
              <Text style={styles.revenueValue}>{rupees(stats.monthlyRevenue)}</Text>
            </View>
            <View style={styles.revenueIcon}>
              <IndianRupee size={22} color={colors.white} />
            </View>
          </View>
          <LineChart
            data={revenue}
            height={150}
            color={colors.white}
            labelColor={colors.primaryLight}
            valueColor={colors.white}
            dotFill={colors.primary}
            formatValue={compactRupees}
          />
        </Card>

        <StatGrid columns={2}>
          <DashboardStatCard icon={Users} label="Total Patients" value={stats.patients} onPress={() => goTab(ROUTES.TAB_PATIENTS)} />
          <DashboardStatCard
            icon={Stethoscope}
            label="Total Doctors"
            value={stats.doctors}
            color={colors.info}
            tint={colors.infoLight}
            onPress={() => goTab(ROUTES.TAB_DOCTORS)}
          />
          <DashboardStatCard icon={Headset} label="Receptionists" value={stats.receptionists} color="#7B4FCF" tint="#F1E8FD" />
          <DashboardStatCard
            icon={CalendarDays}
            label="Today's Appointments"
            value={stats.todayAppointments}
            color={colors.warning}
            tint={colors.warningLight}
            onPress={() => goTab(ROUTES.TAB_APPOINTMENTS)}
          />
          <DashboardStatCard
            icon={CircleCheckBig}
            label="Completed Consultations"
            value={stats.completed}
            color={colors.success}
            tint={colors.successLight}
          />
          <DashboardStatCard
            icon={Hourglass}
            label="Pending Appointments"
            value={stats.pending}
            color={colors.danger}
            tint={colors.dangerLight}
            onPress={() => goTab(ROUTES.TAB_APPOINTMENTS)}
          />
        </StatGrid>

        <QuickActions />

        <SectionHeader title="Appointment statistics" />
        <Card>
          <Text style={styles.chartTitle}>Last 7 days</Text>
          <BarChart data={weekly} height={170} />
        </Card>
        <Card style={styles.gapTop}>
          <Text style={styles.chartTitle}>By status</Text>
          <DonutChart
            centerLabel="Appointments"
            data={statusBreakdown.map(s => ({
              label: STATUS_META[s.status].label,
              value: s.value,
              color: STATUS_META[s.status].color,
            }))}
          />
        </Card>

        <SectionHeader title="Recent appointments" actionLabel="See all" onAction={() => goTab(ROUTES.TAB_APPOINTMENTS)} />
        {recentAppointments.length ? (
          recentAppointments.map(a => (
            <AppointmentCard
              key={a.id}
              appointment={a}
              patient={patientsById[a.patientId]}
              doctor={doctorsById[a.doctorId]}
              onPress={() => navigation.navigate(ROUTES.APPOINTMENT_DETAIL, { id: a.id })}
            />
          ))
        ) : (
          <EmptyState title="No appointments yet" />
        )}

        <SectionHeader title="Recent registrations" actionLabel="See all" onAction={() => goTab(ROUTES.TAB_PATIENTS)} />
        {recentPatients.map(p => (
          <PatientCard key={p.id} patient={p} onPress={() => navigation.navigate(ROUTES.PATIENT_DETAIL, { id: p.id })} />
        ))}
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
  revenueCard: {
    backgroundColor: colors.primary,
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
  },
  revenueTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  revenueLabel: {
    color: colors.primaryLight,
    fontSize: 13,
    fontWeight: '500',
  },
  revenueValue: {
    color: colors.white,
    fontSize: 28,
    fontWeight: '800',
    marginTop: 2,
  },
  revenueIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartTitle: {
    ...typography.label,
    marginBottom: spacing.md,
  },
  gapTop: {
    marginTop: spacing.md,
  },
});
