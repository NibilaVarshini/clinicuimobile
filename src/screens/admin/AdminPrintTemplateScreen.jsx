import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Screen,
  Card,
  PrimaryButton,
  CustomTextInput,
  LoadingIndicator,
  ErrorState,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { getPrintTemplate, savePrintTemplate } from '../../services/adminModulesService';
import { colors, spacing, typography } from '../../theme';

export default function AdminPrintTemplateScreen() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(getPrintTemplate);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setForm({ ...data });
  }, [data]);

  const setField = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const onSave = async () => {
    setSaving(true);
    try {
      await savePrintTemplate(form);
      toast.success('Template saved (local demo)');
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  if ((loading && !data) || !form) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Print template" back />
        {error ? <ErrorState message={error} onRetry={reload} /> : <LoadingIndicator />}
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <AppHeader title="Print template" subtitle="Shared clinic header" back />
      <Screen>
        <Card style={styles.preview}>
          <Text style={styles.previewName}>{form.clinicName}</Text>
          <Text style={styles.previewTag}>{form.tagline}</Text>
          <Text style={styles.previewMeta}>{form.address}</Text>
          <Text style={styles.previewMeta}>
            {form.phone} · {form.email}
          </Text>
          <Text style={styles.previewMeta}>
            Reg {form.registration} · GSTIN {form.gstin}
          </Text>
        </Card>

        <Card style={styles.form}>
          <CustomTextInput label="Clinic name" value={form.clinicName} onChangeText={v => setField('clinicName', v)} />
          <CustomTextInput label="Tagline" value={form.tagline} onChangeText={v => setField('tagline', v)} />
          <CustomTextInput label="Address" value={form.address} onChangeText={v => setField('address', v)} multiline />
          <CustomTextInput label="Phone" value={form.phone} onChangeText={v => setField('phone', v)} />
          <CustomTextInput label="Email" value={form.email} onChangeText={v => setField('email', v)} />
          <CustomTextInput
            label="Registration"
            value={form.registration}
            onChangeText={v => setField('registration', v)}
          />
          <CustomTextInput label="GSTIN" value={form.gstin} onChangeText={v => setField('gstin', v)} />
          <CustomTextInput
            label="Footer note"
            value={form.footerNote}
            onChangeText={v => setField('footerNote', v)}
            multiline
          />
          <PrimaryButton title="Save template" loading={saving} onPress={onSave} />
        </Card>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  preview: { backgroundColor: colors.primary, marginBottom: spacing.md },
  previewName: { ...typography.h2, color: colors.white },
  previewTag: { color: colors.primaryLight, marginTop: 2 },
  previewMeta: { color: colors.white, opacity: 0.9, marginTop: 6, fontSize: 13 },
  form: { gap: spacing.sm },
});
