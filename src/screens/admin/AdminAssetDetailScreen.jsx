import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Screen,
  Card,
  InfoRow,
  SectionHeader,
  PrimaryButton,
  CustomTextInput,
  LoadingIndicator,
  ErrorState,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { getAsset, addAssetRepair } from '../../services/adminModulesService';
import { colors, spacing, typography } from '../../theme';
import { rupees } from './adminFormat';

export default function AdminAssetDetailScreen({ route }) {
  const toast = useToast();
  const assetId = route?.params?.id;
  const loader = useCallback(() => getAsset(assetId), [assetId]);
  const { data, loading, error, reload, refresh, refreshing } = useAsync(loader, [assetId]);
  const [showRepair, setShowRepair] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ cost: '', vendor: '', note: '' });

  const onRepair = async () => {
    if (!form.cost || Number(form.cost) <= 0) {
      toast.error('Enter repair cost');
      return;
    }
    setSaving(true);
    try {
      await addAssetRepair(assetId, form);
      toast.success('Repair logged · expense created');
      setForm({ cost: '', vendor: '', note: '' });
      setShowRepair(false);
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save repair');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Asset" back />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Asset" back />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <AppHeader title={data.name} subtitle={data.category} back />
      <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={styles.pad}>
        <Card padded={false} style={styles.block}>
          <View style={styles.inner}>
            <InfoRow label="Status" value={data.status} />
            <InfoRow label="Quantity" value={String(data.quantity)} />
            <InfoRow label="Location" value={data.location} />
            <InfoRow label="Purchase date" value={data.purchaseDate} />
            <InfoRow label="Cost" value={rupees(data.cost)} />
            <InfoRow label="Warranty until" value={data.warrantyDate} />
            <InfoRow label="Maintenance every" value={`${data.maintenanceIntervalDays} days`} />
            <InfoRow
              label="Next maintenance"
              value={
                data.daysToMaintenance != null
                  ? `${data.nextMaintenance} (${data.daysToMaintenance}d)`
                  : data.nextMaintenance
              }
            />
            <InfoRow label="Equipment link" value={data.linkedEquipmentId || '—'} last />
          </View>
        </Card>

        <SectionHeader title="Repair log" />
        {(data.repairs || []).length ? (
          data.repairs.map(r => (
            <Card key={r.id} style={styles.card}>
              <Text style={styles.cardTitle}>
                {r.date} · {rupees(r.cost)}
              </Text>
              <Text style={styles.meta}>{r.vendor}</Text>
              {r.note ? <Text style={styles.note}>{r.note}</Text> : null}
            </Card>
          ))
        ) : (
          <Text style={styles.empty}>No repairs yet</Text>
        )}

        {showRepair ? (
          <Card style={styles.form}>
            <Text style={styles.formTitle}>Log repair</Text>
            <CustomTextInput
              label="Cost (₹)"
              value={form.cost}
              onChangeText={v => setForm(f => ({ ...f, cost: v }))}
              keyboardType="numeric"
            />
            <CustomTextInput
              label="Vendor"
              value={form.vendor}
              onChangeText={v => setForm(f => ({ ...f, vendor: v }))}
            />
            <CustomTextInput
              label="Note"
              value={form.note}
              onChangeText={v => setForm(f => ({ ...f, note: v }))}
              multiline
            />
            <PrimaryButton title="Save repair + expense" loading={saving} onPress={onRepair} />
          </Card>
        ) : (
          <PrimaryButton title="Add repair" variant="soft" onPress={() => setShowRepair(true)} />
        )}

        <SectionHeader title="Linked expenses" />
        {(data.linkedExpenses || []).length ? (
          data.linkedExpenses.map(e => (
            <Card key={e.id} style={styles.card}>
              <Text style={styles.cardTitle}>{e.title}</Text>
              <Text style={styles.meta}>
                {e.date} · {rupees(e.amount)} · {e.paymentMode}
              </Text>
            </Card>
          ))
        ) : (
          <Text style={styles.empty}>No linked expenses</Text>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  pad: { paddingBottom: spacing.xxxl },
  block: { marginBottom: spacing.xl },
  inner: { paddingHorizontal: spacing.lg },
  card: { marginBottom: spacing.md },
  cardTitle: { ...typography.bodyStrong },
  meta: { ...typography.caption, marginTop: 4 },
  note: { ...typography.caption, marginTop: 4, color: colors.textSecondary },
  empty: { ...typography.caption, marginBottom: spacing.lg },
  form: { gap: spacing.sm, marginBottom: spacing.lg },
  formTitle: { ...typography.h3, marginBottom: spacing.xs },
});
