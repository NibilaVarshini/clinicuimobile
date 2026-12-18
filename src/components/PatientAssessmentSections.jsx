import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Pencil } from 'lucide-react-native';
import Card from './Card';
import CustomTextInput from './CustomTextInput';
import LoadingIndicator from './LoadingIndicator';
import PrimaryButton from './PrimaryButton';
import RecordTable from './RecordTable';
import SectionHeader from './SectionHeader';
import useAsync from '../hooks/useAsync';
import useToast from '../hooks/useToast';
import patientChartService from '../services/patientChartService';
import { ASSESSMENT_FORMS, RECORD_FIELDS, mergeAssessment, readPath, recordRows, writePath } from '../utils/patientAssessment';
import { colors, radius, spacing, typography } from '../theme';

const FIELD_COLUMNS = [
  { key: 'field', label: 'Field', flex: 1.1 },
  { key: 'record', label: 'Record', flex: 1.4 },
];

const orDash = value => (value && String(value).trim()) || '—';

/**
 * The patient's Complaints, History, Examination (observation, palpation, testing)
 * and Diagnosis from GET /patients/:id/chart, each editable with its
 * ASSESSMENT_FORMS form (PUT /patients/:id/assessment) when `canEdit`.
 */
export default function PatientAssessmentSections({ patientId, canEdit = false }) {
  const toast = useToast();
  const { data: chart, loading, error, reload, setData } = useAsync(
    () => patientChartService.getChart(patientId),
    [patientId],
  );
  const [kind, setKind] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  if (loading && !chart) return <LoadingIndicator />;

  if (error && !chart) {
    return (
      // Without the loaded chart (and its version) a save could overwrite newer data.
      <Card style={styles.errorCard}>
        <Text style={styles.errorText}>
          Couldn't load the patient chart: {error}.{canEdit ? ' Editing is turned off until it loads.' : ''}
        </Text>
        <PrimaryButton title="Try again" variant="outline" size="sm" onPress={reload} style={styles.retry} />
      </Card>
    );
  }

  const assessment = mergeAssessment(chart?.assessment);
  const editable = canEdit && !!chart;
  const header = (title, formKind) => (
    <SectionHeader
      title={title}
      onAdd={editable ? () => openForm(formKind) : undefined}
      addIcon={Pencil}
      addLabel="Edit"
    />
  );

  function openForm(formKind) {
    setDraft(mergeAssessment(chart.assessment));
    setKind(formKind);
  }

  const close = () => {
    if (saving) return;
    setKind(null);
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const result = await patientChartService.saveSection(patientId, kind, mergeAssessment(draft), chart.version);
      setData(current => ({ ...current, assessment: result.assessment, version: result.version }));
      toast.success('Saved');
      setKind(null);
    } catch (e) {
      toast.error(e.message || 'Could not save');
      // Someone else saved first (409): show their version before the next edit.
      if (e.status === 409 || e.response?.status === 409) {
        setKind(null);
        reload();
      }
    } finally {
      setSaving(false);
    }
  };

  const form = kind ? ASSESSMENT_FORMS[kind] : null;

  return (
    <>
      {header('Complaints', 'complaints')}
      <RecordTable
        fit
        columns={FIELD_COLUMNS}
        rows={[
          { id: 'complaints', field: 'Chief complaints', record: orDash(assessment.complaints) },
          ...recordRows(assessment, RECORD_FIELDS.pain),
        ]}
      />

      {header('History', 'history')}
      <RecordTable fit columns={FIELD_COLUMNS} rows={recordRows(assessment, RECORD_FIELDS.history)} />

      {header('Examination', 'examination')}
      <Text style={styles.subhead}>Observation</Text>
      <RecordTable fit columns={FIELD_COLUMNS} rows={recordRows(assessment, RECORD_FIELDS.observation)} />
      <Text style={[styles.subhead, styles.blockGap]}>Palpation</Text>
      <RecordTable fit columns={FIELD_COLUMNS} rows={recordRows(assessment, RECORD_FIELDS.palpation)} />
      <Text style={[styles.subhead, styles.blockGap]}>Testing</Text>
      <RecordTable fit columns={FIELD_COLUMNS} rows={recordRows(assessment, RECORD_FIELDS.testing)} />

      {header('Diagnosis', 'diagnosis')}
      <RecordTable
        fit
        columns={FIELD_COLUMNS}
        rows={[
          { id: 'diagnosis', field: 'Provisional diagnosis', record: orDash(assessment.diagnosis) },
          { id: 'problems', field: 'Problem list', record: orDash(assessment.problemList) },
        ]}
      />

      <Modal visible={!!form} transparent animationType="fade" onRequestClose={close}>
        <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{(form?.title || 'Edit details').replace(/^Add /, 'Edit ')}</Text>
            <ScrollView style={styles.modalScroll} keyboardShouldPersistTaps="handled">
              {(form?.fields || []).map(field => (
                <CustomTextInput
                  key={field.path}
                  label={field.label}
                  value={String(readPath(draft, field.path) ?? '')}
                  onChangeText={value => setDraft(current => writePath(current, field.path, value))}
                  placeholder={field.placeholder}
                  multiline={field.multiline}
                />
              ))}
            </ScrollView>
            <View style={styles.modalActions}>
              <PrimaryButton title="Cancel" variant="outline" onPress={close} disabled={saving} style={styles.modalBtn} />
              <PrimaryButton
                title="Save"
                onPress={save}
                loading={saving}
                style={styles.modalBtn}
                testID="assessment-save"
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  subhead: {
    ...typography.bodyStrong,
    fontSize: 14,
    marginBottom: spacing.xs,
  },
  blockGap: {
    marginTop: spacing.md,
  },
  errorCard: {
    marginTop: spacing.lg,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
  },
  retry: {
    marginTop: spacing.md,
    alignSelf: 'flex-start',
  },
  backdrop: {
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
