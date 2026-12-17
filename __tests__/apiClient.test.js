/* eslint-env jest */
import { errorMessage, isSignInCall } from '../src/services/apiClient';
import { API_BASE_URL } from '../src/constants/config';

test('explains when the server cannot be reached', () => {
  const host = API_BASE_URL.replace(/^https?:\/\//, '').split('/')[0];
  expect(errorMessage({ message: 'Network Error' })).toBe(`Cannot reach the server at ${host}. Is the API running?`);
});

test('explains a timeout', () => {
  expect(errorMessage({ code: 'ECONNABORTED' })).toMatch(/took too long/);
});

test('uses a FastAPI string detail', () => {
  expect(errorMessage({ response: { status: 401, data: { detail: 'Invalid email or password' } } })).toBe(
    'Invalid email or password',
  );
});

test('joins a FastAPI 422 validation list', () => {
  const error = {
    response: {
      status: 422,
      data: {
        detail: [
          { loc: ['body', 'email'], msg: 'value is not a valid email address' },
          { loc: ['body'], msg: 'Field required' },
        ],
      },
    },
  };
  expect(errorMessage(error)).toBe('email: value is not a valid email address\nField required');
});

test('falls back to a message field', () => {
  expect(errorMessage({ response: { status: 400, data: { message: 'Email already registered' } } })).toBe(
    'Email already registered',
  );
});

test('lists the Express/Joi validation errors instead of the generic message', () => {
  const error = {
    response: {
      status: 422,
      data: {
        success: false,
        message: 'Validation failed',
        errors: [
          { field: 'blood_group', message: 'blood_group is required', location: 'body' },
          { field: 'address', message: 'address is required', location: 'body' },
        ],
      },
    },
  };
  expect(errorMessage(error)).toBe('blood_group is required\naddress is required');
});

test('only sign-in calls skip the token refresh; /auth/me refreshes', () => {
  expect(isSignInCall('/auth/login')).toBe(true);
  expect(isSignInCall('auth/refresh-token')).toBe(true);
  expect(isSignInCall('/auth/me')).toBe(false);
  expect(isSignInCall('/auth/me/photo')).toBe(false);
  expect(isSignInCall('/patients/1')).toBe(false);
});
