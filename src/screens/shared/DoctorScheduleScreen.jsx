import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Copy, Plus, Save, X } from 'lucide-react-native';
import {
  AppHeader,
  Screen,
  Card,
  CustomDropdown,
  PrimaryButton,
  ErrorState,
  LoadingIndicator,
} from '../../components';
import useAuth from '../../hooks/useAuth';
import useAsync from '../../hooks/useAsync';
import useToast from '../../hooks/useToast';
import doctorService from '../../services/doctorService';
import { canEditSchedule } from '../../constants/permissions';
import {
  DAY_LONG,
  WEEK_ORDER,
  nextShift,
  summarizeDay,
  timeOptions,
  validateDay,
} from '../../utils/schedule';
import { colors, radius, spacing, typography } from '../../theme';

const TIME_OPTIONS = timeOptions(15);

/** Admin edits a doctor's weekly working hours: one or more shifts per day. */
export default function DoctorScheduleScreen({ navigation, route }) {
  const id = route?.params?.id;
  const name = route?.params?.name;
  const { user, can } = useAuth();
  const toast = useToast();
  const allowed = canEditSchedule(user, can, id);
  const isOwn = user?.doctorId != null && String(user.doctorId) === String(id);
  const [week, setWeek] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const { data, loading, error, reload } = useAsync(
    () => (allowed ? doctorService.getSchedule(id) : Promise.resolve(null)),
    [id],
    { refetchOnFocus: false },
  );

  useEffect(() => {
    if (data) setWeek(data);
  }, [data]);

  const dayErrors = useMemo(() => (week ? week.map(validateDay) : []), [week]);

  if (!allowed) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Weekly schedule" back />
        <ErrorState message="You can only change your own schedule." />
      </View>
    );
  }
  if (!week) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Weekly schedule" back />
        {loading || !error ? <LoadingIndicator /> : <ErrorState message={error} onRetry={reload} />}
      </View>
    );
  }

  const updateDay = (dayIndex, change) => {
    setFormError('');
    setWeek(prev => prev.map((d, i) => (i === dayIndex ? { ...d, ...change(d) } : d)));
  };

  const toggleDay = (dayIndex, on) =>
    updateDay(dayIndex, d => ({ shifts: on ? (d.shifts.length ? d.shifts : [nextShift(d)]) : [] }));

  const setShift = (dayIndex, shiftIndex, key, value) =>
    updateDay(dayIndex, d => ({ shifts: d.shifts.map((s, i) => (i === shiftIndex ? { ...s, [key]: value } : s)) }));

  const addShift = dayIndex => updateDay(dayIndex, d => ({ shifts: [...d.shifts, nextShift(d)] }));

  const removeShift = (dayIndex, shiftIndex) =>
    updateDay(dayIndex, d => ({ shifts: d.shifts.filter((_, i) => i !== shiftIndex) }));

  const copyToAll = dayIndex => {
    const source = week[dayIndex];
    Alert.alert(
      'Copy to all days?',
      `Every other day will get ${DAY_LONG[dayIndex]}'s hours${
        source.shifts.length ? ` (${summarizeDay(source)})` : ' (day off)'
      }.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Copy',
          onPress: () => {
            setFormError('');
            setWeek(prev => prev.map(d => ({ ...d, shifts: source.shifts.map(s => ({ ...s })) })));
          },
        },
      ],
    );
  };

  const onSave = async () => {
    if (dayErrors.some(Boolean)) {
      setFormError('Fix the highlighted days before saving.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      await doctorService.saveSchedule(id, week);
      toast.success('Schedule updated');
      navigation.goBack();
    } catch (e) {
      setFormError(e.message || 'Could not save the schedule');
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.flex}>
      <AppHeader title="Weekly schedule" subtitle={isOwn ? 'Your working hours' : name} back />
      <Screen contentStyle={styles.content}>
        {WEEK_ORDER.map(dayIndex => {
          const day = week[dayIndex];
          const on = day.shifts.length > 0;
          const dayError = dayErrors[dayIndex];
          return (
            <Card key={dayIndex} style={[styles.dayCard, !!dayError && styles.dayCardError]}>
              <View style={styles.dayHeader}>
                <View style={styles.dayTitle}>
                  <Text style={styles.dayName}>{DAY_LONG[dayIndex]}</Text>
                  <Text style={styles.daySummary} numberOfLines={2}>
                    {on ? summarizeDay(day) : 'Day off'}
                  </Text>
                </View>
                <Switch
                  value={on}
                  onValueChange={v => toggleDay(dayIndex, v)}
                  trackColor={{ true: colors.primaryLight, false: colors.border }}
                  thumbColor={on ? colors.primary : colors.surfaceAlt}
                  accessibilityLabel={`${DAY_LONG[dayIndex]} working`}
                  testID={`schedule-toggle-${dayIndex}`}
                />
              </View>

              {day.shifts.map((shift, shiftIndex) => (
                <View key={shiftIndex} style={styles.shiftRow}>
                  <CustomDropdown
                    label={shiftIndex === 0 ? 'Start' : undefined}
                    value={shift.start}
                    options={TIME_OPTIONS}
                    onChange={v => setShift(dayIndex, shiftIndex, 'start', v)}
                    style={styles.time}
                  />
                  <CustomDropdown
                    label={shiftIndex === 0 ? 'End' : undefined}
                    value={shift.end}
                    options={TIME_OPTIONS}
                    onChange={v => setShift(dayIndex, shiftIndex, 'end', v)}
                    style={styles.time}
                  />
                  <Pressable
                    onPress={() => removeShift(dayIndex, shiftIndex)}
                    hitSlop={8}
                    style={[styles.remove, shiftIndex === 0 && styles.removeFirst]}
                    accessibilityLabel="Remove shift">
                    <X size={18} color={colors.textMuted} />
                  </Pressable>
                </View>
              ))}

              {dayError ? <Text style={styles.dayErrorText}>{dayError}</Text> : null}

              {on ? (
                <View style={styles.actions}>
                  <Pressable onPress={() => addShift(dayIndex)} hitSlop={6} style={styles.action}>
                    <Plus size={16} color={colors.primary} />
                    <Text style={styles.actionText}>Add shift</Text>
                  </Pressable>
                  <Pressable onPress={() => copyToAll(dayIndex)} hitSlop={6} style={styles.action}>
                    <Copy size={15} color={colors.primary} />
                    <Text style={styles.actionText}>Copy to all days</Text>
                  </Pressable>
                </View>
              ) : null}
            </Card>
          );
        })}

        {formError ? <Text style={styles.formError}>{formError}</Text> : null}

        <PrimaryButton
          title="Save schedule"
          icon={Save}
          onPress={onSave}
          loading={submitting}
          style={styles.submit}
          testID="schedule-save"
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
    paddingTop: spacing.sm,
  },
  dayCard: {
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  dayCardError: {
    borderColor: colors.danger,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayTitle: {
    flex: 1,
    marginRight: spacing.md,
  },
  dayName: {
    ...typography.title,
  },
  daySummary: {
    ...typography.small,
    marginTop: 2,
  },
  shiftRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: spacing.md,
    marginHorizontal: -spacing.xs,
  },
  time: {
    flex: 1,
    marginHorizontal: spacing.xs,
    marginBottom: 0,
  },
  remove: {
    width: 36,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeFirst: {
    // Line up with the dropdowns, which sit under their labels on the first row.
    marginTop: 26,
  },
  dayErrorText: {
    color: colors.danger,
    fontSize: 13,
    marginTop: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionText: {
    color: colors.primary,
    fontWeight: '600',
  },
  formError: {
    color: colors.danger,
    backgroundColor: colors.dangerLight,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.lg,
    fontSize: 14,
    overflow: 'hidden',
  },
  submit: {
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
});
