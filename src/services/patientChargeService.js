import { getItem, setItem } from '../utils/storage';

const KEY = 'patientCharges';

const money = value => Math.round(Number(value || 0) * 100) / 100;

async function readCharges() {
  const rows = await getItem(KEY, []);
  return Array.isArray(rows) ? rows : [];
}

async function writeCharges(rows) {
  await setItem(KEY, rows);
}

export async function listCharges() {
  const rows = await readCharges();
  return [...rows].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

export async function listChargesByPatient(patientId) {
  const rows = await listCharges();
  return rows.filter(row => String(row.patientId) === String(patientId));
}

export async function listPendingCharges() {
  const rows = await listCharges();
  return rows.filter(row => row.status !== 'Paid');
}

export async function getCharge(id) {
  const rows = await readCharges();
  return rows.find(row => String(row.id) === String(id)) || null;
}

export async function createCharge(entry) {
  const amount = money(entry.amount);
  if (!(amount > 0)) throw new Error('Enter a valid payment amount');
  const treatment = String(entry.treatment || '').trim();
  if (!treatment) throw new Error('Enter the treatment for this payment');

  const rows = await readCharges();
  const row = {
    id: `chg-${Date.now()}`,
    createdAt: new Date().toISOString(),
    status: 'Pending',
    ...entry,
    treatment,
    amount,
  };
  await writeCharges([row, ...rows]);
  return row;
}

export async function markChargePaid(chargeId, paymentId) {
  const rows = await readCharges();
  const current = rows.find(row => String(row.id) === String(chargeId));
  if (!current) throw new Error('Payment request not found');
  const next = {
    ...current,
    status: 'Paid',
    paidAt: new Date().toISOString(),
    paymentId: paymentId || current.paymentId || '',
  };
  await writeCharges(rows.map(row => (row.id === current.id ? next : row)));
  return next;
}
