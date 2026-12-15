import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import {
  AppHeader,
  HeaderIconButton,
  Screen,
  Card,
  SectionHeader,
  LoadingIndicator,
  ErrorState,
  EmptyState,
  PrimaryButton,
  CustomTextInput,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { listDues, createDue } from '../../services/adminModulesService';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing, typography } from '../../theme';
import { rupees } from './adminFormat';
import { adminModuleBackProps } from './adminModuleHeader';

export default function AdminDuesScreen({ navigation }) {
  const toast = useToast();
  const backProps = adminModuleBackProps(navigation);
  const { data, loading, error, reload, refresh, refreshing } = useAsync(listDues);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ patientName: '', patientCode: '', amount: '', note: '' });

  const dues = data || [];
  const total = dues.reduce((s, d) => s + Number(d.amount || 0), 0);

  const setField = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const onSave = async () => {
    if (!form.patientName.trim()) {
      toast.error('Enter patient name');
      return;
    }
    if (!form.amount || Number(form.amount) <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    setSaving(true);
    try {
      await createDue(form);
      toast.success('Due recorded');
      setForm({ patientName: '', patientCode: '', amount: '', note: '' });
      setShowForm(false);
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const addBtn = (
    <HeaderIconButton icon={Plus} label="Add due" color={colors.primary} onPress={() => setShowForm(v => !v)} />
  );

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Pending dues" {...backProps} right={addBtn} />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Pending dues" {...backProps} right={addBtn} />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <AppHeader title="Pending dues" subtitle={`${dues.length} patients`} {...backProps} right={addBtn} />
      <Screen refreshing={refreshing} onRefresh={refresh}>
        <Card>
          <Text style={styles.totalLabel}>Outstanding total</Text>
          <Text style={styles.totalValue}>{rupees(total)}</Text>
        </Card>

        {showForm ? (
          <Card style={styles.form}>
            <Text style={styles.formTitle}>Add due</Text>
            <CustomTextInput label="Patient name" value={form.patientName} onChangeText={v => setField('patientName', v)} />
            <CustomTextInput label="Patient code" value={form.patientCode} onChangeText={v => setField('patientCode', v)} />
            <CustomTextInput
              label="Amount (₹)"
              value={form.amount}
              onChangeText={v => setField('amount', v)}
              keyboardType="numeric"
            />
            <CustomTextInput label="Note" value={form.note} onChangeText={v => setField('note', v)} />
            <PrimaryButton title="Save due" loading={saving} onPress={onSave} />
          </Card>
        ) : null}

        <SectionHeader title="By patient" />
        {dues.length ? (
          dues.map(d => (
            <Card key={d.id} style={styles.card}>
              <View style={styles.row}>
                <View style={styles.flex1}>
                  <Text style={styles.name}>{d.patientName}</Text>
                  <Text style={styles.meta}>
                    {d.patientCode} · Last visit {d.lastVisit}
                  </Text>
                  {d.note ? <Text style={styles.note}>{d.note}</Text> : null}
                </View>
                <Text style={styles.amount}>{rupees(d.amount)}</Text>
              </View>
              <PrimaryButton
                title="Record payment"
                size="sm"
                variant="soft"
                style={styles.btn}
                onPress={() => navigation.navigate(ROUTES.ADMIN_PAYMENTS)}
              />
            </Card>
          ))
        ) : (
          <EmptyState title="No dues" message="All patients are cleared." />
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  flex1: { flex: 1, marginRight: spacing.md },
  totalLabel: { ...typography.caption },
  totalValue: { ...typography.h2, marginTop: 4, color: colors.danger },
  form: { gap: spacing.sm, marginTop: spacing.md, marginBottom: spacing.md },
  formTitle: { ...typography.h3 },
  card: { marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  name: { ...typography.bodyStrong },
  meta: { ...typography.caption, marginTop: 2 },
  note: { ...typography.caption, marginTop: 4, color: colors.textSecondary },
  amount: { ...typography.h3, color: colors.danger },
  btn: { marginTop: spacing.md },
});
