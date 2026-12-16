/* eslint-env jest */
import apiClient from '../src/services/apiClient';
import assetService, {
  fromApi as assetFromApi,
  statsFromApi as assetStats,
  toPayload as assetPayload,
  toRepairPayload,
} from '../src/services/assetService';
import expenseService, {
  fromApi as expenseFromApi,
  statsFromApi as expenseStats,
  toPayload as expensePayload,
} from '../src/services/expenseService';

jest.mock('../src/services/apiClient', () => ({
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
  patch: jest.fn(),
  delete: jest.fn(),
}));

const envelope = data => ({ data: { success: true, message: 'ok', data } });

afterEach(() => jest.clearAllMocks());

describe('assetService', () => {
  test('maps an asset with repairs and linked expenses', () => {
    const a = assetFromApi({
      asset_id: 7,
      name: 'Ceiling fan',
      category: 'Fans',
      quantity: 4,
      location: null,
      purchase_date: '2026-01-10',
      cost: '3200.50',
      status: 'Needs repair',
      warranty_until: '2027-01-10',
      maintenance_interval_days: 90,
      next_maintenance_date: '2026-12-20',
      days_to_maintenance: 4,
      maintenance_due_soon: true,
      linked_equipment_id: null,
      notes: null,
      repairs: [{ repair_id: 3, repair_date: '2026-12-01', cost: 450, vendor: 'Ravi', note: 'Capacitor', expense_id: 9 }],
      linked_expenses: [
        { expense_id: 9, title: 'Repair · Ceiling fan', category: 'Maintenance', amount: 450, expense_date: '2026-12-01', payment_mode: 'Cash' },
      ],
    });
    expect(a).toMatchObject({
      id: 7,
      location: '',
      cost: 3200.5,
      purchaseDate: '2026-01-10',
      warrantyDate: '2027-01-10',
      maintenanceIntervalDays: 90,
      nextMaintenance: '2026-12-20',
      daysToMaintenance: 4,
      maintenanceDueSoon: true,
      notes: '',
    });
    expect(a.repairs).toEqual([{ id: 3, date: '2026-12-01', cost: 450, vendor: 'Ravi', note: 'Capacitor', expenseId: 9 }]);
    expect(a.linkedExpenses).toEqual([
      { id: 9, title: 'Repair · Ceiling fan', category: 'Maintenance', amount: 450, date: '2026-12-01', paymentMode: 'Cash' },
    ]);
  });

  test('maps stats to camelCase with zero defaults', () => {
    expect(assetStats({ total: 5, active: 3, needs_repair: 2, maintenance_due_this_week: 1 })).toEqual({
      total: 5,
      active: 3,
      needsRepair: 2,
      maintenanceDueThisWeek: 1,
    });
    expect(assetStats(undefined)).toEqual({ total: 0, active: 0, needsRepair: 0, maintenanceDueThisWeek: 0 });
  });

  test('builds the create body, leaving out empty optional fields', () => {
    expect(
      assetPayload({ name: ' Bed ', category: 'Beds', quantity: '2', location: '', cost: '1500', warrantyDate: '2027-05-01' }),
    ).toEqual({ name: 'Bed', category: 'Beds', quantity: 2, cost: 1500, warranty_until: '2027-05-01' });
  });

  test('builds the repair body', () => {
    expect(toRepairPayload({ cost: '450', vendor: ' Ravi ', note: '', date: '2026-12-01' })).toEqual({
      repair_date: '2026-12-01',
      cost: 450,
      vendor: 'Ravi',
    });
  });

  test('list reads data.assets and asks for up to 100 rows', async () => {
    apiClient.get.mockResolvedValue(
      envelope({ assets: [{ asset_id: 1, name: 'AC', category: 'AC' }], stats: { total: 1 }, pagination: { page: 1 } }),
    );
    const res = await assetService.list();
    expect(apiClient.get).toHaveBeenCalledWith('/assets', { params: { limit: 100 } });
    expect(res.assets[0]).toMatchObject({ id: 1, name: 'AC' });
    expect(res.stats.total).toBe(1);
  });

  test('addRepair posts to the repairs route and maps the asset', async () => {
    apiClient.post.mockResolvedValue(
      envelope({ asset: { asset_id: 1, name: 'AC' }, repair: { repair_id: 2, repair_date: '2026-12-02', cost: 100 }, expense: { expense_id: 5 } }),
    );
    const res = await assetService.addRepair(1, { cost: '100' });
    expect(apiClient.post).toHaveBeenCalledWith('/assets/1/repairs', { cost: 100 });
    expect(res.asset.id).toBe(1);
    expect(res.repair).toMatchObject({ id: 2, date: '2026-12-02', cost: 100 });
  });
});

describe('expenseService', () => {
  test('maps an expense row', () => {
    expect(
      expenseFromApi({
        expense_id: 4,
        title: 'Power bill',
        category: 'Electricity',
        amount: '2450.00',
        is_recurring: true,
        expense_date: '2026-12-05',
        payment_mode: 'UPI',
        asset_id: null,
        has_bill: false,
        note: null,
      }),
    ).toEqual({
      id: 4,
      title: 'Power bill',
      category: 'Electricity',
      amount: 2450,
      recurring: true,
      date: '2026-12-05',
      paymentMode: 'UPI',
      assetId: null,
      billPhoto: false,
      note: '',
    });
  });

  test('maps stats to camelCase', () => {
    expect(expenseStats({ total: 6, month_total: '1200.5', recurring: 2, one_time: 4 })).toEqual({
      total: 6,
      monthTotal: 1200.5,
      recurring: 2,
      oneTime: 4,
    });
  });

  test('builds the create body from the screen form', () => {
    expect(
      expensePayload({ title: ' Paper ', amount: '120', category: 'Stationery', recurring: false, paymentMode: 'Cash', note: '' }),
    ).toEqual({ title: 'Paper', amount: 120, category: 'Stationery', is_recurring: false, payment_mode: 'Cash' });
    expect(expensePayload({ title: 'Fix', amount: '50', category: 'Maintenance', billPhoto: true, date: '2026-12-01', assetId: 3 }))
      .toMatchObject({ has_bill: true, expense_date: '2026-12-01', asset_id: 3 });
  });

  test('list reads data.expenses', async () => {
    apiClient.get.mockResolvedValue(envelope({ expenses: [{ expense_id: 1, title: 'Tea', amount: 30 }], stats: { month_total: 30 } }));
    const res = await expenseService.list({ limit: 1 });
    expect(apiClient.get).toHaveBeenCalledWith('/expenses', { params: { limit: 1 } });
    expect(res.expenses[0]).toMatchObject({ id: 1, title: 'Tea', amount: 30 });
    expect(res.stats.monthTotal).toBe(30);
  });
});
