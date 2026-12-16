import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Users, Activity, Wallet, ChevronRight, Plus } from 'lucide-react-native';
import {
  AppHeader,
  HeaderIconButton,
  Screen,
  Card,
  StatGrid,
  DashboardStatCard,
  SectionHeader,
  SearchBar,
  LoadingIndicator,
  ErrorState,
  EmptyState,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import { listPatientOverview } from '../../services/adminModulesService';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing, typography } from '../../theme';
import { rupees } from './adminFormat';
import { adminModuleBackProps } from './adminModuleHeader';

export default function AdminPatientsOverviewScreen({ navigation }) {
  const backProps = adminModuleBackProps(navigation);
  const { data, loading, error, reload, refresh, refreshing } = useAsync(listPatientOverview);
  const [query, setQuery] = useState('');
  const addBtn = (
    <HeaderIconButton
      icon={Plus}
      label="Add patient"
      color={colors.primary}
      onPress={() => navigation.navigate(ROUTES.ADD_PATIENT)}
    />
  );

  const patients = useMemo(() => {
    const list = data?.patients || [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      p =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        String(p.phone).includes(q),
    );
  }, [data, query]);

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Patient records" {...backProps} right={addBtn} />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Patient records" {...backProps} right={addBtn} />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const { stats } = data;

  return (
    <View style={styles.flex}>
      <AppHeader title="Patient records" subtitle="Admin summary" {...backProps} right={addBtn} />
      <Screen refreshing={refreshing} onRefresh={refresh}>
        <StatGrid columns={2}>
          <DashboardStatCard icon={Users} label="Patients" value={stats.total} />
          <DashboardStatCard
            icon={Activity}
            label="Active treatments"
            value={stats.activeTreatments}
            color={colors.info}
            tint={colors.infoLight}
          />
          <DashboardStatCard
            icon={Wallet}
            label="With dues"
            value={stats.withDues}
            color={colors.warning}
            tint={colors.warningLight}
          />
          <DashboardStatCard
            icon={Wallet}
            label="Dues total"
            value={rupees(stats.duesTotal)}
            color={colors.danger}
            tint={colors.dangerLight}
          />
        </StatGrid>

        <SectionHeader title="All patients" />
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search name, code, phone" />

        {patients.length ? (
          patients.map(p => (
            <Pressable
              key={p.id}
              onPress={() => navigation.navigate(ROUTES.ADMIN_PATIENT_RECORD, { id: p.id })}
              style={({ pressed }) => [pressed && styles.pressed]}>
              <Card style={styles.card}>
                <View style={styles.row}>
                  <View style={styles.flex1}>
                    <Text style={styles.name}>{p.name}</Text>
                    <Text style={styles.meta}>
                      {p.code} · {p.phone}
                    </Text>
                    <Text style={styles.treatment}>{p.treatmentLabel}</Text>
                    {p.dues > 0 ? <Text style={styles.dues}>Due {rupees(p.dues)}</Text> : null}
                  </View>
                  <View style={styles.right}>
                    <Text style={[styles.chip, p.status === 'active' ? styles.chipActive : styles.chipInactive]}>
                      {p.status === 'active' ? 'Active' : 'Inactive'}
                    </Text>
                    <ChevronRight size={18} color={colors.textMuted} style={styles.chevron} />
                  </View>
                </View>
              </Card>
            </Pressable>
          ))
        ) : (
          <EmptyState title="No matches" />
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  flex1: { flex: 1, marginRight: spacing.sm },
  card: { marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { ...typography.bodyStrong },
  meta: { ...typography.caption, marginTop: 2 },
  treatment: { ...typography.caption, marginTop: 4, color: colors.textSecondary },
  dues: { ...typography.caption, marginTop: 4, color: colors.danger, fontWeight: '600' },
  right: { alignItems: 'flex-end' },
  chevron: { marginTop: spacing.sm },
  pressed: { opacity: 0.85 },
  chip: {
    ...typography.caption,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  chipActive: { backgroundColor: colors.successLight, color: colors.success },
  chipInactive: { backgroundColor: colors.surfaceAlt, color: colors.textMuted },
});
