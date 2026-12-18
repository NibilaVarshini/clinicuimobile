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
  TAB_PAYMENTS: 'PaymentsTab',
  TAB_REPORTS: 'ReportsTab',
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
  EDIT_PROFILE: 'EditProfile',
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

  // Admin Phase 1 modules (UI + local mock; API later)
  ADMIN_PAYMENTS: 'AdminPayments',
  ADMIN_DUES: 'AdminDues',
  ADMIN_CASH_CLOSE: 'AdminCashClose',
  ADMIN_REFUNDS: 'AdminRefunds',
  ADMIN_PATIENTS_OVERVIEW: 'AdminPatientsOverview',
  ADMIN_PATIENT_RECORD: 'AdminPatientRecord',
  ADMIN_PRINTOUTS: 'AdminPrintouts',
  ADMIN_PRINT_TEMPLATE: 'AdminPrintTemplate',
  ADMIN_PRINT_HISTORY: 'AdminPrintHistory',
  ADMIN_RECEPTION_BILLS: 'AdminReceptionBills',
  ADMIN_RECEPTION_BILL: 'AdminReceptionBill',
  ADMIN_REPORTS: 'AdminReports',
  ADMIN_ASSETS: 'AdminAssets',
  ADMIN_ASSET_DETAIL: 'AdminAssetDetail',
  ADMIN_EXPENSES: 'AdminExpenses',
  ADMIN_EMPLOYEES: 'AdminEmployees',
  ADMIN_EMPLOYEE_DETAIL: 'AdminEmployeeDetail',
  ADMIN_NURSES: 'AdminNurses',

  // Receptionist front-desk collection
  RECEPTIONIST_PAYMENTS: 'ReceptionistPayments',
  RECEPTIONIST_COLLECT_PAYMENT: 'ReceptionistCollectPayment',
  RECEPTIONIST_BILL: 'ReceptionistBill',
};
