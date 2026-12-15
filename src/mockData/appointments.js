import { daysFromNow } from '../utils/date';

const a = (id, patientId, doctorId, offset, time, reason, status, fee = 800) => ({
  id,
  patientId,
  doctorId,
  date: daysFromNow(offset),
  time,
  reason,
  status,
  fee,
  createdAt: daysFromNow(Math.min(offset, 0) - 2),
});

const appointments = [
  // Past
  a('a01', 'p1', 'd1', -21, '10:00', 'Initial assessment – knee', 'completed'),
  a('a02', 'p1', 'd1', -14, '10:00', 'Knee rehab session', 'completed'),
  a('a03', 'p1', 'd1', -7, '10:30', 'Knee rehab session', 'completed'),
  a('a04', 'p2', 'd1', -10, '11:00', 'Shoulder mobility review', 'completed'),
  a('a05', 'p4', 'd1', -5, '15:00', 'Back pain follow-up', 'completed'),
  a('a06', 'p3', 'd2', -4, '12:00', 'Hamstring assessment', 'completed', 900),
  a('a07', 'p5', 'd3', -3, '09:30', 'Neuro rehab session', 'completed', 850),
  a('a08', 'p6', 'd2', -2, '16:00', 'Neck pain consultation', 'cancelled', 900),
  a('a09', 'p2', 'd1', -1, '11:30', 'Shoulder rehab session', 'completed'),
  // Today
  a('a10', 'p1', 'd1', 0, '10:00', 'Knee strengthening session', 'confirmed'),
  a('a11', 'p2', 'd1', 0, '11:00', 'Shoulder mobility session', 'waiting'),
  a('a12', 'p4', 'd1', 0, '14:30', 'Core stability session', 'pending'),
  a('a13', 'p3', 'd2', 0, '12:00', 'Hamstring rehab session', 'completed', 900),
  a('a14', 'p6', 'd2', 0, '16:30', 'Neck pain consultation', 'confirmed', 900),
  a('a15', 'p5', 'd3', 0, '10:15', 'Gait training', 'waiting', 850),
  a('a16', 'p7', 'd2', 0, '17:30', 'Heel pain assessment', 'cancelled', 900),
  // Upcoming
  a('a17', 'p1', 'd1', 3, '10:00', 'Knee rehab session', 'confirmed'),
  a('a18', 'p4', 'd1', 2, '15:00', 'Back pain follow-up', 'pending'),
  a('a19', 'p2', 'd1', 4, '11:00', 'Shoulder rehab session', 'confirmed'),
  a('a20', 'p3', 'd2', 5, '12:00', 'Return-to-sport testing', 'pending', 900),
  a('a21', 'p5', 'd3', 6, '09:30', 'Neuro rehab session', 'confirmed', 850),
  a('a22', 'p7', 'd2', 1, '18:00', 'Heel pain assessment', 'confirmed', 900),
  a('a23', 'p1', 'd1', 7, '10:00', 'Progress review', 'pending'),
];

export default appointments;
