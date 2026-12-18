import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FileText, ChevronRight, Plus, Receipt } from 'lucide-react-native';
import {
  AppHeader,
  HeaderIconButton,
  Screen,
  Card,
  SectionHeader,
  PrimaryButton,
  CustomTextInput,
  CustomDropdown,
} from '../../components';
import useToast from '../../hooks/useToast';
import { createPrintJob, listPrintDocumentTypes } from '../../services/adminModulesService';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing, typography } from '../../theme';
import { adminModuleBackProps } from './adminModuleHeader';

export default function AdminPrintoutsScreen({ navigation }) {
  const toast = useToast();
  const backProps = adminModuleBackProps(navigation);
  const types = listPrintDocumentTypes();
  const [documentType, setDocumentType] = useState('prescription');
  const [entityLabel, setEntityLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(true);

  const typeOptions = types.map(t => ({ label: t.label, value: t.id, description: t.description }));

  const onPrint = async (reprint = false) => {
    setSaving(true);
    try {
      const job = await createPrintJob({
        documentType,
        entityLabel: entityLabel || 'Demo document',
        reprint,
      });
      toast.success(`${reprint ? 'Reprint' : 'Print'} logged · ${job.label}`);
      setEntityLabel('');
      navigation.navigate(ROUTES.ADMIN_PRINT_HISTORY);
    } catch (e) {
      toast.error(e.message || 'Could not log print');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.flex}>
      <AppHeader
        title="Printouts"
        subtitle="Clinic header template"
        {...backProps}
        right={
          <HeaderIconButton
            icon={Plus}
            label="New printout"
            color={colors.primary}
            onPress={() => setShowForm(v => !v)}
          />
        }
      />
      <Screen>
        <Pressable onPress={() => navigation.navigate(ROUTES.ADMIN_PRINT_TEMPLATE)}>
          <Card style={styles.linkCard}>
            <View style={styles.linkRow}>
              <FileText size={20} color={colors.primary} />
              <View style={styles.flex1}>
                <Text style={styles.linkTitle}>Clinic header template</Text>
                <Text style={styles.linkSub}>Name, address, GST, footer — one template for all docs</Text>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </View>
          </Card>
        </Pressable>

        <Pressable onPress={() => navigation.navigate(ROUTES.ADMIN_PRINT_HISTORY)}>
          <Card style={styles.linkCard}>
            <View style={styles.linkRow}>
              <FileText size={20} color={colors.info} />
              <View style={styles.flex1}>
                <Text style={styles.linkTitle}>Print history</Text>
                <Text style={styles.linkSub}>Who printed what · reprints flagged</Text>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </View>
          </Card>
        </Pressable>

        <SectionHeader title="Reception Bills" />
        <Pressable onPress={() => navigation.navigate(ROUTES.ADMIN_RECEPTION_BILLS)}>
          <Card style={styles.linkCard}>
            <View style={styles.linkRow}>
              <Receipt size={20} color={colors.primary} />
              <View style={styles.flex1}>
                <Text style={styles.linkTitle}>Reception Bills</Text>
                <Text style={styles.linkSub}>Every front-desk bill copy and print is tracked here</Text>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </View>
          </Card>
        </Pressable>

        <SectionHeader title="Generate / reprint" />
        {showForm ? (
          <Card style={styles.form}>
            <CustomDropdown
              label="Document type"
              value={documentType}
              options={typeOptions}
              onChange={setDocumentType}
            />
            <CustomTextInput
              label="Subject / entity"
              value={entityLabel}
              onChangeText={setEntityLabel}
              placeholder="Patient · document id"
            />
            <Text style={styles.hint}>
              PDF generation will use the API later. This UI logs the print job locally for demo.
            </Text>
            <PrimaryButton title="Log print" loading={saving} onPress={() => onPrint(false)} />
            <PrimaryButton
              title="Log reprint"
              variant="soft"
              loading={saving}
              onPress={() => onPrint(true)}
              style={styles.gap}
            />
          </Card>
        ) : null}

        <SectionHeader title="Document types" />
        {types.map(t => (
          <Card key={t.id} style={styles.typeCard}>
            <Text style={styles.typeTitle}>{t.label}</Text>
            <Text style={styles.typeSub}>{t.description}</Text>
          </Card>
        ))}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  flex1: { flex: 1, marginHorizontal: spacing.md },
  linkCard: { marginBottom: spacing.sm },
  linkRow: { flexDirection: 'row', alignItems: 'center' },
  linkTitle: { ...typography.bodyStrong },
  linkSub: { ...typography.caption, marginTop: 2 },
  form: { gap: spacing.sm },
  hint: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.sm },
  gap: { marginTop: spacing.sm },
  typeCard: { marginBottom: spacing.sm },
  typeTitle: { ...typography.bodyStrong },
  typeSub: { ...typography.caption, marginTop: 2 },
});
