import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { CalendarPlus, IndianRupee } from 'lucide-react-native';
import {
  AppHeader,
  Screen,
  CustomTextInput,
  CustomDropdown,
  Card,
  InfoRow,
  DatePicker,
  TimeSlotSelector,
  PrimaryButton,
  SectionHeader,
  LoadingIndicator,
  ErrorState,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import patientService from '../../services/patientService';
import doctorService from '../../services/doctorService';
import appointmentService from '../../services/appointmentService';
import { PERMISSIONS } from '../../constants/permissions';
import { ROLES } from '../../constants/roles';
import { ROUTES } from '../../navigation/routes';
import { appointmentSchema, patientAppointmentSchema } from '../../utils/validation';
import { formatTime, parseISODate, todayISO } from '../../utils/date';
import { colors, radius, spacing, typography } from '../../theme';

const ALL_WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

/**
 * Book an appointment with any active doctor.
 * Admin / receptionist choose the patient (route.params.patientId pre-selects one);
 * a patient always books for themselves, so the patient field is hidden.
 * route.params.doctorId pre-selects the doctor.
 */
export default function AddAppointmentScreen({ navigation, route }) {
  const { user, can } = useAuth();
  const toast = useToast();
  const allowed = can(PERMISSIONS.APPOINTMENT_CREATE);
  const isPatient = user.role === ROLES.PATIENT;
  // Weekdays (0 = Sun) the chosen doctor works; null until loaded.
  const [workingDays, setWorkingDays] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsVersion, setSlotsVersion] = useState(0);

  const { data, loading, error, reload } = useAsync(
    async () => {
      // Patients cannot list other patients (and do not need to).
      const [patients, doctors] = await Promise.all([
        isPatient ? Promise.resolve([]) : patientService.list(),
        doctorService.list(),
      ]);
      return {
        patients: [...patients].sort((a, b) => a.name.localeCompare(b.name)),
        doctors: doctors.filter(d => d.status === 'active'),
      };
    },
    [user.id],
    { refetchOnFocus: false },
  );

  const { control, handleSubmit, setValue, getValues, watch, formState: { errors } } = useForm({
    resolver: yupResolver(isPatient ? patientAppointmentSchema : appointmentSchema),
    defaultValues: {
      patientId: isPatient ? undefined : route.params?.patientId || '',
      doctorId: route.params?.doctorId || '',
      date: '',
      time: '',
      reason: '',
    },
  });

  const doctorId = watch('doctorId');
  const date = watch('date');
  const doctor = useMemo(
    () => (data && doctorId ? data.doctors.find(d => String(d.id) === String(doctorId)) : undefined),
    [data, doctorId],
  );
  const disabledWeekdays = useMemo(
    () => (workingDays ? ALL_WEEKDAYS.filter(d => !workingDays.includes(d)) : []),
    [workingDays],
  );

  // The doctor's working weekdays, so the calendar only offers days they work.
  useEffect(() => {
    setWorkingDays(null);
    if (!doctorId) return undefined;
    let active = true;
    appointmentService
      .workingWeekdays(doctorId)
      .then(days => {
        if (!active) return;
        setWorkingDays(days);
        const currentDate = getValues('date');
        if (currentDate && !days.includes(parseISODate(currentDate).getDay())) {
          setValue('date', '');
          setValue('time', '');
        }
      })
      .catch(() => active && setWorkingDays(null)); // fall back to the slot check
    return () => {
      active = false;
    };
  }, [doctorId, getValues, setValue]);

  // Free slots for the chosen doctor and date.
  useEffect(() => {
    if (!doctor || !date) {
      setSlots([]);
      return undefined;
    }
    let active = true;
    setSlotsLoading(true);
    appointmentService
      .availableSlots(doctor, date)
      .then(result => {
        if (!active) return;
        // Past times today are not bookable.
        const now = new Date();
        const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        setSlots(date === todayISO() ? result.map(s => ({ ...s, available: s.available && s.time > nowHHMM })) : result);
      })
      .catch(e => active && setFormError(e.message || 'Could not load time slots'))
      .finally(() => active && setSlotsLoading(false));
    return () => {
      active = false;
    };
  }, [doctor, date, slotsVersion]);

  if (!allowed) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Book appointment" back />
        <ErrorState message="You do not have access to book appointments." />
      </View>
    );
  }

  if (loading && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Book appointment" back />
        <LoadingIndicator />
      </View>
    );
  }
  if (error && !data) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Book appointment" back />
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  const changeDoctor = id => {
    setValue('doctorId', id, { shouldValidate: true });
    setValue('time', '');
    setFormError('');
  };

  const onSubmit = async v => {
    setFormError('');
    setSubmitting(true);
    try {
      // Someone else may have taken the slot while this form was open.
      const fresh = await appointmentService.availableSlots(doctor, v.date);
      if (!fresh.some(s => s.time === v.time && s.available)) {
        setFormError(`${formatTime(v.time)} was just booked. Please pick another slot.`);
        setValue('time', '');
        setSlotsVersion(n => n + 1);
        setSubmitting(false);
        return;
      }
      const appointment = await appointmentService.book({
        patientId: isPatient ? undefined : v.patientId,
        doctorId: v.doctorId,
        date: v.date,
        time: v.time,
        reason: v.reason,
      });
      const patient = isPatient ? null : data.patients.find(p => String(p.id) === String(v.patientId));
      toast.success(
        patient
          ? `Booked ${patient.name} · ${formatTime(v.time)}`
          : `Appointment booked · ${formatTime(v.time)}`,
      );
      navigation.replace(ROUTES.APPOINTMENT_DETAIL, { id: appointment.id });
    } catch (e) {
      setFormError(e.message || 'Could not book the appointment');
      setSubmitting(false);
    }
  };

  const patientOptions = data.patients.map(p => ({
    label: p.name,
    value: p.id,
    description: `${p.patientCode} · ${p.phone}`,
  }));
  const doctorOptions = data.doctors.map(d => ({
    label: d.name,
    value: d.id,
    description: d.consultationFee ? `${d.specialization} · ₹${d.consultationFee}` : d.specialization,
  }));

  return (
    <View style={styles.flex}>
      <AppHeader title="Book appointment" subtitle="Schedule a visit" back />
      <Screen keyboard contentStyle={styles.content}>
        <SectionHeader title={isPatient ? 'Doctor' : 'Who'} />
        {isPatient ? null : (
          <Controller
            control={control}
            name="patientId"
            render={({ field: { onChange, value } }) => (
              <CustomDropdown
                label="Patient"
                value={value}
                options={patientOptions}
                onChange={onChange}
                placeholder="Select patient"
                error={errors.patientId?.message}
              />
            )}
          />
        )}

        <Controller
          control={control}
          name="doctorId"
          render={({ field: { value } }) => (
            <CustomDropdown
              label="Doctor"
              value={value}
              options={doctorOptions}
              onChange={changeDoctor}
              placeholder="Select doctor"
              error={errors.doctorId?.message}
            />
          )}
        />

        <SectionHeader title="When" />
        <Controller
          control={control}
          name="date"
          render={({ field: { onChange, value } }) => (
            <DatePicker
              label="Date"
              value={value}
              onChange={d => {
                onChange(d);
                setValue('time', '');
                setFormError('');
              }}
              minDate={todayISO()}
              disabledWeekdays={disabledWeekdays}
              placeholder={doctor ? 'Select date' : 'Select a doctor first'}
              error={errors.date?.message}
            />
          )}
        />

        <Text style={styles.label}>Time</Text>
        <Controller
          control={control}
          name="time"
          render={({ field: { onChange, value } }) =>
            doctor && date ? (
              <TimeSlotSelector
                slots={slots}
                value={value}
                onChange={onChange}
                loading={slotsLoading}
                emptyText={`${doctor.name} is not available on this day.`}
              />
            ) : (
              <Text style={styles.hint}>Choose a doctor and date to see free slots.</Text>
            )
          }
        />
        {errors.time ? <Text style={styles.fieldError}>{errors.time.message}</Text> : null}

        <SectionHeader title="Details" />
        <Controller
          control={control}
          name="reason"
          render={({ field: { onChange, onBlur, value } }) => (
            <CustomTextInput
              label="Reason for visit (optional)"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. Knee pain follow-up"
              multiline
              error={errors.reason?.message}
              testID="add-appointment-reason"
            />
          )}
        />
        {doctor ? (
          <Card>
            <InfoRow
              icon={IndianRupee}
              label="Consultation fee"
              value={doctor.consultationFee ? `₹${doctor.consultationFee}` : '—'}
              last
            />
          </Card>
        ) : null}

        {formError ? <Text style={styles.formError}>{formError}</Text> : null}

        <PrimaryButton
          title="Book appointment"
          icon={CalendarPlus}
          onPress={handleSubmit(onSubmit)}
          loading={submitting}
          style={styles.submit}
          testID="add-appointment-submit"
        />
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingTop: 0,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  hint: {
    ...typography.caption,
    paddingVertical: spacing.md,
  },
  fieldError: {
    color: colors.danger,
    fontSize: 12,
    marginTop: spacing.xs,
  },
  formError: {
    color: colors.danger,
    backgroundColor: colors.dangerLight,
    padding: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
    fontSize: 14,
    overflow: 'hidden',
  },
  submit: {
    marginTop: spacing.sm,
  },
});
