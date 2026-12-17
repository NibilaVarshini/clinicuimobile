import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CalendarDays,
  IndianRupee,
  Wallet,
  Package,
  Receipt,
  Users,
  Stethoscope,
  Printer,
  QrCode,
  Banknote,
  AlertTriangle,
  IdCard,
} from 'lucide-react-native';
import DashboardHeader from '../shared/DashboardHeader';
import {
  Screen,
  Card,
  SectionHeader,
  AppointmentCard,
  LoadingIndicator,
  ErrorState,
  EmptyState,
  PrimaryButton,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import { getAdminDashboard } from '../../services/dashboardService';
import { getAdminOpsDashboard } from '../../services/adminModulesService';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';

const rupees = n => `₹${Number(n || 0).toLocaleString('en-IN')}`;

async function loadAdminHome() {
  const [dashboard, ops] = await Promise.all([getAdminDashboard(), getAdminOpsDashboard()]);
  return { dashboard, ops };
}

function Shortcut({ icon: Icon, label, sub, color, tint, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}>
      <View style={[styles.shortcutIcon, { backgroundColor: tint }]}>
        <Icon size={20} color={color} />
      </View>
      <Text style={styles.shortcutLabel} numberOfLines={1}>
        {label}
      </Text>
      {sub ? (
        <Text style={styles.shortcutSub} numberOfLines={2}>
          {sub}
        </Text>
      ) : null}
    </Pressable>
  );
}

