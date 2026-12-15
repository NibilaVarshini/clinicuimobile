import doctors from './doctors';
import receptionists from './receptionists';
import patients from './patients';
import appointments from './appointments';
import consultations from './consultations';
import prescriptions from './prescriptions';
import medicines from './medicines';
import treatmentPlans, { treatmentCategories } from './treatmentPlans';
import exercises from './exercises';

// Bump when the shape of the seed data changes, to reseed devices.
// User accounts are not here: they live on the backend (see authService).
export const SEED_VERSION = 2;

export function buildSeed() {
  return {
    doctors,
    receptionists,
    patients,
    appointments,
    consultations,
    prescriptions,
    medicines,
    treatmentPlans,
    treatmentCategories,
    exercises,
    settings: {
      clinicName: 'PhysioCare Clinic',
      openingTime: '08:00',
      closingTime: '20:00',
      notifications: true,
      smsReminders: true,
    },
  };
}
