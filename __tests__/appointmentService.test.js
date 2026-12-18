/* eslint-env jest */
import apiClient from '../src/services/apiClient';
import appointmentService, { fromApi, toBookPayload, slotsFromApi } from '../src/services/appointmentService';
import { hasPermission, PERMISSIONS } from '../src/constants/permissions';
import { ROLES } from '../src/constants/roles';

jest.mock('../src/services/apiClient', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn() },
}));

const envelope = data => ({ data: { success: true, message: 'ok', data } });

const row = {
  appointment_id: 42,
  appointment_date: '2026-12-20',
  start_time: '10:30',
  end_time: '11:00',
  appointment_reason: 'Knee pain',
  appointment_type: null,
  status: 'Booked',
  patient: { patient_id: 7, patient_code: 'PAT-0007', full_name: 'Asha Rao', phone: '+919876543210' },
  doctor: { doctor_id: 3, full_name: 'Dr Meera Iyer', specialization: 'Sports physio', consultation_fee: 600 },
  booked_by: 21,
  cancellation_reason: null,
  cancelled_at: null,
  created_at: '2026-12-15T09:12:00.000Z',
  updated_at: '2026-12-15T09:12:00.000Z',
};

afterEach(() => jest.clearAllMocks());

test('maps a backend appointment to the app shape', () => {
  const a = fromApi(row);
  expect(a).toMatchObject({
    id: '42',
    patientId: '7',
    doctorId: '3',
    date: '2026-12-20',
    time: '10:30',
    endTime: '11:00',
    reason: 'Knee pain',
    status: 'pending',
    rawStatus: 'Booked',
    fee: 600,
    createdAt: '2026-12-15',
  });
  expect(a.patient).toMatchObject({ id: 7, name: 'Asha Rao', patientCode: 'PAT-0007' });
  expect(a.doctor).toMatchObject({ id: 3, name: 'Dr Meera Iyer', consultationFee: 600 });
});

test.each([
  ['Booked', 'pending'],
  ['Confirmed', 'confirmed'],
  ['Checked In', 'waiting'],
  ['In Consultation', 'in_consultation'],
  ['Completed', 'completed'],
  ['Cancelled', 'cancelled'],
  ['No Show', 'no_show'],
])('maps status %s to %s', (api, app) => {
  expect(fromApi({ ...row, status: api }).status).toBe(app);
});

test('a patient booking sends no patient_id and no fee', () => {
  expect(toBookPayload({ doctorId: '3', date: '2026-12-20', time: '10:30', reason: '  Knee pain ', fee: 600 })).toEqual({
    doctor_id: 3,
    appointment_date: '2026-12-20',
    start_time: '10:30',
    appointment_reason: 'Knee pain',
  });
});

test('a staff booking sends patient_id and skips an empty reason', () => {
  expect(toBookPayload({ patientId: '7', doctorId: 3, date: '2026-12-20', time: '10:30', reason: ' ' })).toEqual({
    doctor_id: 3,
    appointment_date: '2026-12-20',
    start_time: '10:30',
    patient_id: 7,
  });
});

test('maps available slots', () => {
  expect(
    slotsFromApi({
      is_holiday: false,
      slots: [
        { start_time: '09:00', end_time: '09:30', available: true },
        { start_time: '09:30', end_time: '10:00', available: false },
      ],
    }),
  ).toEqual([
    { time: '09:00', endTime: '09:30', available: true },
    { time: '09:30', endTime: '10:00', available: false },
  ]);
  expect(slotsFromApi({ is_holiday: true, slots: [] })).toEqual([]);
});

test('listMine reads the token-scoped endpoint and follows pages', async () => {
  apiClient.get
    .mockResolvedValueOnce(envelope({ appointments: [row], pagination: { page: 1, totalPages: 2 } }))
    .mockResolvedValueOnce(
      envelope({ appointments: [{ ...row, appointment_id: 43, appointment_date: '2026-12-18' }], pagination: { page: 2, totalPages: 2 } }),
    );

  const list = await appointmentService.listMine({ period: 'upcoming' });

  expect(apiClient.get).toHaveBeenCalledTimes(2);
  expect(apiClient.get).toHaveBeenNthCalledWith(1, '/appointments/my-appointments', {
    params: { period: 'upcoming', page: 1, limit: 100 },
  });
  expect(list.map(a => a.id)).toEqual(['43', '42']); // sorted by date
});

test('book posts to /appointments and returns the mapped appointment', async () => {
  apiClient.post.mockResolvedValueOnce(envelope(row));
  const a = await appointmentService.book({ doctorId: 3, date: '2026-12-20', time: '10:30' });
  expect(apiClient.post).toHaveBeenCalledWith('/appointments', {
    doctor_id: 3,
    appointment_date: '2026-12-20',
    start_time: '10:30',
  });
  expect(a.id).toBe('42');
});

