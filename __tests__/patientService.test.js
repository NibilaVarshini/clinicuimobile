/* eslint-env jest */
import { toCreatePayload, toUpdatePayload, fromApi } from '../src/services/patientService';

const form = {
  name: '  Asha Rao ',
  email: ' Asha@Example.com ',
  phone: '+91 98765 43210',
  gender: 'Female',
  dob: '1990-04-12',
  bloodGroup: 'O+',
  address: ' 12 MG Road, Bengaluru ',
  emergencyName: ' Ravi Rao ',
  emergencyPhone: '9876500000',
};

test('builds exactly the createPatient body the API validates', () => {
  expect(toCreatePayload(form)).toEqual({
    full_name: 'Asha Rao',
    email: 'asha@example.com',
    phone: '+91 98765 43210',
    date_of_birth: '1990-04-12',
    gender: 'Female',
    blood_group: 'O+',
    address: '12 MG Road, Bengaluru',
    emergency_contact_name: 'Ravi Rao',
    emergency_contact_phone: '9876500000',
  });
});

test('maps a backend patient row to the app shape', () => {
  const p = fromApi({
    patient_id: 7,
    patient_code: 'PAT-0007',
    user_id: 21,
    full_name: 'Asha Rao',
    email: 'asha@example.com',
    phone: '+919876543210',
    date_of_birth: '1990-04-12T00:00:00.000Z',
    gender: 'Female',
    blood_group: 'O+',
    address: '12 MG Road',
    emergency_contact_name: 'Ravi Rao',
    emergency_contact_phone: '9876500000',
    account_status: 'active',
    registered_at: '2026-12-15T10:00:00.000Z',
  });
  expect(p).toMatchObject({
    id: 7,
    userId: 21,
    patientCode: 'PAT-0007',
    name: 'Asha Rao',
    dob: '1990-04-12',
    bloodGroup: 'O+',
    emergencyContact: { name: 'Ravi Rao', phone: '9876500000' },
    status: 'active',
    registeredOn: '2026-12-15',
    allergies: [],
    medicalHistory: [],
  });
});

test('update body leaves out email, which PUT /patients forbids', () => {
  const body = toUpdatePayload(form);
  expect(body).not.toHaveProperty('email');
  expect(Object.keys(body).sort()).toEqual(
    [
      'address',
      'blood_group',
      'date_of_birth',
      'emergency_contact_name',
      'emergency_contact_phone',
      'full_name',
      'gender',
      'phone',
    ],
  );
});

test('reads allergies and medical history from the API row', () => {
  const p = fromApi({ patient_id: 1, allergies: ['Penicillin'], medical_history: ['Type 2 diabetes'] });
  expect(p.allergies).toEqual(['Penicillin']);
  expect(p.medicalHistory).toEqual(['Type 2 diabetes']);
});
