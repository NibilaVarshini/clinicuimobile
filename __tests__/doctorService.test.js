/* eslint-env jest */
import { toCreatePayload, fromApi } from '../src/services/doctorService';
import { doctorSchema } from '../src/utils/validation';

const form = {
  name: ' Dr. Meera Iyer ',
  email: ' Meera@Clinic.com ',
  phone: '+91 98765 43210',
  specialization: ' Sports physiotherapy ',
  qualification: 'MPT',
  experienceYears: '8',
  registrationNumber: ' KA-PT-1234 ',
  consultationFee: '600.50',
};

test('builds exactly the createDoctor body the API validates', () => {
  expect(toCreatePayload(form)).toEqual({
    full_name: 'Dr. Meera Iyer',
    email: 'meera@clinic.com',
    phone: '+91 98765 43210',
    specialization: 'Sports physiotherapy',
    qualification: 'MPT',
    experience_years: 8,
    registration_number: 'KA-PT-1234',
    consultation_fee: 600.5,
  });
});

test('maps a backend doctor row with safe defaults for the cards', () => {
  const d = fromApi({
    doctor_id: 3,
    full_name: 'Dr. Meera Iyer',
    specialization: 'Sports physiotherapy',
    qualification: 'MPT',
    experience_years: 8,
    consultation_fee: '600.50',
  });
  expect(d).toMatchObject({
    id: 3,
    name: 'Dr. Meera Iyer',
    experienceYears: 8,
    consultationFee: '600.50',
    status: 'active',
    workingDays: [],
    phone: '',
  });
});

test('doctor form validation accepts valid input and rejects bad numbers', async () => {
  await expect(doctorSchema.validate(form)).resolves.toBeTruthy();
  await expect(doctorSchema.validate({ ...form, experienceYears: '71' })).rejects.toThrow(/0 to 70/);
  await expect(doctorSchema.validate({ ...form, consultationFee: 'abc' })).rejects.toThrow(/valid amount/);
});
