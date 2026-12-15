import { daysFromNow } from '../utils/date';

const prescriptions = [
  {
    id: 'rx1',
    consultationId: 'c1',
    patientId: 'p1',
    doctorId: 'd1',
    date: daysFromNow(-21),
    items: [
      { medicineId: 'm2', name: 'Aceclofenac 100 mg', dosage: '1 tablet', frequency: 'Twice daily', duration: '5 days', instructions: 'After food' },
      { medicineId: 'm5', name: 'Pantoprazole 40 mg', dosage: '1 tablet', frequency: 'Once daily', duration: '5 days', instructions: 'Before breakfast' },
      { medicineId: 'm3', name: 'Diclofenac Gel 1%', dosage: 'Apply thin layer', frequency: 'Thrice daily', duration: '2 weeks', instructions: 'Over the knee, do not apply on scar' },
    ],
    notes: 'Ice pack for 15 minutes after exercises.',
    version: 1,
  },
  {
    id: 'rx2',
    consultationId: 'c2',
    patientId: 'p1',
    doctorId: 'd1',
    date: daysFromNow(-7),
    items: [
      { medicineId: 'm6', name: 'Vitamin D3 60,000 IU', dosage: '1 capsule', frequency: 'Once weekly', duration: '8 weeks', instructions: 'With milk' },
      { medicineId: 'm7', name: 'Calcium + Vitamin D3', dosage: '1 tablet', frequency: 'Once daily', duration: '30 days', instructions: 'After dinner' },
    ],
    notes: 'Continue home exercise programme daily.',
    version: 1,
  },
  {
    id: 'rx3',
    consultationId: 'c3',
    patientId: 'p2',
    doctorId: 'd1',
    date: daysFromNow(-10),
    items: [
      { medicineId: 'm8', name: 'Etoricoxib 90 mg', dosage: '1 tablet', frequency: 'Once daily', duration: '7 days', instructions: 'After food' },
      { medicineId: 'm5', name: 'Pantoprazole 40 mg', dosage: '1 tablet', frequency: 'Once daily', duration: '7 days', instructions: 'Before breakfast' },
    ],
    notes: 'Hot pack before exercises.',
    version: 1,
  },
  {
    id: 'rx4',
    consultationId: 'c4',
    patientId: 'p4',
    doctorId: 'd1',
    date: daysFromNow(-5),
    items: [
      { medicineId: 'm4', name: 'Thiocolchicoside 4 mg', dosage: '1 capsule', frequency: 'Twice daily', duration: '5 days', instructions: 'After food' },
      { medicineId: 'm10', name: 'Methylcobalamin 1500 mcg', dosage: '1 tablet', frequency: 'Once daily', duration: '30 days', instructions: 'After lunch' },
    ],
    notes: 'Avoid lifting heavy weights.',
    version: 1,
  },
];

export default prescriptions;
