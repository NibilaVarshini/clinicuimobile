import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Package, Wrench, AlertTriangle, ChevronRight, Plus } from 'lucide-react-native';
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
import { listAssets, createAsset } from '../../services/adminModulesService';
import { ROUTES } from '../../navigation/routes';
import { colors, radius, spacing, typography } from '../../theme';
import { rupees } from './adminFormat';
import { adminModuleBackProps } from './adminModuleHeader';

const CATEGORIES = ['Fans', 'Beds', 'AC', 'Inverter', 'Tables', 'Chairs', 'Machines'].map(c => ({
  label: c,
  value: c,
}));

export default function AdminAssetsScreen({ navigation }) {
  const toast = useToast();
  const backProps = adminModuleBackProps(navigation);
  const { data, loading, error, reload, refresh, refreshing } = useAsync(listAssets);
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'Fans',
    quantity: '1',
    location: '',
    cost: '',
    warrantyDate: '',
  });

  const assets = useMemo(() => {
    const list = data?.assets || [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      a =>
        a.name.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q),
    );
  }, [data, query]);

  const setField = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const onSave = async () => {
    if (!form.name.trim()) {
      toast.error('Enter asset name');
      return;
    }
    setSaving(true);
    try {
      await createAsset(form);
      toast.success('Asset added');
      setForm({ name: '', category: 'Fans', quantity: '1', location: '', cost: '', warrantyDate: '' });
      setShowForm(false);
      await reload();
    } catch (e) {
      toast.error(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const addBtn = (
    <HeaderIconButton icon={Plus} label="Add asset" color={colors.primary} onPress={() => setShowForm(v => !v)} />
  );

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Assets" {...backProps} right={addBtn} />
        <LoadingIndicator />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Assets" {...backProps} right={addBtn} />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const { stats } = data;

  return (
    <View style={styles.flex}>
      <AppHeader title="Assets" subtitle="Inventory · maintenance · repairs" {...backProps} right={addBtn} />
      <Screen refreshing={refreshing} onRefresh={refresh} contentStyle={styles.pad}>
        <StatGrid columns={2}>
          <DashboardStatCard icon={Package} label="Total assets" value={stats.total} />
          <DashboardStatCard
            icon={Wrench}
            label="Active"
            value={stats.active}
            color={colors.success}
            tint={colors.successLight}
          />
          <DashboardStatCard
            icon={AlertTriangle}
            label="Needs repair"
            value={stats.needsRepair}
            color={colors.danger}
            tint={colors.dangerLight}
          />
          <DashboardStatCard
            icon={AlertTriangle}
            label="Due this week"
            value={stats.maintenanceDueThisWeek}
            color={colors.warning}
            tint={colors.warningLight}
          />
        </StatGrid>

        {showForm ? (
          <Card style={styles.form}>
            <Text style={styles.formTitle}>Add asset</Text>
            <CustomTextInput label="Name" value={form.name} onChangeText={v => setField('name', v)} />
            <CustomDropdown label="Category" value={form.category} options={CATEGORIES} onChange={v => setField('category', v)} />
            <CustomTextInput
              label="Quantity"
              value={form.quantity}
              onChangeText={v => setField('quantity', v)}
              keyboardType="numeric"
            />
            <CustomTextInput label="Location" value={form.location} onChangeText={v => setField('location', v)} />
            <CustomTextInput label="Cost (₹)" value={form.cost} onChangeText={v => setField('cost', v)} keyboardType="numeric" />
            <CustomTextInput
              label="Warranty date"
              value={form.warrantyDate}
              onChangeText={v => setField('warrantyDate', v)}
              placeholder="YYYY-MM-DD"
            />
            <PrimaryButton title="Save asset" loading={saving} onPress={onSave} />
          </Card>
        ) : null}

        <SectionHeader title="All assets" />
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search name, category, location" style={styles.search} />

        {assets.length ? (
          assets.map(a => (
            <Pressable
              key={a.id}
              onPress={() => navigation.navigate(ROUTES.ADMIN_ASSET_DETAIL, { id: a.id })}
              style={({ pressed }) => pressed && styles.pressed}>
              <Card style={styles.card}>
                <View style={styles.row}>
                  <View style={styles.flex1}>
                    <View style={styles.titleRow}>
                      <Text style={styles.name}>{a.name}</Text>
                      {a.maintenanceDueSoon ? <Text style={styles.dueChip}>Due soon</Text> : null}
                    </View>
                    <Text style={styles.meta}>
                      {a.category} · Qty {a.quantity} · {a.location}
                    </Text>
                    <Text style={styles.meta}>
                      Next maintenance {a.nextMaintenance}
                      {a.daysToMaintenance != null ? ` (${a.daysToMaintenance}d)` : ''}
                    </Text>
                    <Text style={styles.cost}>
                      {rupees(a.cost)} · {a.status}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={colors.textMuted} />
                </View>
              </Card>
            </Pressable>
          ))
        ) : (
          <EmptyState title="No assets match" />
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
  titleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  name: { ...typography.bodyStrong, fontSize: 16 },
  meta: { ...typography.caption, marginTop: 4 },
  cost: { ...typography.caption, marginTop: 6, color: colors.textSecondary, fontWeight: '600' },
  dueChip: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.warning,
    backgroundColor: colors.warningLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  pressed: { opacity: 0.88 },
});
