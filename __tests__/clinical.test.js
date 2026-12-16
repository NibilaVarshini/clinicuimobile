/* eslint-env jest */
import { toPayload, fromApi as consultationFromApi, toForm } from '../src/services/consultationService';
import { toItemsPayload, fromApi as rxFromApi, prescriptionToText } from '../src/services/prescriptionService';
import { fromApi as medicineFromApi } from '../src/services/medicineService';
import { consultationSchema, prescriptionItemSchema } from '../src/utils/validation';

const blankForm = toForm(null);

describe('consultation payload', () => {
  test('splits symptoms by line, trims text and turns blanks into null', () => {
    const body = toPayload({
      ...blankForm,
      chiefComplaint: '  Low back pain  ',
      symptoms: 'Stiffness\n\n  Pain on bending \n',
      diagnosis: '',
    });
    expect(body.chief_complaint).toBe('Low back pain');
    expect(body.symptoms).toEqual(['Stiffness', 'Pain on bending']);
    expect(body.diagnosis).toBeNull();
    expect(body.mobility_assessment).toBeNull();
  });

  test('leaves vitals out when nothing was measured (the API rejects an empty object)', () => {
    expect(toPayload(blankForm)).not.toHaveProperty('vitals');
  });

  test('sends only the measured vitals, as numbers', () => {
    const body = toPayload({
      ...blankForm,
      vitals: { ...blankForm.vitals, bloodPressure: '120/80', pulseRate: '72', painLevel: '6' },
    });
    expect(body.vitals).toEqual({ blood_pressure: '120/80', pulse_rate: 72, pain_level: 6 });
  });

  test('sends the mobility assessment when any part is filled', () => {
    const body = toPayload({ ...blankForm, mobility: { ...blankForm.mobility, gait: 'Antalgic' } });
    expect(body.mobility_assessment).toMatchObject({ gait: 'Antalgic', posture: null });
  });

  test('reads a consultation, including the prescription summary and timeline names', () => {
    const c = consultationFromApi({
      consultation_id: 4,
      appointment_id: 9,
      status: 'In Progress',
      consultation_date: '2026-12-16T09:30:00.000Z',
      chief_complaint: 'Neck pain',
      symptoms: ['Stiffness'],
      diagnosis: 'Cervical strain',
      treatment_recommendations: 'Rest',
      vitals: { blood_pressure: '120/80', pain_level: 5 },
      mobility_assessment: { gait: 'Normal' },
      prescription: { prescription_id: 11, item_count: 2 },
      doctor: { doctor_id: 3, full_name: 'Dr. Rao' },
    });
    expect(c).toMatchObject({
      id: '4',
      appointmentId: '9',
      doctorId: '3',
      date: '2026-12-16',
      recommendations: 'Rest',
      prescription: { id: '11', itemCount: 2 },
      chiefComplaints: 'Neck pain',
      painScore: 5,
    });
    expect(c.vitals.bloodPressure).toBe('120/80');
    expect(c.mobility.gait).toBe('Normal');
    expect(toForm(c).vitals.painLevel).toBe('5');
    expect(toForm(c).symptoms).toBe('Stiffness');
  });
});

describe('prescription', () => {
  const lines = [
    { medicineId: '7', name: 'Paracetamol 500', dosage: ' 1 tablet ', frequency: '1-0-1', duration: '5 days', instructions: '' },
    { medicineId: null, name: ' Diclofenac gel ', dosage: 'Apply', frequency: 'Twice daily', duration: '7 days', instructions: 'Thin layer' },
  ];

  test('catalogue lines are sent by id, custom lines by name', () => {
    expect(toItemsPayload(lines)).toEqual([
      { medicine_id: 7, dosage: '1 tablet', frequency: '1-0-1', duration: '5 days', instructions: null },
      { medicine_name: 'Diclofenac gel', dosage: 'Apply', frequency: 'Twice daily', duration: '7 days', instructions: 'Thin layer' },
    ]);
  });

  test('reads a prescription into the shape the detail screen and share text use', () => {
    const rx = rxFromApi({
      prescription_id: 11,
      consultation_id: 4,
      prescribed_date: '2026-12-16',
      version: 1,
      general_instructions: 'Review in 2 weeks',
      items: [{ medicine_id: 7, medicine_name: 'Paracetamol 500', dosage: '1 tablet', frequency: '1-0-1', duration: '5 days' }],
      patient: { patient_id: 2, full_name: 'Asha Rao', patient_code: 'PAT-0002' },
      doctor: { doctor_id: 3, full_name: 'Dr. Rao', qualification: 'MPT' },
    });
    expect(rx).toMatchObject({ id: '11', consultationId: '4', patientId: '2', doctorId: '3', notes: 'Review in 2 weeks' });
    expect(rx.items[0]).toMatchObject({ medicineId: '7', name: 'Paracetamol 500' });
    const textOut = prescriptionToText(rx);
    expect(textOut).toContain('Patient: Asha Rao (PAT-0002)');
    expect(textOut).toContain('1. Paracetamol 500');
  });

  test('maps catalogue medicines', () => {
    expect(medicineFromApi({ medicine_id: 7, medicine_name: 'Paracetamol 500', medicine_type: 'Tablet' })).toEqual({
      id: '7',
      name: 'Paracetamol 500',
      type: 'Tablet',
      category: '',
    });
  });
});

describe('validation', () => {
  test('consultation vitals follow the server limits', async () => {
    const ok = { ...blankForm, vitals: { ...blankForm.vitals, bloodPressure: '120/80', painLevel: '10' } };
    await expect(consultationSchema.validate(ok)).resolves.toBeTruthy();
    const badBp = { ...blankForm, vitals: { ...blankForm.vitals, bloodPressure: '120-80' } };
    await expect(consultationSchema.validate(badBp)).rejects.toThrow(/120\/80/);
    const badPulse = { ...blankForm, vitals: { ...blankForm.vitals, pulseRate: '300' } };
    await expect(consultationSchema.validate(badPulse)).rejects.toThrow(/between 20 and 250/);
  });

  test('a prescription line needs dosage, frequency and duration', () => {
    expect(() => prescriptionItemSchema.validateSync({ name: 'Paracetamol', dosage: '', frequency: '', duration: '' })).toThrow();
    expect(
      prescriptionItemSchema.validateSync({ name: 'Paracetamol', dosage: '1', frequency: '1-0-1', duration: '5 days' }),
    ).toBeTruthy();
  });
});
