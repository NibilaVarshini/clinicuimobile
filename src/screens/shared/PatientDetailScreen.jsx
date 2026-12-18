import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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
import PhotoViewer from '../../components/PhotoViewer';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import useDetail from './useDetail';
import patientService from '../../services/patientService';
import appointmentService from '../../services/appointmentService';
import consultationService, { CONSULTATION_STATUS } from '../../services/consultationService';
import prescriptionService from '../../services/prescriptionService';
import doctorService from '../../services/doctorService';
import treatmentService from '../../services/treatmentService';
import patientChartService, { parseList } from '../../services/patientChartService';
import { createCharge, listChargesByPatient } from '../../services/patientChargeService';
import { rupees } from '../admin/adminFormat';
import { PERMISSIONS } from '../../constants/permissions';
import { ROLES } from '../../constants/roles';
import { APPOINTMENT_STATUS } from '../../constants/appointmentStatus';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';
import { ageFromDOB, formatDate, formatTime, todayISO } from '../../utils/date';
import { pickPhotoAsset } from '../../utils/pickProfilePhoto';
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

/** The patient chart (assessment, rows, notes, documents) comes from GET /patients/:id/chart. */
const EMPTY_CHART = { assessment: EMPTY_ASSESSMENT, version: 0, reevaluations: [], followUps: [], notes: [], documents: [] };

/** Re-evaluations and follow-ups are shown oldest first, as the API returns them. */
const byDateThenId = (x, y) => (x.date || '').localeCompare(y.date || '') || Number(x.id) - Number(y.id);

/** Replaces the item with the same id, or appends it. */
const upsert = (list, item) => [...list.filter(x => x.id !== item.id), item];

/** Rows that can be deleted from the edit form, and how the confirmation names them. */
const DELETE_LABELS = { reevaluation: 're-evaluation', followUp: 'follow-up', note: 'note', document: 'document' };

/**
 * Native confirmation: unlike the app's dialog (a Modal at the root), Alert
 * also shows reliably on top of the open form Modal on iOS.
 */
