import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Screen,
  Card,
  InfoRow,
  PrimaryButton,
  CustomTextInput,
  LoadingIndicator,
  ErrorState,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { getCashClosing, submitCashClosing } from '../../services/adminModulesService';
import { colors, spacing, typography } from '../../theme';
import { formatWhen, rupees } from './adminFormat';
import { adminModuleBackProps } from './adminModuleHeader';

export default function AdminCashCloseScreen({ navigation }) {
  const toast = useToast();
  const backProps = adminModuleBackProps(navigation);
  const { data, loading, error, reload, refresh, refreshing } = useAsync(getCashClosing);
  const [countedCash, setCountedCash] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const onClose = async () => {
    if (countedCash === '' || Number.isNaN(Number(countedCash))) {
      toast.error('Enter counted cash');
      return;
    }
    setSaving(true);
    try {
      await submitCashClosing({ countedCash, notes });
      toast.success('Cash closing saved (local demo)');
      setCountedCash('');
      setNotes('');
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not close');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Cash closing" {...backProps} />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Cash closing" {...backProps} />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const variance =
    data.closed && data.countedCash != null ? Number(data.countedCash) - Number(data.expectedCash) : null;

  return (
    <View style={styles.flex}>
      <AppHeader title="Cash closing" subtitle={data.date} {...backProps} />
      <Screen refreshing={refreshing} onRefresh={refresh}>
        <Card padded={false} style={styles.card}>
          <View style={styles.pad}>
            <InfoRow label="Opening cash" value={rupees(data.openingCash)} />
            <InfoRow label="Cash collected today" value={rupees(data.cashCollected)} />
            <InfoRow label="Expected in drawer" value={rupees(data.expectedCash)} />
            <InfoRow label="UPI total (reference)" value={rupees(data.upiTotal)} last />
          </View>
        </Card>

        {data.closed ? (
          <Card>
            <Text style={styles.closedTitle}>Closed for today</Text>
            <InfoRow label="Counted cash" value={rupees(data.countedCash)} />
            <InfoRow
              label="Variance"
              value={variance === 0 ? 'Matched' : rupees(variance)}
            />
            <InfoRow label="Closed by" value={data.closedBy || '—'} />
            <InfoRow label="Closed at" value={formatWhen(data.closedAt)} last />
            {data.notes ? <Text style={styles.notes}>{data.notes}</Text> : null}
          </Card>
        ) : (
          <Card style={styles.form}>
            <Text style={styles.formTitle}>End-of-day count</Text>
            <CustomTextInput
              label="Counted cash (₹)"
              value={countedCash}
              onChangeText={setCountedCash}
              keyboardType="numeric"
              placeholder={String(data.expectedCash)}
            />
            <CustomTextInput
              label="Notes"
              value={notes}
              onChangeText={setNotes}
              placeholder="Variance reason, if any"
              multiline
            />
            <PrimaryButton title="Lock cash closing" loading={saving} onPress={onClose} />
          </Card>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  card: { marginBottom: spacing.md },
  pad: { paddingHorizontal: spacing.lg },
  form: { gap: spacing.sm },
  formTitle: { ...typography.h3, marginBottom: spacing.sm },
  closedTitle: { ...typography.h3, color: colors.success, marginBottom: spacing.sm },
  notes: { ...typography.caption, marginTop: spacing.sm, color: colors.textSecondary },
});
