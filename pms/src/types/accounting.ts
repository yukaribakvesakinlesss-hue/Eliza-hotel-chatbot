/**
 * AXON PMS · accounting types (mirrors supabase/migrations/20261227000100_accounting_core.sql
 * and 20261227000200_invoices_expenses_stock.sql). Keep in sync with every migration.
 */

export const FOLIO_PAYMENT_METHODS = ['CASH', 'CARD', 'TRANSFER', 'CITY_LEDGER', 'MAIL_ORDER', 'OTA', 'OTHER'] as const;
export type FolioPaymentMethod = (typeof FOLIO_PAYMENT_METHODS)[number];

export const REGISTER_KINDS = ['CASH', 'BANK', 'POS', 'ONLINE'] as const;
export type RegisterKind = (typeof REGISTER_KINDS)[number];

export const ACCOUNT_KINDS = ['AGENCY', 'CHANNEL', 'COMPANY', 'SUPPLIER', 'STAFF', 'OTHER'] as const;
export type AccountKind = (typeof ACCOUNT_KINDS)[number];

export const INVOICE_DOC_TYPES = ['E_FATURA', 'E_ARSIV', 'PAPER'] as const;
export type InvoiceDocType = (typeof INVOICE_DOC_TYPES)[number];
export type InvoiceStatus = 'DRAFT' | 'ISSUED' | 'CANCELLED';
export type ProviderStatus = 'NOT_APPLICABLE' | 'NOT_CONFIGURED' | 'QUEUED' | 'DEMO' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'ERROR' | 'CANCEL_PENDING' | 'CANCELLED';

export const EXPENSE_ACCOUNTS = ['EXP_FB_COST', 'EXP_SUPPLIES', 'EXP_LAUNDRY', 'EXP_UTILITIES', 'EXP_MAINTENANCE', 'EXP_PAYROLL', 'EXP_MARKETING',
  'EXP_ADMIN', 'EXP_RENT', 'EXP_TAX_FEES', 'EXP_OTHER', 'ROOMS_COMMISSIONS'] as const;
export type ExpenseAccount = (typeof EXPENSE_ACCOUNTS)[number];

export const STOCK_CATEGORIES = ['MINIBAR', 'FOOD', 'BEVERAGE', 'CLEANING', 'AMENITY', 'LINEN', 'TECHNICAL', 'OTHER'] as const;
export const STAFF_DEPARTMENTS = ['FRONT_OFFICE', 'HOUSEKEEPING', 'KITCHEN', 'SERVICE', 'MAINTENANCE', 'MANAGEMENT', 'OTHER'] as const;

export type CashRegister = {
  id: string; organization_id: string; property_id: string; name: string; kind: RegisterKind; currency: string;
  iban: string | null; is_active: boolean; sort_order: number; created_at: string; updated_at: string;
};
export type CashRegisterBalance = {
  register_id: string; property_id: string; organization_id: string; name: string; kind: RegisterKind; currency: string;
  is_active: boolean; balance: number; base_balance: number;
};
export type ExchangeRate = {
  id: number; organization_id: string; property_id: string; rate_date: string; currency: string; rate: number;
  source: 'MANUAL' | 'TCMB'; created_by: string | null; created_at: string;
};
export type LedgerAccount = {
  id: string; organization_id: string; property_id: string; code: string; kind: AccountKind; name: string;
  tax_office: string | null; tax_number: string | null; address: string | null; city: string | null; country: string | null;
  email: string | null; phone: string | null; contact_name: string | null; channel_code: string | null;
  credit_limit: number | null; payment_term_days: number | null; notes: string | null; is_active: boolean;
  created_by: string | null; created_at: string; updated_at: string;
};
export type LedgerAccountBalance = {
  account_id: string; property_id: string; organization_id: string; kind: AccountKind; code: string; name: string;
  balance: number; debit: number; credit: number; last_entry_date: string | null;
};
export type LedgerEntryKind = 'FOLIO_TRANSFER' | 'COLLECTION' | 'PAYMENT_OUT' | 'SALES_INVOICE' | 'PURCHASE_INVOICE' | 'PAYROLL' | 'OPENING' | 'ADJUSTMENT' | 'REVERSAL';
export type LedgerEntry = {
  id: number; organization_id: string; property_id: string; account_id: string; entry_date: string; kind: LedgerEntryKind;
  description: string; amount: number; orig_currency: string | null; orig_amount: number | null; fx_rate: number | null;
  reservation_id: string | null; folio_txn_id: number | null; reverses_id: number | null; idempotency_key: string | null;
  created_by: string | null; created_at: string;
};
export type CashMovementKind = 'FOLIO_PAYMENT' | 'FOLIO_REFUND' | 'COLLECTION' | 'PAYMENT_OUT' | 'EXPENSE' | 'SALARY' | 'ADVANCE' | 'TRANSFER'
  | 'OPENING' | 'ADJUSTMENT' | 'OTHER_IN' | 'OTHER_OUT' | 'REVERSAL';
