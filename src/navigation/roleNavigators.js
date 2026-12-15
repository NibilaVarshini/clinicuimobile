import { LayoutDashboard, Users, Stethoscope, CalendarDays, Menu, House, Pill, CircleUser } from 'lucide-react-native';
import { ROLES } from '../constants/roles';
import { ROUTES } from './routes';
import createTabStack from './createTabStack';
import createRoleTabs from './createRoleTabs';

import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import DoctorDashboardScreen from '../screens/doctor/DoctorDashboardScreen';
import ReceptionistDashboardScreen from '../screens/receptionist/ReceptionistDashboardScreen';
import PatientHomeScreen from '../screens/patient/PatientHomeScreen';

import PatientListScreen from '../screens/shared/PatientListScreen';
import DoctorListScreen from '../screens/shared/DoctorListScreen';
import AppointmentListScreen from '../screens/shared/AppointmentListScreen';
import PrescriptionListScreen from '../screens/shared/PrescriptionListScreen';
import MoreScreen from '../screens/shared/MoreScreen';
import ProfileScreen from '../screens/shared/ProfileScreen';

const tab = (name, label, icon, rootName, RootComponent) => ({
  name,
  label,
  icon,
  stack: createTabStack([[rootName, RootComponent]]),
});

const AdminTabs = createRoleTabs([
  tab(ROUTES.TAB_DASHBOARD, 'Dashboard', LayoutDashboard, ROUTES.DASHBOARD, AdminDashboardScreen),
  tab(ROUTES.TAB_PATIENTS, 'Patients', Users, ROUTES.PATIENT_LIST, PatientListScreen),
  tab(ROUTES.TAB_DOCTORS, 'Doctors', Stethoscope, ROUTES.DOCTOR_LIST, DoctorListScreen),
  tab(ROUTES.TAB_APPOINTMENTS, 'Appointments', CalendarDays, ROUTES.APPOINTMENT_LIST, AppointmentListScreen),
  tab(ROUTES.TAB_MORE, 'More', Menu, ROUTES.MORE, MoreScreen),
]);

const DoctorTabs = createRoleTabs([
  tab(ROUTES.TAB_DASHBOARD, 'Dashboard', LayoutDashboard, ROUTES.DASHBOARD, DoctorDashboardScreen),
  tab(ROUTES.TAB_APPOINTMENTS, 'Appointments', CalendarDays, ROUTES.APPOINTMENT_LIST, AppointmentListScreen),
  tab(ROUTES.TAB_PATIENTS, 'Patients', Users, ROUTES.PATIENT_LIST, PatientListScreen),
  tab(ROUTES.TAB_MORE, 'More', Menu, ROUTES.MORE, MoreScreen),
]);

const ReceptionistTabs = createRoleTabs([
  tab(ROUTES.TAB_DASHBOARD, 'Dashboard', LayoutDashboard, ROUTES.DASHBOARD, ReceptionistDashboardScreen),
  tab(ROUTES.TAB_APPOINTMENTS, 'Appointments', CalendarDays, ROUTES.APPOINTMENT_LIST, AppointmentListScreen),
  tab(ROUTES.TAB_PATIENTS, 'Patients', Users, ROUTES.PATIENT_LIST, PatientListScreen),
  tab(ROUTES.TAB_MORE, 'More', Menu, ROUTES.MORE, MoreScreen),
]);

const PatientTabs = createRoleTabs([
  tab(ROUTES.TAB_DASHBOARD, 'Home', House, ROUTES.DASHBOARD, PatientHomeScreen),
  tab(ROUTES.TAB_APPOINTMENTS, 'Appointments', CalendarDays, ROUTES.APPOINTMENT_LIST, AppointmentListScreen),
  tab(ROUTES.TAB_PRESCRIPTIONS, 'Prescriptions', Pill, ROUTES.PRESCRIPTION_LIST, PrescriptionListScreen),
  tab(ROUTES.TAB_PROFILE, 'Profile', CircleUser, ROUTES.PROFILE, ProfileScreen),
]);

// To add a role: build its tabs above and register it here.
export const ROLE_NAVIGATORS = {
  [ROLES.ADMIN]: AdminTabs,
  [ROLES.DOCTOR]: DoctorTabs,
  [ROLES.RECEPTIONIST]: ReceptionistTabs,
  [ROLES.PATIENT]: PatientTabs,
};
