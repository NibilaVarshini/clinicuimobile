export const mockUser = {
  id: 'PT-10245',
  name: 'Nibila varshini',
  email: 'varshinivatsan@gmail.com',
  phone: '+91 98765 43210',
  age: 34,
  gender: 'Fe-Male',
  condition: 'ACL reconstruction – post-op rehab',
  therapist: 'Dr. Priya Sharma',
  treatmentPlan: 'Knee rehabilitation (12 sessions)',
  startDate: '02 Dec 2026',
  sessionsCompleted: 5,
  sessionsTotal: 12,
  emergencyContact: {
    name: 'Imman',
    relation: 'Spouse',
    phone: '+91 91234 56789',
  },
};

export const mockAppointments = [
  {
    id: 'a1',
    therapist: 'Dr. Priya Sharma',
    treatment: 'Knee Rehab',
    date: '12 Dec 2026',
    time: '10:00 AM',
    status: 'Confirmed',
  },
  {
    id: 'a2',
    therapist: 'Dr. Priya Sharma',
    treatment: 'Strength Training',
    date: '15 Dec 2026',
    time: '11:30 AM',
    status: 'Pending',
  },
  {
    id: 'a3',
    therapist: 'Dr. Rahul Menon',
    treatment: 'Gait Assessment',
    date: '19 Dec 2026',
    time: '04:00 PM',
    status: 'Confirmed',
  },
];

export const mockExercises = [
  { id: 'e1', name: 'Quad sets', detail: '3 sets × 10 reps' },
  { id: 'e2', name: 'Straight leg raises', detail: '3 sets × 12 reps' },
  { id: 'e3', name: 'Heel slides', detail: '2 sets × 15 reps' },
  { id: 'e4', name: 'Calf stretch', detail: 'Hold 30 sec × 3' },
];
