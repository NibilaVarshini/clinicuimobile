/**
 * @format
 */
/* eslint-env jest, node */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import CustomDropdown from '../src/components/CustomDropdown';
import DatePicker from '../src/components/DatePicker';

jest.setTimeout(30000);

// A small fake of the backend auth API. Responses use snake_case like FastAPI.
jest.mock('../src/services/apiClient', () => {
  const PASSWORD = 'Password@123';
  const accounts = {
    'admin@physio.com': { id: 1, full_name: 'Kavitha Rao', role: 'admin' },
    // Profile ids differ from user ids, as on the real server.
    'doctor@physio.com': { id: 2, full_name: 'Dr. Priya Sharma', role: 'doctor', doctor_id: 12 },
    'reception@physio.com': { id: 3, full_name: 'Sneha Pillai', role: 'receptionist', receptionist_id: 13 },
    'patient@physio.com': { id: 4, full_name: 'Nibila varshini', role: 'patient', patient_id: 14 },
  };
  const passwords = {};
  const fail = (status, message) => Promise.reject(Object.assign(new Error(message), { status }));
  const session = (email, user) => ({
    data: { access_token: `token-${user.id}`, token_type: 'bearer', user: { ...user, email } },
  });

  const post = jest.fn(async (url, body = {}) => {
    if (url === '/auth/login') {
      const user = accounts[body.email];
      if (!user || body.password !== (passwords[body.email] || PASSWORD)) {
        return fail(401, 'Invalid email or password');
      }
      return session(body.email, user);
    }
    if (url === '/auth/register') {
      if (accounts[body.email]) return fail(400, 'Email already registered');
      accounts[body.email] = { id: Object.keys(accounts).length + 1, full_name: body.name, role: body.role };
      passwords[body.email] = body.password;
      return session(body.email, accounts[body.email]);
    }
    if (url === '/auth/logout') return { data: {} };
    return fail(404, 'Not found');
  });

  return {
    __esModule: true,
    default: { post, get: jest.fn(() => fail(404, 'Not found')) },
    setAuthToken: jest.fn(),
    setUnauthorizedHandler: jest.fn(),
    setRefreshHandler: jest.fn(),
    errorMessage: jest.fn(),
  };
});

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

/** Text content of every host <Text> in the tree, joined. */
function allText(root) {
  return root
    .findAll(node => typeof node.type === 'string' && node.type === 'Text')
    .map(node => [].concat(node.props.children).filter(c => typeof c === 'string' || typeof c === 'number').join(''))
    .join(' | ');
}

function byTestId(root, id) {
  const matches = root.findAll(node => node.props && node.props.testID === id && typeof node.props.onPress === 'function');
  if (!matches.length) throw new Error(`No pressable with testID "${id}"`);
  return matches[0];
}

async function waitForText(renderer, text, timeout = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    await ReactTestRenderer.act(() => wait(100));
    if (allText(renderer.root).includes(text)) return;
  }
  throw new Error(`Timed out waiting for "${text}". Screen shows: ${allText(renderer.root).slice(0, 400)}`);
}

async function press(renderer, id) {
  await ReactTestRenderer.act(async () => {
    byTestId(renderer.root, id).props.onPress();
  });
}

async function unmount(renderer) {
  await ReactTestRenderer.act(() => {
    renderer.unmount();
  });
}

async function typeInto(renderer, id, text) {
  await ReactTestRenderer.act(async () => {
    byTestIdInput(renderer, id).props.onChangeText(text);
  });
}

async function login(renderer, email, password = 'Password@123') {
  await press(renderer, 'welcome-get-started');
  await waitForText(renderer, 'Welcome back');
  await typeInto(renderer, 'login-email', email);
  await typeInto(renderer, 'login-password', password);
  await press(renderer, 'login-submit');
}

async function renderApp() {
  let renderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<App />);
  });
  return renderer;
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('shows splash, then the welcome screen when logged out', async () => {
  const renderer = await renderApp();
  expect(allText(renderer.root)).toContain('PhysioCare Clinic');
  await waitForText(renderer, 'Get Started');
  await unmount(renderer);
});

// Data endpoints do not exist in this fake API, so each dashboard shows its
// header and the server error instead of sample records.
const PATIENT_HOME = 'How are you feeling today?';
const ROLE_CASES = [
  ['admin@physio.com', 'Clinic overview', ['Dashboard', 'Patients', 'Doctors', 'Appointments', 'More']],
  ['doctor@physio.com', 'Doctor', ['Dashboard', 'Appointments', 'Patients', 'More']],
  ['reception@physio.com', 'Front desk', ['Dashboard', 'Appointments', 'Patients', 'More']],
  ['patient@physio.com', PATIENT_HOME, ['Home', 'Appointments', 'Prescriptions', 'Profile']],
];

