// Central app configuration.

// Backend base URL. Every service (auth and data) calls it.
// On an Android emulator or USB device, run `npm run reverse` once per
// session so `localhost` on the phone reaches this computer.
export const API_BASE_URL = 'http://10.69.68.226:5000/api/v1';
export const API_TIMEOUT = 15000;

export const CLINIC = {
  name: 'PhysioCare Clinic',
  tagline: 'Move better. Heal faster.',
  phone: '+91 80 4567 8900',
  email: 'care@physiocare.in',
  address: '12, 4th Cross, Indiranagar, Bengaluru 560038',
};
