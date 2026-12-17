import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Banknote, QrCode } from 'lucide-react-native';
import {
  AppHeader,
  Screen,
  Card,
  SectionHeader,
  RecordTable,
  CustomDropdown,
  CustomTextInput,
  PrimaryButton,
  ChipFilter,
  LoadingIndicator,
  ErrorState,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import patientService from '../../services/patientService';
import doctorService from '../../services/doctorService';
import appointmentService from '../../services/appointmentService';
import { buildBill, recordPayment } from '../../services/receptionistPaymentService';
import { archiveBill } from '../../services/receptionBillService';
import { getCharge, markChargePaid } from '../../services/patientChargeService';
import { CLINIC } from '../../constants/config';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing, typography } from '../../theme';
import { ageFromDOB, formatDate, todayISO } from '../../utils/date';
import { rupees } from '../admin/adminFormat';

const FIELD_COLUMNS = [
  { key: 'field', label: 'Field', flex: 1.1 },
  { key: 'record', label: 'Record', flex: 1.4 },
];

const MODE_OPTIONS = [
  { label: 'UPI', value: 'UPI' },
  { label: 'COD', value: 'COD' },
];

export default function ReceptionistCollectPaymentScreen({ navigation, route }) {
  const { user } = useAuth();
  const toast = useToast();
  const patientId = route?.params?.patientId;
  const chargeId = route?.params?.chargeId;
  const visitType = chargeId ? 'treatment' : route?.params?.visitType === 'old' ? 'old' : 'new';
  const [doctorId, setDoctorId] = useState(route?.params?.doctorId || '');
  const [mode, setMode] = useState('UPI');
  const [upiMobile, setUpiMobile] = useState('');
  const [saving, setSaving] = useState(false);

  const { data, loading, error, reload } = useAsync(async () => {
    const [patient, doctors, appointments, charge] = await Promise.all([
      patientService.get(patientId),
      doctorService.list().catch(() => []),
      appointmentService.listByPatient(patientId).catch(() => []),
      chargeId ? getCharge(chargeId) : Promise.resolve(null),
    ]);
    if (chargeId && !charge) throw new Error('Treatment payment not found');
    if (charge && charge.status === 'Paid') throw new Error('This treatment payment is already collected');
    return { patient, doctors: doctors || [], appointments: appointments || [], charge };
  }, [patientId, chargeId]);

  useEffect(() => {
    if (data?.patient?.phone && !upiMobile) setUpiMobile(data.patient.phone);
  }, [data, upiMobile]);

  const doctors = data?.doctors;
  const defaultDoctorId = useMemo(() => {
    if (data?.charge?.doctorId) return data.charge.doctorId;
    if (doctorId) return doctorId;
    const upcoming = [...(data?.appointments || [])]
      .filter(a => a.date >= todayISO() && a.status !== 'cancelled')
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))[0];
    return upcoming?.doctorId || doctors?.[0]?.id || '';
  }, [doctorId, data, doctors]);

  const selectedDoctor = (doctors || []).find(d => String(d.id) === String(defaultDoctorId));
  const fee =
    visitType === 'treatment'
      ? Number(data?.charge?.amount || 0)
      : visitType === 'new'
        ? CLINIC.registrationFee
        : Number(selectedDoctor?.consultationFee || 0);
  const bill = buildBill({
    visitType,
    fee,
    chargeType: visitType === 'treatment' ? data?.charge?.treatment || 'Treatment fee' : undefined,
  });

  const collect = async () => {
    if (visitType === 'old' && !selectedDoctor) {
      toast.error('Select the doctor for the consultation fee');
      return;
    }
    if (visitType === 'treatment' && !data?.charge) {
      toast.error('Treatment payment not found');
      return;
    }
    if (mode === 'UPI' && !/^\+?[\d\s-]{10,15}$/.test(upiMobile.trim())) {
      toast.error('Enter the mobile number used for UPI');
      return;
    }
    setSaving(true);
    try {
      const saved = await recordPayment({
        patientId,
        patientName: data.patient.name,
        patientCode: data.patient.patientCode,
        patientPhone: data.patient.phone || '',
        patientGender: data.patient.gender || '',
        patientAge: ageFromDOB(data.patient.dob) !== '' ? String(ageFromDOB(data.patient.dob)) : '',
        patientAddress: data.patient.address || '',
        visitType,
        doctorId: data.charge?.doctorId || selectedDoctor?.id || null,
        doctorName: data.charge?.doctorName || selectedDoctor?.name || '',
        chargeId: data.charge?.id || '',
        mode,
        ref: mode === 'UPI' ? upiMobile.trim() : 'COD',
        upiMobile: mode === 'UPI' ? upiMobile.trim() : '',
        ...bill,
      });
      if (data.charge?.id) await markChargePaid(data.charge.id, saved.id);
      await archiveBill(saved, CLINIC, user?.name || 'Reception');
      toast.success(`Payment collected · ${rupees(bill.total)}`);
      navigation.replace(ROUTES.RECEPTIONIST_BILL, { paymentId: saved.id });
    } catch (e) {
      toast.error(e.message || 'Could not record the payment');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Payment" back />
        <LoadingIndicator />
      </View>
    );
  }
  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Payment" back />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const patient = data.patient;

  return (
    <View style={styles.flex}>
      <AppHeader
        title="Payment"
        subtitle={
          visitType === 'new' ? 'New patient' : visitType === 'treatment' ? 'Treatment payment' : 'Existing patient'
        }
        back
      />
      <Screen>
        <SectionHeader title="Patient details" />
        <RecordTable
          fit
          columns={FIELD_COLUMNS}
          rows={[
            { id: 'name', field: 'Name', record: patient.name },
            { id: 'code', field: 'Patient ID', record: patient.patientCode },
            { id: 'phone', field: 'Phone', record: patient.phone },
            { id: 'age', field: 'Age', record: ageFromDOB(patient.dob) !== '' ? `${ageFromDOB(patient.dob)} yrs` : '' },
            { id: 'gender', field: 'Gender', record: patient.gender },
            { id: 'address', field: 'Address', record: patient.address },
            { id: 'registered', field: 'Registered', record: formatDate(patient.registeredOn) },
            {
              id: 'visit',
              field: 'Visit type',
              record: visitType === 'new' ? 'New patient' : visitType === 'treatment' ? 'Treatment payment' : 'Old patient',
            },
          ]}
        />

        <SectionHeader title="Payment" />
        {visitType === 'old' || visitType === 'treatment' ? (
          <CustomDropdown
            label="Doctor"
            value={String(defaultDoctorId || '')}
            options={(doctors || []).map(d => ({
              label: d.name,
              value: String(d.id),
              description: d.consultationFee ? `Consultation fee ${rupees(d.consultationFee)}` : d.specialization,
            }))}
            onChange={setDoctorId}
            placeholder="Select doctor"
          />
        ) : null}

        <RecordTable
          fit
          columns={FIELD_COLUMNS}
          rows={[
            { id: 'charge', field: 'Charge', record: bill.chargeType },
            {
              id: 'fee',
              field: bill.chargeType,
              record: rupees(bill.fee),
            },
            { id: 'cgst', field: `CGST (${(bill.cgstRate * 100).toFixed(0)}%)`, record: rupees(bill.cgst) },
            { id: 'sgst', field: `SGST (${(bill.sgstRate * 100).toFixed(0)}%)`, record: rupees(bill.sgst) },
            { id: 'gst', field: `GST (${(bill.gstRate * 100).toFixed(0)}%)`, record: rupees(bill.gst) },
            { id: 'total', field: 'Total amount', record: rupees(bill.total) },
          ]}
        />

        <Card style={styles.methodCard}>
          <Text style={styles.methodLabel}>Payment method</Text>
          <ChipFilter options={MODE_OPTIONS} value={mode} onChange={setMode} />
          <View style={styles.methodHint}>
            {mode === 'UPI' ? <QrCode size={16} color={colors.primary} /> : <Banknote size={16} color={colors.primary} />}
            <Text style={styles.hintText}>{mode === 'UPI' ? 'Collect by UPI' : 'Collect cash at the desk'}</Text>
          </View>
          {mode === 'UPI' ? (
            <CustomTextInput
              label="Mobile number"
              value={upiMobile}
              onChangeText={setUpiMobile}
              placeholder="Mobile number used for UPI"
              keyboardType="phone-pad"
            />
          ) : null}
        </Card>

        <PrimaryButton title={`Collect ${rupees(bill.total)}`} loading={saving} onPress={collect} />
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  methodCard: {
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  methodLabel: {
    ...typography.label,
  },
  methodHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  hintText: {
    ...typography.caption,
  },
});
