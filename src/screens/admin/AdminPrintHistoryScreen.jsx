import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Screen,
  Card,
  LoadingIndicator,
  ErrorState,
  EmptyState,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import { listPrintJobs } from '../../services/adminModulesService';
import { colors, spacing, typography } from '../../theme';
import { formatWhen } from './adminFormat';

export default function AdminPrintHistoryScreen() {
  const { data, loading, error, reload, refresh, refreshing } = useAsync(listPrintJobs);
  const jobs = data || [];

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Print history" back />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Print history" back />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <AppHeader title="Print history" subtitle="Who printed what" back />
      <Screen refreshing={refreshing} onRefresh={refresh}>
        {jobs.length ? (
          jobs.map(j => (
            <Card key={j.id} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.title}>{j.label}</Text>
                {j.reprint ? <Text style={styles.reprint}>Reprint</Text> : null}
              </View>
              <Text style={styles.entity}>{j.entityLabel}</Text>
              <Text style={styles.meta}>
                {j.printedBy} · {formatWhen(j.printedAt)}
              </Text>
            </Card>
          ))
        ) : (
          <EmptyState title="No print jobs" />
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  card: { marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...typography.bodyStrong },
  reprint: {
    ...typography.caption,
    color: colors.warning,
    fontWeight: '700',
    backgroundColor: colors.warningLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  entity: { ...typography.body, marginTop: 4, color: colors.textSecondary },
  meta: { ...typography.caption, marginTop: 4 },
});
