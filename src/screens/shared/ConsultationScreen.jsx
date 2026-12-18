import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { CheckCircle2, ChevronDown, ChevronUp, Save } from 'lucide-react-native';
import {
  AppHeader,
  Screen,
  Card,
  ChipFilter,
  CustomTextInput,
  PrimaryButton,
  StatusBadge,
  ErrorState,
  LoadingIndicator,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useConfirm from '../../hooks/useConfirm';
import useToast from '../../hooks/useToast';
import appointmentService from '../../services/appointmentService';
import consultationService, { CONSULTATION_STATUS, toForm, vitalsToForm } from '../../services/consultationService';
import { PERMISSIONS } from '../../constants/permissions';
import { consultationSchema } from '../../utils/validation';
import { formatDate, formatTime } from '../../utils/date';
import { colors, radius, spacing, typography } from '../../theme';

const PAIN_OPTIONS = Array.from({ length: 11 }, (_, i) => ({ label: String(i), value: String(i) }));

const errorAt = (errors, name) => name.split('.').reduce((e, key) => e?.[key], errors)?.message;

/** A card whose body can be folded away to keep the long form scannable. */
function Section({ title, hint, open, onToggle, children }) {
  return (
    <Card style={styles.section}>
      <Pressable onPress={onToggle} style={styles.sectionHeader} accessibilityRole="button">
        <View style={styles.sectionTitleWrap}>
          <Text style={styles.sectionTitle}>{title}</Text>
          {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
        </View>
        {open ? <ChevronUp size={20} color={colors.textMuted} /> : <ChevronDown size={20} color={colors.textMuted} />}
      </Pressable>
      {open ? <View style={styles.sectionBody}>{children}</View> : null}
    </Card>
  );
}

/**
 * The doctor's notes for one appointment: complaint, vitals, mobility
 * assessment, diagnosis and plan. Creates the consultation on first save;
 * "Complete" also completes the appointment on the server.
 */
export default function ConsultationScreen({ navigation, route }) {
  const appointmentId = route?.params?.appointmentId;
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const allowed = can(PERMISSIONS.CONSULTATION_EDIT);
  const [busy, setBusy] = useState(null); // 'save' | 'complete'
  const [formError, setFormError] = useState('');
  const [open, setOpen] = useState({ complaint: true, vitals: true, mobility: false, plan: true });

  const { data, loading, error, reload } = useAsync(
    async () => {
      if (!allowed) return null;
      const appointment = await appointmentService.get(appointmentId);
      const consultation = appointment.consultation?.id
        ? await consultationService.get(appointment.consultation.id)
        : null;
      return { appointment, consultation };
    },
    [appointmentId],
    { refetchOnFocus: false },
  );

  const { control, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: yupResolver(consultationSchema),
    defaultValues: toForm(null),
  });

  useEffect(() => {
    if (!data) return;
    // A new consultation starts from the vitals the nurse recorded after check-in.
    const form = toForm(data.consultation);
    if (!data.consultation && data.appointment?.vitals) form.vitals = vitalsToForm(data.appointment.vitals);
    reset(form);
  }, [data, reset]);

  if (!allowed) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Consultation" back />
        <ErrorState message="Only doctors can write consultation notes." />
      </View>
    );
  }
  if (!data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Consultation" back />
        {loading || !error ? <LoadingIndicator /> : <ErrorState message={error} onRetry={reload} />}
      </View>
    );
  }

  const { appointment, consultation } = data;
  const completed = consultation?.status === CONSULTATION_STATUS.COMPLETED;
  const toggle = key => setOpen(o => ({ ...o, [key]: !o[key] }));

  /** Creates or updates; returns the saved consultation. */
  const persist = async v => {
    if (!consultation) return consultationService.create(appointmentId, v);
    const status = consultation.status === CONSULTATION_STATUS.DRAFT ? CONSULTATION_STATUS.IN_PROGRESS : undefined;
    return consultationService.update(consultation.id, v, completed ? v.revisionReason : undefined, status);
  };

  const checkReason = v => {
    if (completed && (v.revisionReason || '').trim().length < 3) {
      setFormError('These notes are already completed. Enter a reason for the change.');
      return false;
    }
    return true;
  };

  const onSave = async v => {
    setFormError('');
    if (!checkReason(v)) return;
    setBusy('save');
    try {
      await persist(v);
      toast.success(consultation ? 'Notes updated' : 'Consultation started');
      navigation.goBack();
    } catch (e) {
      setFormError(e.message || 'Could not save the notes');
      setBusy(null);
    }
  };

  const onComplete = async v => {
    setFormError('');
    if (!v.chiefComplaint.trim() && !v.diagnosis.trim()) {
      setFormError('Add at least a chief complaint or a diagnosis before completing.');
      return;
    }
    const ok = await confirm({
      title: 'Complete consultation?',
      message: 'The notes are saved and the appointment is marked completed. Later changes will need a reason.',
      confirmText: 'Complete',
    });
    if (!ok) return;
    setBusy('complete');
    try {
      const saved = await persist(v);
      await consultationService.complete(saved.id || consultation?.id);
      toast.success('Consultation completed');
      navigation.goBack();
    } catch (e) {
      setFormError(e.message || 'Could not complete the consultation');
      setBusy(null);
    }
  };

  const field = (name, props) => (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value } }) => (
        <CustomTextInput
          value={value}
          onChangeText={onChange}
          onBlur={onBlur}
          error={errorAt(errors, name)}
          testID={`consultation-${name}`}
          {...props}
        />
      )}
    />
  );

  const patientName = appointment.patient?.name || 'Patient';

  return (
    <View style={styles.flex}>
      <AppHeader
        title="Consultation"
        subtitle={`${patientName} · ${formatDate(appointment.date)} ${formatTime(appointment.time)}`}
        back
      />
      <Screen keyboard contentStyle={styles.content}>
        {consultation ? (
          <View style={styles.statusRow}>
            <StatusBadge
              status={completed ? 'completed' : 'in_consultation'}
              label={consultation.status}
            />
            {consultation.version > 1 ? <Text style={styles.version}>Version {consultation.version}</Text> : null}
          </View>
        ) : null}

        <Section title="Complaint and symptoms" open={open.complaint} onToggle={() => toggle('complaint')}>
          {field('chiefComplaint', {
            label: 'Chief complaint',
            placeholder: 'e.g. Lower back pain for 2 weeks',
            multiline: true,
          })}
          {field('symptoms', {
            label: 'Symptoms',
            placeholder: 'One per line',
            hint: 'One symptom per line.',
            multiline: true,
          })}
        </Section>

        <Section title="Vitals" hint="Optional" open={open.vitals} onToggle={() => toggle('vitals')}>
          <View style={styles.row}>
            {field('vitals.bloodPressure', {
              label: 'BP (mmHg)',
              placeholder: '120/80',
              keyboardType: 'numbers-and-punctuation',
              style: styles.half,
            })}
            {field('vitals.pulseRate', {
              label: 'Pulse (bpm)',
              placeholder: '72',
              keyboardType: 'number-pad',
              style: styles.half,
            })}
          </View>
          <View style={styles.row}>
            {field('vitals.temperature', {
              label: 'Temp (°C)',
              placeholder: '36.8',
              keyboardType: 'decimal-pad',
              style: styles.third,
            })}
            {field('vitals.weight', {
              label: 'Weight (kg)',
              placeholder: '70',
              keyboardType: 'decimal-pad',
              style: styles.third,
            })}
            {field('vitals.height', {
              label: 'Height (cm)',
              placeholder: '170',
              keyboardType: 'decimal-pad',
              style: styles.third,
            })}
          </View>
          <Text style={styles.label}>Pain level (0 none – 10 worst)</Text>
          <Controller
            control={control}
            name="vitals.painLevel"
            render={({ field: { onChange, value } }) => (
              <ChipFilter
                options={PAIN_OPTIONS}
                value={value}
                onChange={v => onChange(v === value ? '' : v)}
                style={styles.pain}
              />
            )}
          />
          {errorAt(errors, 'vitals.painLevel') ? (
            <Text style={styles.fieldError}>{errorAt(errors, 'vitals.painLevel')}</Text>
          ) : null}
        </Section>

        <Section
          title="Mobility assessment"
          hint="Physiotherapy findings"
          open={open.mobility}
          onToggle={() => toggle('mobility')}>
          {field('mobility.rangeOfMotion', { label: 'Range of motion', placeholder: 'e.g. Lumbar flexion limited to 40°', multiline: true })}
          {field('mobility.gait', { label: 'Gait', placeholder: 'e.g. Antalgic gait', multiline: true })}
          {field('mobility.strength', { label: 'Strength', placeholder: 'e.g. Hip abductors 4/5', multiline: true })}
          {field('mobility.posture', { label: 'Posture', placeholder: 'e.g. Increased lumbar lordosis', multiline: true })}
          {field('mobility.specialTests', { label: 'Special tests', placeholder: 'e.g. SLR positive at 45° (R)', multiline: true })}
          {field('mobility.notes', { label: 'Other findings', multiline: true })}
        </Section>

        <Section title="Diagnosis and plan" open={open.plan} onToggle={() => toggle('plan')}>
          {field('diagnosis', { label: 'Diagnosis', placeholder: 'e.g. Mechanical low back pain', multiline: true })}
          {field('observations', { label: 'Observations', multiline: true })}
          {field('doctorNotes', { label: 'Doctor notes', placeholder: 'Private clinical notes', multiline: true })}
          {field('recommendations', {
            label: 'Treatment recommendations',
            placeholder: 'e.g. Core strengthening, 6 sessions, review in 2 weeks',
            multiline: true,
          })}
        </Section>

        {completed
          ? field('revisionReason', {
              label: 'Reason for change',
              placeholder: 'Why are you changing completed notes?',
              hint: 'Required: the previous version is kept in the history.',
            })
          : null}

        {formError ? <Text style={styles.formError}>{formError}</Text> : null}

        <PrimaryButton
          title={consultation ? 'Save notes' : 'Start and save'}
          icon={Save}
          variant={completed ? 'filled' : 'outline'}
          onPress={handleSubmit(onSave)}
          loading={busy === 'save'}
          disabled={!!busy}
          style={styles.button}
          testID="consultation-save"
        />
        {!completed ? (
          <PrimaryButton
            title="Complete consultation"
            icon={CheckCircle2}
            onPress={handleSubmit(onComplete)}
            loading={busy === 'complete'}
            disabled={!!busy}
            style={styles.button}
            testID="consultation-complete"
          />
        ) : null}
        <Text style={styles.footnote}>
          {completed
            ? 'Completed notes are visible to the patient.'
            : 'Patients see the notes after you complete the consultation.'}
        </Text>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingTop: spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  version: {
    ...typography.small,
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitleWrap: {
    flex: 1,
  },
  sectionTitle: {
    ...typography.title,
  },
  sectionHint: {
    ...typography.small,
    marginTop: 2,
  },
  sectionBody: {
    marginTop: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    marginHorizontal: -spacing.xs,
  },
  half: {
    flex: 1,
    marginHorizontal: spacing.xs,
  },
  third: {
    flex: 1,
    marginHorizontal: spacing.xs,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  pain: {
    marginBottom: spacing.sm,
  },
  fieldError: {
    color: colors.danger,
    fontSize: 13,
    marginBottom: spacing.sm,
  },
  formError: {
    color: colors.danger,
    backgroundColor: colors.dangerLight,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.lg,
    fontSize: 14,
    overflow: 'hidden',
  },
  button: {
    marginTop: spacing.sm,
  },
  footnote: {
    ...typography.small,
    textAlign: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
});
