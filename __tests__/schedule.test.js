/* eslint-env jest */
import {
  scheduleFromApi,
  scheduleToApi,
  validateDay,
  timeOptions,
  nextShift,
  summarizeDay,
} from '../src/utils/schedule';

const rows = [
  { day_of_week: 1, start_time: '16:00:00', end_time: '20:00:00', is_available: true },
  { day_of_week: 1, start_time: '09:00:00', end_time: '13:00:00', is_available: true },
  { day_of_week: 1, start_time: '11:00', end_time: '11:30', is_available: false },
  { day_of_week: 3, start_time: '10:00', end_time: '14:00', is_available: true },
];

test('reads the API rows into a week, trimming seconds and sorting shifts', () => {
  const week = scheduleFromApi(rows);
  expect(week).toHaveLength(7);
  expect(week[1].shifts).toEqual([
    { start: '09:00', end: '13:00' },
    { start: '16:00', end: '20:00' },
  ]);
  expect(week[1].breaks).toEqual([{ start: '11:00', end: '11:30' }]);
  expect(week[0].shifts).toEqual([]);
});

test('writes the week back with HH:MM times and keeps breaks', () => {
  expect(scheduleToApi(scheduleFromApi(rows))).toEqual([
    { day_of_week: 1, start_time: '09:00', end_time: '13:00', is_available: true },
    { day_of_week: 1, start_time: '16:00', end_time: '20:00', is_available: true },
    { day_of_week: 1, start_time: '11:00', end_time: '11:30', is_available: false },
    { day_of_week: 3, start_time: '10:00', end_time: '14:00', is_available: true },
  ]);
});

test('validateDay matches the server rules', () => {
  expect(validateDay({ shifts: [{ start: '09:00', end: '09:00' }] })).toMatch(/end must be after start/);
  expect(
    validateDay({ shifts: [{ start: '09:00', end: '13:00' }, { start: '12:00', end: '15:00' }] }),
  ).toMatch(/overlaps/);
  expect(
    validateDay({ shifts: [{ start: '12:00', end: '15:00' }, { start: '09:00', end: '12:00' }] }),
  ).toBeNull();
  expect(validateDay({ shifts: [] })).toBeNull();
});

test('time options run from 00:00 to 23:45 in 15-minute steps', () => {
  const options = timeOptions(15);
  expect(options).toHaveLength(96);
  expect(options[0].value).toBe('00:00');
  expect(options[95].value).toBe('23:45');
  expect(options[37]).toEqual({ value: '09:15', label: '9:15 AM' });
});

test('nextShift suggests a sensible window', () => {
  expect(nextShift({ shifts: [] })).toEqual({ start: '09:00', end: '17:00' });
  expect(nextShift({ shifts: [{ start: '09:00', end: '13:00' }] })).toEqual({ start: '14:00', end: '17:00' });
});

test('summarizeDay lists shifts in order', () => {
  expect(summarizeDay(scheduleFromApi(rows)[1])).toBe('9:00 AM – 1:00 PM, 4:00 PM – 8:00 PM');
});

describe('canEditSchedule', () => {
  const { canEditSchedule, hasPermission } = require('../src/constants/permissions');
  const canFor = role => p => hasPermission(role, p);

  test('admin may edit any doctor', () => {
    expect(canEditSchedule({ role: 'admin' }, canFor('admin'), 7)).toBe(true);
  });

  test('a doctor may edit only their own schedule', () => {
    const doctor = { role: 'doctor', doctorId: 7 };
    expect(canEditSchedule(doctor, canFor('doctor'), '7')).toBe(true);
    expect(canEditSchedule(doctor, canFor('doctor'), 8)).toBe(false);
    expect(canEditSchedule({ role: 'doctor' }, canFor('doctor'), 7)).toBe(false);
  });

  test('receptionist and patient may not edit schedules', () => {
    expect(canEditSchedule({ role: 'receptionist' }, canFor('receptionist'), 7)).toBe(false);
    expect(canEditSchedule({ role: 'patient', doctorId: 7 }, canFor('patient'), 7)).toBe(false);
  });
});
