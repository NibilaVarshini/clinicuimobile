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
  SCHEDULE_EDIT_OWN: 'schedule:editOwn',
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
    P.SCHEDULE_EDIT_OWN,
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

/**
 * Whether this user may change a doctor's weekly schedule: admins for any
 * doctor, a doctor only for their own. The server enforces the same rule.
 * `can` is the checker from useAuth().
 */
export function canEditSchedule(user, can, doctorId) {
  if (can(P.DOCTOR_MANAGE)) return true;
  return (
    can(P.SCHEDULE_EDIT_OWN) && user?.doctorId != null && doctorId != null && String(user.doctorId) === String(doctorId)
  );
}
