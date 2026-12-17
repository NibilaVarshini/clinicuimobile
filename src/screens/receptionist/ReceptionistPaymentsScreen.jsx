import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Banknote, QrCode } from 'lucide-react-native';
import { AppHeader, Screen, Card, SectionHeader, LoadingIndicator, ErrorState, EmptyState } from '../../components';
import useAsync from '../../hooks/useAsync';
import { billNumber, listPayments } from '../../services/receptionistPaymentService';
import { listPendingCharges } from '../../services/patientChargeService';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing, typography } from '../../theme';
import { todayISO } from '../../utils/date';
import { formatWhen, rupees } from '../admin/adminFormat';

async function loadReceptionPayments() {
  const [payments, pending] = await Promise.all([listPayments(), listPendingCharges()]);
  return { payments, pending };
}

export default function ReceptionistPaymentsScreen({ navigation }) {
  const { data, loading, error, reload, refresh, refreshing } = useAsync(loadReceptionPayments);
  const goDashboard = () => navigation.getParent()?.navigate(ROUTES.TAB_DASHBOARD);

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Payments" large back onBack={goDashboard} />
        <LoadingIndicator />
      </View>
    );
  }
  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Payments" large back onBack={goDashboard} />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const payments = data.payments || [];
  const pending = data.pending || [];
  const today = todayISO();
  const todays = payments.filter(p => String(p.collectedAt || '').slice(0, 10) === today);
  const upi = todays.filter(p => p.mode === 'UPI').reduce((sum, p) => sum + Number(p.total || 0), 0);
  const cod = todays.filter(p => p.mode === 'COD').reduce((sum, p) => sum + Number(p.total || 0), 0);

  const openCollect = charge => {
    navigation.navigate(ROUTES.RECEPTIONIST_COLLECT_PAYMENT, {
      patientId: charge.patientId,
      visitType: 'treatment',
      chargeId: charge.id,
    });
  };

  return (
    <View style={styles.flex}>
      <AppHeader
        title="Payments"
        subtitle="Collect and track every patient bill"
        large
        back
        onBack={goDashboard}
      />
      <Screen refreshing={refreshing} onRefresh={refresh}>
        <View style={styles.split}>
          <Card style={[styles.modeCard, styles.upiCard]}>
            <QrCode size={20} color={colors.info} />
            <Text style={styles.modeLabel}>UPI today</Text>
            <Text style={styles.modeValue}>{rupees(upi)}</Text>
          </Card>
          <Card style={[styles.modeCard, styles.codCard]}>
            <Banknote size={20} color={colors.success} />
            <Text style={styles.modeLabel}>COD today</Text>
            <Text style={styles.modeValue}>{rupees(cod)}</Text>
          </Card>
        </View>
        <Card>
          <Text style={styles.totalLabel}>Total collected today</Text>
          <Text style={styles.totalValue}>{rupees(upi + cod)}</Text>
        </Card>

        <SectionHeader title="Pending bills" />
        {pending.length ? (
          pending.map(charge => (
            <Card key={charge.id} style={styles.rowCard} onPress={() => openCollect(charge)}>
              <View style={styles.rowTop}>
                <Text style={styles.name}>{charge.patientName}</Text>
                <Text style={styles.amount}>{rupees(charge.amount)}</Text>
              </View>
              <Text style={styles.meta}>
                {charge.patientCode || '—'} · {charge.treatment}
              </Text>
              <Text style={styles.meta}>
                {charge.doctorName || 'Doctor'} · {formatWhen(charge.createdAt)}
              </Text>
              <Text style={styles.pending}>Pending · Collect payment</Text>
            </Card>
          ))
        ) : (
          <EmptyState title="No pending bills" message="Treatment payments from the doctor appear here for collection." />
        )}

        <SectionHeader title="Payment history" />
        {payments.length ? (
          payments.map(p => (
            <Card
              key={p.id}
              style={styles.rowCard}
              onPress={() => navigation.navigate(ROUTES.RECEPTIONIST_BILL, { paymentId: p.id })}>
              <View style={styles.rowTop}>
                <Text style={styles.name}>{p.patientName}</Text>
                <Text style={styles.amount}>{rupees(p.total)}</Text>
              </View>
              <Text style={styles.meta}>
                {billNumber(p)} · {p.patientCode || '—'} · {p.chargeType} · {p.mode}
              </Text>
              <Text style={styles.meta}>
                Fee {rupees(p.fee)} · GST {rupees(p.gst)} · {formatWhen(p.collectedAt)}
              </Text>
              {p.mode === 'UPI' && (p.upiMobile || p.ref) ? (
                <Text style={styles.note}>UPI mobile {p.upiMobile || p.ref}</Text>
              ) : null}
              <Text style={styles.viewBill}>View bill</Text>
            </Card>
          ))
        ) : (
          <EmptyState title="No payments yet" message="Collected registration, consultation and treatment bills are tracked here." />
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  split: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  modeCard: { flex: 1, gap: 6 },
  upiCard: { backgroundColor: colors.infoLight },
  codCard: { backgroundColor: colors.successLight },
  modeLabel: { ...typography.caption },
  modeValue: { ...typography.h3 },
  totalLabel: { ...typography.caption },
  totalValue: { ...typography.h2, marginTop: 4 },
  rowCard: { marginBottom: spacing.sm },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { ...typography.bodyStrong, flex: 1, marginRight: spacing.sm },
  amount: { ...typography.bodyStrong, color: colors.primaryDark },
  meta: { ...typography.caption, marginTop: 4 },
  note: { ...typography.caption, marginTop: 4, color: colors.textSecondary },
  pending: { ...typography.caption, marginTop: 8, color: colors.warning, fontWeight: '600' },
  viewBill: { ...typography.caption, marginTop: 8, color: colors.primary, fontWeight: '600' },
});
