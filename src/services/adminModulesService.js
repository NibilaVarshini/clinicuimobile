/**
 * Admin Phase 1 — local UI service (mock only, no API).
 * Mutates in-memory copies so screens feel interactive.
 */
import {
  adminDashboardOps,
  mockPaymentsToday,
  mockDues,
  mockRefunds,
  mockCashClosing,
  mockPatientSummaries,
  mockPatientRecords,
  mockPrintTemplate,
  mockPrintJobs,
  PRINT_DOCUMENT_TYPES,
  mockIncomeReport,
  mockAccessLogs,
  mockAssets,
  mockExpenses,
  mockEmployees,
} from '../mockData/adminModules';

const delay = (ms = 280) => new Promise(r => setTimeout(r, ms));

let payments = [...mockPaymentsToday];
let dues = [...mockDues];
let refunds = [...mockRefunds];
let cashClosing = { ...mockCashClosing };
let printTemplate = { ...mockPrintTemplate };
let printJobs = [...mockPrintJobs];
let accessLogs = [...mockAccessLogs];
let patientSummaries = [...mockPatientSummaries];
let assets = mockAssets.map(a => ({ ...a, repairs: [...(a.repairs || [])] }));
let expenses = [...mockExpenses];
let employees = [...mockEmployees];

function daysUntil(isoDate) {
  if (!isoDate) return null;
  const target = new Date(`${isoDate}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
}

function maintenanceDueThisWeek() {
  return assets.filter(a => {
    const d = daysUntil(a.nextMaintenance);
    return d != null && d >= 0 && d <= 7;
  });
}

const rupees = n => Number(n) || 0;

function todayTotals() {
  const upi = payments.filter(p => p.mode === 'UPI').reduce((s, p) => s + rupees(p.amount), 0);
  const cash = payments.filter(p => p.mode === 'Cash').reduce((s, p) => s + rupees(p.amount), 0);
  return { upi, cash, total: upi + cash };
}

export async function getAdminOpsDashboard() {
  await delay();
  const { upi, cash } = todayTotals();
  const dueMaint = maintenanceDueThisWeek();
  const monthKey = new Date().toISOString().slice(0, 7);
  const monthExpenses = expenses
    .filter(e => String(e.date).startsWith(monthKey))
    .reduce((s, e) => s + rupees(e.amount), 0);
  return {
    ...adminDashboardOps,
    todayCollectionUpi: upi,
    todayCollectionCash: cash,
    duesPendingTotal: dues.reduce((s, d) => s + rupees(d.amount), 0),
    duesPendingCount: dues.length,
    maintenanceDueThisWeek: dueMaint.length,
    assetCount: assets.length,
    employeeCount: employees.length,
    monthExpenses,
    recentAccessLogs: accessLogs.slice(0, 5),
  };
}

export async function listTodayPayments() {
  await delay();
  const totals = todayTotals();
  return { payments: [...payments].sort((a, b) => b.collectedAt.localeCompare(a.collectedAt)), totals };
}

export async function recordPayment({ patientName, amount, mode, ref, note }) {
  await delay();
  const row = {
    id: `pay-${Date.now()}`,
    patientId: `p-new-${Date.now()}`,
    patientName: patientName || 'Walk-in',
    amount: rupees(amount),
    mode: mode === 'Cash' ? 'Cash' : 'UPI',
    ref: ref || '—',
    collectedAt: new Date().toISOString(),
    note: note || '',
  };
  payments = [row, ...payments];
  accessLogs = [
    {
      id: `log-${Date.now()}`,
      type: 'payment',
      label: `Recorded ${row.mode} payment ₹${row.amount} · ${row.patientName}`,
      at: row.collectedAt,
      by: 'Clinic Admin',
    },
    ...accessLogs,
  ];
  return row;
}

export async function listDues() {
  await delay();
  return [...dues];
}

export async function listRefunds() {
  await delay();
  return [...refunds];
}

export async function recordRefund({ patientName, amount, reason, paymentId }) {
  await delay();
  const row = {
    id: `ref-${Date.now()}`,
    paymentId: paymentId || null,
    patientName: patientName || 'Unknown',
    amount: rupees(amount),
    reason: reason || 'Refund',
    recordedAt: new Date().toISOString(),
    recordedBy: 'Clinic Admin',
  };
  refunds = [row, ...refunds];
  accessLogs = [
    {
      id: `log-${Date.now()}`,
      type: 'payment',
      label: `Refund ₹${row.amount} · ${row.patientName}`,
      at: row.recordedAt,
      by: 'Clinic Admin',
    },
    ...accessLogs,
  ];
  return row;
}

export async function getCashClosing() {
  await delay();
  const { cash, upi } = todayTotals();
  return {
    ...cashClosing,
    cashCollected: cash,
    upiTotal: upi,
    expectedCash: rupees(cashClosing.openingCash) + cash,
  };
}

export async function submitCashClosing({ countedCash, notes }) {
  await delay();
  const current = await getCashClosing();
  cashClosing = {
    ...current,
    countedCash: rupees(countedCash),
    notes: notes || '',
    closed: true,
    closedAt: new Date().toISOString(),
    closedBy: 'Clinic Admin',
  };
  return { ...cashClosing };
}

export async function listPatientOverview() {
  await delay();
  const activeTreatments = patientSummaries.filter(p => p.activeTreatment).length;
  const withDues = patientSummaries.filter(p => p.dues > 0).length;
  return {
    stats: {
      total: patientSummaries.length,
      active: patientSummaries.filter(p => p.status === 'active').length,
      activeTreatments,
      withDues,
      duesTotal: patientSummaries.reduce((s, p) => s + rupees(p.dues), 0),
    },
    patients: [...patientSummaries],
  };
}

export async function getPatientAdminRecord(patientId) {
  await delay();
  const record =
    mockPatientRecords[patientId] ||
    (() => {
      const summary = patientSummaries.find(p => p.id === patientId);
      if (!summary) return null;
      return {
        id: summary.id,
        name: summary.name,
        code: summary.code,
        phone: summary.phone,
        email: '—',
        dob: '—',
        gender: '—',
        bloodGroup: '—',
        address: '—',
        emergencyContact: '—',
        assignedDoctor: '—',
        activeTreatment: summary.treatmentLabel,
        dues: summary.dues,
        recentAppointments: [],
        prescriptions: [],
      };
    })();

  if (!record) {
    const err = new Error('Patient not found');
    throw err;
  }

  accessLogs = [
    {
      id: `log-${Date.now()}`,
      type: 'patient',
      label: `Opened patient ${record.name}`,
      at: new Date().toISOString(),
      by: 'Clinic Admin',
    },
    ...accessLogs,
  ];

  return { ...record };
}

export async function getPrintTemplate() {
  await delay();
  return { ...printTemplate };
}

export async function savePrintTemplate(patch) {
  await delay();
  printTemplate = { ...printTemplate, ...patch };
  return { ...printTemplate };
}

export function listPrintDocumentTypes() {
  return PRINT_DOCUMENT_TYPES;
}

export async function listPrintJobs() {
  await delay();
  return [...printJobs];
}

export async function createPrintJob({ documentType, entityLabel, reprint = false }) {
  await delay();
  const typeMeta = PRINT_DOCUMENT_TYPES.find(t => t.id === documentType);
  const row = {
    id: `pj-${Date.now()}`,
    documentType,
    label: typeMeta?.label || documentType,
    entityLabel: entityLabel || 'Untitled',
    printedBy: 'Clinic Admin',
    printedAt: new Date().toISOString(),
    reprint: !!reprint,
  };
  printJobs = [row, ...printJobs];
  return row;
}

export async function getIncomeReport() {
  await delay();
  return {
    months: [...mockIncomeReport],
    note: 'Expenses, salary totals and equipment usage appear after Phase 2–3.',
  };
}

export async function listAccessLogs() {
  await delay();
  return [...accessLogs];
}

export async function listAssets() {
  await delay();
  const due = maintenanceDueThisWeek().map(a => a.id);
  return {
    assets: assets.map(a => ({
      ...a,
      daysToMaintenance: daysUntil(a.nextMaintenance),
      maintenanceDueSoon: due.includes(a.id),
    })),
    stats: {
      total: assets.length,
      active: assets.filter(a => a.status === 'Active').length,
      needsRepair: assets.filter(a => a.status !== 'Active').length,
      maintenanceDueThisWeek: due.length,
    },
  };
}

export async function getAsset(assetId) {
  await delay();
  const asset = assets.find(a => a.id === assetId);
  if (!asset) throw new Error('Asset not found');
  return {
    ...asset,
    daysToMaintenance: daysUntil(asset.nextMaintenance),
    linkedExpenses: expenses.filter(e => e.assetId === assetId),
  };
}

export async function addAssetRepair(assetId, { date, cost, vendor, note }) {
  await delay();
  const asset = assets.find(a => a.id === assetId);
  if (!asset) throw new Error('Asset not found');
  const repair = {
    id: `rep-${Date.now()}`,
    date: date || new Date().toISOString().slice(0, 10),
    cost: rupees(cost),
    vendor: vendor || 'Vendor',
    note: note || '',
  };
  asset.repairs = [repair, ...(asset.repairs || [])];
  const expense = {
    id: `exp-${Date.now()}`,
    title: `Repair · ${asset.name}`,
    category: 'Maintenance',
    amount: repair.cost,
    recurring: false,
    date: repair.date,
    paymentMode: 'Cash',
    assetId,
    billPhoto: false,
    note: `Auto from repair · ${repair.vendor}`,
  };
  expenses = [expense, ...expenses];
  return { asset: { ...asset }, expense };
}

export async function listExpenses() {
  await delay();
  const monthKey = new Date().toISOString().slice(0, 7);
  const monthTotal = expenses
    .filter(e => String(e.date).startsWith(monthKey))
    .reduce((s, e) => s + rupees(e.amount), 0);
  return {
    expenses: [...expenses].sort((a, b) => String(b.date).localeCompare(String(a.date))),
    stats: {
      total: expenses.length,
      monthTotal,
      recurring: expenses.filter(e => e.recurring).length,
      oneTime: expenses.filter(e => !e.recurring).length,
    },
  };
}

export async function recordExpense(payload) {
  await delay();
  const row = {
    id: `exp-${Date.now()}`,
    title: payload.title || 'Expense',
    category: payload.category || 'Purchases',
    amount: rupees(payload.amount),
    recurring: !!payload.recurring,
    date: payload.date || new Date().toISOString().slice(0, 10),
    paymentMode: payload.paymentMode === 'Cash' ? 'Cash' : 'UPI',
    assetId: payload.assetId || null,
    billPhoto: !!payload.billPhoto,
    note: payload.note || '',
  };
  expenses = [row, ...expenses];
  return row;
}

export async function listEmployees() {
  await delay();
  return {
    employees: [...employees],
    stats: {
      total: employees.length,
      employee: employees.filter(e => e.category === 'Employee').length,
      intern: employees.filter(e => e.category === 'Intern').length,
      temp: employees.filter(e => e.category === 'Temp').length,
    },
  };
}

export async function getEmployee(employeeId) {
  await delay();
  const row = employees.find(e => e.id === employeeId);
  if (!row) throw new Error('Employee not found');
  return { ...row };
}

export async function createAsset(payload) {
  await delay();
  const row = {
    id: `ast-${Date.now()}`,
    name: payload.name || 'New asset',
    category: payload.category || 'Purchases',
    quantity: Number(payload.quantity) || 1,
    location: payload.location || 'Clinic',
    purchaseDate: payload.purchaseDate || new Date().toISOString().slice(0, 10),
    cost: rupees(payload.cost),
    status: payload.status || 'Active',
    warrantyDate: payload.warrantyDate || '',
    maintenanceIntervalDays: Number(payload.maintenanceIntervalDays) || 90,
    nextMaintenance: payload.nextMaintenance || new Date().toISOString().slice(0, 10),
    linkedEquipmentId: payload.linkedEquipmentId || null,
    repairs: [],
  };
  assets = [row, ...assets];
  return row;
}

export async function createEmployee(payload) {
  await delay();
  const category = payload.category || 'Employee';
  const row = {
    id: `emp-${Date.now()}`,
    name: payload.name || 'New staff',
    dob: payload.dob || '',
    gender: payload.gender || '',
    contact: payload.contact || '',
    category,
    salary: category === 'Intern' ? null : rupees(payload.salary),
    stipend: category === 'Intern' ? rupees(payload.stipend || payload.salary) : null,
    shift: payload.shift || 'Morning',
    joinedOn: payload.joinedOn || new Date().toISOString().slice(0, 10),
    status: 'Active',
    roleLabel: payload.roleLabel || 'Staff',
  };
  employees = [row, ...employees];
  return row;
}

export async function createDue(payload) {
  await delay();
  const row = {
    id: `due-${Date.now()}`,
    patientId: `p-${Date.now()}`,
    patientName: payload.patientName || 'Patient',
    patientCode: payload.patientCode || 'PT-NEW',
    amount: rupees(payload.amount),
    lastVisit: payload.lastVisit || new Date().toISOString().slice(0, 10),
    note: payload.note || '',
  };
  dues = [row, ...dues];
  return row;
}

export async function addReportIncome({ label, amount }) {
  await delay();
  // Mutate latest month income for demo feedback
  const months = [...mockIncomeReport];
  const last = { ...months[months.length - 1] };
  last.income = rupees(last.income) + rupees(amount);
  months[months.length - 1] = last;
  mockIncomeReport.splice(0, mockIncomeReport.length, ...months);
  accessLogs = [
    {
      id: `log-${Date.now()}`,
      type: 'payment',
      label: `Manual income · ${label || 'Adjustment'} · ₹${rupees(amount)}`,
      at: new Date().toISOString(),
      by: 'Clinic Admin',
    },
    ...accessLogs,
  ];
  return last;
}
