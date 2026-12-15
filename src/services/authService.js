// Authentication against the backend.
import apiClient from './apiClient';
import { ROLES, ROLE_LABELS } from '../constants/roles';
import { decodeJwt } from '../utils/jwt';

// Paths relative to API_BASE_URL. Change here if the backend differs.
export const AUTH_ENDPOINTS = {
  login: '/auth/login',
  register: '/auth/register',
  refresh: '/auth/refresh-token',
  me: '/auth/me',
  forgotPassword: '/auth/forgot-password',
  verifyOtp: '/auth/verify-otp',
  resetPassword: '/auth/reset-password',
  logout: '/auth/logout',
};

const camel = key => key.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());

function camelKeys(obj) {
  return Object.keys(obj || {}).reduce((acc, key) => {
    acc[camel(key)] = obj[key];
    return acc;
  }, {});
}

const lower = value => String(value).trim().toLowerCase();
const roleName = r => (r && typeof r === 'object' ? r.name || r.roleName || r.role_name : r);

// The profile id each role's screens are scoped by (e.g. GET /patients/:patientId),
// and where /auth/me puts it (profiles.patient.patient_id). Never the user id.
const PROFILE_ID_FIELDS = {
  [ROLES.DOCTOR]: { field: 'doctorId', profile: 'doctor', key: 'doctor_id' },
  [ROLES.PATIENT]: { field: 'patientId', profile: 'patient', key: 'patient_id' },
  [ROLES.RECEPTIONIST]: { field: 'receptionistId', profile: 'receptionist', key: 'receptionist_id' },
};

/** True when the user needs a profile id for its role but the server has not provided one. */
export function needsProfileId(user) {
  const spec = user && PROFILE_ID_FIELDS[user.role];
  return !!spec && !user.profileIdsFromServer;
}

/**
 * Builds the app's user object.
 * Role, email and user id come from the access token's claims (active_role, email, sub),
 * falling back to the response user. Names come from the response user
 * (first_name / last_name, or full_name split into first word + rest).
 */
export function normalizeUser(raw, token) {
  if (!raw || typeof raw !== 'object') throw new Error('Unexpected response from server');
  const claims = camelKeys(decodeJwt(token) || {});
  // Sessions saved by older builds carried sample-data ids; drop them.
  const { linkedDemoRecord, ...u } = camelKeys(raw);
  if (linkedDemoRecord) {
    delete u.doctorId;
    delete u.patientId;
    delete u.receptionistId;
  }

  const roleList = Array.isArray(claims.roles) ? claims.roles : Array.isArray(u.roles) ? u.roles : [];
  const roles = roleList.map(roleName).filter(Boolean).map(lower);
  const roleValue = claims.activeRole || u.activeRole || roles[0] || roleName(u.role);
  const role = roleValue ? lower(roleValue) : ROLES.PATIENT;

  const email = claims.email || u.email || '';
  const fullName = (u.fullName || u.name || [u.firstName, u.lastName].filter(Boolean).join(' ') || '').trim();
  const [firstWord = '', ...restWords] = fullName.split(/\s+/).filter(Boolean);
  const firstName = u.firstName || firstWord || (email ? email.split('@')[0] : 'User');
  const lastName = u.lastName ?? restWords.join(' ');
  const name = fullName || [firstName, lastName].filter(Boolean).join(' ');

  const id = String(claims.sub ?? claims.userId ?? u.userId ?? u.id ?? (email || name));
  // A role label stored by an earlier session is not a real title.
  const title = u.title && !Object.values(ROLE_LABELS).includes(u.title) ? u.title : ROLE_LABELS[role] || role;

  const user = {
    ...u,
    id,
    role,
    roles: roles.length ? roles : [role],
    name,
    firstName,
    lastName,
    email,
    phone: u.phone || u.phoneNumber || u.mobile || '',
    title,
  };
  // Login / refresh send patient_id etc. on the user; /auth/me sends profiles.
  // Clear every profile id first so a stale or guessed one never survives.
  Object.values(PROFILE_ID_FIELDS).forEach(({ field }) => delete user[field]);
  delete user.profileIdsFromServer;
  const spec = PROFILE_ID_FIELDS[role];
  if (spec) {
    const fromServer =
      raw[spec.key] ??
      u.profiles?.[spec.profile]?.[spec.key] ??
      // A saved session re-normalized on launch keeps an id the server gave earlier.
      (u.profileIdsFromServer ? u[spec.field] : undefined);
    if (fromServer !== null && fromServer !== undefined && fromServer !== '') {
      user[spec.field] = String(fromServer);
      user.profileIdsFromServer = true;
    }
  }
  return user;
}

