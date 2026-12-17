import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Phone, Calendar, CalendarPlus, Pencil } from 'lucide-react-native';
import {
  AppHeader,
  HeaderIconButton,
  Screen,
  Card,
  Avatar,
  SectionHeader,
  PrescriptionCard,
  ConsultationTimeline,
  LoadingIndicator,
  ErrorState,
  CustomTextInput,
  CustomDropdown,
  DatePicker,
  PrimaryButton,
  RecordTable,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import useDetail from './useDetail';
import patientService from '../../services/patientService';
import appointmentService from '../../services/appointmentService';
import consultationService, { CONSULTATION_STATUS } from '../../services/consultationService';
import prescriptionService from '../../services/prescriptionService';
import doctorService from '../../services/doctorService';
import treatmentService from '../../services/treatmentService';
import { createCharge, listChargesByPatient } from '../../services/patientChargeService';
import { rupees } from '../admin/adminFormat';
import { PERMISSIONS } from '../../constants/permissions';
import { ROLES } from '../../constants/roles';
import { APPOINTMENT_STATUS } from '../../constants/appointmentStatus';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';
import { ageFromDOB, formatDate, formatTime, todayISO } from '../../utils/date';
import { getItem, setItem } from '../../utils/storage';
import pickProfilePhoto from '../../utils/pickProfilePhoto';
import {
  ASSESSMENT_FORMS,
  EMPTY_ASSESSMENT,
  GOAL_OPTIONS,
  RECORD_FIELDS,
  dayCount,
  goalLabel,
  mergeAssessment,
  readPath,
  recordRows,
  writePath,
} from '../../utils/patientAssessment';

const EMPTY_EXTRAS = { issues: [], medicalHistory: [], notes: [], documents: [], suggestedTreatment: '' };
const extrasKey = id => `patientExtras:${id}`;
const assessmentKey = id => `patientAssessment:${id}`;

const FIELD_COLUMNS = [
  { key: 'field', label: 'Field', flex: 1.1 },
  { key: 'record', label: 'Record', flex: 1.4 },
];
const EMPTY_FOLLOW_UP = { date: '', findings: '', nextDate: '', remarks: '' };
const EMPTY_REEVAL = { date: '', pain: '', findings: '', plan: '' };
const EMPTY_PAYMENT = { treatment: '', amount: '' };
const PAYMENT_COLUMNS = [
  { key: 'treatment', label: 'Treatment', flex: 1.4 },
  { key: 'amount', label: 'Amount', flex: 0.8 },
  { key: 'status', label: 'Status', flex: 0.8 },
];

const INACTIVE = [APPOINTMENT_STATUS.CANCELLED, APPOINTMENT_STATUS.NO_SHOW, APPOINTMENT_STATUS.COMPLETED];

const byDateTime = (x, y) => `${x.date || ''} ${x.time || ''}`.localeCompare(`${y.date || ''} ${y.time || ''}`);

const uniqueText = values => {
  const seen = new Set();
  const out = [];
  values.forEach(value => {
    const text = String(value || '').trim();
    const key = text.toLowerCase();
    if (!text || seen.has(key)) return;
    seen.add(key);
    out.push(text);
  });
  return out;
};

function patientIssues(patient, appointments, consultations) {
  return uniqueText([
    patient.condition,
    ...appointments.filter(a => a.status !== APPOINTMENT_STATUS.CANCELLED).map(a => a.reason),
    ...consultations.map(c => c.chiefComplaint || c.chiefComplaints),
    ...consultations.map(c => c.diagnosis),
  ]);
}

function improvementLabel(current, previous) {
  if (current.painScore != null && previous?.painScore != null) {
    if (current.painScore < previous.painScore) {
      return `Pain reduced ${previous.painScore} → ${current.painScore}`;
    }
    if (current.painScore > previous.painScore) {
      return `Pain increased ${previous.painScore} → ${current.painScore}`;
    }
    return `Pain unchanged at ${current.painScore}`;
  }
  if (current.observations) return current.observations;
  if (current.painScore != null) return `Pain ${current.painScore}/10`;
  return '—';
}

function sessionHistoryRows(consultations, appointments) {
  const completedConsults = [...consultations]
    .filter(c => c.status === CONSULTATION_STATUS.COMPLETED || c.status === CONSULTATION_STATUS.IN_PROGRESS)
    .sort((x, y) => (x.date || '').localeCompare(y.date || ''));

  if (completedConsults.length) {
    return completedConsults.map((c, index) => ({
      id: c.id,
      appointmentId: c.appointmentId,
      day: c.date ? formatDate(c.date) : '—',
      diagnostics: c.diagnosis || c.chiefComplaint || c.chiefComplaints || '—',
      prognosis: c.observations || c.doctorNotes || '—',
      improvement: improvementLabel(c, completedConsults[index - 1]),
    }));
  }

  return [...appointments]
    .filter(a => a.status === APPOINTMENT_STATUS.COMPLETED)
    .sort(byDateTime)
    .map(a => ({
      id: a.id,
      appointmentId: a.id,
      day: a.date ? formatDate(a.date) : '—',
      diagnostics: a.reason || '—',
      prognosis: '—',
      improvement: '—',
    }));
}

function asTreatments(data) {
  const rows = Array.isArray(data)
    ? data
    : data && Array.isArray(data.treatment_plans)
      ? data.treatment_plans
      : data && Array.isArray(data.plans)
        ? data.plans
        : [];
  return rows.map(row => ({
    id: String(row.id ?? row.treatment_plan_id ?? ''),
    name: row.name || row.title || row.plan_name || row.diagnosis || '',
    goals: row.goals || row.details || row.description || row.treatment_recommendations || '',
    completedSessions: row.completedSessions ?? row.completed_sessions,
    totalSessions: row.totalSessions ?? row.total_sessions,
  }));
}

export default function PatientDetailScreen({ navigation, route }) {
  const { user, can } = useAuth();
  const toast = useToast();
  const canSeeClinical = can(PERMISSIONS.CONSULTATION_VIEW);
  const canSeeRx = can(PERMISSIONS.PRESCRIPTION_VIEW);
  const canAdd = user.role === ROLES.DOCTOR;
  const canSeePayments = user.role === ROLES.DOCTOR || user.role === ROLES.RECEPTIONIST || user.role === ROLES.ADMIN;
  const canCollect = user.role === ROLES.RECEPTIONIST;
  const [extras, setExtras] = useState(EMPTY_EXTRAS);
  const [assessment, setAssessment] = useState(EMPTY_ASSESSMENT);
  const [addKind, setAddKind] = useState(null);
  const [draft, setDraft] = useState('');
  const [formDraft, setFormDraft] = useState(EMPTY_ASSESSMENT);
  const [rowDraft, setRowDraft] = useState(EMPTY_FOLLOW_UP);
  const [paymentDraft, setPaymentDraft] = useState(EMPTY_PAYMENT);

  const { data, loading, error, reload } = useDetail(route, async id => {
    if (user.role === ROLES.PATIENT && String(id) !== String(user.patientId)) {
      throw new Error('You do not have access to this record.');
    }
    const [patient, appointments, consultations, prescriptions, doctors, treatments, charges] = await Promise.all([
      patientService.get(id),
      appointmentService.listByPatient(id).catch(() => []),
      canSeeClinical ? consultationService.listByPatient(id).catch(() => []) : Promise.resolve([]),
      canSeeRx ? prescriptionService.listByPatient(id).catch(() => []) : Promise.resolve([]),
      doctorService.list().catch(() => []),
      canSeeClinical ? treatmentService.listByPatient(id).catch(() => []) : Promise.resolve([]),
      canSeePayments ? listChargesByPatient(id).catch(() => []) : Promise.resolve([]),
    ]);
    return {
      patient,
      appointments: appointments || [],
      consultations: consultations || [],
      prescriptions: prescriptions || [],
      treatments: asTreatments(treatments),
      charges: charges || [],
      doctorsById: Object.fromEntries((doctors || []).map(d => [d.id, d])),
    };
  });

  useEffect(() => {
    const id = route.params?.id;
    if (!id) return undefined;
    let cancelled = false;
    Promise.all([getItem(extrasKey(id), EMPTY_EXTRAS), getItem(assessmentKey(id), EMPTY_ASSESSMENT)]).then(
      ([savedExtras, savedAssessment]) => {
        if (cancelled) return;
        setExtras({ ...EMPTY_EXTRAS, ...(savedExtras || {}) });
        setAssessment(mergeAssessment(savedAssessment));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [route.params?.id]);

  const saveExtras = async next => {
    setExtras(next);
    if (route.params?.id) await setItem(extrasKey(route.params.id), next);
  };

  const openAdd = kind => {
    setDraft('');
    setFormDraft(mergeAssessment(assessment));
    setRowDraft(kind === 'reevaluation' ? { ...EMPTY_REEVAL, date: todayISO() } : { ...EMPTY_FOLLOW_UP, date: todayISO() });
    setAddKind(kind);
  };

  const toggleDay = day => {
    setFormDraft(current => {
      const selected = new Set((current.treatment?.selectedDays || []).map(String));
      if (selected.has(day)) selected.delete(day);
      else selected.add(day);
      return writePath(current, 'treatment.selectedDays', [...selected].sort((a, b) => Number(a) - Number(b)));
    });
  };

  const changeGoalType = value => {
    setFormDraft(current => {
      const max = dayCount(value);
      const selectedDays = (current.treatment?.selectedDays || []).map(String).filter(day => Number(day) <= max);
      const next = writePath(current, 'treatment.goalType', value);
      next.treatment.selectedDays = selectedDays;
      return next;
    });
  };

  const latestAppointment = appointmentsList =>
    [...(appointmentsList || [])]
      .filter(a => a.status !== APPOINTMENT_STATUS.CANCELLED)
      .sort(byDateTime)
      .reverse()[0];

  const addConsultation = () => {
    const appointment = latestAppointment(data?.appointments);
    if (!appointment) {
      toast.error('Book an appointment before adding a consultation.');
      return;
    }
    navigation.navigate(ROUTES.CONSULTATION, { appointmentId: appointment.id });
  };

  const addPrescription = () => {
    const consultation = data?.consultations?.[0];
    if (!consultation) {
      toast.error('Add a consultation before writing a prescription.');
      return;
    }
    navigation.navigate(ROUTES.EDIT_PRESCRIPTION, { consultationId: consultation.id });
  };

  const addDocument = async () => {
    try {
      const uri = await pickProfilePhoto('Add medical document', 'Take a photo or choose one from the gallery.');
      if (!uri) return;
      await saveExtras({
        ...extras,
        documents: [...(extras.documents || []), { id: String(Date.now()), name: 'Medical document', uploadedOn: todayISO(), uri }],
      });
      toast.success('Document added');
    } catch (e) {
      toast.error(e.message || 'Could not add the document');
    }
  };

  const saveAssessment = async () => {
    const next = mergeAssessment(formDraft);
    setAssessment(next);
    if (route.params?.id) await setItem(assessmentKey(route.params.id), next);
    setAddKind(null);
    toast.success('Saved');
  };

  const persistAssessment = async next => {
    const merged = mergeAssessment(next);
    setAssessment(merged);
    if (route.params?.id) await setItem(assessmentKey(route.params.id), merged);
    setAddKind(null);
    toast.success('Saved');
  };

  const openPayment = () => {
    setPaymentDraft({
      treatment: assessment.treatment?.plan || diagnosisText || '',
      amount: '',
    });
    setAddKind('payment');
  };

  const collectCharge = charge => {
    navigation.getParent()?.navigate(ROUTES.TAB_PAYMENTS, {
      screen: ROUTES.RECEPTIONIST_COLLECT_PAYMENT,
      params: { patientId: patient.id, visitType: 'treatment', chargeId: charge.id },
    });
  };

  const saveDraft = async () => {
    if (addKind === 'payment') {
      try {
        await createCharge({
          patientId: patient.id,
          patientName: patient.name,
          patientCode: patient.patientCode,
          patientPhone: patient.phone || '',
          doctorId: user.doctorId || null,
          doctorName: user.name || '',
          treatment: paymentDraft.treatment,
          amount: paymentDraft.amount,
        });
        setAddKind(null);
        setPaymentDraft(EMPTY_PAYMENT);
        toast.success('Payment sent to reception');
        await reload();
      } catch (e) {
        toast.error(e.message || 'Could not add the payment');
      }
      return;
    }
    if (addKind === 'treatment') {
      if (!formDraft.treatment?.goalType) {
        toast.error('Select short term goal or long term goal');
        return;
      }
      if (!(formDraft.treatment.selectedDays || []).length) {
        toast.error('Select the treatment days');
        return;
      }
      await persistAssessment(formDraft);
      return;
    }
    if (addKind === 'followUp') {
      if (!rowDraft.date || !String(rowDraft.findings || '').trim()) {
        toast.error('Enter the follow-up date and findings');
        return;
      }
      await persistAssessment({
        ...assessment,
        followUps: [...(assessment.followUps || []), { id: String(Date.now()), ...rowDraft }],
      });
      return;
    }
    if (addKind === 'reevaluation') {
      if (!rowDraft.date || !String(rowDraft.findings || '').trim()) {
        toast.error('Enter the re-evaluation date and findings');
        return;
      }
      await persistAssessment({
        ...assessment,
        reevaluations: [...(assessment.reevaluations || []), { id: String(Date.now()), ...rowDraft }],
      });
      return;
    }
    if (ASSESSMENT_FORMS[addKind]) {
      await saveAssessment();
      return;
    }
    const text = draft.trim();
    if (!text) {
      toast.error('Enter the details to add');
      return;
    }
    const next = { ...extras };
    if (addKind === 'issue') next.issues = [...(extras.issues || []), text];
    if (addKind === 'historyNote') next.medicalHistory = [...(extras.medicalHistory || []), text];
    if (addKind === 'note') next.notes = [...(extras.notes || []), { id: String(Date.now()), date: todayISO(), text }];
    if (addKind === 'treatmentNote') next.suggestedTreatment = text;
    await saveExtras(next);
    setAddKind(null);
    setDraft('');
    toast.success('Added');
  };

  const call = async phone => {
    try {
      await Linking.openURL(`tel:${phone.replace(/\s/g, '')}`);
    } catch (e) {
      toast.error('Calling is not available on this device');
    }
  };

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Patient" back />
        <LoadingIndicator />
      </View>
    );
  }
  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Patient" back />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const { patient, appointments, consultations, prescriptions, treatments, charges, doctorsById } = data;
  const assigned = doctorsById[patient.assignedDoctorId];
  const allergies = patient.allergies || [];
  const emergency = patient.emergencyContact || {};
  const documents = [...(patient.documents || []), ...(extras.documents || [])];
  const today = todayISO();
  const nextAppointment = [...appointments]
    .filter(a => a.date >= today && !INACTIVE.includes(a.status))
    .sort(byDateTime)[0];
  const notes = [
    ...consultations
      .map(c => ({
        id: c.id,
        date: c.date,
        text: [c.doctorNotes, c.observations, c.recommendations].filter(Boolean).join(' · '),
      }))
      .filter(n => n.text),
    ...(extras.notes || []),
  ];
  const recordedHistory = patient.medicalHistory || [];
  const historyFromConsults = [...new Set(consultations.map(c => c.diagnosis).filter(Boolean))];
  const medicalHistory = uniqueText([
    ...(recordedHistory.length ? recordedHistory : historyFromConsults),
    ...(extras.medicalHistory || []),
  ]);
  const latestAdvice = consultations.find(c => c.recommendations || c.diagnosis || c.doctorNotes);
  const suggestedTreatment = extras.suggestedTreatment
    ? { title: 'Suggested treatment', details: extras.suggestedTreatment }
    : treatments[0] ||
      (latestAdvice
        ? {
            title: latestAdvice.diagnosis || 'Suggested treatment',
            details: latestAdvice.recommendations || latestAdvice.doctorNotes || '',
          }
        : null);
  const issues = uniqueText([...patientIssues(patient, appointments, consultations), ...(extras.issues || [])]);
  const sessionRows = sessionHistoryRows(consultations, appointments);
  const latestConsult = consultations[0];
  const latestVitals = latestConsult?.vitals || {};
  const complaintsText = assessment.complaints || issues.join(', ');
  const diagnosisText = assessment.diagnosis || latestConsult?.diagnosis || '';
  const paymentRows = (charges || []).map(charge => ({
    id: charge.id,
    treatment: charge.treatment,
    amount: rupees(charge.amount),
    status: charge.status || 'Pending',
  }));
  const observationFromConsult = latestConsult?.observations || '';
  const testingFromConsult = [
    latestConsult?.mobility?.rangeOfMotion,
    latestConsult?.mobility?.specialTests,
    latestConsult?.mobility?.gait,
    latestConsult?.mobility?.strength,
  ]
    .filter(Boolean)
    .join(' · ');
  const painTable = recordRows(assessment, RECORD_FIELDS.pain);
  const historyTable = recordRows(assessment, RECORD_FIELDS.history, {
    'history.past': medicalHistory.join(', '),
  });
  const observationTable = recordRows(assessment, RECORD_FIELDS.observation, {
    'observation.posture': observationFromConsult,
  });
  const palpationTable = recordRows(assessment, RECORD_FIELDS.palpation);
  const testingTable = recordRows(assessment, RECORD_FIELDS.testing, {
    'testing.special': testingFromConsult,
  });
  const selectedDays = (assessment.treatment?.selectedDays || []).map(String);
  const treatmentDayRows = selectedDays.map(day => ({
    id: day,
    day: `Day ${day}`,
    treatment: assessment.treatment?.dayNotes?.[day] || '—',
  }));
  const followUpRows = [
    ...(assessment.followUps || []).map(row => ({
      id: row.id,
      date: row.date ? formatDate(row.date) : '—',
      findings: row.findings || '—',
      nextDate: row.nextDate ? formatDate(row.nextDate) : '—',
      remarks: row.remarks || '—',
    })),
    ...(!assessment.followUps?.length && nextAppointment
      ? [
          {
            id: 'next-appointment',
            date: formatDate(nextAppointment.date),
            findings: 'Scheduled appointment',
            nextDate: `${formatDate(nextAppointment.date)} · ${formatTime(nextAppointment.time)}`,
            remarks: nextAppointment.reason || '—',
          },
        ]
      : []),
  ];
  const reevaluationRows = (assessment.reevaluations || []).map(row => ({
    id: row.id,
    date: row.date ? formatDate(row.date) : '—',
    pain: row.pain || '—',
    findings: row.findings || '—',
    plan: row.plan || '—',
  }));

  return (
    <View style={styles.flex}>
      <AppHeader
        title={patient.name}
        subtitle={patient.patientCode}
        back
        right={
          <>
            {can(PERMISSIONS.PATIENT_MANAGE) ? (
              <HeaderIconButton
                icon={Pencil}
                label="Edit patient"
                onPress={() => navigation.navigate(ROUTES.EDIT_PATIENT, { id: patient.id })}
                color={colors.primary}
              />
            ) : null}
            {can(PERMISSIONS.APPOINTMENT_CREATE) ? (
              <HeaderIconButton
                icon={CalendarPlus}
                label="Book appointment"
                onPress={() => navigation.navigate(ROUTES.ADD_APPOINTMENT, { patientId: patient.id })}
                color={colors.primary}
              />
            ) : null}
            <HeaderIconButton icon={Phone} label="Call patient" onPress={() => call(patient.phone)} color={colors.primary} />
          </>
        }
      />
      <Screen>
        <Card style={styles.hero}>
          <Avatar name={patient.name} size={64} />
          <View style={styles.heroText}>
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={1}>
                {patient.name}
              </Text>
              <Pressable
                onPress={() => patient.phone && call(patient.phone)}
                hitSlop={8}
                style={styles.phoneWrap}>
                <Text style={styles.phone} numberOfLines={1}>
                  {patient.phone || '—'}
                </Text>
              </Pressable>
            </View>
            <Text style={styles.sub}>
              {[
                ageFromDOB(patient.dob) !== '' ? `${ageFromDOB(patient.dob)} yrs` : null,
                patient.gender,
                patient.patientCode,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            <View style={styles.metaRow}>
              <Calendar size={14} color={colors.primary} />
              <View style={styles.nextBlock}>
                <Text style={styles.nextLabel}>Next appointment</Text>
                <Text style={styles.nextText}>
                  {nextAppointment
                    ? `${formatDate(nextAppointment.date)} · ${formatTime(nextAppointment.time)}`
                    : 'None scheduled'}
                </Text>
              </View>
            </View>
          </View>
        </Card>

        <SectionHeader title="Patient details" />
        <RecordTable
          fit
          columns={FIELD_COLUMNS}
          rows={[
            { id: 'name', field: 'Name', record: patient.name },
            { id: 'age', field: 'Age', record: ageFromDOB(patient.dob) !== '' ? `${ageFromDOB(patient.dob)} yrs` : '—' },
            { id: 'sex', field: 'Sex', record: patient.gender },
            { id: 'id', field: 'Patient ID number', record: patient.patientCode },
          ]}
        />

        <SectionHeader title="Contact details" onAdd={canAdd ? () => openAdd('contact') : undefined} />
        <RecordTable
          fit
          columns={FIELD_COLUMNS}
          rows={[
            { id: 'm1', field: 'Mobile 1', record: patient.phone },
            { id: 'm2', field: 'Mobile 2', record: assessment.contact2 },
            { id: 'address', field: 'Address', record: patient.address },
            { id: 'occupation', field: 'Occupation', record: assessment.occupation },
            {
              id: 'hw',
              field: 'Height and weight',
              record: [
                assessment.height || latestVitals.height ? `${assessment.height || latestVitals.height} cm` : null,
                assessment.weight || latestVitals.weight ? `${assessment.weight || latestVitals.weight} kg` : null,
              ]
                .filter(Boolean)
                .join(' · '),
            },
          ]}
        />

        {canSeePayments && !canSeeClinical ? (
          <>
            <SectionHeader title="Payment" />
            <RecordTable fit columns={PAYMENT_COLUMNS} rows={paymentRows} empty="No treatment payments yet." />
            {canCollect && (charges || []).some(charge => charge.status !== 'Paid') ? (
              <PrimaryButton
                title="Collect pending payment"
                onPress={() => collectCharge((charges || []).find(charge => charge.status !== 'Paid'))}
                style={styles.collectBtn}
              />
            ) : null}
          </>
        ) : null}

        {canSeeClinical ? (
          <>
            <SectionHeader title="Complaints" onAdd={canAdd ? () => openAdd('complaints') : undefined} />
            <RecordTable
              fit
              columns={FIELD_COLUMNS}
              rows={[{ id: 'complaints', field: 'Chief complaints', record: complaintsText }, ...painTable]}
            />

            <SectionHeader title="History" onAdd={canAdd ? () => openAdd('history') : undefined} />
            <RecordTable
              fit
              columns={FIELD_COLUMNS}
              rows={[
                ...historyTable,
                {
                  id: 'allergies',
                  field: 'Allergies',
                  record: allergies.length ? allergies.join(', ') : 'None known',
                },
              ]}
            />

            <SectionHeader title="Examination" onAdd={canAdd ? () => openAdd('examination') : undefined} />
            <Text style={styles.subhead}>Observation</Text>
            <RecordTable fit columns={FIELD_COLUMNS} rows={observationTable} />
            <Text style={[styles.subhead, styles.blockGap]}>Palpation</Text>
            <RecordTable fit columns={FIELD_COLUMNS} rows={palpationTable} />
            <Text style={[styles.subhead, styles.blockGap]}>Testing</Text>
            <RecordTable fit columns={FIELD_COLUMNS} rows={testingTable} />

            <SectionHeader title="Diagnosis" onAdd={canAdd ? () => openAdd('diagnosis') : undefined} />
            <RecordTable
              fit
              columns={FIELD_COLUMNS}
              rows={[
                { id: 'diagnosis', field: 'Provisional diagnosis', record: diagnosisText },
                { id: 'problems', field: 'Problem list', record: assessment.problemList },
              ]}
            />

            <SectionHeader title="Treatment" onAdd={canAdd ? () => openAdd('treatment') : undefined} />
            <RecordTable
              fit
              columns={FIELD_COLUMNS}
              rows={[
                { id: 'goalType', field: 'Goal', record: goalLabel(assessment.treatment.goalType) },
                {
                  id: 'goal',
                  field: goalLabel(assessment.treatment.goalType) || 'Goal details',
                  record:
                    assessment.treatment.goalType === 'long'
                      ? assessment.treatment.longTerm
                      : assessment.treatment.shortTerm,
                },
                {
                  id: 'plan',
                  field: 'Treatment plan',
                  record:
                    assessment.treatment.plan ||
                    suggestedTreatment?.goals ||
                    suggestedTreatment?.details ||
                    suggestedTreatment?.description,
                },
                {
                  id: 'days',
                  field: 'Selected days',
                  record: selectedDays.length ? selectedDays.map(day => `Day ${day}`).join(', ') : '',
                },
              ]}
            />
            <Text style={[styles.subhead, styles.blockGap]}>Day-wise treatment</Text>
            <RecordTable
              fit
              columns={[
                { key: 'day', label: 'Day', flex: 0.7 },
                { key: 'treatment', label: 'Treatment', flex: 1.6 },
              ]}
              rows={treatmentDayRows}
              empty="No treatment days selected."
            />

            {canSeePayments ? (
              <>
                <SectionHeader title="Payment" onAdd={canAdd ? openPayment : undefined} />
                <RecordTable fit columns={PAYMENT_COLUMNS} rows={paymentRows} empty="No treatment payments yet." />
              </>
            ) : null}

            <SectionHeader title="Re-evaluation" onAdd={canAdd ? () => openAdd('reevaluation') : undefined} />
            <RecordTable
              columns={[
                { key: 'date', label: 'Date', width: 120 },
                { key: 'pain', label: 'Pain', width: 80 },
                { key: 'findings', label: 'Findings', width: 180 },
                { key: 'plan', label: 'Plan', width: 180 },
              ]}
              rows={reevaluationRows}
              empty="No re-evaluation recorded."
            />

            <SectionHeader title="Follow up" onAdd={canAdd ? () => openAdd('followUp') : undefined} />
            <RecordTable
              columns={[
                { key: 'date', label: 'Date', width: 120 },
                { key: 'findings', label: 'Findings', width: 180 },
                { key: 'nextDate', label: 'Next follow-up', width: 150 },
                { key: 'remarks', label: 'Remarks', width: 160 },
              ]}
              rows={followUpRows}
              empty="No follow up recorded."
            />
          </>
        ) : null}

        {canSeeClinical ? (
          <>
            <SectionHeader title="Consultation history" onAdd={canAdd ? addConsultation : undefined} />
            {consultations.length ? (
              <ConsultationTimeline
                items={consultations}
                doctorsById={doctorsById}
                onPressItem={c => navigation.navigate(ROUTES.CONSULTATION, { appointmentId: c.appointmentId })}
              />
            ) : (
              <Card>
                <Text style={styles.muted}>No consultations yet.</Text>
              </Card>
            )}
          </>
        ) : null}

        {sessionRows.length || canAdd ? (
          <>
            <SectionHeader title="Session history" onAdd={canAdd ? addConsultation : undefined} />
            <RecordTable
              columns={[
                { key: 'day', label: 'Day', width: 120 },
                { key: 'diagnostics', label: 'Diagnostics', width: 180 },
                { key: 'prognosis', label: 'Prognosis', width: 200 },
                { key: 'improvement', label: 'Improvement', width: 160 },
              ]}
              rows={sessionRows}
              empty="No sessions yet."
            />
          </>
        ) : null}

        {canSeeRx ? (
          <>
            <SectionHeader title="Overall prescriptions" onAdd={canAdd ? addPrescription : undefined} />
            {prescriptions.length ? (
              prescriptions.map(rx => (
                <PrescriptionCard
                  key={rx.id}
                  prescription={rx}
                  doctor={doctorsById[rx.doctorId]}
                  onPress={() => navigation.navigate(ROUTES.PRESCRIPTION_DETAIL, { id: rx.id })}
                />
              ))
            ) : (
              <Card>
                <Text style={styles.muted}>No prescriptions yet.</Text>
              </Card>
            )}
          </>
        ) : null}

        {canSeeClinical ? (
          <>
            <SectionHeader title="Notes" onAdd={canAdd ? () => openAdd('note') : undefined} />
            <RecordTable
              fit
              columns={[
                { key: 'date', label: 'Date', flex: 0.8 },
                { key: 'note', label: 'Note', flex: 1.6 },
              ]}
              rows={notes.map(n => ({ id: n.id, date: n.date ? formatDate(n.date) : '—', note: n.text }))}
              empty="No notes yet."
            />

            <SectionHeader title="Medical documents" onAdd={canAdd ? addDocument : undefined} />
            <RecordTable
              fit
              columns={[
                { key: 'name', label: 'Document', flex: 1.4 },
                { key: 'uploaded', label: 'Uploaded', flex: 1 },
              ]}
              rows={documents.map((d, i) => ({
                id: d.id || `${d.name}-${i}`,
                name: d.name,
                uploaded: d.uploadedOn ? formatDate(d.uploadedOn) : '—',
              }))}
              empty="No documents uploaded."
            />
          </>
        ) : null}

        <SectionHeader title="Patient personal info" />
        <RecordTable
          fit
          columns={FIELD_COLUMNS}
          rows={[
            { id: 'phone', field: 'Phone', record: patient.phone },
            { id: 'email', field: 'Email', record: patient.email },
            { id: 'dob', field: 'Date of birth', record: formatDate(patient.dob) },
            { id: 'gender', field: 'Gender', record: patient.gender },
            { id: 'blood', field: 'Blood group', record: patient.bloodGroup },
            { id: 'address', field: 'Address', record: patient.address },
            { id: 'doctor', field: 'Assigned doctor', record: assigned?.name },
            { id: 'registered', field: 'Registered', record: formatDate(patient.registeredOn) },
          ]}
        />

        <SectionHeader title="Emergency contact" />
        <RecordTable
          fit
          columns={FIELD_COLUMNS}
          rows={[
            {
              id: 'ename',
              field: 'Name',
              record: emergency.name
                ? emergency.relation
                  ? `${emergency.name} (${emergency.relation})`
                  : emergency.name
                : '',
            },
            { id: 'ephone', field: 'Phone', record: emergency.phone },
          ]}
        />
      </Screen>

      <Modal visible={!!addKind} transparent animationType="fade" onRequestClose={() => setAddKind(null)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {addKind === 'payment'
                ? 'Add payment'
                : addKind === 'treatment'
                ? 'Add treatment'
                : addKind === 'followUp'
                  ? 'Add follow up'
                  : addKind === 'reevaluation'
                    ? 'Add re-evaluation'
                    : ASSESSMENT_FORMS[addKind]?.title || (addKind === 'note' ? 'Add note' : 'Add details')}
            </Text>
            {addKind === 'payment' ? (
              <>
                <CustomTextInput
                  label="Treatment"
                  value={paymentDraft.treatment}
                  onChangeText={value => setPaymentDraft(current => ({ ...current, treatment: value }))}
                  placeholder="Treatment related to this payment"
                  multiline
                />
                <CustomTextInput
                  label="Amount"
                  value={paymentDraft.amount}
                  onChangeText={value => setPaymentDraft(current => ({ ...current, amount: value }))}
                  placeholder="Amount in rupees"
                  keyboardType="numeric"
                />
              </>
            ) : addKind === 'treatment' ? (
              <ScrollView style={styles.modalScroll} keyboardShouldPersistTaps="handled">
                <CustomDropdown
                  label="Goal"
                  value={formDraft.treatment?.goalType}
                  options={GOAL_OPTIONS}
                  onChange={changeGoalType}
                  placeholder="Select long term or short term goal"
                />
                {formDraft.treatment?.goalType ? (
                  <>
                    <CustomTextInput
                      label={goalLabel(formDraft.treatment.goalType)}
                      value={
                        formDraft.treatment.goalType === 'long'
                          ? formDraft.treatment.longTerm
                          : formDraft.treatment.shortTerm
                      }
                      onChangeText={value =>
                        setFormDraft(current =>
                          writePath(
                            current,
                            formDraft.treatment.goalType === 'long' ? 'treatment.longTerm' : 'treatment.shortTerm',
                            value,
                          ),
                        )
                      }
                      multiline
                    />
                    <CustomTextInput
                      label="Treatment plan"
                      value={formDraft.treatment.plan}
                      onChangeText={value => setFormDraft(current => writePath(current, 'treatment.plan', value))}
                      multiline
                    />
                    <Text style={styles.dayHint}>
                      Select days for this {formDraft.treatment.goalType === 'long' ? 'long term' : 'short term'} goal
                      {formDraft.treatment.goalType === 'long' ? ' (Day 1 to Day 30)' : ' (Day 1 to Day 10)'}
                    </Text>
                    <View style={styles.dayWrap}>
                      {Array.from({ length: dayCount(formDraft.treatment.goalType) }, (_, i) => {
                        const day = String(i + 1);
                        const active = (formDraft.treatment.selectedDays || []).map(String).includes(day);
                        return (
                          <Pressable
                            key={day}
                            onPress={() => toggleDay(day)}
                            style={[styles.dayChip, active && styles.dayChipActive]}>
                            <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>Day {day}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    {(formDraft.treatment.selectedDays || []).map(day => (
                      <CustomTextInput
                        key={`note-${day}`}
                        label={`Day ${day} treatment`}
                        value={formDraft.treatment.dayNotes?.[day] || ''}
                        onChangeText={value =>
                          setFormDraft(current => writePath(current, `treatment.dayNotes.${day}`, value))
                        }
                        multiline
                      />
                    ))}
                  </>
                ) : null}
              </ScrollView>
            ) : addKind === 'followUp' ? (
              <ScrollView style={styles.modalScroll} keyboardShouldPersistTaps="handled">
                <DatePicker label="Date" value={rowDraft.date} onChange={value => setRowDraft(current => ({ ...current, date: value }))} />
                <CustomTextInput
                  label="Findings"
                  value={rowDraft.findings}
                  onChangeText={value => setRowDraft(current => ({ ...current, findings: value }))}
                  multiline
                />
                <DatePicker
                  label="Next follow-up"
                  value={rowDraft.nextDate}
                  onChange={value => setRowDraft(current => ({ ...current, nextDate: value }))}
                />
                <CustomTextInput
                  label="Remarks"
                  value={rowDraft.remarks}
                  onChangeText={value => setRowDraft(current => ({ ...current, remarks: value }))}
                  multiline
                />
              </ScrollView>
            ) : addKind === 'reevaluation' ? (
              <ScrollView style={styles.modalScroll} keyboardShouldPersistTaps="handled">
                <DatePicker label="Date" value={rowDraft.date} onChange={value => setRowDraft(current => ({ ...current, date: value }))} />
                <CustomTextInput
                  label="Pain"
                  value={rowDraft.pain}
                  onChangeText={value => setRowDraft(current => ({ ...current, pain: value }))}
                  placeholder="0 to 10"
                />
                <CustomTextInput
                  label="Findings"
                  value={rowDraft.findings}
                  onChangeText={value => setRowDraft(current => ({ ...current, findings: value }))}
                  multiline
                />
                <CustomTextInput
                  label="Plan"
                  value={rowDraft.plan}
                  onChangeText={value => setRowDraft(current => ({ ...current, plan: value }))}
                  multiline
                />
              </ScrollView>
            ) : ASSESSMENT_FORMS[addKind] ? (
              <ScrollView style={styles.modalScroll} keyboardShouldPersistTaps="handled">
                {ASSESSMENT_FORMS[addKind].fields.map(field => (
                  <CustomTextInput
                    key={field.path}
                    label={field.label}
                    value={String(readPath(formDraft, field.path) ?? '')}
                    onChangeText={value => setFormDraft(current => writePath(current, field.path, value))}
                    placeholder={field.placeholder}
                    multiline={field.multiline}
                  />
                ))}
              </ScrollView>
            ) : (
              <CustomTextInput value={draft} onChangeText={setDraft} placeholder="Enter details" multiline />
            )}
            <View style={styles.modalActions}>
              <PrimaryButton title="Cancel" variant="outline" onPress={() => setAddKind(null)} style={styles.modalBtn} />
              <PrimaryButton title="Save" onPress={saveDraft} style={styles.modalBtn} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  hero: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  heroText: {
    flex: 1,
    marginLeft: spacing.lg,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  name: {
    ...typography.h3,
    flex: 1,
  },
  phoneWrap: {
    marginLeft: spacing.sm,
    maxWidth: '48%',
  },
  phone: {
    ...typography.bodyStrong,
    fontSize: 13,
    color: colors.primaryDark,
    textAlign: 'right',
  },
  sub: {
    ...typography.caption,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    gap: 8,
  },
  nextBlock: {
    flex: 1,
  },
  nextLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  nextText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: '600',
    marginTop: 2,
  },
  treatTitle: {
    ...typography.bodyStrong,
    marginBottom: 4,
  },
  treatBody: {
    ...typography.body,
    fontSize: 14,
    color: colors.textSecondary,
  },
  bullet: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginRight: spacing.sm,
  },
  bulletText: {
    ...typography.body,
    fontSize: 14,
  },
  muted: {
    ...typography.caption,
    marginTop: 4,
  },
  allergy: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  allergyText: {
    marginLeft: spacing.sm,
    ...typography.caption,
    flex: 1,
  },
  allergyRed: {
    color: colors.danger,
    fontWeight: '600',
  },
  noteCard: {
    marginBottom: spacing.sm,
  },
  noteDate: {
    ...typography.caption,
    marginBottom: 4,
  },
  noteText: {
    ...typography.body,
    fontSize: 14,
  },
  doc: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
  },
  docDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  docIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.infoLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  docName: {
    ...typography.bodyStrong,
    fontSize: 14,
  },
  docEmpty: {
    padding: spacing.lg,
  },
  tableCard: {
    overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minWidth: 640,
  },
  tableHead: {
    backgroundColor: colors.secondary,
  },
  tableDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tableCell: {
    ...typography.caption,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  tableHeadText: {
    fontWeight: '700',
    color: colors.primaryDark,
  },
  colDay: {
    width: 120,
  },
  colDiag: {
    width: 180,
  },
  colPrognosis: {
    width: 200,
  },
  colImprove: {
    width: 160,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    maxHeight: '86%',
  },
  modalScroll: {
    maxHeight: 420,
  },
  subhead: {
    ...typography.bodyStrong,
    fontSize: 14,
    marginBottom: spacing.xs,
  },
  blockGap: {
    marginTop: spacing.md,
  },
  collectBtn: {
    marginTop: spacing.md,
  },
  dayHint: {
    ...typography.caption,
    marginBottom: spacing.sm,
  },
  dayWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  dayChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  dayChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dayChipText: {
    ...typography.caption,
    color: colors.text,
  },
  dayChipTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  modalTitle: {
    ...typography.h3,
    marginBottom: spacing.md,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  modalBtn: {
    flex: 1,
  },
});
