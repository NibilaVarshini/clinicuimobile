import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pill, Plus, Save, Search, X } from 'lucide-react-native';
import {
  AppHeader,
  Screen,
  Card,
  CustomTextInput,
  PrimaryButton,
  EmptyState,
  ErrorState,
  LoadingIndicator,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import consultationService, { CONSULTATION_STATUS } from '../../services/consultationService';
import prescriptionService, { MAX_ITEMS } from '../../services/prescriptionService';
import medicineService from '../../services/medicineService';
import { PERMISSIONS } from '../../constants/permissions';
import { prescriptionItemSchema } from '../../utils/validation';
import { colors, radius, spacing, typography } from '../../theme';

let lineKey = 0;
const newLine = medicine => ({
  key: `line-${(lineKey += 1)}`,
  medicineId: medicine.id || null,
  name: medicine.name,
  type: medicine.type || '',
  dosage: '',
  frequency: '',
  duration: '',
  instructions: '',
});

/** Field errors for one line: { dosage: 'Dosage is required', … } or {}. */
function lineErrors(line) {
  try {
    prescriptionItemSchema.validateSync(line, { abortEarly: false });
    return {};
  } catch (e) {
    return Object.fromEntries((e.inner || []).map(err => [err.path, err.message]));
  }
}

/** Bottom sheet: search the catalogue, or use the typed name as a custom medicine. */
function MedicinePicker({ visible, onClose, onPick }) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const requestId = useRef(0);

  useEffect(() => {
    if (!visible) return undefined;
    const id = (requestId.current += 1);
    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError('');
      try {
        const list = await medicineService.search(query);
        if (id === requestId.current) setResults(list);
      } catch (e) {
        if (id === requestId.current) setSearchError(e.message || 'Could not search medicines');
      } finally {
        if (id === requestId.current) setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, visible]);

  const close = () => {
    setQuery('');
    onClose();
  };
  const pick = medicine => {
    onPick(medicine);
    close();
  };

  const typed = query.trim();
  const exact = results.some(r => r.name.toLowerCase() === typed.toLowerCase());

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close}>
        <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]} onPress={() => {}}>
          <View style={styles.handle} />
          <Text style={styles.sheetTitle}>Add medicine</Text>
          <View style={styles.searchBox}>
            <Search size={18} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search the clinic catalogue"
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
              autoFocus
              autoCorrect={false}
              testID="medicine-search"
            />
            {searching ? <ActivityIndicator size="small" color={colors.primary} /> : null}
          </View>
          {searchError ? <Text style={styles.searchError}>{searchError}</Text> : null}
          <FlatList
            data={results}
            keyExtractor={m => m.id}
            keyboardShouldPersistTaps="handled"
            style={styles.results}
            renderItem={({ item }) => (
              <Pressable style={styles.result} onPress={() => pick(item)}>
                <Pill size={18} color={colors.primary} />
                <View style={styles.resultText}>
                  <Text style={styles.resultName}>{item.name}</Text>
                  {item.type || item.category ? (
                    <Text style={styles.resultMeta}>{[item.type, item.category].filter(Boolean).join(' · ')}</Text>
                  ) : null}
                </View>
              </Pressable>
            )}
            ListEmptyComponent={
              !searching && typed ? <Text style={styles.noResults}>No catalogue medicine matches “{typed}”.</Text> : null
            }
            ListFooterComponent={
              typed.length >= 2 && !exact ? (
                <Pressable style={[styles.result, styles.custom]} onPress={() => pick({ id: null, name: typed })}>
                  <Plus size={18} color={colors.primary} />
                  <View style={styles.resultText}>
                    <Text style={styles.resultName}>Use “{typed}”</Text>
                    <Text style={styles.resultMeta}>Add as a custom medicine (not in the catalogue)</Text>
                  </View>
                </Pressable>
              ) : null
            }
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Doctor writes or edits the prescription of a consultation. */
export default function PrescriptionEditorScreen({ navigation, route }) {
  const consultationId = route?.params?.consultationId;
  const { can } = useAuth();
  const toast = useToast();
  const allowed = can(PERMISSIONS.PRESCRIPTION_EDIT);
  const [lines, setLines] = useState(null);
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const { data, loading, error, reload } = useAsync(
    async () => {
      if (!allowed) return null;
      const consultation = await consultationService.get(consultationId);
      const prescription = consultation.prescription?.id
        ? await prescriptionService.get(consultation.prescription.id)
        : null;
      return { consultation, prescription };
    },
    [consultationId],
    { refetchOnFocus: false },
  );

  useEffect(() => {
    if (!data) return;
    setLines((data.prescription?.items || []).map(i => ({ ...newLine({ id: i.medicineId, name: i.name, type: i.type }), ...i })));
    setNotes(data.prescription?.notes || '');
  }, [data]);

  if (!allowed) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Prescription" back />
        <ErrorState message="Only doctors can write prescriptions." />
      </View>
    );
  }
  if (!data || !lines) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Prescription" back />
        {loading || !error ? <LoadingIndicator /> : <ErrorState message={error} onRetry={reload} />}
      </View>
    );
  }

  const { consultation, prescription } = data;
  const needsReason = !!prescription && consultation.status === CONSULTATION_STATUS.COMPLETED;
  const errorsByLine = lines.map(lineErrors);

  const update = (key, change) => {
    setFormError('');
    setLines(prev => prev.map(l => (l.key === key ? { ...l, ...change } : l)));
  };
  const remove = key => setLines(prev => prev.filter(l => l.key !== key));
  const add = medicine => {
    setFormError('');
    setLines(prev => [...prev, newLine(medicine)]);
  };

  const onSave = async () => {
    setShowErrors(true);
    setFormError('');
    if (!lines.length) {
      setFormError('Add at least one medicine.');
      return;
    }
    if (errorsByLine.some(e => Object.keys(e).length)) {
      setFormError('Fill in dosage, frequency and duration for every medicine.');
      return;
    }
    if (needsReason && reason.trim().length < 3) {
      setFormError('This consultation is completed. Enter a reason for the change.');
      return;
    }
    setSaving(true);
    try {
      if (prescription) {
        await prescriptionService.update(prescription.id, lines, notes, needsReason ? reason : undefined);
      } else {
        await prescriptionService.create(consultation.id, lines, notes);
      }
      toast.success(prescription ? 'Prescription updated' : 'Prescription saved');
      navigation.goBack();
    } catch (e) {
      setFormError(e.message || 'Could not save the prescription');
      setSaving(false);
    }
  };

  const patientName = consultation.patient?.name;

  return (
    <View style={styles.flex}>
      <AppHeader
        title={prescription ? 'Edit prescription' : 'New prescription'}
        subtitle={patientName || consultation.diagnosis || undefined}
        back
      />
      <Screen keyboard contentStyle={styles.content}>
        {consultation.diagnosis ? (
          <Text style={styles.diagnosis}>Diagnosis: {consultation.diagnosis}</Text>
        ) : null}

        {lines.length ? (
          lines.map((line, index) => {
            const errs = showErrors ? errorsByLine[index] : {};
            return (
              <Card key={line.key} style={styles.line}>
                <View style={styles.lineHeader}>
                  <Text style={styles.lineIndex}>{index + 1}.</Text>
                  <View style={styles.lineTitle}>
                    <Text style={styles.lineName}>{line.name}</Text>
                    <Text style={styles.lineTag}>
                      {line.medicineId ? ['Catalogue', line.type].filter(Boolean).join(' · ') : 'Custom'}
                    </Text>
                  </View>
                  <Pressable onPress={() => remove(line.key)} hitSlop={8} accessibilityLabel={`Remove ${line.name}`}>
                    <X size={20} color={colors.textMuted} />
                  </Pressable>
                </View>
                <View style={styles.row}>
                  <CustomTextInput
                    label="Dosage"
                    placeholder="1 tablet"
                    value={line.dosage}
                    onChangeText={v => update(line.key, { dosage: v })}
                    error={errs.dosage}
                    style={styles.third}
                  />
                  <CustomTextInput
                    label="Frequency"
                    placeholder="1-0-1"
                    value={line.frequency}
                    onChangeText={v => update(line.key, { frequency: v })}
                    error={errs.frequency}
                    style={styles.third}
                  />
                  <CustomTextInput
                    label="Duration"
                    placeholder="5 days"
                    value={line.duration}
                    onChangeText={v => update(line.key, { duration: v })}
                    error={errs.duration}
                    style={styles.third}
                  />
                </View>
                <CustomTextInput
                  label="Instructions"
                  placeholder="e.g. After food"
                  value={line.instructions}
                  onChangeText={v => update(line.key, { instructions: v })}
                  error={errs.instructions}
                  style={styles.noMargin}
                />
              </Card>
            );
          })
        ) : (
          <EmptyState icon={Pill} title="No medicines yet" message="Add medicines from the catalogue or by name." />
        )}

        {lines.length < MAX_ITEMS ? (
          <PrimaryButton
            title="Add medicine"
            icon={Plus}
            variant="soft"
            onPress={() => setPickerOpen(true)}
            style={styles.add}
            testID="prescription-add-medicine"
          />
        ) : (
          <Text style={styles.max}>A prescription can have up to {MAX_ITEMS} medicines.</Text>
        )}

        <CustomTextInput
          label="General instructions"
          placeholder="e.g. Continue exercises twice daily. Review after 2 weeks."
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        {needsReason ? (
          <CustomTextInput
            label="Reason for change"
            placeholder="Why are you changing this prescription?"
            hint="Required: the previous version is kept in the history."
            value={reason}
            onChangeText={setReason}
          />
        ) : null}

        {formError ? <Text style={styles.formError}>{formError}</Text> : null}

        <PrimaryButton
          title="Save prescription"
          icon={Save}
          onPress={onSave}
          loading={saving}
          style={styles.save}
          testID="prescription-save"
        />
      </Screen>

      <MedicinePicker visible={pickerOpen} onClose={() => setPickerOpen(false)} onPick={add} />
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
  diagnosis: {
    ...typography.small,
    marginBottom: spacing.md,
  },
  line: {
    marginBottom: spacing.md,
  },
  lineHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  lineIndex: {
    ...typography.title,
    marginRight: spacing.sm,
  },
  lineTitle: {
    flex: 1,
  },
  lineName: {
    ...typography.title,
  },
  lineTag: {
    ...typography.small,
    marginTop: 2,
  },
  row: {
    flexDirection: 'row',
    marginHorizontal: -spacing.xs,
  },
  third: {
    flex: 1,
    marginHorizontal: spacing.xs,
  },
  noMargin: {
    marginBottom: 0,
  },
  add: {
    marginBottom: spacing.xl,
  },
  max: {
    ...typography.small,
    marginBottom: spacing.xl,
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
  save: {
    marginBottom: spacing.xl,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    height: '80%',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  sheetTitle: {
    ...typography.h3,
    marginBottom: spacing.md,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 48,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
  },
  searchError: {
    color: colors.danger,
    fontSize: 13,
    marginTop: spacing.sm,
  },
  results: {
    marginTop: spacing.md,
  },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  custom: {
    borderBottomWidth: 0,
  },
  resultText: {
    flex: 1,
    marginLeft: spacing.md,
  },
  resultName: {
    ...typography.body,
    fontWeight: '600',
  },
  resultMeta: {
    ...typography.small,
    marginTop: 2,
  },
  noResults: {
    ...typography.small,
    paddingVertical: spacing.md,
  },
});
