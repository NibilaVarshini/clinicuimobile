import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Activity, Printer, Share2 } from 'lucide-react-native';
import { AppHeader, Screen, Card, PrimaryButton, RecordTable, LoadingIndicator, ErrorState } from '../../components';
import useAsync from '../../hooks/useAsync';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import { getPrintTemplate } from '../../services/adminModulesService';
import { billNumber, getPayment, shareBill } from '../../services/receptionistPaymentService';
import { archiveBill, billToHtml, recordBillPrint } from '../../services/receptionBillService';
import { printHtml } from '../../services/clinicPrint';
import patientService from '../../services/patientService';
import { CLINIC } from '../../constants/config';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';
import { ageFromDOB } from '../../utils/date';
import { formatWhen, rupees } from '../admin/adminFormat';

const FIELD_COLUMNS = [
  { key: 'field', label: 'Field', flex: 1.1 },
  { key: 'record', label: 'Record', flex: 1.4 },
];

function clinicFrom(template) {
  return {
    name: template?.clinicName || CLINIC.name,
    tagline: template?.tagline || CLINIC.tagline,
    address: template?.address || CLINIC.address,
    phone: template?.phone || CLINIC.phone,
    email: template?.email || CLINIC.email,
    registration: template?.registration || '',
    gstin: template?.gstin || '',
    footerNote: template?.footerNote || 'This document is computer generated.',
  };
}

