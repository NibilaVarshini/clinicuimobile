import { Share } from 'react-native';
import { CLINIC } from '../constants/config';
import { getItem, setItem } from '../utils/storage';
import { rupees } from '../screens/admin/adminFormat';

const KEY = 'receptionistPayments';

const money = value => Math.round(Number(value || 0) * 100) / 100;

export function buildBill({ visitType, fee, chargeType }) {
  const base = money(fee);
  const gst = money(base * CLINIC.gstRate);
  const cgst = money(gst / 2);
  const sgst = money(gst - cgst);
  const fallbackCharge =
    visitType === 'new' ? 'Registration fee' : visitType === 'treatment' ? 'Treatment fee' : 'Consultation fee';
  return {
    visitType,
    chargeType: chargeType || fallbackCharge,
    fee: base,
    gstRate: CLINIC.gstRate,
    cgstRate: CLINIC.gstRate / 2,
    sgstRate: CLINIC.gstRate / 2,
    cgst,
    sgst,
    gst,
    total: money(base + gst),
  };
}

export function billNumber(payment) {
  if (payment?.billNo) return payment.billNo;
  const day = String(payment?.collectedAt || '').slice(0, 10).replace(/-/g, '') || '00000000';
  const tail = String(payment?.id || '').replace(/\D/g, '').slice(-3) || '000';
  return `BILL-${day}-${tail}`;
}

function nextBillNo(rows, collectedAt) {
  const day = String(collectedAt).slice(0, 10).replace(/-/g, '');
  const count = rows.filter(p => String(p.collectedAt || '').slice(0, 10).replace(/-/g, '') === day).length + 1;
  return `BILL-${day}-${String(count).padStart(3, '0')}`;
}

export async function listPayments() {
  const rows = await getItem(KEY, []);
  return Array.isArray(rows) ? rows : [];
}

export async function getPayment(id) {
  const rows = await listPayments();
  return rows.find(row => String(row.id) === String(id)) || null;
}

export async function recordPayment(entry) {
  const rows = await listPayments();
  const collectedAt = new Date().toISOString();
  const row = {
    id: `pay-${Date.now()}`,
    collectedAt,
    billNo: nextBillNo(rows, collectedAt),
    status: 'Paid',
    ...entry,
  };
  await setItem(KEY, [row, ...rows]);
  return row;
}

export function billToText(payment, clinic = CLINIC) {
  const header = [
    clinic.clinicName || clinic.name || CLINIC.name,
    clinic.address || CLINIC.address,
    [clinic.phone || CLINIC.phone, clinic.email || CLINIC.email].filter(Boolean).join(' · '),
    clinic.gstin ? `GSTIN ${clinic.gstin}` : null,
    clinic.registration ? `Reg ${clinic.registration}` : null,
  ].filter(Boolean);

  const lines = [
    ...header,
    '',
    'TAX INVOICE / RECEIPT',
    `Bill no: ${billNumber(payment)}`,
    `Date: ${payment.collectedAt ? new Date(payment.collectedAt).toLocaleString('en-IN') : '—'}`,
    `Status: ${payment.status || 'Paid'}`,
    '',
    `Patient: ${payment.patientName || '—'}`,
    `Patient ID: ${payment.patientCode || '—'}`,
    payment.patientPhone ? `Phone: ${payment.patientPhone}` : null,
    payment.doctorName ? `Doctor: ${payment.doctorName}` : null,
    `Visit: ${payment.visitType === 'new' ? 'New patient' : 'Existing patient'}`,
    '',
    `${payment.chargeType || 'Fee'}: ${rupees(payment.fee)}`,
    `CGST: ${rupees(payment.cgst)}`,
    `SGST: ${rupees(payment.sgst)}`,
    `GST: ${rupees(payment.gst)}`,
    `Total: ${rupees(payment.total)}`,
    '',
    `Payment method: ${payment.mode || '—'}`,
    payment.mode === 'UPI' && (payment.upiMobile || payment.ref)
      ? `UPI mobile: ${payment.upiMobile || payment.ref}`
      : null,
    '',
    clinic.footerNote || 'This document is computer generated.',
  ];

  return lines.filter(line => line != null).join('\n');
}

export async function shareBill(payment, clinic) {
  return Share.share({
    title: billNumber(payment),
    message: billToText(payment, clinic),
  });
}
