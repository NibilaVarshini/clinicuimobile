import * as yup from 'yup';

const email = yup
  .string()
  .trim()
  .required('Email is required')
  .email('Enter a valid email address');

const strongPassword = yup
  .string()
  .required('Password is required')
  .min(8, 'Password must be at least 8 characters')
  .matches(/[A-Z]/, 'Include at least one uppercase letter')
  .matches(/\d/, 'Include at least one number');

const confirmPassword = yup
  .string()
  .required('Please confirm your password')
  .oneOf([yup.ref('password')], 'Passwords do not match');

export const loginSchema = yup.object({
  email,
  password: yup.string().required('Password is required'),
});

export const forgotPasswordSchema = yup.object({ email });

export const otpSchema = yup.object({
  otp: yup
    .string()
    .required('Enter the 6-digit code')
    .matches(/^\d{6}$/, 'Code must be 6 digits'),
});

export const resetPasswordSchema = yup.object({
  password: strongPassword,
  confirmPassword,
});

export const phoneRule = yup
  .string()
  .trim()
  .required('Phone number is required')
  .matches(/^\+?[\d\s-]{10,15}$/, 'Enter a valid phone number');

export const registerSchema = yup.object({
  name: yup.string().trim().required('Full name is required').min(2, 'Enter your full name'),
  email,
  phone: phoneRule,
  gender: yup.string().required('Select your gender'),
  dateOfBirth: yup.string().required('Select your date of birth'),
  password: strongPassword,
  confirmPassword,
});

/** Staff-entered patient record; mirrors the createPatient schema on POST /patients. */
export const patientSchema = yup.object({
  name: yup.string().trim().required('Full name is required').min(2, 'Enter the full name'),
  phone: phoneRule,
  email,
  gender: yup.string().required('Select gender'),
  dob: yup.string().required('Select date of birth'),
  bloodGroup: yup.string().required('Select blood group'),
  address: yup.string().trim().required('Address is required').min(5, 'Enter the full address'),
  emergencyName: yup
    .string()
    .trim()
    .required('Emergency contact name is required')
    .min(2, 'Enter the full name'),
  emergencyPhone: phoneRule,
});

/** Admin-created doctor account; mirrors createDoctor on POST /admin/doctors. */
export const doctorSchema = yup.object({
  name: yup.string().trim().required('Full name is required').min(2, 'Enter the full name'),
  email,
  phone: phoneRule,
  specialization: yup.string().trim().required('Specialization is required').min(2, 'Too short'),
  qualification: yup.string().trim().required('Qualification is required').min(2, 'Too short'),
  experienceYears: yup
    .string()
    .trim()
    .required('Experience is required')
    .test('years', 'Enter whole years from 0 to 70', v => /^\d{1,2}$/.test(v || '') && Number(v) <= 70),
  registrationNumber: yup
    .string()
    .trim()
    .required('Registration number is required')
    .min(3, 'Enter the full registration number'),
  consultationFee: yup
    .string()
    .trim()
    .required('Fee is required')
    .test('fee', 'Enter a valid amount', v => /^\d+(\.\d{1,2})?$/.test(v || '')),
});

// The fee is the doctor's consultation fee, set by the clinic, so it is not a form field.
export const appointmentSchema = yup.object({
  patientId: yup.string().required('Select a patient'),
  doctorId: yup.string().required('Select a doctor'),
  date: yup.string().required('Select a date'),
  time: yup.string().required('Pick a time slot'),
  reason: yup.string().trim().max(1000, 'Keep the reason under 1000 characters'),
});

// A patient always books for themselves.
export const patientAppointmentSchema = appointmentSchema.omit(['patientId']);

export { yup };