export default function ReceptionistBillScreen({ navigation, route }) {
  const { user } = useAuth();
  const toast = useToast();
  const paymentId = route?.params?.paymentId;
  const adminView = !!route?.params?.adminView;
  const [sharing, setSharing] = useState(false);
  const [printing, setPrinting] = useState(false);

  const { data, loading, error, reload } = useAsync(async () => {
    const payment = await getPayment(paymentId);
    if (!payment) throw new Error('Bill not found');
    const [template, patient] = await Promise.all([
      getPrintTemplate().catch(() => null),
      payment.patientId ? patientService.get(payment.patientId).catch(() => null) : Promise.resolve(null),
    ]);
    const age = payment.patientAge || (patient?.dob && ageFromDOB(patient.dob) !== '' ? String(ageFromDOB(patient.dob)) : '');
    const clinic = clinicFrom(template);
    const hydrated = {
      ...payment,
      patientPhone: payment.patientPhone || patient?.phone || '',
      patientGender: payment.patientGender || patient?.gender || '',
      patientAge: age,
      patientAddress: payment.patientAddress || patient?.address || '',
    };
    const archived = await archiveBill(hydrated, clinic, user?.name || 'Reception');
    return { payment: hydrated, clinic, archived };
  }, [paymentId]);

  const share = async () => {
    setSharing(true);
    try {
      await shareBill(data.payment, data.clinic);
    } catch (e) {
      toast.error(e.message || 'Could not share the bill');
    } finally {
      setSharing(false);
    }
  };

  const printBill = async () => {
    setPrinting(true);
    try {
      const billNo = billNumber(data.payment);
      await printHtml(billToHtml(data.payment, data.clinic), billNo);
      const copies = data.archived?.prints?.length || 0;
      await recordBillPrint({
        paymentId: data.payment.id,
        printedBy: user?.name || (adminView ? 'Clinic Admin' : 'Reception'),
        reprint: copies > 0,
      });
      toast.success(copies > 0 ? `Reprint logged · copy ${copies + 1}` : 'Print logged · copy 1');
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not print the bill');
    } finally {
      setPrinting(false);
    }
  };

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Bill" back />
        <LoadingIndicator />
      </View>
    );
  }
  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Bill" back />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const { payment, clinic } = data;
  const billNo = billNumber(payment);

  return (
    <View style={styles.flex}>
      <AppHeader title="Bill" subtitle={billNo} back />
      <Screen
        footer={
          <View style={styles.footer}>
            <PrimaryButton title="Print bill" icon={Printer} onPress={printBill} loading={printing} />
            <PrimaryButton title="Share bill" icon={Share2} variant="soft" onPress={share} loading={sharing} style={styles.done} />
            <PrimaryButton
              title={adminView ? 'Back' : 'Done'}
              variant="outline"
              onPress={() => (adminView ? navigation.goBack() : navigation.navigate(ROUTES.RECEPTIONIST_PAYMENTS))}
              style={styles.done}
            />
          </View>
        }>
        <Card style={styles.pad}>
          <View style={styles.padHeader}>
            <View style={styles.logo}>
              <Activity size={22} color={colors.white} />
            </View>
            <View style={styles.flex1}>
              <Text style={styles.clinic}>{clinic.name}</Text>
              <Text style={styles.clinicSub}>{clinic.address}</Text>
              <Text style={styles.clinicSub}>
                {clinic.phone} · {clinic.email}
              </Text>
              {clinic.gstin ? <Text style={styles.clinicSub}>GSTIN {clinic.gstin}</Text> : null}
              {clinic.registration ? <Text style={styles.clinicSub}>Reg {clinic.registration}</Text> : null}
            </View>
          </View>

          <View style={styles.paidRow}>
            <Text style={styles.invoice}>Tax invoice / receipt</Text>
            <Text style={styles.paid}>Paid</Text>
          </View>

          <RecordTable
            fit
            columns={FIELD_COLUMNS}
            rows={[
              { id: 'bill', field: 'Bill no', record: billNo },
              { id: 'date', field: 'Date', record: formatWhen(payment.collectedAt) },
              { id: 'name', field: 'Patient', record: payment.patientName },
              { id: 'code', field: 'Patient ID', record: payment.patientCode },
              { id: 'phone', field: 'Phone', record: payment.patientPhone },
              {
                id: 'age',
                field: 'Age / gender',
                record: [payment.patientAge ? `${payment.patientAge} yrs` : null, payment.patientGender]
                  .filter(Boolean)
                  .join(' · '),
              },
              { id: 'doctor', field: 'Doctor', record: payment.doctorName },
              {
                id: 'visit',
                field: 'Visit type',
                record:
                  payment.visitType === 'new'
                    ? 'New patient'
                    : payment.visitType === 'treatment'
                      ? 'Treatment payment'
                      : 'Existing patient',
              },
            ]}
          />

          <View style={styles.gap} />
          <RecordTable
            fit
            columns={FIELD_COLUMNS}
            rows={[
              { id: 'charge', field: 'Charge', record: payment.chargeType },
              { id: 'fee', field: payment.chargeType || 'Fee', record: rupees(payment.fee) },
              {
                id: 'cgst',
                field: `CGST (${((payment.cgstRate || CLINIC.gstRate / 2) * 100).toFixed(0)}%)`,
                record: rupees(payment.cgst),
              },
              {
                id: 'sgst',
                field: `SGST (${((payment.sgstRate || CLINIC.gstRate / 2) * 100).toFixed(0)}%)`,
                record: rupees(payment.sgst),
              },
              {
                id: 'gst',
                field: `GST (${((payment.gstRate || CLINIC.gstRate) * 100).toFixed(0)}%)`,
                record: rupees(payment.gst),
              },
              { id: 'total', field: 'Total amount', record: rupees(payment.total) },
            ]}
          />

          <View style={styles.gap} />
          <RecordTable
            fit
            columns={FIELD_COLUMNS}
            rows={[
              { id: 'mode', field: 'Payment method', record: payment.mode },
              ...(payment.mode === 'UPI'
                ? [{ id: 'upi', field: 'UPI mobile', record: payment.upiMobile || payment.ref }]
                : []),
              { id: 'status', field: 'Status', record: payment.status || 'Paid' },
            ]}
          />

          <Text style={styles.footerNote}>{clinic.footerNote}</Text>
        </Card>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex1: {
    flex: 1,
  },
  pad: {
    padding: spacing.xl,
  },
  padHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: spacing.lg,
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
    marginBottom: spacing.lg,
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  clinic: {
    ...typography.h3,
    color: colors.primaryDark,
  },
  clinicSub: {
    ...typography.small,
    marginTop: 1,
  },
  paidRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  invoice: {
    ...typography.bodyStrong,
    color: colors.primaryDark,
  },
  paid: {
    ...typography.caption,
    color: colors.success,
    backgroundColor: colors.successLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  gap: {
    height: spacing.lg,
  },
  footerNote: {
    ...typography.caption,
    marginTop: spacing.lg,
    textAlign: 'center',
  },
  footer: {
    padding: spacing.xl,
    paddingTop: spacing.md,
    backgroundColor: colors.background,
  },
  done: {
    marginTop: spacing.sm,
  },
});