export type CashMovement = {
  id: number; organization_id: string; property_id: string; register_id: string; movement_date: string; kind: CashMovementKind;
  description: string; amount: number; base_amount: number; fx_rate: number; folio_txn_id: number | null; ledger_entry_id: number | null;
  transfer_group: string | null; reverses_id: number | null; idempotency_key: string | null; expense_account: string | null;
  vat_amount: number | null; created_by: string | null; created_at: string;
};
export type Invoice = {
  id: string; organization_id: string; property_id: string; direction: 'SALES' | 'PURCHASE'; doc_type: InvoiceDocType;
  source: 'FOLIO' | 'BATCH' | 'MANUAL'; status: InvoiceStatus; number: string | null; issue_date: string; due_date: string | null;
  account_id: string | null; reservation_id: string | null; buyer_name: string; buyer_tax_number: string | null;
  buyer_tax_office: string | null; buyer_address: string | null; buyer_country: string | null; buyer_email: string | null;
  currency: string; net_total: number; vat_total: number; lodging_tax_total: number; grand_total: number; notes: string | null;
  provider_status: ProviderStatus; provider_uuid: string | null; provider_message: string | null; provider_attempts: number;
  ledger_entry_id: number | null; issued_at: string | null; issued_by: string | null; cancelled_at: string | null;
  cancelled_by: string | null; cancel_reason: string | null; created_by: string | null; created_at: string; updated_at: string;
};
export type InvoiceLine = {
  id: number; invoice_id: string; property_id: string; line_no: number; description: string; quantity: number;
  unit: 'ADET' | 'GECE' | 'KG' | 'LT' | 'PAKET' | 'SAAT' | 'HIZMET'; unit_price: number; discount_amount: number; net_amount: number;
  vat_rate: number; vat_amount: number; lodging_tax_rate: number; lodging_tax_amount: number; account_code: string; stock_item_id: string | null;
};
export type InvoiceFolioTxn = { invoice_id: string; folio_txn_id: number };
export type StaffProfile = {
  account_id: string; property_id: string; organization_id: string; position: string | null; department: string | null;
  start_date: string | null; end_date: string | null; monthly_salary: number | null; iban: string | null; user_id: string | null; updated_at: string;
};
export type StockItem = {
  id: string; organization_id: string; property_id: string; code: string; name: string; category: string; unit: string;
  sale_price: number | null; sale_vat_rate: number; revenue_account: string; min_quantity: number | null; is_active: boolean;
  created_at: string; updated_at: string;
};
export type StockMovement = {
  id: number; organization_id: string; property_id: string; item_id: string; movement_date: string;
  kind: 'PURCHASE' | 'IN' | 'SALE' | 'CONSUME' | 'WASTE' | 'COUNT' | 'REVERSAL'; quantity: number; unit_cost: number | null;
  invoice_line_id: number | null; folio_txn_id: number | null; reverses_id: number | null; note: string | null;
  created_by: string | null; created_at: string;
};
export type StockLevel = {
  item_id: string; property_id: string; organization_id: string; code: string; name: string; category: string; unit: string;
  sale_price: number | null; min_quantity: number | null; is_active: boolean; quantity: number; last_cost: number | null;
};
export type AccountingOverview = {
  currency: string;
  revenue: Record<string, number>;
  taxes: Record<string, number>;
  collections: Record<string, number>;
  expenses: Record<string, number>;
  cash: { register_id: string; name: string; kind: RegisterKind; currency: string; balance: number; base_balance: number }[];
  receivables: number;
  payables: number;
  open_guest_balances: number;
  invoices: { sales_count: number; sales_total: number; purchase_count: number; purchase_total: number; uninvoiced_stays: number; provider_problems: number };
};

/** Invoice / seller settings stored on properties. */
export type PropertyInvoiceSettings = {
  legal_name: string | null; tax_office: string | null; tax_number: string | null; address_line: string | null;
  invoice_prefix_efatura: string; invoice_prefix_earsiv: string; invoice_prefix_paper: string;
  einvoice_provider: 'NONE' | 'DEMO' | 'UYUMSOFT' | 'IZIBIZ' | 'EDM' | 'LOGO' | 'TURKCELL' | 'OTHER';
};
