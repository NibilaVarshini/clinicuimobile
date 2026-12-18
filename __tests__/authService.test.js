/* eslint-env jest, node */
import apiClient from '../src/services/apiClient';
import * as authService from '../src/services/authService';

jest.mock('../src/services/apiClient', () => ({
  __esModule: true,
  default: { post: jest.fn(), get: jest.fn(), put: jest.fn() },
  postFile: jest.fn(),
  setAuthToken: jest.fn(),
  setUnauthorizedHandler: jest.fn(),
  setRefreshHandler: jest.fn(),
}));

/** An unsigned JWT carrying `claims`, like the backend's access token. */
const jwt = claims => `header.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`;

beforeEach(() => {
  apiClient.post.mockReset();
  apiClient.get.mockReset();
});

test('login takes role and email from the token and names from the response (real backend shape)', async () => {
  const accessToken = jwt({ user_id: 1, sub: '1', email: 'admin@clinic.in', roles: ['Admin'], active_role: 'Admin' });
  apiClient.post.mockResolvedValue({
    data: {
      success: true,
      message: 'Login successful',
      data: {
        user: {
          user_id: 1,
          full_name: 'Kavitha Rao Menon',
          email: 'old@clinic.in',
          phone: '',
          roles: ['Admin'],
          active_role: 'Admin',
          must_change_password: false,
        },
        access_token: accessToken,
        refresh_token: 'refresh-1',
      },
    },
  });

  const session = await authService.login(' Admin@Clinic.in ', 'Secret@123');

  expect(apiClient.post).toHaveBeenCalledWith('/auth/login', { email: 'admin@clinic.in', password: 'Secret@123' });
  expect(session.token).toBe(accessToken);
  expect(session.refreshToken).toBe('refresh-1');
  expect(session.user).toMatchObject({
    id: '1',
    role: 'admin',
    roles: ['admin'],
    email: 'admin@clinic.in',
    name: 'Kavitha Rao Menon',
    firstName: 'Kavitha',
    lastName: 'Rao Menon',
    title: 'Admin',
  });
});

test('the token role wins over a role field on the response user', () => {
  const user = authService.normalizeUser(
    { id: 5, name: 'Sneha', role: 'patient' },
    jwt({ sub: '5', email: 's@clinic.in', active_role: 'Receptionist' }),
  );
  expect(user).toMatchObject({ role: 'receptionist', email: 's@clinic.in' });
  expect(user.receptionistId).toBeUndefined(); // never guessed from the user id
});

test('first_name / last_name from the response are used when present', () => {
  const user = authService.normalizeUser({ id: 2, first_name: 'Priya', last_name: 'Sharma', roles: ['Doctor'] }, null);
  expect(user).toMatchObject({ role: 'doctor', name: 'Priya Sharma', firstName: 'Priya', lastName: 'Sharma' });
  expect(user.doctorId).toBeUndefined();
});

test('no sample-data ids are attached, and old demo links are dropped', () => {
  const user = authService.normalizeUser(
    { userId: 1, fullName: 'clinic admin', role: 'patient', title: 'Patient', patientId: 'p1', linkedDemoRecord: 'p1' },
    jwt({ sub: '1', active_role: 'Admin' }),
  );
  expect(user.role).toBe('admin');
  expect(user.title).toBe('Admin');
  expect(user.patientId).toBeUndefined();
  expect(user.linkedDemoRecord).toBeUndefined();
});

test('login fetches the user from /auth/me when the response has only a token', async () => {
  apiClient.post.mockResolvedValue({ data: { accessToken: 'tok' } });
  apiClient.get.mockResolvedValue({ data: { id: 'u9', name: 'Sneha', email: 's@x.in', role: 'receptionist' } });

  const session = await authService.login('s@x.in', 'pw');

  expect(apiClient.get).toHaveBeenCalledWith('/auth/me', { headers: { Authorization: 'Bearer tok' } });
  expect(session.user).toMatchObject({ id: 'u9', role: 'receptionist' });
  expect(session.user.receptionistId).toBeUndefined();
});

test('login rejects a response without a token', async () => {
  apiClient.post.mockResolvedValue({ data: { message: 'ok' } });
  await expect(authService.login('a@b.in', 'pw')).rejects.toThrow('Unexpected response from server');
});

test('an unknown role is kept as-is for the navigator to handle', () => {
  const user = authService.normalizeUser({ id: 1, name: 'Ravi', role: 'Pharmacist' });
  expect(user.role).toBe('pharmacist');
  expect(user.doctorId).toBeUndefined();
  expect(user.patientId).toBeUndefined();
});

test('refresh swaps the refresh token for a new session', async () => {
  apiClient.post.mockResolvedValue({
    data: { data: { user: { user_id: 1, full_name: 'A B', roles: ['Admin'] }, access_token: jwt({ sub: '1', active_role: 'Admin' }) } },
  });
  const session = await authService.refresh('refresh-1');
  expect(apiClient.post).toHaveBeenCalledWith('/auth/refresh-token', { refresh_token: 'refresh-1' });
  expect(session.refreshToken).toBe('refresh-1');
  expect(session.user.role).toBe('admin');
});

test('logout sends the refresh token the backend requires', async () => {
  apiClient.post.mockResolvedValue({ data: {} });
  await authService.logout('refresh-1');
  expect(apiClient.post).toHaveBeenCalledWith('/auth/logout', { refresh_token: 'refresh-1' });
});

