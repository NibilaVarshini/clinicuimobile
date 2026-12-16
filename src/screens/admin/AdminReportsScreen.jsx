import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import {
  AppHeader,
  HeaderIconButton,
  Screen,
  Card,
  SectionHeader,
  LineChart,
  LoadingIndicator,
  ErrorState,
  PrimaryButton,
  CustomTextInput,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { getIncomeReport, listAccessLogs, addReportIncome } from '../../services/adminModulesService';
import assetService from '../../services/assetService';
import expenseService from '../../services/expenseService';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing, typography } from '../../theme';
import { formatWhen, rupees } from './adminFormat';
import { adminModuleBackProps } from './adminModuleHeader';

async function loadReports() {
  const [income, logs, expenseData, assetData] = await Promise.all([
    getIncomeReport(),
    listAccessLogs(),
    expenseService.list({ limit: 1 }),
    assetService.list({ limit: 1 }),
  ]);
  return { income, logs, expenseData, assetData };
}

export default function AdminReportsScreen({ navigation }) {
  const toast = useToast();
  const { data, loading, error, reload, refresh, refreshing } = useAsync(loadReports);
  const backProps = adminModuleBackProps(navigation);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ label: '', amount: '' });

  const onSave = async () => {
    if (!form.amount || Number(form.amount) <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    setSaving(true);
    try {
      await addReportIncome(form);
      toast.success('Income entry added');
      setForm({ label: '', amount: '' });
      setShowForm(false);
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Reports" {...backProps} />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Reports" {...backProps} />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const chartData = data.income.months.map(m => ({ label: m.month, value: m.income }));
  const latest = data.income.months[data.income.months.length - 1];

  return (
    <View style={styles.flex}>
      <AppHeader
        title="Reports"
        subtitle="Income, logs & clinic totals"
        {...backProps}
        right={
          <HeaderIconButton
            icon={Plus}
            label="Add income"
            color={colors.primary}
            onPress={() => setShowForm(v => !v)}
          />
        }
      />
      <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={styles.screenPad}>
        {showForm ? (
          <Card style={styles.form}>
            <Text style={styles.formTitle}>Add income entry</Text>
            <CustomTextInput
              label="Label"
              value={form.label}
              onChangeText={v => setForm(f => ({ ...f, label: v }))}
              placeholder="e.g. Package sale"
            />
            <CustomTextInput
              label="Amount (₹)"
              value={form.amount}
              onChangeText={v => setForm(f => ({ ...f, amount: v }))}
              keyboardType="numeric"
            />
            <PrimaryButton title="Save entry" loading={saving} onPress={onSave} />
          </Card>
        ) : null}

        <Card style={styles.hero}>
          <Text style={styles.heroLabel}>Income this month (demo)</Text>
          <Text style={styles.heroValue}>{rupees(latest?.income)}</Text>
          <Text style={styles.heroNote}>{data.income.note}</Text>
        </Card>

        <SectionHeader title="Income by month" />
        <Card>
          <LineChart data={chartData} height={160} formatValue={v => `₹${Math.round(v / 1000)}k`} />
        </Card>

        <SectionHeader title="This month snapshot" />
        <Card style={styles.snapshot}>
          <Text style={styles.snapRow}>Expenses MTD · {rupees(data.expenseData.stats.monthTotal)}</Text>
          <Text style={styles.snapRow}>
            Assets · {data.assetData.stats.total} · Maintenance due this week ·{' '}
            {data.assetData.stats.maintenanceDueThisWeek}
          </Text>
          <View style={styles.snapActions}>
            <PrimaryButton
              title="Expenses"
              size="sm"
              variant="soft"
              style={styles.snapBtn}
              onPress={() => navigation.navigate(ROUTES.ADMIN_EXPENSES)}
            />
            <PrimaryButton
              title="Assets"
              size="sm"
              variant="soft"
              style={styles.snapBtn}
              onPress={() => navigation.navigate(ROUTES.ADMIN_ASSETS)}
            />
          </View>
        </Card>

        <SectionHeader title="Coming later" />
        <Card>
          <Text style={styles.todo}>• Full income vs expenses chart</Text>
          <Text style={styles.todo}>• Salary totals (employees / payroll)</Text>
          <Text style={styles.todo}>• Equipment usage analytics</Text>
        </Card>

        <SectionHeader title="Recent access logs" />
        {data.logs.slice(0, 8).map(log => (
          <Card key={log.id} style={styles.log}>
            <Text style={styles.logType}>{log.type}</Text>
            <Text style={styles.logLabel}>{log.label}</Text>
            <Text style={styles.meta}>
              {log.by} · {formatWhen(log.at)}
            </Text>
          </Card>
        ))}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  screenPad: { paddingTop: spacing.sm, paddingBottom: spacing.xxxl },
  form: { gap: spacing.sm, marginBottom: spacing.xl },
  formTitle: { ...typography.h3 },
  hero: { backgroundColor: colors.primary, marginBottom: spacing.xl },
  heroLabel: { color: colors.primaryLight, fontSize: 13 },
  heroValue: { color: colors.white, fontSize: 28, fontWeight: '800', marginTop: 4 },
  heroNote: { color: colors.primaryLight, marginTop: 8, fontSize: 12 },
  snapshot: { marginBottom: spacing.md, gap: spacing.sm },
  snapRow: { ...typography.body, color: colors.textSecondary },
  snapActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  snapBtn: { flex: 1 },
  todo: { ...typography.body, marginBottom: 6, color: colors.textSecondary },
  log: { marginBottom: spacing.sm },
  logType: { ...typography.caption, textTransform: 'uppercase', color: colors.primary, fontWeight: '700' },
  logLabel: { ...typography.bodyStrong, marginTop: 2 },
  meta: { ...typography.caption, marginTop: 4 },
});
