import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ROUTES } from './routes';
import ProfileScreen from '../screens/shared/ProfileScreen';
import EditProfileScreen from '../screens/shared/EditProfileScreen';
import PatientDetailScreen from '../screens/shared/PatientDetailScreen';
import DoctorDetailScreen from '../screens/shared/DoctorDetailScreen';
import AppointmentDetailScreen from '../screens/shared/AppointmentDetailScreen';
import PrescriptionDetailScreen from '../screens/shared/PrescriptionDetailScreen';
import AddPatientScreen from '../screens/shared/AddPatientScreen';
import AddDoctorScreen from '../screens/shared/AddDoctorScreen';
import DoctorScheduleScreen from '../screens/shared/DoctorScheduleScreen';
import ConsultationScreen from '../screens/shared/ConsultationScreen';
import PrescriptionEditorScreen from '../screens/shared/PrescriptionEditorScreen';
import AddAppointmentScreen from '../screens/shared/AddAppointmentScreen';
import AdminPaymentsScreen from '../screens/admin/AdminPaymentsScreen';
import AdminDuesScreen from '../screens/admin/AdminDuesScreen';
import AdminCashCloseScreen from '../screens/admin/AdminCashCloseScreen';
import AdminRefundsScreen from '../screens/admin/AdminRefundsScreen';
import AdminPatientsOverviewScreen from '../screens/admin/AdminPatientsOverviewScreen';
import AdminPatientRecordScreen from '../screens/admin/AdminPatientRecordScreen';
import AdminPrintoutsScreen from '../screens/admin/AdminPrintoutsScreen';
import AdminPrintTemplateScreen from '../screens/admin/AdminPrintTemplateScreen';
import AdminPrintHistoryScreen from '../screens/admin/AdminPrintHistoryScreen';
import AdminReceptionBillsScreen from '../screens/admin/AdminReceptionBillsScreen';
import AdminReportsScreen from '../screens/admin/AdminReportsScreen';
import AdminAssetsScreen from '../screens/admin/AdminAssetsScreen';
import AdminAssetDetailScreen from '../screens/admin/AdminAssetDetailScreen';
import AdminExpensesScreen from '../screens/admin/AdminExpensesScreen';
import AdminEmployeesScreen from '../screens/admin/AdminEmployeesScreen';
import AdminNursesScreen from '../screens/admin/AdminNursesScreen';
import AdminEmployeeDetailScreen from '../screens/admin/AdminEmployeeDetailScreen';
import PatientListScreen from '../screens/shared/PatientListScreen';
import DoctorListScreen from '../screens/shared/DoctorListScreen';
import AppointmentListScreen from '../screens/shared/AppointmentListScreen';
import ReceptionistPaymentsScreen from '../screens/receptionist/ReceptionistPaymentsScreen';
import ReceptionistCollectPaymentScreen from '../screens/receptionist/ReceptionistCollectPaymentScreen';
import ReceptionistBillScreen from '../screens/receptionist/ReceptionistBillScreen';

// Detail and create screens every tab can push on top of itself.
const SHARED_SCREENS = [
  [ROUTES.PROFILE, ProfileScreen],
  [ROUTES.EDIT_PROFILE, EditProfileScreen],
  [ROUTES.PATIENT_LIST, PatientListScreen],
  [ROUTES.DOCTOR_LIST, DoctorListScreen],
  [ROUTES.APPOINTMENT_LIST, AppointmentListScreen],
  [ROUTES.PATIENT_DETAIL, PatientDetailScreen],
  [ROUTES.DOCTOR_DETAIL, DoctorDetailScreen],
  [ROUTES.APPOINTMENT_DETAIL, AppointmentDetailScreen],
  [ROUTES.PRESCRIPTION_DETAIL, PrescriptionDetailScreen],
  [ROUTES.ADD_PATIENT, AddPatientScreen],
  [ROUTES.ADD_DOCTOR, AddDoctorScreen],
  [ROUTES.EDIT_PATIENT, AddPatientScreen],
  [ROUTES.EDIT_DOCTOR, AddDoctorScreen],
  [ROUTES.EDIT_DOCTOR_SCHEDULE, DoctorScheduleScreen],
  [ROUTES.CONSULTATION, ConsultationScreen],
  [ROUTES.EDIT_PRESCRIPTION, PrescriptionEditorScreen],
  [ROUTES.ADD_APPOINTMENT, AddAppointmentScreen],
  [ROUTES.ADMIN_PAYMENTS, AdminPaymentsScreen],
  [ROUTES.ADMIN_DUES, AdminDuesScreen],
  [ROUTES.ADMIN_CASH_CLOSE, AdminCashCloseScreen],
  [ROUTES.ADMIN_REFUNDS, AdminRefundsScreen],
  [ROUTES.ADMIN_PATIENTS_OVERVIEW, AdminPatientsOverviewScreen],
  [ROUTES.ADMIN_PATIENT_RECORD, AdminPatientRecordScreen],
  [ROUTES.ADMIN_PRINTOUTS, AdminPrintoutsScreen],
  [ROUTES.ADMIN_PRINT_TEMPLATE, AdminPrintTemplateScreen],
  [ROUTES.ADMIN_PRINT_HISTORY, AdminPrintHistoryScreen],
  [ROUTES.ADMIN_RECEPTION_BILLS, AdminReceptionBillsScreen],
  [ROUTES.ADMIN_RECEPTION_BILL, ReceptionistBillScreen],
  [ROUTES.ADMIN_REPORTS, AdminReportsScreen],
  [ROUTES.ADMIN_ASSETS, AdminAssetsScreen],
  [ROUTES.ADMIN_ASSET_DETAIL, AdminAssetDetailScreen],
  [ROUTES.ADMIN_EXPENSES, AdminExpensesScreen],
  [ROUTES.ADMIN_EMPLOYEES, AdminEmployeesScreen],
  [ROUTES.ADMIN_EMPLOYEE_DETAIL, AdminEmployeeDetailScreen],
  [ROUTES.ADMIN_NURSES, AdminNursesScreen],
  [ROUTES.RECEPTIONIST_PAYMENTS, ReceptionistPaymentsScreen],
  [ROUTES.RECEPTIONIST_COLLECT_PAYMENT, ReceptionistCollectPaymentScreen],
  [ROUTES.RECEPTIONIST_BILL, ReceptionistBillScreen],
];

/**
 * Builds a native stack for one bottom tab.
 * screens: [[routeName, Component], ...] — the first entry is the tab's root.
 */
export default function createTabStack(screens) {
  const Stack = createNativeStackNavigator();
  const names = new Set(screens.map(([name]) => name));
  const all = [...screens, ...SHARED_SCREENS.filter(([name]) => !names.has(name))];

  return function TabStack() {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        {all.map(([name, component]) => (
          <Stack.Screen key={name} name={name} component={component} />
        ))}
      </Stack.Navigator>
    );
  };
}
