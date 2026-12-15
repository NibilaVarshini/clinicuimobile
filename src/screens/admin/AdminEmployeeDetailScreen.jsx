import React, { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Screen,
  Card,
  InfoRow,
  SectionHeader,
  LoadingIndicator,
  ErrorState,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import { getEmployee } from '../../services/adminModulesService';
import { colors, spacing, typography } from '../../theme';
import { rupees } from './adminFormat';

export default function AdminEmployeeDetailScreen({ route }) {
  const employeeId = route?.params?.id;
  const loader = useCallback(() => getEmployee(employeeId), [employeeId]);
  const { data, loading, error, reload, refresh, refreshing } = useAsync(loader, [employeeId]);

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Employee" back />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Employee" back />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const payLabel = data.category === 'Intern' ? 'Stipend' : 'Salary';
  const payValue = data.category === 'Intern' ? data.stipend : data.salary;

  return (
    <View style={styles.flex}>
      <AppHeader title={data.name} subtitle={data.roleLabel} back />
      <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={styles.pad}>
        <Card style={styles.banner}>
          <Text style={styles.bannerCat}>{data.category}</Text>
          <Text style={styles.bannerStatus}>{data.status}</Text>
        </Card>

        <SectionHeader title="Personal" />
        <Card padded={false} style={styles.block}>
          <View style={styles.inner}>
            <InfoRow label="Date of birth" value={data.dob} />
            <InfoRow label="Gender" value={data.gender} />
            <InfoRow label="Contact" value={data.contact} last />
          </View>
        </Card>

        <SectionHeader title="Work & pay" />
        <Card padded={false} style={styles.block}>
          <View style={styles.inner}>
            <InfoRow label="Category" value={data.category} />
            <InfoRow label="Role" value={data.roleLabel} />
            <InfoRow label="Shift" value={data.shift} />
            <InfoRow label="Joined on" value={data.joinedOn} />
            <InfoRow label={payLabel} value={rupees(payValue)} last />
          </View>
        </Card>

        <Text style={styles.hint}>
          Attendance, leave approvals and payroll locking arrive in Phase 3. This screen is the employee master record.
        </Text>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  pad: { paddingBottom: spacing.xxxl },
  banner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
    backgroundColor: colors.secondary,
  },
  bannerCat: { ...typography.bodyStrong, color: colors.primaryDark },
  bannerStatus: { ...typography.caption, fontWeight: '700', color: colors.success },
  block: { marginBottom: spacing.lg },
  inner: { paddingHorizontal: spacing.lg },
  hint: { ...typography.caption, color: colors.textMuted, marginTop: spacing.md },
});
