import { CLINIC } from '../constants/config';
import { getItem, setItem } from '../utils/storage';
import { billNumber, listPayments } from './receptionistPaymentService';
import { rupees } from '../screens/admin/adminFormat';

const KEY = 'receptionBills';

function clinicSnapshot(clinic = {}) {
  return {
    name: clinic.clinicName || clinic.name || CLINIC.name,
    tagline: clinic.tagline || CLINIC.tagline,
    address: clinic.address || CLINIC.address,
    phone: clinic.phone || CLINIC.phone,
    email: clinic.email || CLINIC.email,
    registration: clinic.registration || '',
    gstin: clinic.gstin || '',
    footerNote: clinic.footerNote || 'This document is computer generated.',
  };
}

async function readBills() {
  const rows = await getItem(KEY, []);
  return Array.isArray(rows) ? rows : [];
}

async function writeBills(rows) {
  await setItem(KEY, rows);
}

function snapshotFromPayment(payment, clinic, generatedBy) {
  return {
    id: `rb-${payment.id}`,
    paymentId: payment.id,
    billNo: billNumber(payment),
    payment: { ...payment, billNo: billNumber(payment) },
    clinic: clinicSnapshot(clinic),
    generatedAt: payment.collectedAt || new Date().toISOString(),
    generatedBy: generatedBy || 'Reception',
    prints: [],
  };
}

export async function archiveBill(payment, clinic, generatedBy) {
  if (!payment?.id) return null;
  const rows = await readBills();
  const existing = rows.find(row => String(row.paymentId) === String(payment.id));
  if (existing) {
    const next = {
      ...existing,
      billNo: billNumber(payment),
      payment: { ...existing.payment, ...payment, billNo: billNumber(payment) },
      clinic: clinic ? clinicSnapshot(clinic) : existing.clinic,
    };
    await writeBills(rows.map(row => (row.id === existing.id ? next : row)));
    return next;
  }
  const row = snapshotFromPayment(payment, clinic, generatedBy);
  await writeBills([row, ...rows]);
  return row;
}

export async function listReceptionBills() {
  const [payments, archived] = await Promise.all([listPayments(), readBills()]);
  const byPayment = new Map(archived.map(row => [String(row.paymentId), row]));
  const merged = [];

  payments.forEach(payment => {
    const existing = byPayment.get(String(payment.id));
    if (existing) {
      merged.push({
        ...existing,
        billNo: billNumber(payment),
        payment: { ...existing.payment, ...payment, billNo: billNumber(payment) },
      });
      byPayment.delete(String(payment.id));
    } else {
      merged.push(snapshotFromPayment(payment));
    }
  });

  byPayment.forEach(row => merged.push(row));
  merged.sort((a, b) => String(b.generatedAt || '').localeCompare(String(a.generatedAt || '')));
  await writeBills(merged);
  return merged;
}

export async function getReceptionBill(id) {
  const rows = await listReceptionBills();
  return (
    rows.find(row => String(row.id) === String(id) || String(row.paymentId) === String(id)) || null
  );
}

export async function recordBillPrint({ paymentId, printedBy, reprint }) {
  const rows = await listReceptionBills();
  const current = rows.find(row => String(row.paymentId) === String(paymentId));
  if (!current) throw new Error('Bill copy not found');
  const copyNo = (current.prints || []).length + 1;
  const print = {
    id: `print-${Date.now()}`,
    copyNo,
    printedAt: new Date().toISOString(),
    printedBy: printedBy || 'Reception',
    reprint: reprint != null ? !!reprint : copyNo > 1,
  };
  const next = { ...current, prints: [print, ...(current.prints || [])] };
  await writeBills(rows.map(row => (row.id === current.id ? next : row)));
  return { bill: next, print };
}

export function billToHtml(payment, clinic = CLINIC) {
  const header = clinicSnapshot(clinic);
  const billNo = billNumber(payment);
  const date = payment.collectedAt ? new Date(payment.collectedAt).toLocaleString('en-IN') : '—';
  const ageGender = [payment.patientAge ? `${payment.patientAge} yrs` : null, payment.patientGender]
    .filter(Boolean)
    .join(' · ');
  const rows = [
    ['Bill no', billNo],
    ['Date', date],
    ['Patient', payment.patientName || '—'],
    ['Patient ID', payment.patientCode || '—'],
    ['Phone', payment.patientPhone || '—'],
    ['Age / gender', ageGender || '—'],
    ['Doctor', payment.doctorName || '—'],
    [
      'Visit type',
      payment.visitType === 'new'
        ? 'New patient'
        : payment.visitType === 'treatment'
          ? 'Treatment payment'
          : 'Existing patient',
    ],
    ['Charge', payment.chargeType || 'Fee'],
    [payment.chargeType || 'Fee', rupees(payment.fee)],
    [`CGST (${(((payment.cgstRate || CLINIC.gstRate / 2) * 100)).toFixed(0)}%)`, rupees(payment.cgst)],
    [`SGST (${(((payment.sgstRate || CLINIC.gstRate / 2) * 100)).toFixed(0)}%)`, rupees(payment.sgst)],
    [`GST (${(((payment.gstRate || CLINIC.gstRate) * 100)).toFixed(0)}%)`, rupees(payment.gst)],
    ['Total amount', rupees(payment.total)],
    ['Payment method', payment.mode || '—'],
    ...(payment.mode === 'UPI' ? [['UPI mobile', payment.upiMobile || payment.ref || '—']] : []),
    ['Status', payment.status || 'Paid'],
  ];

  const body = rows
    .map(
      ([label, value]) =>
        `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(billNo)}</title>
    <style>
      body { font-family: sans-serif; color: #14233A; padding: 24px; }
      h1 { color: #0A7C78; margin: 0 0 4px; font-size: 22px; }
      .muted { color: #4A5B70; font-size: 13px; margin: 2px 0; }
      h2 { font-size: 16px; margin: 20px 0 8px; }
      table { width: 100%; border-collapse: collapse; }
      td { border: 1px solid #E3E9EF; padding: 8px 10px; font-size: 14px; }
      td:first-child { width: 42%; color: #4A5B70; }
      .paid { color: #22A06B; font-weight: 700; }
      .footer { margin-top: 20px; text-align: center; color: #8494A7; font-size: 12px; }
    </style>
  </head>
  <body>
    <h1>${escapeHtml(header.name)}</h1>
    <p class="muted">${escapeHtml(header.address)}</p>
    <p class="muted">${escapeHtml([header.phone, header.email].filter(Boolean).join(' · '))}</p>
    ${header.gstin ? `<p class="muted">GSTIN ${escapeHtml(header.gstin)}</p>` : ''}
    ${header.registration ? `<p class="muted">Reg ${escapeHtml(header.registration)}</p>` : ''}
    <h2>Tax invoice / receipt <span class="paid">Paid</span></h2>
    <table>${body}</table>
    <p class="footer">${escapeHtml(header.footerNote)}</p>
  </body>
</html>`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}