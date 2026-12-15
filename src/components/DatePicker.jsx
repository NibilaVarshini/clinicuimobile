import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { CalendarDays } from 'lucide-react-native';
import CustomDropdown from './CustomDropdown';
import { colors, radius, shadows, spacing, typography } from '../theme';
import { MONTHS, formatDate, parseISODate, toISODate, todayISO } from '../utils/date';

const pad = n => String(n).padStart(2, '0');
const yearOf = iso => Number(iso.slice(0, 4));
const monthOf = iso => Number(iso.slice(5, 7)) - 1;

export const calendarTheme = {
  todayTextColor: colors.primary,
  selectedDayBackgroundColor: colors.primary,
  selectedDayTextColor: colors.white,
  arrowColor: colors.primary,
  dotColor: colors.primary,
  textDayFontWeight: '500',
  textMonthFontWeight: '700',
  textDayHeaderFontWeight: '600',
  monthTextColor: colors.text,
  textSectionTitleColor: colors.textMuted,
  dayTextColor: colors.text,
  textDisabledColor: '#C5CED8',
};

/** Marks every day of `monthISO`'s month whose weekday (0 = Sun) is in `weekdays` as disabled. */
function disabledDayMarks(monthISO, weekdays) {
  if (!weekdays || !weekdays.length) return {};
  const first = parseISODate(monthISO);
  const year = first.getFullYear();
  const month = first.getMonth();
  const days = new Date(year, month + 1, 0).getDate();
  const marks = {};
  for (let d = 1; d <= days; d += 1) {
    const date = new Date(year, month, d);
    if (weekdays.includes(date.getDay())) {
      marks[toISODate(date)] = { disabled: true, disableTouchEvent: true };
    }
  }
  return marks;
}

/**
 * value / onChange use 'YYYY-MM-DD'.
 * disabledWeekdays: weekday indexes (0 = Sun … 6 = Sat) that cannot be picked.
 * monthYearSelect: show Month / Year dropdowns above the calendar to jump far
 * (e.g. a date of birth). minYear sets the oldest year offered.
 */
export default function DatePicker({
  label,
  value,
  onChange,
  minDate,
  maxDate,
  placeholder = 'Select date',
  error,
  style,
  disabledWeekdays,
  monthYearSelect = false,
  minYear,
}) {
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(value || todayISO());

  const maxYear = maxDate ? yearOf(maxDate) : new Date().getFullYear() + 10;
  const firstYear = minYear ?? (minDate ? yearOf(minDate) : maxYear - 120);
  const shownYear = yearOf(visibleMonth);

  const yearOptions = useMemo(() => {
    const years = [];
    for (let y = maxYear; y >= firstYear; y -= 1) years.push({ label: String(y), value: y });
    return years;
  }, [maxYear, firstYear]);

  // Months outside minDate / maxDate are not offered in the boundary years.
  const monthOptions = MONTHS.map((m, i) => ({ label: m, value: i })).filter(
    o =>
      !(maxDate && shownYear === yearOf(maxDate) && o.value > monthOf(maxDate)) &&
      !(minDate && shownYear === yearOf(minDate) && o.value < monthOf(minDate)),
  );

  /** Shows the given month, clamped to the minDate / maxDate months. */
  const jumpTo = (year, month) => {
    let key = `${year}-${pad(month + 1)}`;
    if (maxDate && key > maxDate.slice(0, 7)) key = maxDate.slice(0, 7);
    if (minDate && key < minDate.slice(0, 7)) key = minDate.slice(0, 7);
    setVisibleMonth(`${key}-01`);
  };

  const openPicker = () => {
    setVisibleMonth(value || todayISO());
    setOpen(true);
  };

  const markedDates = useMemo(
    () => ({
      ...disabledDayMarks(visibleMonth, disabledWeekdays),
      ...(value ? { [value]: { selected: true } } : {}),
    }),
    [visibleMonth, disabledWeekdays, value],
  );

  return (
    <View style={[styles.wrap, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable onPress={openPicker} style={[styles.field, !!error && styles.errorBorder]}>
        <CalendarDays size={18} color={colors.primary} />
        <Text style={[styles.value, !value && styles.placeholder]}>
          {value ? formatDate(value) : placeholder}
        </Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.dialog} onPress={() => {}}>
            {monthYearSelect ? (
              <View style={styles.jumpRow}>
                <CustomDropdown
                  value={monthOf(visibleMonth)}
                  options={monthOptions}
                  onChange={m => jumpTo(shownYear, m)}
                  placeholder="Month"
                  style={styles.jump}
                />
                <CustomDropdown
                  value={shownYear}
                  options={yearOptions}
                  onChange={y => jumpTo(y, monthOf(visibleMonth))}
                  placeholder="Year"
                  style={styles.jump}
                />
              </View>
            ) : null}
            <Calendar
              // Changing initialDate moves the calendar; arrows/swipes report back via onMonthChange.
              initialDate={visibleMonth}
              minDate={minDate}
              maxDate={maxDate}
              disabledDaysIndexes={disabledWeekdays}
              onMonthChange={m => setVisibleMonth(m.dateString)}
              onDayPress={day => {
                onChange(day.dateString);
                setOpen(false);
              }}
              markedDates={markedDates}
              theme={calendarTheme}
              enableSwipeMonths
            />
            <Pressable onPress={() => setOpen(false)} style={styles.close}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },
  errorBorder: {
    borderColor: colors.danger,
  },
  value: {
    flex: 1,
    marginLeft: spacing.sm,
    fontSize: 15,
    color: colors.text,
  },
  placeholder: {
    color: colors.textMuted,
  },
  error: {
    color: colors.danger,
    fontSize: 12,
    marginTop: spacing.xs,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  dialog: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.md,
    ...shadows.lg,
  },
  jumpRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
    paddingTop: spacing.xs,
  },
  jump: {
    flex: 1,
    marginBottom: spacing.sm,
  },
  close: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  closeText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 15,
  },
});
