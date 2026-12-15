import { daysFromNow } from '../utils/date';

export const treatmentCategories = [
  { id: 'tc1', name: 'Orthopaedic Rehab', description: 'Post-surgery and joint conditions' },
  { id: 'tc2', name: 'Sports Injury', description: 'Muscle strains, ligament injuries' },
  { id: 'tc3', name: 'Neuro Rehab', description: 'Stroke, Parkinson’s, spinal injuries' },
  { id: 'tc4', name: 'Spine Care', description: 'Back and neck pain' },
  { id: 'tc5', name: 'Cardio-Pulmonary', description: 'Breathing and endurance' },
  { id: 'tc6', name: 'Paediatric', description: 'Developmental conditions in children' },
];

const treatmentPlans = [
  {
    id: 'tp1',
    patientId: 'p1',
    doctorId: 'd1',
    categoryId: 'tc1',
    title: 'ACL Rehab – Phase 2',
    startDate: daysFromNow(-21),
    totalSessions: 12,
    completedSessions: 5,
    frequency: '3 sessions / week',
    status: 'active',
    exercises: [
      { exerciseId: 'ex1', name: 'Quad sets', reps: '3 × 10', instructions: 'Hold 5 sec each.' },
      { exerciseId: 'ex2', name: 'Straight leg raise', reps: '3 × 12', instructions: 'Slow lowering.' },
      { exerciseId: 'ex4', name: 'Mini squats', reps: '3 × 10', instructions: 'Do not go below 45°.' },
      { exerciseId: 'ex5', name: 'Step-ups', reps: '3 × 10', instructions: 'Use rail for support.' },
    ],
    progress: [
      { date: daysFromNow(-21), painScore: 6, note: 'Initial assessment' },
      { date: daysFromNow(-14), painScore: 5, note: 'Swelling reduced' },
      { date: daysFromNow(-7), painScore: 3, note: 'Flexion 120°' },
    ],
    nextFollowUp: daysFromNow(3),
  },
  {
    id: 'tp2',
    patientId: 'p2',
    doctorId: 'd1',
    categoryId: 'tc1',
    title: 'Frozen Shoulder Mobilisation',
    startDate: daysFromNow(-10),
    totalSessions: 10,
    completedSessions: 2,
    frequency: '2 sessions / week',
    status: 'active',
    exercises: [
      { exerciseId: 'ex6', name: 'Pendulum swings', reps: '2 × 1 min', instructions: 'Morning and evening.' },
      { exerciseId: 'ex7', name: 'Wall climbs', reps: '3 × 10', instructions: 'Mark progress on wall.' },
    ],
    progress: [{ date: daysFromNow(-10), painScore: 7, note: 'Initial assessment' }],
    nextFollowUp: daysFromNow(4),
  },
  {
    id: 'tp3',
    patientId: 'p4',
    doctorId: 'd1',
    categoryId: 'tc4',
    title: 'Core Stability Programme',
    startDate: daysFromNow(-5),
    totalSessions: 8,
    completedSessions: 1,
    frequency: '2 sessions / week',
    status: 'active',
    exercises: [
      { exerciseId: 'ex8', name: 'Pelvic tilts', reps: '3 × 15', instructions: '' },
      { exerciseId: 'ex9', name: 'Bird dog', reps: '3 × 10 each side', instructions: 'Keep back flat.' },
      { exerciseId: 'ex10', name: 'Prone press-ups', reps: '2 × 10', instructions: '' },
    ],
    progress: [{ date: daysFromNow(-5), painScore: 5, note: 'Initial assessment' }],
    nextFollowUp: daysFromNow(2),
  },
];

export default treatmentPlans;
