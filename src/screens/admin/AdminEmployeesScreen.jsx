import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { IdCard, ChevronRight, Plus } from 'lucide-react-native';
import {
  AppHeader,
  HeaderIconButton,
  Screen,
  Card,
  StatGrid,
  DashboardStatCard,
  SectionHeader,
  SearchBar,
  LoadingIndicator,
  ErrorState,
  EmptyState,
  PrimaryButton,
  CustomTextInput,
  CustomDropdown,
} from '../../components';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import { listEmployees, createEmployee } from '../../services/adminModulesService';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';
import { rupees } from './adminFormat';
import { adminModuleBackProps } from './adminModuleHeader';

const CATEGORIES = [
  { label: 'Employee', value: 'Employee' },
  { label: 'Intern', value: 'Intern' },
  { label: 'Temp', value: 'Temp' },
];

const SHIFTS = [
  { label: 'Morning', value: 'Morning' },
  { label: 'Evening', value: 'Evening' },
  { label: 'Night', value: 'Night' },
];

export default function AdminEmployeesScreen({ navigation }) {
  const toast = useToast();
  const backProps = adminModuleBackProps(navigation);
  const { data, loading, error, reload, refresh, refreshing } = useAsync(listEmployees);
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    contact: '',
    category: 'Employee',
    roleLabel: '',
    shift: 'Morning',
    salary: '',
    dob: '',
    gender: '',
  });

  const employees = useMemo(() => {
    const list = data?.employees || [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      e =>
        e.name.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.roleLabel.toLowerCase().includes(q) ||
        String(e.contact).includes(q),
    );
  }, [data, query]);

  const setField = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const onSave = async () => {
    if (!form.name.trim()) {
      toast.error('Enter employee name');
      return;
    }
    setSaving(true);
    try {
      await createEmployee(form);
      toast.success('Employee added');
      setForm({
        name: '',
        contact: '',
        category: 'Employee',
        roleLabel: '',
        shift: 'Morning',
        salary: '',
        dob: '',
        gender: '',
      });
      setShowForm(false);
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const addBtn = (
    <HeaderIconButton
      icon={Plus}
      label="Add employee"
      color={colors.primary}
      onPress={() => setShowForm(v => !v)}
    />
  );

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Employees" {...backProps} right={addBtn} />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Employees" {...backProps} right={addBtn} />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const { stats } = data;

  return (
    <View style={styles.flex}>
      <AppHeader title="Employee details" subtitle="Staff · interns · temp" {...backProps} right={addBtn} />
      <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={styles.pad}>
        <StatGrid columns={2}>
          <DashboardStatCard icon={IdCard} label="Total staff" value={stats.total} />
          <DashboardStatCard
            icon={IdCard}
            label="Employees"
            value={stats.employee}
            color={colors.success}
            tint={colors.successLight}
          />
          <DashboardStatCard
            icon={IdCard}
            label="Interns"
            value={stats.intern}
            color={colors.info}
            tint={colors.infoLight}
          />
          <DashboardStatCard
            icon={IdCard}
            label="Temp"
            value={stats.temp}
            color={colors.warning}
            tint={colors.warningLight}
          />
        </StatGrid>

        {showForm ? (
          <Card style={styles.form}>
            <Text style={styles.formTitle}>Add employee</Text>
            <CustomTextInput label="Name" value={form.name} onChangeText={v => setField('name', v)} />
            <CustomTextInput label="Contact" value={form.contact} onChangeText={v => setField('contact', v)} keyboardType="phone-pad" />
            <CustomTextInput label="Role / title" value={form.roleLabel} onChangeText={v => setField('roleLabel', v)} />
            <CustomDropdown label="Category" value={form.category} options={CATEGORIES} onChange={v => setField('category', v)} />
            <CustomDropdown label="Shift" value={form.shift} options={SHIFTS} onChange={v => setField('shift', v)} />
            <CustomTextInput
              label={form.category === 'Intern' ? 'Stipend (₹)' : 'Salary (₹)'}
              value={form.salary}
              onChangeText={v => setField('salary', v)}
              keyboardType="numeric"
            />
            <CustomTextInput label="DOB" value={form.dob} onChangeText={v => setField('dob', v)} placeholder="YYYY-MM-DD" />
            <CustomTextInput label="Gender" value={form.gender} onChangeText={v => setField('gender', v)} />
            <PrimaryButton title="Save employee" loading={saving} onPress={onSave} />
          </Card>
        ) : null}

        <SectionHeader title="All employees" />
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search name, role, phone" style={styles.search} />

        {employees.length ? (
          employees.map(e => (
            <Pressable
              key={e.id}
              onPress={() => navigation.navigate(ROUTES.ADMIN_EMPLOYEE_DETAIL, { id: e.id })}
              style={({ pressed }) => pressed && styles.pressed}>
              <Card style={styles.card}>
                <View style={styles.row}>
                  <View style={styles.flex1}>
                    <Text style={styles.name}>{e.name}</Text>
                    <Text style={styles.meta}>
                      {e.roleLabel} · {e.category} · {e.shift}
                    </Text>
                    <Text style={styles.meta}>{e.contact}</Text>
                    <Text style={styles.pay}>
                      {e.category === 'Intern' ? `Stipend ${rupees(e.stipend)}` : `Salary ${rupees(e.salary)}`}
                    </Text>
                  </View>
                  <View style={styles.right}>
                    <Text style={styles.status}>{e.status}</Text>
                    <ChevronRight size={18} color={colors.textMuted} />
                  </View>
                </View>
              </Card>
            </Pressable>
          ))
        ) : (
          <EmptyState title="No employees match" />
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
  search: { marginBottom: spacing.lg },
  card: { marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex1: { flex: 1, marginRight: spacing.sm },
  name: { ...typography.bodyStrong, fontSize: 16 },
  meta: { ...typography.caption, marginTop: 4 },
  pay: { ...typography.caption, marginTop: 6, color: colors.primaryDark, fontWeight: '600' },
  right: { alignItems: 'flex-end', gap: spacing.sm },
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
  pressed: { opacity: 0.88 },
});
