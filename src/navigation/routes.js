// Route names in one place, so screens never hard-code strings.
export const ROUTES = {
  // Auth
  WELCOME: 'Welcome',
  LOGIN: 'Login',
  REGISTER: 'Register',
  FORGOT_PASSWORD: 'ForgotPassword',
  OTP: 'OtpVerification',
  RESET_PASSWORD: 'ResetPassword',

  // Tabs
  TAB_DASHBOARD: 'DashboardTab',
  TAB_PATIENTS: 'PatientsTab',
  TAB_DOCTORS: 'DoctorsTab',
  TAB_APPOINTMENTS: 'AppointmentsTab',
  TAB_PRESCRIPTIONS: 'PrescriptionsTab',
  TAB_PROFILE: 'ProfileTab',
  TAB_MORE: 'MoreTab',

  // Tab roots
  DASHBOARD: 'Dashboard',
  PATIENT_LIST: 'PatientList',
  DOCTOR_LIST: 'DoctorList',
  APPOINTMENT_LIST: 'AppointmentList',
  PRESCRIPTION_LIST: 'PrescriptionList',
  MORE: 'More',

  // Shared detail screens (available in every tab stack)
  PROFILE: 'Profile',
  PATIENT_DETAIL: 'PatientDetail',
  DOCTOR_DETAIL: 'DoctorDetail',
  APPOINTMENT_DETAIL: 'AppointmentDetail',
  PRESCRIPTION_DETAIL: 'PrescriptionDetail',

  // Shared create / edit forms (staff only; edit forms take { id })
  ADD_PATIENT: 'AddPatient',
  ADD_DOCTOR: 'AddDoctor',
  EDIT_PATIENT: 'EditPatient',
  EDIT_DOCTOR: 'EditDoctor',
  EDIT_DOCTOR_SCHEDULE: 'EditDoctorSchedule',
  CONSULTATION: 'Consultation',
  EDIT_PRESCRIPTION: 'EditPrescription',
  ADD_APPOINTMENT: 'AddAppointment',
};