test.each(ROLE_CASES)('%s logs in through the API and reaches the role dashboard', async (email, dashboardText, tabs) => {
  const renderer = await renderApp();
  await waitForText(renderer, 'Get Started');
  await login(renderer, email);
  await waitForText(renderer, dashboardText);

  const text = allText(renderer.root);
  tabs.forEach(label => expect(text).toContain(label));
  expect(text).not.toContain('Demo accounts');
  await waitForText(renderer, 'Not found');
  await unmount(renderer);
});

test('wrong password shows the server error and stays on login', async () => {
  const renderer = await renderApp();
  await waitForText(renderer, 'Get Started');
  await login(renderer, 'admin@physio.com', 'wrong-password');
  await waitForText(renderer, 'Invalid email or password');
  expect(allText(renderer.root)).toContain('Welcome back');
  await unmount(renderer);
});

test('a new patient can register and lands on the patient home', async () => {
  const renderer = await renderApp();
  await waitForText(renderer, 'Get Started');
  await press(renderer, 'welcome-register');
  await waitForText(renderer, 'Create your account');

  await typeInto(renderer, 'register-name', 'Arjun Menon');
  await typeInto(renderer, 'register-email', 'arjun@example.com');
  await typeInto(renderer, 'register-phone', '+91 98450 12345');
  await ReactTestRenderer.act(async () => {
    renderer.root.findByType(CustomDropdown).props.onChange('male');
    renderer.root.findByType(DatePicker).props.onChange('1992-04-18');
  });
  await typeInto(renderer, 'register-password', 'Strong@123');
  await typeInto(renderer, 'register-confirmPassword', 'Strong@123');
  await press(renderer, 'register-submit');

  await waitForText(renderer, PATIENT_HOME);
  expect(allText(renderer.root)).toContain('Arjun');
  await unmount(renderer);
});

test('registering with an existing email shows the server error', async () => {
  const renderer = await renderApp();
  await waitForText(renderer, 'Get Started');
  await press(renderer, 'welcome-register');
  await waitForText(renderer, 'Create your account');

  await typeInto(renderer, 'register-name', 'Someone Else');
  await typeInto(renderer, 'register-email', 'patient@physio.com');
  await typeInto(renderer, 'register-phone', '+91 98450 12345');
  await ReactTestRenderer.act(async () => {
    renderer.root.findByType(CustomDropdown).props.onChange('female');
    renderer.root.findByType(DatePicker).props.onChange('1990-01-01');
  });
  await typeInto(renderer, 'register-password', 'Strong@123');
  await typeInto(renderer, 'register-confirmPassword', 'Strong@123');
  await press(renderer, 'register-submit');

  await waitForText(renderer, 'Email already registered');
  await unmount(renderer);
});

test('a saved session is restored on relaunch', async () => {
  let renderer = await renderApp();
  await waitForText(renderer, 'Get Started');
  await login(renderer, 'patient@physio.com');
  await waitForText(renderer, PATIENT_HOME);
  await unmount(renderer);

  renderer = await renderApp();
  await waitForText(renderer, PATIENT_HOME);
  await unmount(renderer);
});

test('a session saved by an older build is rebuilt from the token: admin, not patient', async () => {
  const claims = { sub: '1', email: 'clinic.admin@physio.com', roles: ['Admin'], active_role: 'Admin' };
  const jwt = `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s`;
  await AsyncStorage.setItem(
    '@physioclinic:session',
    JSON.stringify({
      token: jwt,
      user: {
        userId: 1,
        fullName: 'clinic admin',
        roles: ['Admin'],
        activeRole: 'Admin',
        role: 'patient',
        title: 'Patient',
        patientId: 'p1',
        linkedDemoRecord: 'p1',
      },
    }),
  );
  await AsyncStorage.setItem('@physioclinic:mockDb', '{}');

  const renderer = await renderApp();
  await waitForText(renderer, 'Clinic overview');
  const text = allText(renderer.root);
  ['Patients', 'Doctors', 'More'].forEach(label => expect(text).toContain(label));
  expect(text).not.toContain('Prescriptions');
  expect(await AsyncStorage.getItem('@physioclinic:mockDb')).toBeNull();
  const saved = JSON.parse(await AsyncStorage.getItem('@physioclinic:session'));
  expect(saved.user).toMatchObject({
    role: 'admin',
    email: 'clinic.admin@physio.com',
    firstName: 'clinic',
    lastName: 'admin',
  });
  expect(saved.user.patientId).toBeUndefined();
  await unmount(renderer);
});

function byTestIdInput(renderer, id) {
  const matches = renderer.root.findAll(
    node => node.props && node.props.testID === id && typeof node.props.onChangeText === 'function',
  );
  if (!matches.length) throw new Error(`No input with testID "${id}"`);
  return matches[0];
}
