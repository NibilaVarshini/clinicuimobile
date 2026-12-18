/* eslint-env jest */
import apiClient from '../src/services/apiClient';
import nurseService, { fromApi, toCreatePayload } from '../src/services/nurseService';
import { vitalsFormError, recordedStamp } from '../src/components/VisitVitals';
import { nurseFormError } from '../src/screens/admin/AdminNursesScreen';

jest.mock('../src/services/apiClient', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), patch: jest.fn() },
}));

const envelope = data => ({ data: { success: true, message: 'ok', data } });
const nurseRow = {
  nurse_id: 3, user_id: 40, full_name: 'Priya N', email: 'priya@clinic.in', phone: '+919800000001',
  is_active: true, shift: 'Morning', joined_on: '2026-12-01', created_at: '2026-12-01T10:00:00Z',
};

beforeEach(() => jest.clearAllMocks());

test('register posts to /admin/nurses and returns the temporary password', async () => {
  apiClient.post.mockResolvedValueOnce(envelope({ nurse: nurseRow, temporary_password: 'Tmp#123', note: 'Share it' }));
  const nurse = await nurseService.register({ name: ' Priya N ', email: 'Priya@Clinic.in', phone: '+919800000001', shift: '', joinedOn: '' });
  expect(apiClient.post).toHaveBeenCalledWith('/admin/nurses', {
    full_name: 'Priya N', email: 'priya@clinic.in', phone: '+919800000001',
  });
  expect(nurse).toMatchObject({ id: '3', name: 'Priya N', active: true, temporaryPassword: 'Tmp#123', temporaryPasswordNote: 'Share it' });
});

test('list reads { nurses } and status sends is_active', async () => {
  apiClient.get.mockResolvedValueOnce(envelope({ nurses: [nurseRow], pagination: {} }));
  expect(await nurseService.list()).toEqual([fromApi(nurseRow)]);
  expect(apiClient.get).toHaveBeenCalledWith('/nurses', { params: { limit: 100 } });

  apiClient.patch.mockResolvedValueOnce(envelope({ ...nurseRow, is_active: false }));
  expect((await nurseService.setActive('3', false)).active).toBe(false);
  expect(apiClient.patch).toHaveBeenCalledWith('/nurses/3/status', { is_active: false });
});

test('optional shift and joined date are sent only when filled', () => {
  expect(toCreatePayload({ name: 'A', email: 'a@b.in', phone: '1', shift: 'Night', joinedOn: '2026-12-01' })).toMatchObject({
    shift: 'Night', joined_on: '2026-12-01',
  });
});

test('add-nurse form checks', () => {
  const ok = { name: 'Priya', email: 'p@c.in', phone: '98', shift: '', joinedOn: '' };
  expect(nurseFormError(ok)).toBe('');
  expect(nurseFormError({ ...ok, email: 'nope' })).toBe('Enter a valid email');
  expect(nurseFormError({ ...ok, joinedOn: '01/12/2026' })).toBe('Joined on must be YYYY-MM-DD');
});

test('vitals form uses the server limits', () => {
  expect(vitalsFormError({})).toBe('Enter at least one vital');
  expect(vitalsFormError({ bloodPressure: '120/80', painLevel: '4' })).toBe('');
  expect(vitalsFormError({ bloodPressure: '120-80' })).toBe('Blood pressure must look like 120/80');
  expect(vitalsFormError({ pulseRate: '300' })).toBe('Pulse must be between 20 and 250');
  expect(vitalsFormError({ painLevel: '4.5' })).toBe('Pain level must be a whole number');
});

test('recorded time shows clinic time strings as-is', () => {
  expect(recordedStamp('2026-12-18T09:12:00')).toBe('18 Dec 2026, 9:12 AM');
  expect(recordedStamp('')).toBe('');
});
