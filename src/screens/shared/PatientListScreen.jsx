import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { Users, UserPlus } from 'lucide-react-native';
import {
  AppHeader,
  HeaderIconButton,
  SearchBar,
  PatientCard,
  FilterModal,
  LoadingIndicator,
  ErrorState,
  EmptyState,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import patientService from '../../services/patientService';
import { ROLES } from '../../constants/roles';
import { PERMISSIONS } from '../../constants/permissions';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing } from '../../theme';

const DEFAULT_FILTERS = { gender: 'all', sort: 'recent' };

/** Admin & receptionist see every patient; a doctor gets only their own patients (scoped by the server). */
async function loadPatients() {
  return patientService.list();
}

export default function PatientListScreen({ navigation }) {
  const { user, can } = useAuth();
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const { data, loading, error, reload, refresh, refreshing } = useAsync(() => loadPatients(), [user.id]);

  const patients = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = (data || []).filter(
      p =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.patientCode.toLowerCase().includes(q) ||
        p.phone.replace(/\s/g, '').includes(q.replace(/\s/g, '')) ||
        (p.condition || '').toLowerCase().includes(q),
    );
    if (filters.gender !== 'all') list = list.filter(p => p.gender === filters.gender);
    list = [...list].sort((a, b) =>
      filters.sort === 'name' ? a.name.localeCompare(b.name) : b.registeredOn.localeCompare(a.registeredOn),
    );
    return list;
  }, [data, query, filters]);

  const filterActive = filters.gender !== DEFAULT_FILTERS.gender || filters.sort !== DEFAULT_FILTERS.sort;
  const title = user.role === ROLES.DOCTOR ? 'My Patients' : 'Patients';

  return (
    <View style={styles.flex}>
      <AppHeader
        title={title}
        subtitle={data ? `${data.length} total` : undefined}
        large
        back={user.role === ROLES.DOCTOR || user.role === ROLES.RECEPTIONIST}
        onBack={() => navigation.getParent()?.navigate(ROUTES.TAB_DASHBOARD)}
        right={
          can(PERMISSIONS.PATIENT_CREATE) ? (
            <HeaderIconButton
              icon={UserPlus}
              label="Add patient"
              color={colors.primary}
              onPress={() => navigation.navigate(ROUTES.ADD_PATIENT)}
            />
          ) : null
        }
      />
      <View style={styles.search}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search name, ID, phone or condition"
          onFilterPress={() => setFilterOpen(true)}
          filterActive={filterActive}
        />
      </View>

      {loading && !data ? (
        <LoadingIndicator />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <FlatList
          data={patients}
          keyExtractor={p => p.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}
          renderItem={({ item }) => (
            <PatientCard patient={item} onPress={() => navigation.navigate(ROUTES.PATIENT_DETAIL, { id: item.id })} />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={Users}
              title={query || filterActive ? 'No matching patients' : 'No patients yet'}
              message={query || filterActive ? 'Try a different search or clear the filters.' : undefined}
              actionLabel={query || filterActive ? 'Clear search' : undefined}
              onAction={() => {
                setQuery('');
                setFilters(DEFAULT_FILTERS);
              }}
            />
          }
        />
      )}

      <FilterModal
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        values={filters}
        defaults={DEFAULT_FILTERS}
        onApply={setFilters}
        sections={[
          {
            key: 'gender',
            title: 'Gender',
            options: [
              { label: 'All', value: 'all' },
              { label: 'Male', value: 'Male' },
              { label: 'Female', value: 'Female' },
              { label: 'Other', value: 'Other' },
            ],
          },
          {
            key: 'sort',
            title: 'Sort by',
            options: [
              { label: 'Recently registered', value: 'recent' },
              { label: 'Name (A–Z)', value: 'name' },
            ],
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  search: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  list: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    flexGrow: 1,
  },
});