test('workingWeekdays returns the days with working hours', async () => {
  apiClient.get.mockResolvedValueOnce(
    envelope({
      availability: [
        { day_of_week: 1, start_time: '09:00', end_time: '17:00', is_available: true },
        { day_of_week: 1, start_time: '13:00', end_time: '14:00', is_available: false },
        { day_of_week: 3, start_time: '09:00', end_time: '13:00', is_available: true },
      ],
    }),
  );
  expect(await appointmentService.workingWeekdays(3)).toEqual([1, 3]);
  expect(apiClient.get).toHaveBeenCalledWith('/doctors/3/availability');
});

test('patients may book appointments', () => {
  expect(hasPermission(ROLES.PATIENT, PERMISSIONS.APPOINTMENT_CREATE)).toBe(true);
  expect(hasPermission(ROLES.DOCTOR, PERMISSIONS.APPOINTMENT_CREATE)).toBe(false);
});

test('checkIn confirms a Booked appointment first, then checks it in', async () => {
  apiClient.patch
    .mockResolvedValueOnce(envelope({ ...row, status: 'Confirmed' }))
    .mockResolvedValueOnce(envelope({ ...row, status: 'Checked In' }));
  const result = await appointmentService.checkIn('42', 'pending');
  expect(apiClient.patch.mock.calls).toEqual([
    ['/appointments/42/status', { status: 'Confirmed' }],
    ['/appointments/42/status', { status: 'Checked In' }],
  ]);
  expect(result.status).toBe('waiting');
});

test('checkIn on a Confirmed appointment sends only Checked In', async () => {
  apiClient.patch.mockResolvedValueOnce(envelope({ ...row, status: 'Checked In' }));
  await appointmentService.checkIn('42', 'confirmed');
  expect(apiClient.patch.mock.calls).toEqual([['/appointments/42/status', { status: 'Checked In' }]]);
});

test('setStatus maps app statuses to the API values', async () => {
  apiClient.patch.mockResolvedValueOnce(envelope({ ...row, status: 'No Show' }));
  const result = await appointmentService.setStatus('42', 'no_show', ' Did not arrive ');
  expect(apiClient.patch).toHaveBeenCalledWith('/appointments/42/status', { status: 'No Show', remarks: 'Did not arrive' });
  expect(result.status).toBe('no_show');
  await expect(appointmentService.setStatus('42', 'bogus')).rejects.toThrow('Unknown appointment status');
});

test('the detail vitals map to app keys; none gives null', () => {
  const a = fromApi({
    ...row,
    vitals: { blood_pressure: '120/80', pulse_rate: '72', temperature: 36.8, weight: null, height: 168, pain_level: 4, recorded_at: '2026-12-18T09:12:00', recorded_by_name: 'Priya N' },
  });
  expect(a.vitals).toEqual({
    bloodPressure: '120/80', pulseRate: 72, temperature: 36.8, weight: null, height: 168, painLevel: 4,
    recordedAt: '2026-12-18T09:12:00', recordedBy: 'Priya N',
  });
  expect(fromApi(row).vitals).toBeNull();
});

test('saveVitals sends only the filled vitals with API keys', async () => {
  apiClient.put.mockResolvedValueOnce(envelope({ blood_pressure: '118/76', pulse_rate: 70, recorded_by_name: 'Priya N' }));
  const saved = await appointmentService.saveVitals('42', { bloodPressure: ' 118/76 ', pulseRate: '70', temperature: '', painLevel: '' });
  expect(apiClient.put).toHaveBeenCalledWith('/appointments/42/vitals', { blood_pressure: '118/76', pulse_rate: 70 });
  expect(saved).toMatchObject({ bloodPressure: '118/76', pulseRate: 70, recordedBy: 'Priya N' });
  await expect(appointmentService.saveVitals('42', { pulseRate: ' ' })).rejects.toThrow('Enter at least one vital');
});

test('nurses record vitals and read appointments, but do not book or consult', () => {
  expect(hasPermission(ROLES.NURSE, PERMISSIONS.VITALS_EDIT)).toBe(true);
  expect(hasPermission(ROLES.NURSE, PERMISSIONS.APPOINTMENT_VIEW_ALL)).toBe(true);
  expect(hasPermission(ROLES.NURSE, PERMISSIONS.APPOINTMENT_CREATE)).toBe(false);
  expect(hasPermission(ROLES.NURSE, PERMISSIONS.CONSULTATION_EDIT)).toBe(false);
  expect(hasPermission(ROLES.DOCTOR, PERMISSIONS.VITALS_EDIT)).toBe(false);
});
