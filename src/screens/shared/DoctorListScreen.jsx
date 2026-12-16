import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { Stethoscope, UserPlus } from 'lucide-react-native';
import {
  AppHeader,
  HeaderIconButton,
  SearchBar,
  ChipFilter,
  DoctorCard,
  LoadingIndicator,
  ErrorState,
  EmptyState,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import doctorService from '../../services/doctorService';
import { PERMISSIONS } from '../../constants/permissions';
import { ROLES } from '../../constants/roles';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing } from '../../theme';
import { adminModuleBackProps } from '../admin/adminModuleHeader';

const FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Available', value: 'available' },
  { label: 'Busy', value: 'busy' },
  { label: 'Off duty', value: 'off' },
  { label: 'Inactive', value: 'inactive' },
];

export default function DoctorListScreen({ navigation }) {
  const { can, user } = useAuth();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const { data, loading, error, reload, refresh, refreshing } = useAsync(() => doctorService.list());
  const backProps = user.role === ROLES.ADMIN ? adminModuleBackProps(navigation) : { back: navigation.canGoBack() };

  const doctors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data || []).filter(d => {
      const matches = !q || d.name.toLowerCase().includes(q) || d.specialization.toLowerCase().includes(q);
      if (!matches) return false;
      if (filter === 'all') return true;
      if (filter === 'inactive') return d.status === 'inactive';
      return d.status === 'active' && d.availability === filter;
    });
  }, [data, query, filter]);

  return (
    <View style={styles.flex}>
      <AppHeader
        title="Doctors"
        subtitle={data ? `${data.length} on staff` : undefined}
        large={!backProps.back}
        {...backProps}
        right={
          can(PERMISSIONS.DOCTOR_MANAGE) ? (
            <HeaderIconButton
              icon={UserPlus}
              label="Add doctor"
              color={colors.primary}
              onPress={() => navigation.navigate(ROUTES.ADD_DOCTOR)}
            />
          ) : null
        }
      />
      <View style={styles.controls}>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search name or specialisation" />
        <ChipFilter options={FILTERS} value={filter} onChange={setFilter} style={styles.chips} />
      </View>
      {loading && !data ? (
        <LoadingIndicator />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <FlatList
          data={doctors}
          keyExtractor={d => String(d.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}
          renderItem={({ item }) => (
            <DoctorCard doctor={item} onPress={() => navigation.navigate(ROUTES.DOCTOR_DETAIL, { id: item.id })} />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={Stethoscope}
              title="No doctors found"
              message="Try a different search or filter."
              actionLabel="Clear"
              onAction={() => {
                setQuery('');
                setFilter('all');
              }}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  controls: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
  },
  chips: {
    marginTop: spacing.md,
  },
  list: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
    flexGrow: 1,
  },
});