test('register sends a patient sign-up and reports when the backend does not sign in', async () => {
  apiClient.post.mockResolvedValue({ data: { message: 'created', user: { id: 3, name: 'Arjun', email: 'arjun@x.in', role: 'patient' } } });

  const session = await authService.register({
    name: ' Arjun Menon ',
    email: 'Arjun@X.in',
    phone: '+91 98450 12345',
    gender: 'male',
    dateOfBirth: '1992-04-18',
    password: 'Strong@123',
  });

  expect(apiClient.post).toHaveBeenCalledWith('/auth/register', {
    name: 'Arjun Menon',
    email: 'arjun@x.in',
    phone: '+91 98450 12345',
    gender: 'male',
    date_of_birth: '1992-04-18',
    password: 'Strong@123',
    role: 'patient',
  });
  expect(session.token).toBeNull();
  expect(session.user).toMatchObject({ role: 'patient' });
  expect(session.user.patientId).toBeUndefined();
});

test('verifyOtp returns the reset token from the response', async () => {
  apiClient.post.mockResolvedValue({ data: { reset_token: 'r-1' } });
  await expect(authService.verifyOtp('a@b.in', '123456')).resolves.toBe('r-1');
});

test('resetPassword sends reset_token, new_password and confirm_password, without email', async () => {
  apiClient.post.mockResolvedValue({ data: { success: true } });
  await expect(authService.resetPassword('r-1', 'N3w@Passw0rd', 'N3w@Passw0rd')).resolves.toBe(true);
  expect(apiClient.post).toHaveBeenLastCalledWith('/auth/reset-password', {
    reset_token: 'r-1',
    new_password: 'N3w@Passw0rd',
    confirm_password: 'N3w@Passw0rd',
  });
});

test('the patient id comes from patient_id on the login user, not the user id', () => {
  const user = authService.normalizeUser(
    { user_id: 21, full_name: 'Asha Rao', roles: ['Patient'], patient_id: 9, doctor_id: null, receptionist_id: null },
    jwt({ sub: '21', active_role: 'Patient' }),
  );
  expect(user).toMatchObject({ id: '21', role: 'patient', patientId: '9', profileIdsFromServer: true });
  expect(authService.needsProfileId(user)).toBe(false);
});

test('the patient id comes from /auth/me profiles', () => {
  const user = authService.normalizeUser(
    { user_id: 21, full_name: 'Asha Rao', roles: ['Patient'], profiles: { patient: { patient_id: 9, patient_code: 'PT-9' } } },
    jwt({ sub: '21', active_role: 'Patient' }),
  );
  expect(user.patientId).toBe('9');
});

test('a doctor gets doctor_id and no patient id', () => {
  const user = authService.normalizeUser(
    { user_id: 30, full_name: 'Dr Meera', roles: ['Doctor', 'Patient'], patient_id: 4, doctor_id: 2 },
    jwt({ sub: '30', active_role: 'Doctor' }),
  );
  expect(user.doctorId).toBe('2');
  expect(user.patientId).toBeUndefined();
});

test('a saved session keeps its server id; an old guessed one is flagged for refresh', () => {
  const token = jwt({ sub: '21', active_role: 'Patient' });
  const fresh = authService.normalizeUser({ user_id: 21, full_name: 'Asha', patient_id: 9 }, token);
  const restored = authService.normalizeUser(JSON.parse(JSON.stringify(fresh)), token);
  expect(restored.patientId).toBe('9');
  expect(authService.needsProfileId(restored)).toBe(false);

  const legacy = authService.normalizeUser({ id: '21', name: 'Asha', role: 'patient', patientId: '21' }, token);
  expect(legacy.patientId).toBeUndefined();
  expect(authService.needsProfileId(legacy)).toBe(true);
});

test('toUpdateMePayload sends snake_case and doctor fields only for doctors', () => {
  const changes = { name: ' Dr Asha ', phone: '9876543210', specialization: 'Sports', experienceYears: '7', registrationNumber: '' };
  expect(authService.toUpdateMePayload(changes, 'doctor')).toEqual({
    full_name: 'Dr Asha',
    phone: '9876543210',
    specialization: 'Sports',
    experience_years: 7,
  });
  expect(authService.toUpdateMePayload(changes, 'patient')).toEqual({ full_name: 'Dr Asha', phone: '9876543210' });
});

test('userFromMe lifts the doctor profile and photo', () => {
  const token = jwt({ user_id: 4, sub: '4', email: 'doc@clinic.in', roles: ['Doctor'], active_role: 'Doctor' });
  const user = authService.userFromMe(
    {
      user_id: 4,
      full_name: 'Dr Asha',
      email: 'doc@clinic.in',
      roles: ['Doctor'],
      active_role: 'Doctor',
      profile_image: 'https://blob.test/a.jpg',
      profiles: { doctor: { specialization: 'Sports', qualification: 'MPT', experience_years: 7, registration_number: 'R-1' } },
    },
    token,
  );
  expect(user).toMatchObject({
    name: 'Dr Asha',
    specialization: 'Sports',
    qualification: 'MPT',
    experienceYears: 7,
    registrationNumber: 'R-1',
    profileImage: 'https://blob.test/a.jpg',
  });
});

test('a nurse gets nurse_id from login and no other profile id', () => {
  const user = authService.normalizeUser(
    { user_id: 40, full_name: 'Priya N', roles: ['Nurse'], patient_id: null, doctor_id: null, receptionist_id: null, nurse_id: 3 },
    jwt({ sub: '40', active_role: 'Nurse' }),
  );
  expect(user).toMatchObject({ id: '40', role: 'nurse', title: 'Nurse', nurseId: '3', profileIdsFromServer: true });
  expect(user.doctorId).toBeUndefined();
  expect(authService.needsProfileId(user)).toBe(false);
});
