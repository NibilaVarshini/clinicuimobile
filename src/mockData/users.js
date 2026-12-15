import { ROLES } from '../constants/roles';

// Demo accounts. All share the password below.
export const DEMO_PASSWORD = 'Password@123';

const users = [
  {
    id: 'u_admin',
    role: ROLES.ADMIN,
    name: 'Kavitha Rao',
    email: 'admin@physio.com',
    password: DEMO_PASSWORD,
    phone: '+91 98450 11223',
    title: 'Clinic Administrator',
  },
  {
    id: 'u_doc1',
    role: ROLES.DOCTOR,
    name: 'Dr. Priya Sharma',
    email: 'doctor@physio.com',
    password: DEMO_PASSWORD,
    phone: '+91 98861 22334',
    title: 'Senior Physiotherapist',
    doctorId: 'd1',
  },
  {
    id: 'u_rec1',
    role: ROLES.RECEPTIONIST,
    name: 'Sneha Pillai',
    email: 'reception@physio.com',
    password: DEMO_PASSWORD,
    phone: '+91 99000 33445',
    title: 'Front Desk',
    receptionistId: 'r1',
  },
  {
    id: 'u_pat1',
    role: ROLES.PATIENT,
    name: 'Nibila varshini',
    email: 'patient@physio.com',
    password: DEMO_PASSWORD,
    phone: '+91 98765 43210',
    title: 'Patient',
    patientId: 'p1',
  },
];

export const DEMO_ACCOUNTS = users.map(u => ({
  role: u.role,
  email: u.email,
  password: u.password,
}));

export default users;
