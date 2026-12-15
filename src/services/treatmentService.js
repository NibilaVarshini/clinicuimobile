import createCrudService from './createCrudService';

const base = createCrudService('/treatment-plans');

const treatmentService = {
  ...base,

  async listByPatient(patientId) {
    return base.list({ patientId });
  },

  async listByDoctor(doctorId) {
    return base.list({ doctorId });
  },

  async recordProgress(plan, entry) {
    return base.update(plan.id, {
      progress: [...(plan.progress || []), entry],
      completedSessions: Math.min(plan.totalSessions, plan.completedSessions + 1),
    });
  },
};

export const treatmentCategoryService = createCrudService('/treatment-categories');

export const exerciseService = createCrudService('/exercises');

export default treatmentService;
