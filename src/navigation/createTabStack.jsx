import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ROUTES } from './routes';
import ProfileScreen from '../screens/shared/ProfileScreen';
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

// Detail and create screens every tab can push on top of itself.
const SHARED_SCREENS = [
  [ROUTES.PROFILE, ProfileScreen],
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