const confirmDelete = label =>
  new Promise(resolve => {
    Alert.alert(`Delete this ${label}?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Delete', style: 'destructive', onPress: () => resolve(true) },
    ]);
  });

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
  // Receptionists have no access to clinical data (the API answers 403).
  const canLoadChart = canSeeClinical && user.role !== ROLES.RECEPTIONIST;
  const patientId = route.params?.id;
  const [chart, setChart] = useState(EMPTY_CHART);
  const assessment = chart.assessment;
  const [saving, setSaving] = useState(false);
  const [medicalDraft, setMedicalDraft] = useState({ allergies: '', history: '' });
  const [viewDoc, setViewDoc] = useState(null);
  const [addKind, setAddKind] = useState(null);
  // Set when the open form edits an existing re-evaluation, follow-up, note or document.
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState('');
  const [formDraft, setFormDraft] = useState(EMPTY_ASSESSMENT);
  const [rowDraft, setRowDraft] = useState(EMPTY_FOLLOW_UP);
  const [paymentDraft, setPaymentDraft] = useState(EMPTY_PAYMENT);

  const { data, loading, error, reload } = useDetail(route, async id => {
    if (user.role === ROLES.PATIENT && String(id) !== String(user.patientId)) {
      throw new Error('You do not have access to this record.');
    }
    const [patient, appointments, consultations, prescriptions, doctors, treatments, charges, chartResult] = await Promise.all([
      patientService.get(id),
      appointmentService.listByPatient(id).catch(() => []),
      canSeeClinical ? consultationService.listByPatient(id).catch(() => []) : Promise.resolve([]),
      canSeeRx ? prescriptionService.listByPatient(id).catch(() => []) : Promise.resolve([]),
      doctorService.list().catch(() => []),
      canSeeClinical ? treatmentService.listByPatient(id).catch(() => []) : Promise.resolve([]),
      canSeePayments ? listChargesByPatient(id).catch(() => []) : Promise.resolve([]),
      // A chart failure must not hide the rest of the patient record.
      canLoadChart
        ? patientChartService
            .getChart(id)
            .then(loaded => ({ chart: loaded, chartError: '' }))
            .catch(e => ({ chart: null, chartError: e.message || 'Could not load the patient chart' }))
        : Promise.resolve({ chart: null, chartError: '' }),
    ]);
    return {
      patient,
      appointments: appointments || [],
      consultations: consultations || [],
      prescriptions: prescriptions || [],
      treatments: asTreatments(treatments),
      charges: charges || [],
      doctorsById: Object.fromEntries((doctors || []).map(d => [d.id, d])),
      chart: chartResult.chart,
      chartError: chartResult.chartError,
    };
  });

  // Every (re)load replaces the chart with what the server has.
  useEffect(() => {
    setChart(data?.chart || EMPTY_CHART);
  }, [data]);

  // Without the loaded chart (and its version) edits could overwrite data, so editing waits for it.
  const canEditChart = canAdd && !data?.chartError;
  const canEditPatient = can(PERMISSIONS.PATIENT_EDIT);

  const closeModal = () => {
    setAddKind(null);
    setEditingId(null);
  };

  /** Notes and documents: Admin, or the doctor who wrote / uploaded them (the server checks too). */
  const ownsRow = row =>
    user.role === ROLES.ADMIN || (row?.authorUserId != null && String(row.authorUserId) === String(user.id));

  /** A 409 means another user saved the assessment since we loaded it: reload instead of overwriting. */
  const saveFailed = (e, fallback) => {
    if (e.status === 409) {
      toast.error('Someone else changed this chart. Loading the latest version.');
      closeModal();
      reload();
      return;
    }
    toast.error(e.message || fallback);
  };

  const openAdd = kind => {
    if (kind === 'medicalInfo') {
      setMedicalDraft({
        allergies: (data?.patient?.allergies || []).join('\n'),
        history: (data?.patient?.medicalHistory || []).join('\n'),
      });
    }
    setEditingId(null);
    setDraft('');
    setFormDraft(mergeAssessment(assessment));
    setRowDraft(kind === 'reevaluation' ? { ...EMPTY_REEVAL, date: todayISO() } : { ...EMPTY_FOLLOW_UP, date: todayISO() });
    setAddKind(kind);
  };

  /** Re-evaluation / follow-up row tapped: the same form, filled in, saved with PUT. */
  const openEditRow = (kind, row) => {
    const list = kind === 'reevaluation' ? chart.reevaluations : chart.followUps;
    const item = list.find(r => r.id === row.id);
    if (!item) return;
    setRowDraft(
      kind === 'reevaluation'
        ? { date: item.date, pain: item.pain, findings: item.findings, plan: item.plan }
        : { date: item.date, findings: item.findings, nextDate: item.nextDate, remarks: item.remarks },
    );
    setEditingId(item.id);
    setAddKind(kind);
  };

  /** The Notes table mixes chart notes ("note-…") with notes taken from consultations. */
  const openNote = row => {
    const note = chart.notes.find(n => n.id === row.id);
    if (!note) {
      const consultation = (data?.consultations || []).find(c => c.id === row.id);
      if (consultation?.appointmentId) {
        navigation.navigate(ROUTES.CONSULTATION, { appointmentId: consultation.appointmentId });
      }
      return;
    }
    if (!ownsRow(note)) {
      toast.error('Only the doctor who wrote this note can change it.');
      return;
    }
    setDraft(note.text);
    setEditingId(note.id);
    setAddKind('note');
  };

  const openSession = row => {
    if (row.appointmentId) navigation.navigate(ROUTES.CONSULTATION, { appointmentId: row.appointmentId });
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

  /** Picks a photo and uploads it (POST /patients/:id/documents). */
  const addDocument = async () => {
    let asset;
    try {
      asset = await pickPhotoAsset('Add medical document', 'Take a photo or choose one from the gallery.');
    } catch (e) {
      toast.error(e.message || 'Could not open the photo picker');
      return;
    }
    if (!asset) return;
    setSaving(true);
    try {
      const document = await patientChartService.uploadDocument(patientId, asset, 'Medical document');
      setChart(current => ({ ...current, documents: [document, ...current.documents] }));
      toast.success('Document uploaded');
    } catch (e) {
      toast.error(e.message || 'Could not upload the document');
    } finally {
      setSaving(false);
    }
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

  /** Doctor sends a treatment charge to reception (Payment section). */
  const savePayment = async () => {
    setSaving(true);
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
      closeModal();
      setPaymentDraft(EMPTY_PAYMENT);
      toast.success('Payment sent to reception');
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not add the payment');
    } finally {
      setSaving(false);
    }
  };

  const viewDocument = document => {
    if (!document.isImage) {
      toast.error('Only photos can be previewed in the app.');
      return;
    }
    setViewDoc(document);
  };

  /** The uploader (or an Admin) gets rename / delete / view; everyone else views. */
  const openDocument = row => {
    const document = chart.documents.find(d => d.id === row.id);
    if (!document) return;
    if (canEditChart && ownsRow(document)) {
      setDraft(document.name);
      setEditingId(document.id);
      setAddKind('document');
      return;
    }
    viewDocument(document);
  };

  /** From the document form: close it first; iOS cannot show the viewer while it is still closing. */
  const viewEditingDocument = () => {
    const document = chart.documents.find(d => d.id === editingId);
    closeModal();
    if (document) setTimeout(() => viewDocument(document), 350);
  };

  /** Client-side checks before calling the API. Returns an error message or ''. */
  const draftError = () => {
    if (addKind === 'treatment') {
      if (!formDraft.treatment?.goalType) return 'Select short term goal or long term goal';
      if (!(formDraft.treatment.selectedDays || []).length) return 'Select the treatment days';
    }
    if (addKind === 'followUp' && (!rowDraft.date || !String(rowDraft.findings || '').trim())) {
      return 'Enter the follow-up date and findings';
    }
    if (addKind === 'reevaluation' && (!rowDraft.date || !String(rowDraft.findings || '').trim())) {
      return 'Enter the re-evaluation date and findings';
    }
    if (addKind === 'note' && !draft.trim()) return 'Enter the note';
    if (addKind === 'document' && !draft.trim()) return 'Enter the document name';
    return '';
  };

  const saveDraft = async () => {
    if (saving) return;
    if (addKind === 'payment') {
      await savePayment();
      return;
    }
    const problem = draftError();
    if (problem) {
      toast.error(problem);
      return;
    }
    setSaving(true);
    try {
      if (addKind === 'treatment' || ASSESSMENT_FORMS[addKind]) {
        // One form = whole sections; the server replaces them and bumps the version.
        const result = await patientChartService.saveSection(
          patientId,
          addKind,
          mergeAssessment(formDraft),
          chart.version,
        );
        setChart(current => ({ ...current, assessment: result.assessment, version: result.version }));
      } else if (addKind === 'followUp') {
        const row = editingId
          ? await patientChartService.updateFollowUp(patientId, editingId, rowDraft)
          : await patientChartService.addFollowUp(patientId, rowDraft);
        setChart(current => ({ ...current, followUps: upsert(current.followUps, row).sort(byDateThenId) }));
      } else if (addKind === 'reevaluation') {
        const row = editingId
          ? await patientChartService.updateReevaluation(patientId, editingId, rowDraft)
          : await patientChartService.addReevaluation(patientId, rowDraft);
        setChart(current => ({ ...current, reevaluations: upsert(current.reevaluations, row).sort(byDateThenId) }));
      } else if (addKind === 'note' && editingId) {
        const note = await patientChartService.updateNote(
          patientId,
          chart.notes.find(n => n.id === editingId),
          draft,
        );
        setChart(current => ({ ...current, notes: current.notes.map(n => (n.id === note.id ? note : n)) }));
      } else if (addKind === 'note') {
        const note = await patientChartService.addNote(patientId, draft);
        setChart(current => ({ ...current, notes: [note, ...current.notes] }));
      } else if (addKind === 'document') {
        const document = await patientChartService.renameDocument(patientId, editingId, draft);
        setChart(current => ({
          ...current,
          documents: current.documents.map(d => (d.id === document.id ? document : d)),
        }));
      } else if (addKind === 'medicalInfo') {
        await patientChartService.updateMedicalInfo(patientId, {
          allergies: parseList(medicalDraft.allergies),
          medicalHistory: parseList(medicalDraft.history),
        });
        reload();
      }
      closeModal();
      setDraft('');
      toast.success('Saved');
    } catch (e) {
      saveFailed(e, 'Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  /** Delete button of the edit form (re-evaluation, follow-up, note or document). */
  const deleteEditing = async () => {
    const kind = addKind;
    const id = editingId;
    if (saving || !id || !DELETE_LABELS[kind]) return;
    if (!(await confirmDelete(DELETE_LABELS[kind]))) return;
    setSaving(true);
    try {
      if (kind === 'reevaluation') {
        await patientChartService.deleteReevaluation(patientId, id);
        setChart(current => ({ ...current, reevaluations: current.reevaluations.filter(r => r.id !== id) }));
      } else if (kind === 'followUp') {
        await patientChartService.deleteFollowUp(patientId, id);
        setChart(current => ({ ...current, followUps: current.followUps.filter(r => r.id !== id) }));
      } else if (kind === 'note') {
        await patientChartService.deleteNote(patientId, chart.notes.find(n => n.id === id));
        setChart(current => ({ ...current, notes: current.notes.filter(n => n.id !== id) }));
      } else if (kind === 'document') {
        await patientChartService.deleteDocument(patientId, id);
        setChart(current => ({ ...current, documents: current.documents.filter(d => d.id !== id) }));
      }
      closeModal();
      setDraft('');
      toast.success('Deleted');
    } catch (e) {
      saveFailed(e, 'Could not delete. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const modalTitle = () => {
    const editing = !!editingId;
    if (addKind === 'payment') return 'Add payment';
    if (addKind === 'document') return 'Medical document';
    if (addKind === 'treatment') return 'Edit treatment';
    if (addKind === 'followUp') return editing ? 'Edit follow up' : 'Add follow up';
    if (addKind === 'reevaluation') return editing ? 'Edit re-evaluation' : 'Add re-evaluation';
    if (addKind === 'medicalInfo') return 'Allergies & medical history';
    if (addKind === 'note') return editing ? 'Edit note' : 'Add note';
    // Section forms open pre-filled, so they edit.
    return (ASSESSMENT_FORMS[addKind]?.title || 'Add details').replace(/^Add /, 'Edit ');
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

  const { patient, appointments, consultations, prescriptions, treatments, charges, doctorsById, chartError } = data;
  const editPatient = () => navigation.navigate(ROUTES.EDIT_PATIENT, { id: patient.id });
  const editingDocument = addKind === 'document' ? chart.documents.find(d => d.id === editingId) : null;
  const assigned = doctorsById[patient.assignedDoctorId];
  const allergies = patient.allergies || [];
  const emergency = patient.emergencyContact || {};
  const documents = chart.documents;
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
    ...chart.notes,
  ];
  const recordedHistory = patient.medicalHistory || [];
  const historyFromConsults = [...new Set(consultations.map(c => c.diagnosis).filter(Boolean))];
  const medicalHistory = uniqueText(recordedHistory.length ? recordedHistory : historyFromConsults);
  const latestAdvice = consultations.find(c => c.recommendations || c.diagnosis || c.doctorNotes);
  const suggestedTreatment =
    treatments[0] ||
    (latestAdvice
      ? {
          title: latestAdvice.diagnosis || 'Suggested treatment',
          details: latestAdvice.recommendations || latestAdvice.doctorNotes || '',
        }
      : null);
  const issues = patientIssues(patient, appointments, consultations);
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
  const followUpRows = chart.followUps.map(row => ({
    id: row.id,
    date: row.date ? formatDate(row.date) : '—',
    findings: row.findings || '—',
    nextDate: row.nextDate ? formatDate(row.nextDate) : '—',
    remarks: row.remarks || '—',
  }));
  const reevaluationRows = chart.reevaluations.map(row => ({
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
            {canEditPatient ? (
              <HeaderIconButton
                icon={Pencil}
                label="Edit patient"
                onPress={editPatient}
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

        <SectionHeader
          title="Patient details"
          onAdd={canEditPatient ? editPatient : undefined}
          addIcon={Pencil}
          addLabel="Edit"
        />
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

        <SectionHeader title="Contact details" onAdd={canEditChart ? () => openAdd('contact') : undefined} addIcon={Pencil} addLabel="Edit" />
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
            {chartError ? (
              // Without the loaded chart (and its version) edits could overwrite data, so "+" stays hidden.
              <Card style={styles.chartError}>
                <Text style={styles.chartErrorText}>
                  Couldn't load the patient chart: {chartError}.{canAdd ? ' Editing is turned off until it loads.' : ''}
                </Text>
                <PrimaryButton title="Try again" variant="outline" size="sm" onPress={reload} style={styles.chartRetry} />
              </Card>
            ) : null}
            <SectionHeader title="Complaints" onAdd={canEditChart ? () => openAdd('complaints') : undefined} addIcon={Pencil} addLabel="Edit" />
            <RecordTable
              fit
              columns={FIELD_COLUMNS}
              rows={[{ id: 'complaints', field: 'Chief complaints', record: complaintsText }, ...painTable]}
            />

            <SectionHeader title="History" onAdd={canEditChart ? () => openAdd('history') : undefined} addIcon={Pencil} addLabel="Edit" />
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

            <SectionHeader
              title="Allergies & medical history"
              onAdd={canEditChart ? () => openAdd('medicalInfo') : undefined}
              addIcon={Pencil}
              addLabel="Edit"
            />
            <RecordTable
              fit
              columns={FIELD_COLUMNS}
              rows={[
                { id: 'allergyList', field: 'Allergies', record: allergies.length ? allergies.join(', ') : 'None known' },
                {
                  id: 'pastConditions',
                  field: 'Past conditions',
                  record: recordedHistory.length ? recordedHistory.join(', ') : 'None recorded',
                },
              ]}
            />

            <SectionHeader title="Examination" onAdd={canEditChart ? () => openAdd('examination') : undefined} addIcon={Pencil} addLabel="Edit" />
            <Text style={styles.subhead}>Observation</Text>
            <RecordTable fit columns={FIELD_COLUMNS} rows={observationTable} />
            <Text style={[styles.subhead, styles.blockGap]}>Palpation</Text>
            <RecordTable fit columns={FIELD_COLUMNS} rows={palpationTable} />
            <Text style={[styles.subhead, styles.blockGap]}>Testing</Text>
            <RecordTable fit columns={FIELD_COLUMNS} rows={testingTable} />

            <SectionHeader title="Diagnosis" onAdd={canEditChart ? () => openAdd('diagnosis') : undefined} addIcon={Pencil} addLabel="Edit" />
            <RecordTable
              fit
              columns={FIELD_COLUMNS}
              rows={[
                { id: 'diagnosis', field: 'Provisional diagnosis', record: diagnosisText },
                { id: 'problems', field: 'Problem list', record: assessment.problemList },
              ]}
            />

            <SectionHeader title="Treatment" onAdd={canEditChart ? () => openAdd('treatment') : undefined} addIcon={Pencil} addLabel="Edit" />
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

            <SectionHeader title="Re-evaluation" onAdd={canEditChart ? () => openAdd('reevaluation') : undefined} />
            <RecordTable
              columns={[
                { key: 'date', label: 'Date', width: 120 },
                { key: 'pain', label: 'Pain', width: 80 },
                { key: 'findings', label: 'Findings', width: 180 },
                { key: 'plan', label: 'Plan', width: 180 },
              ]}
              rows={reevaluationRows}
              onPressRow={canEditChart ? row => openEditRow('reevaluation', row) : undefined}
              empty="No re-evaluation recorded."
            />

            <SectionHeader title="Follow up" onAdd={canEditChart ? () => openAdd('followUp') : undefined} />
            <RecordTable
              columns={[
                { key: 'date', label: 'Date', width: 120 },
                { key: 'findings', label: 'Findings', width: 180 },
                { key: 'nextDate', label: 'Next follow-up', width: 150 },
                { key: 'remarks', label: 'Remarks', width: 160 },
              ]}
              rows={followUpRows}
              onPressRow={canEditChart ? row => openEditRow('followUp', row) : undefined}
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
              onPressRow={canAdd ? openSession : undefined}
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
            <SectionHeader title="Notes" onAdd={canEditChart ? () => openAdd('note') : undefined} />
            <RecordTable
              fit
              columns={[
                { key: 'date', label: 'Date', flex: 0.8 },
                { key: 'note', label: 'Note', flex: 1.6 },
              ]}
              rows={notes.map(n => ({ id: n.id, date: n.date ? formatDate(n.date) : '—', note: n.text }))}
              onPressRow={canEditChart ? openNote : undefined}
              empty="No notes yet."
            />

            <SectionHeader title="Medical documents" onAdd={canEditChart && !saving ? addDocument : undefined} />
            <RecordTable
              fit
              columns={[
                { key: 'name', label: 'Document', flex: 1.4 },
                { key: 'uploaded', label: 'Uploaded', flex: 1 },
              ]}
              rows={documents.map(d => ({
                id: d.id,
                name: d.name,
                uploaded: d.uploadedOn ? formatDate(d.uploadedOn) : '—',
              }))}
              onPressRow={openDocument}
              empty={saving ? 'Uploading…' : 'No documents uploaded.'}
            />
          </>
        ) : null}

        <SectionHeader
          title="Patient personal info"
          onAdd={canEditPatient ? editPatient : undefined}
          addIcon={Pencil}
          addLabel="Edit"
        />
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

        <SectionHeader
          title="Emergency contact"
          onAdd={canEditPatient ? editPatient : undefined}
          addIcon={Pencil}
          addLabel="Edit"
        />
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

      <Modal visible={!!addKind} transparent animationType="fade" onRequestClose={closeModal}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{modalTitle()}</Text>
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
            ) : addKind === 'medicalInfo' ? (
              <ScrollView style={styles.modalScroll} keyboardShouldPersistTaps="handled">
                <CustomTextInput
                  label="Allergies"
                  value={medicalDraft.allergies}
                  onChangeText={value => setMedicalDraft(current => ({ ...current, allergies: value }))}
                  placeholder="One per line, e.g. Penicillin"
                  hint="One per line. Leave empty for none known."
                  multiline
                />
                <CustomTextInput
                  label="Past conditions"
                  value={medicalDraft.history}
                  onChangeText={value => setMedicalDraft(current => ({ ...current, history: value }))}
                  placeholder="One per line, e.g. Type 2 diabetes"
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
            ) : addKind === 'document' ? (
              <>
                <CustomTextInput label="Name" value={draft} onChangeText={setDraft} placeholder="e.g. MRI report" />
                {editingDocument?.isImage ? (
                  <PrimaryButton
                    title="View photo"
                    variant="soft"
                    size="sm"
                    onPress={viewEditingDocument}
                    style={styles.viewDocBtn}
                  />
                ) : null}
              </>
            ) : (
              <CustomTextInput value={draft} onChangeText={setDraft} placeholder="Enter details" multiline />
            )}
            <View style={styles.modalActions}>
              <PrimaryButton title="Cancel" variant="outline" onPress={closeModal} style={styles.modalBtn} />
              <PrimaryButton title="Save" onPress={saveDraft} loading={saving} style={styles.modalBtn} />
            </View>
            {editingId && DELETE_LABELS[addKind] ? (
              <PrimaryButton
                title="Delete"
                variant="dangerOutline"
                onPress={deleteEditing}
                disabled={saving}
                style={styles.deleteBtn}
              />
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <PhotoViewer
        visible={!!viewDoc}
        name={viewDoc?.name}
        source={viewDoc ? patientChartService.documentSource(viewDoc) : null}
        onClose={() => setViewDoc(null)}
      />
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
  chartError: {
    marginTop: spacing.lg,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  chartErrorText: {
    ...typography.caption,
    color: colors.danger,
  },
  deleteBtn: {
    marginTop: spacing.sm,
  },
  viewDocBtn: {
    alignSelf: 'flex-start',
    marginBottom: spacing.sm,
  },
  chartRetry: {
    marginTop: spacing.md,
    alignSelf: 'flex-start',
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
