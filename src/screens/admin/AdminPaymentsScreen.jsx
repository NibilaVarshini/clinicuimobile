import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Banknote, QrCode, Plus } from 'lucide-react-native';
import {
  AppHeader,
  HeaderIconButton,
  Screen,
  Card,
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
import { listTodayPayments, recordPayment } from '../../services/adminModulesService';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';
import { formatWhen, rupees } from './adminFormat';
import { adminModuleBackProps } from './adminModuleHeader';

const MODE_OPTIONS = [
  { label: 'UPI', value: 'UPI' },
  { label: 'Cash', value: 'Cash' },
];

export default function AdminPaymentsScreen({ navigation }) {
  const toast = useToast();
  const { data, loading, error, reload, refresh, refreshing } = useAsync(listTodayPayments);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ patientName: '', amount: '', mode: 'UPI', ref: '', note: '' });

  const totals = data?.totals || { upi: 0, cash: 0, total: 0 };
  const payments = data?.payments || [];

  const setField = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const onSave = async () => {
    if (!form.amount || Number(form.amount) <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    setSaving(true);
    try {
      await recordPayment(form);
      toast.success('Payment recorded (local demo)');
      setForm({ patientName: '', amount: '', mode: 'UPI', ref: '', note: '' });
      setShowForm(false);
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const links = useMemo(
    () => [
      { label: 'Pending dues', route: ROUTES.ADMIN_DUES },
      { label: 'Refunds', route: ROUTES.ADMIN_REFUNDS },
      { label: 'Cash closing', route: ROUTES.ADMIN_CASH_CLOSE },
    ],
    [],
  );

  const backProps = adminModuleBackProps(navigation);

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Payments" {...backProps} />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Payments" {...backProps} />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <AppHeader
        title="Payments"
        subtitle="Today’s collection · detailed records"
        {...backProps}
        right={
          <HeaderIconButton
            icon={Plus}
            label="Add payment"
            color={colors.primary}
            onPress={() => setShowForm(v => !v)}
          />
        }
      />
      <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={styles.screenPad}>
        <View style={styles.split}>
          <Card style={[styles.modeCard, styles.upiCard]}>
            <QrCode size={20} color={colors.info} />
            <Text style={styles.modeLabel}>UPI today</Text>
            <Text style={styles.modeValue}>{rupees(totals.upi)}</Text>
          </Card>
          <Card style={[styles.modeCard, styles.cashCard]}>
            <Banknote size={20} color={colors.success} />
            <Text style={styles.modeLabel}>Cash today</Text>
            <Text style={styles.modeValue}>{rupees(totals.cash)}</Text>
          </Card>
        </View>
        <Card>
          <Text style={styles.totalLabel}>Total collected today</Text>
          <Text style={styles.totalValue}>{rupees(totals.total)}</Text>
        </Card>

        <View style={styles.linkRow}>
          {links.map(item => (
            <PrimaryButton
              key={item.route}
              title={item.label}
              variant="soft"
              size="sm"
              style={styles.linkBtn}
              onPress={() => navigation.navigate(item.route)}
            />
          ))}
        </View>

        {showForm ? (
          <Card style={styles.form}>
            <SectionHeader title="Record payment" />
            <CustomTextInput
              label="Patient name"
              value={form.patientName}
              onChangeText={v => setField('patientName', v)}
              placeholder="Name"
            />
            <CustomTextInput
              label="Amount (₹)"
              value={form.amount}
              onChangeText={v => setField('amount', v)}
              keyboardType="numeric"
              placeholder="0"
            />
            <CustomDropdown
              label="Mode"
              value={form.mode}
              options={MODE_OPTIONS}
              onChange={v => setField('mode', v)}
            />
            <CustomTextInput label="Reference" value={form.ref} onChangeText={v => setField('ref', v)} placeholder="APT / INV" />
            <CustomTextInput label="Note" value={form.note} onChangeText={v => setField('note', v)} placeholder="Optional" />
            <PrimaryButton title="Save payment" loading={saving} onPress={onSave} />
          </Card>
        ) : null}

        <SectionHeader title="Today’s entries" />
        {payments.length ? (
          payments.map(p => (
            <Card key={p.id} style={styles.rowCard}>
              <View style={styles.rowTop}>
                <Text style={styles.name}>{p.patientName}</Text>
                <Text style={styles.amount}>{rupees(p.amount)}</Text>
              </View>
              <Text style={styles.meta}>
                {p.mode} · {p.ref} · {formatWhen(p.collectedAt)}
              </Text>
              {p.note ? <Text style={styles.note}>{p.note}</Text> : null}
            </Card>
          ))
        ) : (
          <EmptyState title="No payments yet" message="Record the first collection for today." />
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  screenPad: { paddingTop: spacing.sm, paddingBottom: spacing.xxxl },
  split: { flexDirection: 'row', gap: spacing.md },
  modeCard: { flex: 1, gap: 6 },
  upiCard: { backgroundColor: colors.infoLight },
  cashCard: { backgroundColor: colors.successLight },
  modeLabel: { ...typography.caption },
  modeValue: { ...typography.h3 },
  totalLabel: { ...typography.caption },
  totalValue: { ...typography.h2, marginTop: 4 },
  linkRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  linkBtn: { flexGrow: 1 },
  form: { marginTop: spacing.md, gap: spacing.sm },
  rowCard: { marginBottom: spacing.sm },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { ...typography.bodyStrong, flex: 1, marginRight: spacing.sm },
  amount: { ...typography.bodyStrong, color: colors.primaryDark },
  meta: { ...typography.caption, marginTop: 4 },
  note: { ...typography.caption, marginTop: 4, color: colors.textSecondary },
  badge: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
  },
});
