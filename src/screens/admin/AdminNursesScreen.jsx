import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { HeartPulse, Plus } from 'lucide-react-native';
import {
  AppHeader,
  HeaderIconButton,
  Screen,
  Card,
  SectionHeader,
  SearchBar,
  LoadingIndicator,
  ErrorState,
  EmptyState,
  PrimaryButton,
  CustomTextInput,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import useConfirm from '../../hooks/useConfirm';
import useToast from '../../hooks/useToast';
import nurseService from '../../services/nurseService';
import { colors, radius, spacing, typography } from '../../theme';
import { formatDate } from '../../utils/date';
import { adminModuleBackProps } from './adminModuleHeader';

const EMPTY_FORM = { name: '', email: '', phone: '', shift: '', joinedOn: '' };

/** First problem with the add-nurse form, or '' (the server validates again). */
export function nurseFormError(form) {
  if (!form.name.trim()) return 'Enter the nurse’s name';
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return 'Enter a valid email';
  if (!form.phone.trim()) return 'Enter the phone number';
  if (form.joinedOn.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(form.joinedOn.trim())) return 'Joined on must be YYYY-MM-DD';
  return '';
}

/** Admin: nurse login accounts (GET /nurses, POST /admin/nurses, PATCH /nurses/:id/status). */
export default function AdminNursesScreen({ navigation }) {
  const toast = useToast();
  const confirm = useConfirm();
  const backProps = adminModuleBackProps(navigation);
  const { data, loading, error, reload, refresh, refreshing } = useAsync(() => nurseService.list(), []);
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const nurses = useMemo(() => {
    const list = data || [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      n => n.name.toLowerCase().includes(q) || n.email.toLowerCase().includes(q) || n.phone.includes(q),
    );
  }, [data, query]);

  const setField = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const onSave = async () => {
    const problem = nurseFormError(form);
    if (problem) {
      toast.error(problem);
      return;
    }
    setSaving(true);
    try {
      const nurse = await nurseService.register(form);
      setForm(EMPTY_FORM);
      setShowForm(false);
      reload();
      // The server returns the temporary password only once.
      Alert.alert(
        `${nurse.name || 'Nurse'} added`,
        nurse.temporaryPassword
          ? `Login email: ${nurse.email}\nTemporary password: ${nurse.temporaryPassword}\n\n${
              nurse.temporaryPasswordNote || 'Share it securely. The nurse must change it at first login.'
            }`
          : 'The nurse account was created.',
        [{ text: 'OK' }],
        { cancelable: false },
      );
    } catch (e) {
      toast.error(e.message || 'Could not add the nurse');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async nurse => {
    if (busyId) return;
    const ok = await confirm({
      title: nurse.active ? 'Deactivate nurse?' : 'Activate nurse?',
      message: nurse.active
        ? `${nurse.name} will no longer be able to log in.`
        : `${nurse.name} will be able to log in again.`,
      confirmText: nurse.active ? 'Deactivate' : 'Activate',
      destructive: nurse.active,
    });
    if (!ok) return;
    setBusyId(nurse.id);
    try {
      await nurseService.setActive(nurse.id, !nurse.active);
      toast.success(nurse.active ? 'Nurse deactivated' : 'Nurse activated');
      reload();
    } catch (e) {
      toast.error(e.message || 'Could not update the nurse');
    } finally {
      setBusyId(null);
    }
  };

  const addBtn = (
    <HeaderIconButton icon={Plus} label="Add nurse" color={colors.primary} onPress={() => setShowForm(v => !v)} />
  );

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Nurses" {...backProps} right={addBtn} />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Nurses" {...backProps} right={addBtn} />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <AppHeader title="Nurses" subtitle="Record vitals after check-in" {...backProps} right={addBtn} />
      <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={styles.pad}>
        {showForm ? (
          <Card style={styles.form}>
            <Text style={styles.formTitle}>Add nurse</Text>
            <CustomTextInput label="Full name" value={form.name} onChangeText={v => setField('name', v)} />
            <CustomTextInput
              label="Email"
              value={form.email}
              onChangeText={v => setField('email', v)}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <CustomTextInput
              label="Phone"
              value={form.phone}
              onChangeText={v => setField('phone', v)}
              keyboardType="phone-pad"
            />
            <CustomTextInput
              label="Shift"
              value={form.shift}
              onChangeText={v => setField('shift', v)}
              placeholder="e.g. Morning (8 AM – 2 PM)"
            />
            <CustomTextInput
              label="Joined on"
              value={form.joinedOn}
              onChangeText={v => setField('joinedOn', v)}
              placeholder="YYYY-MM-DD (defaults to today)"
            />
            <Text style={styles.hint}>A temporary password is generated and shown once after saving.</Text>
            <PrimaryButton title="Save nurse" loading={saving} onPress={onSave} testID="nurse-save" />
          </Card>
        ) : null}

        <SectionHeader title="All nurses" />
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search name, email, phone" style={styles.search} />

        {nurses.length ? (
          nurses.map(n => (
            <Pressable
              key={n.id}
              onPress={() => toggleActive(n)}
              disabled={busyId === n.id}
              style={({ pressed }) => pressed && styles.pressed}>
              <Card style={styles.card}>
                <View style={styles.row}>
                  <HeartPulse size={20} color={colors.primary} />
                  <View style={styles.flex1}>
                    <Text style={styles.name}>{n.name}</Text>
                    <Text style={styles.meta}>{[n.phone, n.email].filter(Boolean).join(' · ')}</Text>
                    {n.shift || n.joinedOn ? (
                      <Text style={styles.meta}>
                        {[n.shift, n.joinedOn ? `Joined ${formatDate(n.joinedOn)}` : ''].filter(Boolean).join(' · ')}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={[styles.status, !n.active && styles.inactive]}>{n.active ? 'Active' : 'Inactive'}</Text>
                </View>
              </Card>
            </Pressable>
          ))
        ) : (
          <EmptyState
            title={query ? 'No nurses match' : 'No nurses yet'}
            message={query ? undefined : 'Tap + to add a nurse account.'}
          />
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  pad: { paddingTop: spacing.sm, paddingBottom: spacing.xxxl },
  form: { gap: spacing.sm, marginBottom: spacing.xl },
  formTitle: { ...typography.h3 },
  hint: { ...typography.caption },
  search: { marginBottom: spacing.lg },
  card: { marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex1: { flex: 1 },
  name: { ...typography.bodyStrong, fontSize: 16 },
  meta: { ...typography.caption, marginTop: 4 },
  status: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.success,
    backgroundColor: colors.successLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  inactive: { color: colors.textMuted, backgroundColor: colors.border },
  pressed: { opacity: 0.88 },
});
