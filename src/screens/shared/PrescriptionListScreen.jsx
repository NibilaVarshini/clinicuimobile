import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { Pill } from 'lucide-react-native';
import {
  AppHeader,
  SearchBar,
  PrescriptionCard,
  LoadingIndicator,
  ErrorState,
  EmptyState,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import prescriptionService from '../../services/prescriptionService';
import doctorService from '../../services/doctorService';
import patientService from '../../services/patientService';
import { ROLES } from '../../constants/roles';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing } from '../../theme';

/** Patients see only their own prescriptions; doctors see the ones they wrote. */
async function loadPrescriptions(user) {
  const [prescriptions, doctors, patients] = await Promise.all([
    user.role === ROLES.PATIENT
      ? prescriptionService.listByPatient(user.patientId)
      : user.role === ROLES.DOCTOR
      ? prescriptionService.listByDoctor(user.doctorId)
      : prescriptionService.list(),
    doctorService.list(),
    user.role === ROLES.PATIENT ? Promise.resolve([]) : patientService.list(),
  ]);
  return {
    prescriptions,
    doctorsById: Object.fromEntries(doctors.map(d => [d.id, d])),
    patientsById: Object.fromEntries(patients.map(p => [p.id, p])),
  };
}

export default function PrescriptionListScreen({ navigation }) {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const { data, loading, error, reload, refresh, refreshing } = useAsync(() => loadPrescriptions(user), [user.id]);
  const isPatient = user.role === ROLES.PATIENT;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.prescriptions || []).filter(
      rx =>
        !q ||
        rx.items.some(i => i.name.toLowerCase().includes(q)) ||
        (data.doctorsById[rx.doctorId]?.name || '').toLowerCase().includes(q) ||
        (data.patientsById[rx.patientId]?.name || '').toLowerCase().includes(q),
    );
  }, [data, query]);

  return (
    <View style={styles.flex}>
      <AppHeader title={isPatient ? 'My Prescriptions' : 'Prescriptions'} large />
      <View style={styles.search}>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search medicine or doctor" />
      </View>
      {loading && !data ? (
        <LoadingIndicator />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={rx => rx.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}
          renderItem={({ item }) => (
            <PrescriptionCard
              prescription={item}
              doctor={data.doctorsById[item.doctorId]}
              patient={isPatient ? undefined : data.patientsById[item.patientId]}
              onPress={() => navigation.navigate(ROUTES.PRESCRIPTION_DETAIL, { id: item.id })}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={Pill}
              title={query ? 'No matching prescriptions' : 'No prescriptions yet'}
              message={query ? undefined : 'Prescriptions from your consultations will appear here.'}
              actionLabel={query ? 'Clear search' : undefined}
              onAction={() => setQuery('')}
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
