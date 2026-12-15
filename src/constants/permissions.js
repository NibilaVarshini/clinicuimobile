import { ROLES } from './roles';

// Permission keys used across the app. Check them with `can()` from useAuth.
export const PERMISSIONS = {
  DOCTOR_MANAGE: 'doctor:manage',
  RECEPTIONIST_MANAGE: 'receptionist:manage',
  PATIENT_VIEW_ALL: 'patient:viewAll',
  PATIENT_CREATE: 'patient:create',
  PATIENT_MANAGE: 'patient:manage',
  APPOINTMENT_VIEW_ALL: 'appointment:viewAll',
  APPOINTMENT_CREATE: 'appointment:create',
  APPOINTMENT_MANAGE: 'appointment:manage',
  CONSULTATION_VIEW: 'consultation:view',
  CONSULTATION_EDIT: 'consultation:edit',
  PRESCRIPTION_VIEW: 'prescription:view',
  PRESCRIPTION_EDIT: 'prescription:edit',
  TREATMENT_EDIT: 'treatment:edit',
  MEDICINE_MANAGE: 'medicine:manage',
  REPORTS_VIEW: 'reports:view',
  SETTINGS_MANAGE: 'settings:manage',
};

const P = PERMISSIONS;

// To add a role later: add it to ROLES and give it an entry here.
export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: Object.values(P),
  [ROLES.DOCTOR]: [
    P.PATIENT_VIEW_ALL,
    P.APPOINTMENT_VIEW_ALL,
    P.CONSULTATION_VIEW,
    P.CONSULTATION_EDIT,
    P.PRESCRIPTION_VIEW,
    P.PRESCRIPTION_EDIT,
    P.TREATMENT_EDIT,
  ],
  [ROLES.RECEPTIONIST]: [
    P.PATIENT_VIEW_ALL,
    P.PATIENT_CREATE,
    P.PATIENT_MANAGE,
    P.APPOINTMENT_VIEW_ALL,
    P.APPOINTMENT_CREATE,
    P.APPOINTMENT_MANAGE,
  ],
  // Patients book for themselves; the server ignores any patient_id they send.
  [ROLES.PATIENT]: [P.APPOINTMENT_CREATE, P.CONSULTATION_VIEW, P.PRESCRIPTION_VIEW],
};

export function hasPermission(role, permission) {
  return (ROLE_PERMISSIONS[role] || []).includes(permission);
}
