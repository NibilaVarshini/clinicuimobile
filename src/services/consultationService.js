import createCrudService from './createCrudService';

const base = createCrudService('/consultations');
const newestFirst = (x, y) => (y.date || '').localeCompare(x.date || '');

const consultationService = {
  ...base,

  async listByPatient(patientId) {
    return (await base.list({ patientId })).sort(newestFirst);
  },

  async listByDoctor(doctorId) {
    return (await base.list({ doctorId })).sort(newestFirst);
  },

  /**
   * Records are never overwritten: an edit stores a new version that
   * points at the previous one, so history is preserved.
   */
  async revise(previous, changes) {
    const { id, ...rest } = previous;
    return base.create({
      ...rest,
      ...changes,
      previousVersionId: id,
      version: (previous.version || 1) + 1,
    });
  },
};

export default consultationService;
