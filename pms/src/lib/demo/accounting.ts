/** Sample accounting data for the demo site (no database). Clearly fictional; amounts in the demo property's currency. */
import type { AccountingOverview, CashRegisterBalance, Invoice, LedgerAccountBalance, StockLevel } from '@/types/accounting';
import { demoProperty } from './data';

const P = demoProperty;
const base = { property_id: P.id, organization_id: P.organization_id };

export function demoAccounting(today: string) {
  const registers: CashRegisterBalance[] = [
    { register_id: 'd-reg-1', ...base, name: 'Merkez Kasa', kind: 'CASH', currency: P.currency, is_active: true, balance: 1840, base_balance: 1840 },
    { register_id: 'd-reg-2', ...base, name: 'Banka', kind: 'BANK', currency: P.currency, is_active: true, balance: 12650, base_balance: 12650 },
    { register_id: 'd-reg-3', ...base, name: 'POS', kind: 'POS', currency: P.currency, is_active: true, balance: 4320.5, base_balance: 4320.5 },
    { register_id: 'd-reg-4', ...base, name: 'Online tahsilat', kind: 'ONLINE', currency: P.currency, is_active: true, balance: 980, base_balance: 980 }
  ];
  const accounts: LedgerAccountBalance[] = [
    { account_id: 'd-acc-1', ...base, kind: 'CHANNEL', code: 'KNL-0001', name: 'Booking.com', balance: 3120, debit: 9800, credit: 6680, last_entry_date: today },
    { account_id: 'd-acc-2', ...base, kind: 'CHANNEL', code: 'KNL-0002', name: 'Expedia', balance: 1475, debit: 2950, credit: 1475, last_entry_date: today },
    { account_id: 'd-acc-3', ...base, kind: 'AGENCY', code: 'ACN-0001', name: 'Örnek Turizm Acentası', balance: 2240, debit: 2240, credit: 0, last_entry_date: today },
    { account_id: 'd-acc-4', ...base, kind: 'COMPANY', code: 'SRK-0001', name: 'Örnek Yazılım A.Ş.', balance: 860, debit: 1720, credit: 860, last_entry_date: today },
    { account_id: 'd-acc-5', ...base, kind: 'SUPPLIER', code: 'TDR-0001', name: 'Örnek Gıda Toptan', balance: -1340, debit: 600, credit: 1940, last_entry_date: today },
    { account_id: 'd-acc-6', ...base, kind: 'STAFF', code: 'PRS-0001', name: 'Resepsiyon Görevlisi (örnek)', balance: -1100, debit: 900, credit: 2000, last_entry_date: today }
  ];
  const inv = (i: number, extra: Partial<Invoice>): Invoice => ({
    id: `d-inv-${i}`, ...base, direction: 'SALES', doc_type: 'E_ARSIV', source: 'FOLIO', status: 'ISSUED', number: `AXA2026${String(i).padStart(9, '0')}`,
    issue_date: today, due_date: null, account_id: null, reservation_id: null, buyer_name: 'Örnek Misafir', buyer_tax_number: null, buyer_tax_office: null,
    buyer_address: null, buyer_country: 'TR', buyer_email: null, currency: P.currency, net_total: 220, vat_total: 22, lodging_tax_total: 4.4, grand_total: 246.4,
    notes: null, provider_status: 'DEMO', provider_uuid: null, provider_message: null, provider_attempts: 0, ledger_entry_id: null, issued_at: `${today}T10:00:00Z`,
    issued_by: null, cancelled_at: null, cancelled_by: null, cancel_reason: null, created_by: null, created_at: `${today}T10:00:00Z`, updated_at: `${today}T10:00:00Z`, ...extra
  });
  const invoices: Invoice[] = [
    inv(3, {}),
    inv(2, { doc_type: 'E_FATURA', source: 'BATCH', buyer_name: 'Örnek Turizm Acentası', buyer_tax_number: '1111111111', net_total: 2000, vat_total: 200, lodging_tax_total: 40, grand_total: 2240, number: 'AXF2026000000002' }),
    inv(1, { direction: 'PURCHASE', doc_type: 'E_FATURA', source: 'MANUAL', buyer_name: 'Örnek Gıda Toptan', number: 'GDA2026000001234', net_total: 1615, vat_total: 325, lodging_tax_total: 0, grand_total: 1940, provider_status: 'NOT_APPLICABLE' })
  ];
  const stock: StockLevel[] = [
    { item_id: 'd-st-1', ...base, code: 'SU05', name: 'Su 0,5 L', category: 'MINIBAR', unit: 'ADET', sale_price: 2, min_quantity: 24, is_active: true, quantity: 96, last_cost: 0.4 },
    { item_id: 'd-st-2', ...base, code: 'KOLA33', name: 'Kola 33 cl', category: 'MINIBAR', unit: 'ADET', sale_price: 4, min_quantity: 24, is_active: true, quantity: 18, last_cost: 1.1 },
    { item_id: 'd-st-3', ...base, code: 'SAMP', name: 'Şampuan (otel boy)', category: 'AMENITY', unit: 'ADET', sale_price: null, min_quantity: 100, is_active: true, quantity: 340, last_cost: 0.3 }
  ];
  const overview: AccountingOverview = {
    currency: P.currency,
    revenue: { ROOMS_TRANSIENT: 18450, ROOMS_ALLOWANCE: -620, FB_FOOD: 940, FB_BEVERAGE: 610 },
    taxes: { TAX_VAT: 1965, TAX_LODGING: 373.6 },
    collections: { CARD: 9800, CASH: 2100, TRANSFER: 3400, OTA: 4100, CITY_LEDGER: 2240 },
    expenses: { EXP_FB_COST: 1615, EXP_UTILITIES: 1280, EXP_PAYROLL: 6000, EXP_SUPPLIES: 410, ROOMS_COMMISSIONS: 1830 },
    cash: registers.map((r) => ({ register_id: r.register_id, name: r.name, kind: r.kind, currency: r.currency, balance: r.balance, base_balance: r.base_balance })),
    receivables: 7695, payables: 2440, open_guest_balances: 1310,
    invoices: { sales_count: 38, sales_total: 16920, purchase_count: 7, purchase_total: 4870, uninvoiced_stays: 3, provider_problems: 0 }
  };
  return { registers, accounts, invoices, stock, overview };
}
