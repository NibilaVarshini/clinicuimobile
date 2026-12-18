import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Activity, HeartPulse, Pencil, Ruler, Thermometer, Weight } from 'lucide-react-native';
import Card from './Card';
import CustomTextInput from './CustomTextInput';
import InfoRow from './InfoRow';
import PrimaryButton from './PrimaryButton';
import { vitalsToForm } from '../services/consultationService';
import { formatDate, formatTime, toISODate } from '../utils/date';
import { colors, radius, spacing, typography } from '../theme';

const FIELDS = [
  { key: 'bloodPressure', label: 'Blood pressure', unit: 'mmHg', placeholder: '120/80', keyboard: 'numbers-and-punctuation' },
  { key: 'pulseRate', label: 'Pulse', unit: 'bpm', placeholder: '72', min: 20, max: 250 },
  { key: 'temperature', label: 'Temperature', unit: '°C', placeholder: '36.8', min: 30, max: 45 },
  { key: 'weight', label: 'Weight', unit: 'kg', placeholder: '64', min: 0.5, max: 500 },
  { key: 'height', label: 'Height', unit: 'cm', placeholder: '168', min: 20, max: 272 },
  { key: 'painLevel', label: 'Pain level', unit: '/ 10', placeholder: '0 – 10', min: 0, max: 10, integer: true },
];
const ICONS = { bloodPressure: HeartPulse, pulseRate: Activity, temperature: Thermometer, weight: Weight, height: Ruler, painLevel: Activity };

/** First problem with the vitals form (the same limits as the server), or ''. */
export function vitalsFormError(values) {
  const filled = FIELDS.filter(f => String(values[f.key] ?? '').trim() !== '');
  if (!filled.length) return 'Enter at least one vital';
  for (const f of filled) {
    const raw = String(values[f.key]).trim();
    if (f.key === 'bloodPressure') {
      if (!/^\d{2,3}\/\d{2,3}$/.test(raw)) return 'Blood pressure must look like 120/80';
      continue;
    }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < f.min || n > f.max) return `${f.label} must be between ${f.min} and ${f.max}`;
    if (f.integer && !Number.isInteger(n)) return `${f.label} must be a whole number`;
  }
  return '';
}

const two = n => String(n).padStart(2, '0');

/** '2026-12-18T09:12:00' (clinic time) or an ISO instant with a zone → '18 Dec 2026, 9:12 AM'. */
export function recordedStamp(value) {
  if (!value) return '';
  const s = String(value);
  if (/(z|[+-]\d{2}:?\d{2})$/i.test(s)) {
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) {
      return `${formatDate(toISODate(d))}, ${formatTime(`${two(d.getHours())}:${two(d.getMinutes())}`)}`;
    }
  }
  const time = s.slice(11, 16);
  return /^\d{2}:\d{2}$/.test(time) ? `${formatDate(s.slice(0, 10))}, ${formatTime(time)}` : formatDate(s.slice(0, 10));
}

const shown = (vitals, f) => {
  const v = vitals?.[f.key];
  return v === null || v === undefined || v === '' ? null : `${v} ${f.unit}`;
};

/**
 * The visit's vitals (recorded by the nurse after check-in), with an editor
 * when `canEdit`. `onSave(values)` receives the form strings and should throw
 * on failure; the form stays open then.
 */
export default function VisitVitals({ vitals, canEdit = false, onSave, lockedHint }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const rows = FIELDS.map(f => ({ f, value: shown(vitals, f) })).filter(r => r.value);

  const open = () => {
    setError('');
    setForm(vitalsToForm(vitals));
  };
  const close = () => {
    if (!saving) setForm(null);
  };
  const save = async () => {
    const problem = vitalsFormError(form);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    try {
      await onSave(form);
      setForm(null);
    } catch (e) {
      setError(e.message || 'Could not save the vitals');
    } finally {
      setSaving(false);
    }
  };

  const when = recordedStamp(vitals?.recordedAt);

  return (
    <Card>
      {rows.length ? (
        <>
          {rows.map((r, i) => (
            <InfoRow key={r.f.key} icon={ICONS[r.f.key]} label={r.f.label} value={r.value} last={i === rows.length - 1} />
          ))}
          {vitals?.recordedBy || when ? (
            <Text style={styles.meta}>
              Recorded{vitals.recordedBy ? ` by ${vitals.recordedBy}` : ''}{when ? ` · ${when}` : ''}
            </Text>
          ) : null}
        </>
      ) : (
        <Text style={styles.hint}>No vitals recorded yet.</Text>
      )}
      {canEdit ? (
        <PrimaryButton
          title={rows.length ? 'Edit vitals' : 'Record vitals'}
          icon={rows.length ? Pencil : HeartPulse}
          variant={rows.length ? 'outline' : 'filled'}
          size={rows.length ? 'sm' : 'md'}
          onPress={open}
          style={styles.button}
          testID="vitals-record"
        />
      ) : lockedHint ? (
        <Text style={[styles.hint, styles.lockedHint]}>{lockedHint}</Text>
      ) : null}

      <Modal visible={!!form} transparent animationType="fade" onRequestClose={close}>
        <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Vitals</Text>
            <ScrollView style={styles.modalScroll} keyboardShouldPersistTaps="handled">
              {FIELDS.map(f => (
                <CustomTextInput
                  key={f.key}
                  label={`${f.label} (${f.unit.replace(/^\/ /, 'of ')})`}
                  value={form?.[f.key] ?? ''}
                  onChangeText={value => setForm(current => ({ ...current, [f.key]: value }))}
                  placeholder={f.placeholder}
                  keyboardType={f.keyboard || 'decimal-pad'}
                  testID={`vitals-${f.key}`}
                />
              ))}
            </ScrollView>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <View style={styles.modalActions}>
              <PrimaryButton title="Cancel" variant="outline" onPress={close} disabled={saving} style={styles.modalBtn} />
              <PrimaryButton title="Save" onPress={save} loading={saving} style={styles.modalBtn} testID="vitals-save" />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Card>
  );
}

const styles = StyleSheet.create({
  hint: { ...typography.caption },
  lockedHint: { marginTop: spacing.sm },
  meta: { ...typography.caption, marginTop: spacing.sm },
  button: { marginTop: spacing.md },
  error: { ...typography.caption, color: colors.danger, marginTop: spacing.sm },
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
  modalScroll: { maxHeight: 420 },
  modalTitle: { ...typography.h3, marginBottom: spacing.md },
  modalActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  modalBtn: { flex: 1 },
});
