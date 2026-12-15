import { Share } from 'react-native';
import createCrudService from './createCrudService';
import { CLINIC } from '../constants/config';
import { formatDate } from '../utils/date';

const base = createCrudService('/prescriptions');
const newestFirst = (x, y) => (y.date || '').localeCompare(x.date || '');

export function prescriptionToText(rx, { patient, doctor } = {}) {
  const lines = [
    CLINIC.name,
    CLINIC.address,
    '',
    `Prescription – ${formatDate(rx.date)}`,
    patient ? `Patient: ${patient.name} (${patient.patientCode})` : null,
    doctor ? `Doctor: ${doctor.name}, ${doctor.qualification}` : null,
    '',
    ...rx.items.map(
      (item, i) =>
        `${i + 1}. ${item.name}\n   ${item.dosage} · ${item.frequency} · ${item.duration}${
          item.instructions ? `\n   ${item.instructions}` : ''
        }`,
    ),
    rx.notes ? `\nNotes: ${rx.notes}` : null,
  ];
  return lines.filter(l => l !== null).join('\n');
}

const prescriptionService = {
  ...base,

  async listByPatient(patientId) {
    return (await base.list({ patientId })).sort(newestFirst);
  },

  async listByDoctor(doctorId) {
    return (await base.list({ doctorId })).sort(newestFirst);
  },

  /** Prescriptions are versioned like consultations; history is kept. */
  async revise(previous, changes) {
    const { id, ...rest } = previous;
    return base.create({
      ...rest,
      ...changes,
      previousVersionId: id,
      version: (previous.version || 1) + 1,
    });
  },

  /**
   * Shares the prescription as text. A server-generated PDF
   * (GET /prescriptions/:id/pdf) replaces this once the backend offers it.
   */
  async share(rx, context) {
    return Share.share({ message: prescriptionToText(rx, context), title: 'Prescription' });
  },
};

export default prescriptionService;