export default function AdminDashboardScreen({ navigation }) {
  const loader = useCallback(() => loadAdminHome(), []);
  const { data, loading, error, reload, refresh, refreshing } = useAsync(loader);

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <DashboardHeader subtitle="Clinic operations" />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <DashboardHeader subtitle="Clinic operations" />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const { dashboard, ops } = data;
  const { stats, todayAppointmentsList = [], patients, doctors } = dashboard;
  const patientsById = Object.fromEntries(patients.map(p => [p.id, p]));
  const doctorsById = Object.fromEntries(doctors.map(d => [d.id, d]));
  const collection = ops.todayCollectionUpi + ops.todayCollectionCash;
  const todayList = todayAppointmentsList;

  const openAppointments = () => navigation.navigate(ROUTES.APPOINTMENT_LIST);

  const modules = [
    {
      icon: IndianRupee,
      label: 'Payments',
      sub: 'Detailed ledger',
      color: colors.primary,
      tint: colors.primaryLight,
      onPress: () => navigation.navigate(ROUTES.ADMIN_PAYMENTS),
    },
    {
      icon: Receipt,
      label: 'Reports',
      sub: 'Income & logs',
      color: colors.info,
      tint: colors.infoLight,
      onPress: () => navigation.navigate(ROUTES.ADMIN_REPORTS),
    },
    {
      icon: Package,
      label: 'Assets',
      sub: `${ops.assetCount || 0} items`,
      color: colors.success,
      tint: colors.successLight,
      onPress: () => navigation.navigate(ROUTES.ADMIN_ASSETS),
    },
    {
      icon: Receipt,
      label: 'Expenses',
      sub: 'Clinic costs',
      color: colors.danger,
      tint: colors.dangerLight,
      onPress: () => navigation.navigate(ROUTES.ADMIN_EXPENSES),
    },
    {
      icon: Stethoscope,
      label: 'Doctors',
      sub: `${stats.doctors} on roster`,
      color: colors.info,
      tint: colors.infoLight,
      onPress: () => navigation.navigate(ROUTES.DOCTOR_LIST),
    },
    {
      icon: Users,
      label: 'Total patients',
      sub: `${stats.patients} registered`,
      color: colors.primary,
      tint: colors.primaryLight,
      onPress: () => navigation.navigate(ROUTES.ADMIN_PATIENTS_OVERVIEW),
    },
    {
      icon: IdCard,
      label: 'Employees',
      sub: `${ops.employeeCount || 0} staff records`,
      color: '#7B4FCF',
      tint: '#F1E8FD',
      onPress: () => navigation.navigate(ROUTES.ADMIN_EMPLOYEES),
    },
    {
      icon: Printer,
      label: 'Printouts',
      sub: 'Template, bills & history',
      color: colors.warning,
      tint: colors.warningLight,
      onPress: () => navigation.navigate(ROUTES.ADMIN_PRINTOUTS),
    },
    {
      icon: CalendarDays,
      label: 'Appointments',
      sub: `${stats.todayAppointments} today`,
      color: colors.warning,
      tint: colors.warningLight,
      onPress: openAppointments,
    },
    {
      icon: Wallet,
      label: 'Pending dues',
      sub: rupees(ops.duesPendingTotal),
      color: colors.danger,
      tint: colors.dangerLight,
      onPress: () => navigation.navigate(ROUTES.ADMIN_DUES),
    },
  ];

  return (
    <View style={styles.flex}>
      <DashboardHeader subtitle="Spacious overview · Admin" />
      <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={styles.content}>
        <Card style={styles.hero}>
          <Text style={styles.heroEyebrow}>Today’s collection</Text>
          <Text style={styles.heroValue}>{rupees(collection)}</Text>
          <View style={styles.heroSplit}>
            <View style={styles.heroPill}>
              <QrCode size={16} color={colors.white} />
              <Text style={styles.heroPillText}>UPI {rupees(ops.todayCollectionUpi)}</Text>
            </View>
            <View style={styles.heroPill}>
              <Banknote size={16} color={colors.white} />
              <Text style={styles.heroPillText}>Cash {rupees(ops.todayCollectionCash)}</Text>
            </View>
          </View>
          <PrimaryButton
            title="Open payments"
            variant="soft"
            size="sm"
            style={styles.heroBtn}
            onPress={() => navigation.navigate(ROUTES.ADMIN_PAYMENTS)}
          />
        </Card>

        <View style={styles.metricRow}>
          <Card style={styles.metricCard} onPress={openAppointments}>
            <CalendarDays size={18} color={colors.warning} />
            <Text style={styles.metricValue}>{ops.todayAppointments}</Text>
            <Text style={styles.metricLabel}>Appointments</Text>
          </Card>
          <Card style={styles.metricCard}>
            <Wallet size={18} color={colors.danger} />
            <Text style={styles.metricValue}>{rupees(ops.duesPendingTotal)}</Text>
            <Text style={styles.metricLabel}>Dues pending</Text>
          </Card>
        </View>

        <View style={styles.metricRow}>
          <Card style={styles.metricCard}>
            <AlertTriangle size={18} color={colors.warning} />
            <Text style={styles.metricValue}>{ops.maintenanceDueThisWeek ?? 0}</Text>
            <Text style={styles.metricLabel}>Maintenance due</Text>
          </Card>
          <Card style={styles.metricCard}>
            <Receipt size={18} color={colors.info} />
            <Text style={styles.metricValue}>{rupees(ops.monthExpenses || 0)}</Text>
            <Text style={styles.metricLabel}>Expenses MTD</Text>
          </Card>
        </View>

        <SectionHeader title="Today’s appointments" actionLabel="See all" onAction={openAppointments} />
        {todayList.length ? (
          todayList.map(a => (
            <AppointmentCard
              key={a.id}
              appointment={a}
              patient={patientsById[a.patientId]}
              doctor={doctorsById[a.doctorId]}
              onPress={() => navigation.navigate(ROUTES.APPOINTMENT_DETAIL, { id: a.id })}
            />
          ))
        ) : (
          <EmptyState title="No appointments today" message="New bookings will show up here." />
        )}

        <SectionHeader title="Quick modules" />
        <View style={styles.shortcutGrid}>
          {modules.map(m => (
            <Shortcut key={m.label} {...m} />
          ))}
        </View>

        <View style={styles.bottomSpacer} />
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
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  hero: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xl,
    borderRadius: radius.xl,
  },
  heroEyebrow: {
    color: colors.primaryLight,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  heroValue: {
    color: colors.white,
    fontSize: 36,
    fontWeight: '800',
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  heroSplit: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  heroPillText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '600',
  },
  heroBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
  },
  metricRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  metricCard: {
    flex: 1,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    minHeight: 112,
    justifyContent: 'center',
  },
  metricValue: {
    ...typography.h3,
    fontSize: 20,
    marginTop: spacing.xs,
  },
  metricLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  shortcutGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  shortcut: {
    width: '47%',
    flexGrow: 1,
    maxWidth: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    minHeight: 118,
  },
  shortcutIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  shortcutLabel: {
    ...typography.bodyStrong,
    fontSize: 15,
  },
  shortcutSub: {
    ...typography.caption,
    marginTop: 4,
  },
  pressed: {
    opacity: 0.9,
  },
  bottomSpacer: {
    height: spacing.xl,
  },
});
