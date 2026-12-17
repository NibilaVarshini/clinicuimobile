import React, { useEffect, useMemo, useState } from 'react';
import { SectionList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { CalendarDays, CalendarPlus } from 'lucide-react-native';
import {
  AppHeader,
  HeaderIconButton,
  SearchBar,
  ChipFilter,
  AppointmentCard,
  DoctorAppointmentCard,
  FilterModal,
  LoadingIndicator,
  ErrorState,
  EmptyState,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import appointmentService from '../../services/appointmentService';
import patientService from '../../services/patientService';
import doctorService from '../../services/doctorService';
import { STATUS_FILTERS } from '../../constants/appointmentStatus';
import { ROLES } from '../../constants/roles';
import { PERMISSIONS } from '../../constants/permissions';
import { ROUTES } from '../../navigation/routes';
import { colors, spacing, typography } from '../../theme';
import { formatShortDate, todayISO } from '../../utils/date';
import { adminModuleBackProps } from '../admin/adminModuleHeader';

const DEFAULT_FILTERS = { when: 'upcoming', doctorId: 'all' };

const isStaff = role => role === ROLES.ADMIN || role === ROLES.RECEPTIONIST;
const patientOf = (data, a) => a.patient || data.patientsById[a.patientId];
const doctorOf = (data, a) => a.doctor || data.doctorsById[a.doctorId];

/**
 * Each role only receives the appointments it is allowed to see: patients and
 * doctors get their own list (scoped by the server from the token), staff get all.
 * Every appointment carries its patient and doctor, so lookups are a fallback.
 */
async function loadAppointments(user) {
  const staff = isStaff(user.role);
  const [appointments, patients, doctors] = await Promise.all([
    staff ? appointmentService.listAll() : appointmentService.listMine(),
    staff ? patientService.list().catch(() => []) : Promise.resolve([]),
    staff ? doctorService.list().catch(() => []) : Promise.resolve([]),
  ]);
  return {
    appointments,
    patientsById: Object.fromEntries(patients.map(p => [p.id, p])),
    doctors,
    doctorsById: Object.fromEntries(doctors.map(d => [d.id, d])),
  };
}

export default function AppointmentListScreen({ navigation, route }) {
  const { user, can } = useAuth();
  const isDoctor = user.role === ROLES.DOCTOR;
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [filters, setFilters] = useState(() => (isDoctor ? { when: 'all', doctorId: 'all' } : DEFAULT_FILTERS));

  useEffect(() => {
    const when = route.params?.when;
    if (!when) return;
    setFilters(prev => ({ ...prev, when }));
    setStatus('all');
  }, [route.params?.when]);
  const [filterOpen, setFilterOpen] = useState(false);
  const { data, loading, error, reload, refresh, refreshing } = useAsync(() => loadAppointments(user), [user.id]);

  const showPatient = user.role !== ROLES.PATIENT;
  const showDoctor = user.role !== ROLES.DOCTOR;
  const canFilterDoctor = isStaff(user.role);
  const canBook = can(PERMISSIONS.APPOINTMENT_CREATE);


  const sections = useMemo(() => {
    if (!data) return [];
    const today = todayISO();
    const q = query.trim().toLowerCase();
    let list = data.appointments.filter(a => {
      if (status !== 'all' && a.status !== status) return false;
      if (filters.when === 'today' && a.date !== today) return false;
      if (filters.when === 'upcoming' && a.date < today) return false;
      // Dashboard upcoming count is future dates only, excluding today.
      if (filters.when === 'later' && a.date <= today) return false;
      if (filters.when === 'past' && a.date >= today) return false;
      if (filters.doctorId !== 'all' && String(a.doctorId) !== String(filters.doctorId)) return false;
      if (!q) return true;
      const patient = patientOf(data, a);
      const doctor = doctorOf(data, a);
      return (
        a.reason.toLowerCase().includes(q) ||
        (patient && patient.name.toLowerCase().includes(q)) ||
        (doctor && doctor.name.toLowerCase().includes(q))
      );
    });
    if (filters.when === 'past') list = [...list].reverse();
    const groups = {};
    list.forEach(a => {
      (groups[a.date] = groups[a.date] || []).push(a);
    });
    return Object.keys(groups).map(date => ({
      title: date === today ? `Today · ${formatShortDate(date)}` : formatShortDate(date),
      data: groups[date],
    }));
  }, [data, query, status, filters]);

  const filterDefaults = isDoctor ? { when: 'all', doctorId: 'all' } : DEFAULT_FILTERS;
  const filterActive = filters.when !== filterDefaults.when || filters.doctorId !== filterDefaults.doctorId;

  const openAppointment = item => {
    if (isDoctor) {
      const patientId = patientOf(data, item)?.id || item.patientId;
      if (patientId) {
        const params = { id: String(patientId), appointmentId: item.id };
        const parent = navigation.getParent();
        if (parent) {
          parent.navigate(ROUTES.TAB_PATIENTS, {
            screen: ROUTES.PATIENT_DETAIL,
            params,
            initial: false,
          });
          return;
        }
        navigation.navigate(ROUTES.PATIENT_DETAIL, params);
        return;
      }
    }
    navigation.navigate(ROUTES.APPOINTMENT_DETAIL, { id: item.id });
  };
  const title = user.role === ROLES.PATIENT ? 'My Appointments' : 'Appointments';
  const backProps =
    user.role === ROLES.ADMIN ? adminModuleBackProps(navigation) : { back: navigation.canGoBack() };

  const filterSections = [
    {
      key: 'when',
      title: 'Date',
      options: [
        { label: 'Upcoming', value: isDoctor ? 'later' : 'upcoming' },
        { label: 'Today', value: 'today' },
        { label: 'Past', value: 'past' },
        { label: 'All', value: 'all' },
      ],
    },
  ];
  if (canFilterDoctor && data) {
    filterSections.push({
      key: 'doctorId',
      title: 'Doctor',
      options: [{ label: 'All doctors', value: 'all' }, ...data.doctors.map(d => ({ label: d.name, value: d.id }))],
    });
  }

  return (
    <View style={styles.flex}>
      <AppHeader
        title={title}
        subtitle={backProps.back ? 'Detailed schedule' : undefined}
        large={!backProps.back}
        {...backProps}
        right={
          canBook ? (
            <HeaderIconButton
              icon={CalendarPlus}
              label="Book appointment"
              color={colors.primary}
              onPress={() => navigation.navigate(ROUTES.ADD_APPOINTMENT)}
            />
          ) : null
        }
      />
      <View style={styles.controls}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder={showPatient ? 'Search patient, doctor or reason' : 'Search doctor or reason'}
          onFilterPress={() => setFilterOpen(true)}
          filterActive={filterActive}
        />
        <ChipFilter options={STATUS_FILTERS} value={status} onChange={setStatus} style={styles.chips} />
      </View>

      {loading && !data ? (
        <LoadingIndicator />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={a => a.id}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}
          renderSectionHeader={({ section }) => <Text style={styles.sectionTitle}>{section.title}</Text>}
          renderItem={({ item }) =>
            isDoctor ? (
              <DoctorAppointmentCard
                appointment={item}
                patient={patientOf(data, item)}
                onPress={() => openAppointment(item)}
              />
            ) : (
              <AppointmentCard
                appointment={item}
                patient={showPatient ? patientOf(data, item) : undefined}
                doctor={showDoctor ? doctorOf(data, item) : undefined}
                onPress={() => openAppointment(item)}
              />
            )
          }
          ListEmptyComponent={
            user.role === ROLES.PATIENT && !data.appointments.length ? (
              <EmptyState
                icon={CalendarDays}
                title="No appointments yet"
                message="Book a visit with one of our doctors."
                actionLabel={canBook ? 'Book appointment' : undefined}
                onAction={canBook ? () => navigation.navigate(ROUTES.ADD_APPOINTMENT) : undefined}
              />
            ) : (
              <EmptyState
                icon={CalendarDays}
                title="No appointments found"
                message="Try another status, date range or search."
                actionLabel="Reset filters"
                onAction={() => {
                  setQuery('');
                  setStatus('all');
                  setFilters({ ...filterDefaults, when: 'all' });
                }}
              />
            )
          }
        />
      )}

      <FilterModal
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        values={filters}
        defaults={filterDefaults}
        onApply={setFilters}
        sections={filterSections}
      />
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
    paddingBottom: spacing.xxxl,
    flexGrow: 1,
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
});
