import apiClient from './apiClient';
import { unwrap } from './createCrudService';
import { fromApi as patientFromApi } from './patientService';
import { fromApi as doctorFromApi } from './doctorService';
import { APPOINTMENT_STATUS } from '../constants/appointmentStatus';

const ENDPOINT = '/appointments';
/** Highest page size the API accepts (paginationQuery max). */
const PAGE_LIMIT = 100;
/** Safety stop when following pages. */
const MAX_PAGES = 20;

/** Backend status (appointments_status_check) → app status key. */
export const STATUS_FROM_API = {
  Booked: APPOINTMENT_STATUS.PENDING,
  Confirmed: APPOINTMENT_STATUS.CONFIRMED,
  'Checked In': APPOINTMENT_STATUS.WAITING,
  'In Consultation': APPOINTMENT_STATUS.IN_CONSULTATION,
  Completed: APPOINTMENT_STATUS.COMPLETED,
  Cancelled: APPOINTMENT_STATUS.CANCELLED,
  'No Show': APPOINTMENT_STATUS.NO_SHOW,
};

const str = v => (v === null || v === undefined ? '' : String(v));
const isoDate = v => (typeof v === 'string' ? v.slice(0, 10) : '');
const hhmm = v => (typeof v === 'string' ? v.slice(0, 5) : '');

/** Backend appointment (snake_case, nested patient/doctor) → the shape the screens use. */
export function fromApi(row) {
  if (!row || typeof row !== 'object') return row;
  const patient = row.patient ? patientFromApi(row.patient) : undefined;
  const doctor = row.doctor ? doctorFromApi(row.doctor) : undefined;
  return {
    id: str(row.appointment_id ?? row.id),
    patientId: str(row.patient?.patient_id ?? row.patient_id),
    doctorId: str(row.doctor?.doctor_id ?? row.doctor_id),
    patient,
    doctor,
    date: isoDate(row.appointment_date),
    time: hhmm(row.start_time),
    endTime: hhmm(row.end_time),
    reason: row.appointment_reason || '',
    type: row.appointment_type || '',
    status: STATUS_FROM_API[row.status] || String(row.status || '').toLowerCase(),
    rawStatus: row.status,
    fee: row.doctor?.consultation_fee ?? null,
    cancellationReason: row.cancellation_reason || '',
    cancelledAt: row.cancelled_at || null,
    createdAt: isoDate(row.created_at),
    // { consultation_id, status } on the detail endpoint; patients get it only once Completed.
    consultation: row.consultation
      ? { id: str(row.consultation.consultation_id), status: row.consultation.status || '' }
      : null,
  };
}

/** Body for POST /appointments. Patients book for themselves, so patientId is omitted. */
export function toBookPayload({ patientId, doctorId, date, time, reason }) {
  const body = {
    doctor_id: Number(doctorId),
    appointment_date: date,
    start_time: time,
  };
  const trimmed = typeof reason === 'string' ? reason.trim() : '';
  if (trimmed) body.appointment_reason = trimmed;
  if (patientId) body.patient_id = Number(patientId);
  return body;
}

/** GET /doctors/:id/available-slots data → [{ time: 'HH:mm', endTime, available }]. */
export function slotsFromApi(data) {
  const list = Array.isArray(data?.slots) ? data.slots : [];
  return list.map(s => ({ time: hhmm(s.start_time), endTime: hhmm(s.end_time), available: !!s.available }));
}

/** Fetches every page of a paginated list endpoint ({ appointments, pagination }). */
async function fetchAllPages(path, params = {}) {
  const all = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const data = unwrap(await apiClient.get(path, { params: { ...params, page, limit: PAGE_LIMIT } })) || {};
    const rows = Array.isArray(data.appointments) ? data.appointments : Array.isArray(data) ? data : [];
    all.push(...rows);
    const totalPages = data.pagination?.totalPages ?? 1;
    if (page >= totalPages || !rows.length) break;
  }
  return all.map(fromApi);
}

const byDateTime = (x, y) => `${x.date} ${x.time}`.localeCompare(`${y.date} ${y.time}`);

const appointmentService = {
  /** Staff (Admin / Receptionist): every appointment. */
  async listAll(params = {}) {
    return (await fetchAllPages(ENDPOINT, { sort: 'asc', ...params })).sort(byDateTime);
  },

  /**
   * The signed-in patient's or doctor's own appointments. The server takes
   * the patient / doctor from the token, never from the request.
   * params: { period: 'upcoming' | 'past' | 'today', status, from_date, to_date }
   */
  async listMine(params = {}) {
    return (await fetchAllPages(`${ENDPOINT}/my-appointments`, params)).sort(byDateTime);
  },

  /** One patient's appointments (any role; the server limits what each role sees). */
  async listByPatient(patientId) {
    return (await fetchAllPages(`/patients/${patientId}/appointments`)).sort(byDateTime);
  },

  /** One doctor's appointments (Admin / Receptionist). A doctor's own list is listMine(). */
  async listByDoctor(doctorId) {
    return appointmentService.listAll({ doctor_id: doctorId });
  },

  async get(id) {
    return fromApi(unwrap(await apiClient.get(`${ENDPOINT}/${id}`)));
  },

  async book(values) {
    return fromApi(unwrap(await apiClient.post(ENDPOINT, toBookPayload(values))));
  },

  async cancel(id, reason) {
    return fromApi(
      unwrap(await apiClient.patch(`${ENDPOINT}/${id}/cancel`, { cancellation_reason: reason.trim() })),
    );
  },

  async reschedule(id, date, time, reason) {
    const body = { appointment_date: date, start_time: time };
    if (reason) body.reason = reason;
    return fromApi(unwrap(await apiClient.patch(`${ENDPOINT}/${id}/reschedule`, body)));
  },

  /** Slots for a doctor on a date ('YYYY-MM-DD'): [{ time: 'HH:mm', available }]. */
  async availableSlots(doctor, date) {
    const doctorId = typeof doctor === 'object' ? doctor.id : doctor;
    return slotsFromApi(unwrap(await apiClient.get(`/doctors/${doctorId}/available-slots`, { params: { date } })));
  },

  /** Weekdays (0 = Sun … 6 = Sat) the doctor has working hours. */
  async workingWeekdays(doctorId) {
    const data = unwrap(await apiClient.get(`/doctors/${doctorId}/availability`)) || {};
    const rows = Array.isArray(data.availability) ? data.availability : [];
    return [...new Set(rows.filter(r => r.is_available !== false).map(r => Number(r.day_of_week)))].sort();
  },
};

export default appointmentService;
