import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import {
  AppHeader,
  HeaderIconButton,
  Screen,
  Card,
  SectionHeader,
  PrimaryButton,
  CustomTextInput,
  LoadingIndicator,
  ErrorState,
  EmptyState,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { listRefunds, recordRefund } from '../../services/adminModulesService';
import { colors, spacing, typography } from '../../theme';
import { formatWhen, rupees } from './adminFormat';
import { adminModuleBackProps } from './adminModuleHeader';

export default function AdminRefundsScreen({ navigation }) {
  const toast = useToast();
  const backProps = adminModuleBackProps(navigation);
  const { data, loading, error, reload, refresh, refreshing } = useAsync(listRefunds);
  const [showForm, setShowForm] = useState(true);
  const [form, setForm] = useState({ patientName: '', amount: '', reason: '' });
  const [saving, setSaving] = useState(false);
  const refunds = data || [];

  const setField = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const onSave = async () => {
    if (!form.amount || Number(form.amount) <= 0) {
      toast.error('Enter a valid refund amount');
      return;
    }
    if (!form.reason.trim()) {
      toast.error('Reason is required');
      return;
    }
    setSaving(true);
    try {
      await recordRefund(form);
      toast.success('Refund recorded (never deleted)');
      setForm({ patientName: '', amount: '', reason: '' });
      setShowForm(false);
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const addBtn = (
    <HeaderIconButton icon={Plus} label="Add refund" color={colors.primary} onPress={() => setShowForm(v => !v)} />
  );

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Refunds" {...backProps} right={addBtn} />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Refunds" {...backProps} right={addBtn} />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <AppHeader title="Refunds" subtitle="Append-only · never deleted" {...backProps} right={addBtn} />
      <Screen refreshing={refreshing} onRefresh={refresh}>
        {showForm ? (
          <Card style={styles.form}>
            <Text style={styles.formTitle}>Record refund</Text>
            <CustomTextInput
              label="Patient name"
              value={form.patientName}
              onChangeText={v => setField('patientName', v)}
            />
            <CustomTextInput
              label="Amount (₹)"
              value={form.amount}
              onChangeText={v => setField('amount', v)}
              keyboardType="numeric"
            />
            <CustomTextInput
              label="Reason"
              value={form.reason}
              onChangeText={v => setField('reason', v)}
              multiline
            />
            <PrimaryButton title="Save refund" loading={saving} onPress={onSave} />
          </Card>
        ) : null}

        <SectionHeader title="History" />
        {refunds.length ? (
          refunds.map(r => (
            <Card key={r.id} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.name}>{r.patientName}</Text>
                <Text style={styles.amount}>{rupees(r.amount)}</Text>
              </View>
              <Text style={styles.meta}>
                {formatWhen(r.recordedAt)} · {r.recordedBy}
              </Text>
              <Text style={styles.reason}>{r.reason}</Text>
            </Card>
          ))
        ) : (
          <EmptyState title="No refunds" />
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  form: { gap: spacing.sm, marginBottom: spacing.md },
  formTitle: { ...typography.h3 },
  card: { marginBottom: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { ...typography.bodyStrong, flex: 1, marginRight: spacing.sm },
  amount: { ...typography.bodyStrong, color: colors.danger },
  meta: { ...typography.caption, marginTop: 4 },
  reason: { ...typography.body, marginTop: 6, color: colors.textSecondary },
});
