import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppHeader, Screen, Card, LoadingIndicator, ErrorState, EmptyState, SectionHeader } from '../../components';
import useAsync from '../../hooks/useAsync';
import { listReceptionBills } from '../../services/receptionBillService';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing, typography } from '../../theme';
import { formatWhen, rupees } from './adminFormat';

export default function AdminReceptionBillsScreen({ navigation }) {
  const { data, loading, error, reload, refresh, refreshing } = useAsync(listReceptionBills);
  const bills = data || [];

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Reception Bills" back />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Reception Bills" back />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <AppHeader title="Reception Bills" subtitle="Every bill copy from the front desk" back />
      <Screen refreshing={refreshing} onRefresh={refresh}>
        <SectionHeader title="Tracked bills" />
        {bills.length ? (
          bills.map(bill => {
            const payment = bill.payment || {};
            const copies = bill.prints?.length || 0;
            return (
              <Card
                key={bill.id}
                style={styles.card}
                onPress={() =>
                  navigation.navigate(ROUTES.ADMIN_RECEPTION_BILL, {
                    paymentId: bill.paymentId,
                    adminView: true,
                  })
                }>
                <View style={styles.row}>
                  <Text style={styles.title}>{bill.billNo}</Text>
                  <Text style={styles.amount}>{rupees(payment.total)}</Text>
                </View>
                <Text style={styles.entity}>
                  {payment.patientName || '—'} · {payment.patientCode || '—'}
                </Text>
                <Text style={styles.meta}>
                  {payment.chargeType || 'Fee'} · {payment.mode || '—'} · {formatWhen(bill.generatedAt)}
                </Text>
                <Text style={styles.meta}>
                  {copies ? `${copies} print ${copies === 1 ? 'copy' : 'copies'}` : 'Not printed yet'}
                  {bill.generatedBy ? ` · ${bill.generatedBy}` : ''}
                </Text>
                {copies
                  ? bill.prints.slice(0, 3).map(print => (
                      <Text key={print.id} style={styles.copy}>
                        Copy {print.copyNo}
                        {print.reprint ? ' · Reprint' : ''} · {print.printedBy} · {formatWhen(print.printedAt)}
                      </Text>
                    ))
                  : null}
                <Text style={styles.view}>View bill copy</Text>
              </Card>
            );
          })
        ) : (
          <EmptyState title="No reception bills" message="Bills appear here after the receptionist collects payment." />
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  card: { marginBottom: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...typography.bodyStrong, flex: 1, marginRight: spacing.sm },
  amount: { ...typography.bodyStrong, color: colors.primaryDark },
  entity: { ...typography.body, marginTop: 4, color: colors.textSecondary },
  meta: { ...typography.caption, marginTop: 4 },
  copy: { ...typography.caption, marginTop: 4, color: colors.textSecondary },
  view: { ...typography.caption, marginTop: 8, color: colors.primary, fontWeight: '600' },
});