// Responses may be wrapped as { success, message, data: { … } }.
const bodyOf = data => (data && data.data && typeof data.data === 'object' && !Array.isArray(data.data) ? data.data : data) || {};

function pickToken(data) {
  const b = bodyOf(data);
  return b.access_token || b.accessToken || b.token || data.access_token || data.accessToken || data.token || null;
}

function pickRefreshToken(data) {
  const b = bodyOf(data);
  return b.refresh_token || b.refreshToken || data.refresh_token || data.refreshToken || null;
}

function pickUser(data) {
  return bodyOf(data).user || data.user || null;
}

/**
 * Builds { token, refreshToken, user } from a login/register/refresh response.
 * When the response carries a token but no user, the user is fetched from /auth/me.
 * Returns { token: null, user } when there is no token (e.g. register that does not sign in).
 */
export async function normalizeSession(data = {}) {
  const token = pickToken(data);
  const refreshToken = pickRefreshToken(data);
  let rawUser = pickUser(data);
  if (token && !rawUser) {
    const res = await apiClient.get(AUTH_ENDPOINTS.me, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = bodyOf(res.data);
    rawUser = body.user || body;
  }
  return { token, refreshToken, user: rawUser ? normalizeUser(rawUser, token) : null };
}

export async function login(email, password) {
  const { data } = await apiClient.post(AUTH_ENDPOINTS.login, {
    email: email.trim().toLowerCase(),
    password,
  });
  const session = await normalizeSession(data);
  if (!session.token || !session.user) throw new Error('Unexpected response from server');
  return session;
}

/** Exchanges the refresh token for a new access token (the backend rotates both). */
export async function refresh(refreshToken) {
  const { data } = await apiClient.post(AUTH_ENDPOINTS.refresh, { refresh_token: refreshToken });
  const session = await normalizeSession(data);
  if (!session.token || !session.user) throw new Error('Session expired');
  return { ...session, refreshToken: session.refreshToken || refreshToken };
}

/** Patient self-registration. Returns { token, refreshToken, user }; token is null if the backend does not sign in. */
export async function register({ name, email, phone, gender, dateOfBirth, password }) {
  const { data } = await apiClient.post(AUTH_ENDPOINTS.register, {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    gender,
    date_of_birth: dateOfBirth,
    password,
    role: ROLES.PATIENT,
  });
  return normalizeSession(data || {});
}

export async function requestPasswordReset(email) {
  await apiClient.post(AUTH_ENDPOINTS.forgotPassword, { email: email.trim().toLowerCase() });
  return true;
}

export async function verifyOtp(email, otp) {
  const { data = {} } = await apiClient.post(AUTH_ENDPOINTS.verifyOtp, {
    email: email.trim().toLowerCase(),
    otp,
  });
  const body = bodyOf(data);
  // Some backends skip a separate reset token and accept email + otp later.
  return body.reset_token || body.resetToken || body.token || otp;
}

/** The API takes either reset_token or email + otp, never both; this app uses the token from verify-otp. */
export async function resetPassword(resetToken, newPassword, confirmPassword) {
  await apiClient.post(AUTH_ENDPOINTS.resetPassword, {
    reset_token: resetToken,
    new_password: newPassword,
    confirm_password: confirmPassword,
  });
  return true;
}

/** Revokes the refresh token on the server (it requires one). */
export async function logout(refreshToken) {
  try {
    await apiClient.post(AUTH_ENDPOINTS.logout, refreshToken ? { refresh_token: refreshToken } : {});
  } catch (e) {
    // Session is cleared locally regardless.
  }
  return true;
}
