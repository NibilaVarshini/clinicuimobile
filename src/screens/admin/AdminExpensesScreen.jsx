import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Receipt, Plus } from 'lucide-react-native';
import {
  AppHeader,
  HeaderIconButton,
  Screen,
  Card,
  StatGrid,
  DashboardStatCard,
  SectionHeader,
  PrimaryButton,
  CustomTextInput,
  CustomDropdown,
  LoadingIndicator,
  ErrorState,
  EmptyState,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { listExpenses, recordExpense } from '../../services/adminModulesService';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';
import { rupees } from './adminFormat';
import { adminModuleBackProps } from './adminModuleHeader';

const CATEGORIES = [
  'Electricity',
  'Maintenance',
  'Food',
  'Stationery',
  'Purchases',
  'Infrastructure',
  'Equipment',
].map(c => ({ label: c, value: c }));

const MODES = [
  { label: 'UPI', value: 'UPI' },
  { label: 'Cash', value: 'Cash' },
];

const RECURRING = [
  { label: 'One-time', value: 'once' },
  { label: 'Recurring', value: 'recurring' },
];

export default function AdminExpensesScreen({ navigation }) {
  const toast = useToast();
  const backProps = adminModuleBackProps(navigation);
  const { data, loading, error, reload, refresh, refreshing } = useAsync(listExpenses);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    amount: '',
    category: 'Purchases',
    recurring: 'once',
    paymentMode: 'UPI',
    note: '',
  });

  const setField = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const onSave = async () => {
    if (!form.title.trim()) {
      toast.error('Enter a title');
      return;
    }
    if (!form.amount || Number(form.amount) <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    setSaving(true);
    try {
      await recordExpense({
        ...form,
        recurring: form.recurring === 'recurring',
      });
      toast.success('Expense saved (local demo)');
      setForm({
        title: '',
        amount: '',
        category: 'Purchases',
        recurring: 'once',
        paymentMode: 'UPI',
        note: '',
      });
      setShowForm(false);
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const addBtn = (
    <HeaderIconButton icon={Plus} label="Add expense" color={colors.primary} onPress={() => setShowForm(v => !v)} />
  );

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Expenses" {...backProps} right={addBtn} />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Expenses" {...backProps} right={addBtn} />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const { stats, expenses } = data;

  return (
    <View style={styles.flex}>
      <AppHeader title="Expenses" subtitle="Recurring & one-time clinic costs" {...backProps} right={addBtn} />
      <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={styles.pad}>
        <StatGrid columns={2}>
          <DashboardStatCard
            icon={Receipt}
            label="This month"
            value={rupees(stats.monthTotal)}
            color={colors.danger}
            tint={colors.dangerLight}
          />
          <DashboardStatCard icon={Receipt} label="Entries" value={stats.total} />
          <DashboardStatCard
            icon={Receipt}
            label="Recurring"
            value={stats.recurring}
            color={colors.info}
            tint={colors.infoLight}
          />
          <DashboardStatCard
            icon={Receipt}
            label="One-time"
            value={stats.oneTime}
            color={colors.warning}
            tint={colors.warningLight}
          />
        </StatGrid>

        {showForm ? (
          <Card style={styles.form}>
            <Text style={styles.formTitle}>New expense</Text>
            <CustomTextInput label="Title" value={form.title} onChangeText={v => setField('title', v)} />
            <CustomTextInput
              label="Amount (₹)"
              value={form.amount}
              onChangeText={v => setField('amount', v)}
              keyboardType="numeric"
            />
            <CustomDropdown label="Category" value={form.category} options={CATEGORIES} onChange={v => setField('category', v)} />
            <CustomDropdown label="Type" value={form.recurring} options={RECURRING} onChange={v => setField('recurring', v)} />
            <CustomDropdown
              label="Payment mode"
              value={form.paymentMode}
              options={MODES}
              onChange={v => setField('paymentMode', v)}
            />
            <CustomTextInput label="Note" value={form.note} onChangeText={v => setField('note', v)} multiline />
            <PrimaryButton title="Save expense" loading={saving} onPress={onSave} />
          </Card>
        ) : null}

        <SectionHeader title="All expenses" actionLabel="Assets" onAction={() => navigation.navigate(ROUTES.ADMIN_ASSETS)} />
        {expenses.length ? (
          expenses.map(e => (
            <Card key={e.id} style={styles.card}>
              <View style={styles.row}>
                <View style={styles.flex1}>
                  <Text style={styles.title}>{e.title}</Text>
                  <Text style={styles.meta}>
                    {e.category} · {e.date} · {e.paymentMode}
                  </Text>
                  {e.note ? <Text style={styles.note}>{e.note}</Text> : null}
                  <View style={styles.chips}>
                    <Text style={[styles.chip, e.recurring ? styles.chipRecurring : styles.chipOnce]}>
                      {e.recurring ? 'Recurring' : 'One-time'}
                    </Text>
                    {e.assetId ? <Text style={styles.chipLink}>Linked asset</Text> : null}
                    {e.billPhoto ? <Text style={styles.chipBill}>Bill photo</Text> : null}
                  </View>
                </View>
                <Text style={styles.amount}>{rupees(e.amount)}</Text>
              </View>
            </Card>
          ))
        ) : (
          <EmptyState title="No expenses" message="Add the first clinic expense." />
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  pad: { paddingTop: spacing.sm, paddingBottom: spacing.xxxl },
  form: { gap: spacing.sm, marginBottom: spacing.xl },
  formTitle: { ...typography.h3 },
  card: { marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  flex1: { flex: 1, marginRight: spacing.md },
  title: { ...typography.bodyStrong, fontSize: 15 },
  meta: { ...typography.caption, marginTop: 4 },
  note: { ...typography.caption, marginTop: 4, color: colors.textSecondary },
  amount: { ...typography.bodyStrong, color: colors.danger },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  chip: {
    ...typography.caption,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  chipRecurring: { backgroundColor: colors.infoLight, color: colors.info },
  chipOnce: { backgroundColor: colors.surfaceAlt, color: colors.textMuted },
  chipLink: { ...typography.caption, fontWeight: '600', color: colors.primary },
  chipBill: { ...typography.caption, fontWeight: '600', color: colors.success },
});
