/**
 * Accounting API: request validation. Every action maps to exactly one checked database function;
 * the database repeats every rule (amounts, permissions, tenancy), this layer only rejects malformed input early.
 */
import type { ApiError } from '@/lib/reservations/api';

type Kind = 'uuid' | 'uuids' | 'money' | 'signedMoney' | 'qty' | 'rate' | 'int' | 'text' | 'longText' | 'date' | 'code' | 'object' | 'array' | 'bool' | 'key';
type Field = { arg: string; kind: Kind; required?: boolean };
export type ActionSpec = { rpc: string; fields: Record<string, Field> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const CODE = /^[A-Z_]{2,40}$/;
const KEY = /^[A-Za-z0-9_-]{8,100}$/;

const f = (arg: string, kind: Kind, required = false): Field => ({ arg, kind, required });

export const ACTIONS: Record<string, ActionSpec> = {
  fx_set: { rpc: 'set_exchange_rates', fields: { propertyId: f('p_property_id', 'uuid', true), date: f('p_rate_date', 'date', true), rates: f('p_rates', 'object', true) } },
  account_upsert: { rpc: 'upsert_ledger_account', fields: { propertyId: f('p_property_id', 'uuid', true), data: f('p_data', 'object', true), accountId: f('p_account_id', 'uuid') } },
  account_cash: {
    rpc: 'post_account_cash',
    fields: {
      accountId: f('p_account_id', 'uuid', true), direction: f('p_direction', 'code', true), amount: f('p_amount', 'money', true),
      registerId: f('p_register_id', 'uuid', true), date: f('p_entry_date', 'date'), description: f('p_description', 'text'),
      currency: f('p_currency', 'code'), idempotencyKey: f('p_idempotency_key', 'key', true)
    }
  },
  account_adjust: {
    rpc: 'post_account_adjustment',
    fields: { accountId: f('p_account_id', 'uuid', true), amount: f('p_amount', 'signedMoney', true), kind: f('p_kind', 'code'), date: f('p_entry_date', 'date'), description: f('p_description', 'text') }
  },
  ledger_reverse: { rpc: 'reverse_ledger_entry', fields: { entryId: f('p_entry_id', 'int', true), reason: f('p_reason', 'text') } },
  cash_post: {
    rpc: 'post_cash_movement',
    fields: {
      registerId: f('p_register_id', 'uuid', true), kind: f('p_kind', 'code', true), amount: f('p_amount', 'signedMoney', true),
      description: f('p_description', 'text', true), date: f('p_movement_date', 'date'), targetRegisterId: f('p_target_register_id', 'uuid'),
      idempotencyKey: f('p_idempotency_key', 'key', true)
    }
  },
  cash_reverse: { rpc: 'reverse_cash_movement', fields: { movementId: f('p_movement_id', 'int', true), reason: f('p_reason', 'text') } },
  register_upsert: {
    rpc: 'upsert_cash_register',
    fields: {
      propertyId: f('p_property_id', 'uuid', true), name: f('p_name', 'text', true), kind: f('p_kind', 'code', true), currency: f('p_currency', 'code'),
      iban: f('p_iban', 'text'), isActive: f('p_is_active', 'bool'), registerId: f('p_register_id', 'uuid')
    }
  },
  billing: { rpc: 'set_reservation_billing', fields: { reservationId: f('p_reservation_id', 'uuid', true), responsibility: f('p_responsibility', 'code', true), accountId: f('p_account_id', 'uuid') } },
  invoice_folio: {
    rpc: 'create_folio_invoice',
    fields: { reservationId: f('p_reservation_id', 'uuid', true), buyer: f('p_buyer', 'object'), docType: f('p_doc_type', 'code'), accountId: f('p_account_id', 'uuid') }
  },
  invoice_batch: {
    rpc: 'create_batch_invoice',
    fields: { accountId: f('p_account_id', 'uuid', true), reservationIds: f('p_reservation_ids', 'uuids', true), docType: f('p_doc_type', 'code'), transferBalances: f('p_transfer_balances', 'bool') }
  },
  invoice_manual: { rpc: 'create_manual_invoice', fields: { propertyId: f('p_property_id', 'uuid', true), header: f('p_header', 'object', true), lines: f('p_lines', 'array', true) } },
  invoice_issue: { rpc: 'issue_invoice', fields: { invoiceId: f('p_invoice_id', 'uuid', true) } },
  invoice_delete: { rpc: 'delete_invoice_draft', fields: { invoiceId: f('p_invoice_id', 'uuid', true) } },
  invoice_cancel: { rpc: 'cancel_invoice', fields: { invoiceId: f('p_invoice_id', 'uuid', true), reason: f('p_reason', 'text', true) } },
  expense: {
    rpc: 'post_expense',
    fields: {
      registerId: f('p_register_id', 'uuid', true), accountCode: f('p_account_code', 'code', true), amount: f('p_amount', 'money', true),
      description: f('p_description', 'text', true), vatRate: f('p_vat_rate', 'rate'), date: f('p_expense_date', 'date'), idempotencyKey: f('p_idempotency_key', 'key', true)
    }
  },
  staff_upsert: { rpc: 'upsert_staff', fields: { propertyId: f('p_property_id', 'uuid', true), data: f('p_data', 'object', true), accountId: f('p_account_id', 'uuid') } },
  payroll: { rpc: 'post_payroll', fields: { accountId: f('p_account_id', 'uuid', true), period: f('p_period', 'date', true), amount: f('p_amount', 'money'), description: f('p_description', 'text') } },
  staff_pay: {
    rpc: 'pay_staff',
    fields: {
      accountId: f('p_account_id', 'uuid', true), amount: f('p_amount', 'money', true), registerId: f('p_register_id', 'uuid', true), kind: f('p_kind', 'code', true),
      date: f('p_pay_date', 'date'), description: f('p_description', 'text'), idempotencyKey: f('p_idempotency_key', 'key', true)
    }
  },
  stock_upsert: { rpc: 'upsert_stock_item', fields: { propertyId: f('p_property_id', 'uuid', true), data: f('p_data', 'object', true), itemId: f('p_item_id', 'uuid') } },
  stock_move: {
    rpc: 'post_stock_movement',
    fields: { itemId: f('p_item_id', 'uuid', true), kind: f('p_kind', 'code', true), quantity: f('p_quantity', 'qty', true), note: f('p_note', 'text'), unitCost: f('p_unit_cost', 'money'), date: f('p_movement_date', 'date') }
  }
};

export type ParsedAction = { name: string; rpc: string; args: Record<string, unknown> };

const bad = (message: string, code = 'BAD_REQUEST'): { ok: false; error: ApiError } => ({ ok: false, error: { status: 400, code, message } });

function check(kind: Kind, v: unknown): unknown | undefined {
  switch (kind) {
    case 'uuid': return typeof v === 'string' && UUID.test(v) ? v.toLowerCase() : undefined;
    case 'uuids': return Array.isArray(v) && v.length > 0 && v.length <= 500 && v.every((x) => typeof x === 'string' && UUID.test(x)) ? v : undefined;
    case 'money': return typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 10_000_000 && Math.abs(Math.round(v * 100) - v * 100) < 1e-6 ? v : undefined;
    case 'signedMoney': return typeof v === 'number' && Number.isFinite(v) && v !== 0 && Math.abs(v) <= 10_000_000 && Math.abs(Math.round(v * 100) - v * 100) < 1e-6 ? v : undefined;
    case 'qty': return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1_000_000 ? v : undefined;
    case 'rate': return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 0.5 ? v : undefined;
    case 'int': return typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : undefined;
    case 'text': return typeof v === 'string' && v.trim().length > 0 && v.length <= 300 ? v.trim() : undefined;
    case 'longText': return typeof v === 'string' && v.length <= 2000 ? v : undefined;
    case 'date': return typeof v === 'string' && DATE.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) ? v : undefined;
    case 'code': return typeof v === 'string' && CODE.test(v.toUpperCase()) ? v.toUpperCase() : undefined;
    case 'object': return v !== null && typeof v === 'object' && !Array.isArray(v) && JSON.stringify(v).length <= 10_000 ? v : undefined;
    case 'array': return Array.isArray(v) && v.length > 0 && v.length <= 200 && v.every((x) => x !== null && typeof x === 'object' && !Array.isArray(x)) ? v : undefined;
    case 'bool': return typeof v === 'boolean' ? v : undefined;
    case 'key': return typeof v === 'string' && KEY.test(v) ? v : undefined;
  }
}

export function parseAccountingAction(body: unknown): { ok: true; value: ParsedAction } | { ok: false; error: ApiError } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return bad('Geçersiz istek gövdesi.');
  const b = body as Record<string, unknown>;
  const name = typeof b.action === 'string' ? b.action : '';
  const spec = Object.prototype.hasOwnProperty.call(ACTIONS, name) ? ACTIONS[name] : undefined;
  if (!spec) return bad('Bilinmeyen muhasebe işlemi.');
  const args: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(spec.fields)) {
    const raw = b[key];
    if (raw === undefined || raw === null || raw === '') {
      if (field.required) return bad(`Eksik alan: ${key}.`, 'MISSING_FIELD');
      continue;
    }
    const v = check(field.kind, raw);
    if (v === undefined) return bad(`Geçersiz alan: ${key}.`, 'INVALID_FIELD');
    args[field.arg] = v;
  }
  return { ok: true, value: { name, rpc: spec.rpc, args } };
}

/** Seller / invoice settings written to properties (owners and managers; RLS enforces it). */
export function parseInvoiceSettings(body: unknown): { ok: true; value: { propertyId: string; patch: Record<string, string | null> } } | { ok: false; error: ApiError } {
  if (!body || typeof body !== 'object') return bad('Geçersiz istek gövdesi.');
  const b = body as Record<string, unknown>;
  const propertyId = check('uuid', b.propertyId);
  if (typeof propertyId !== 'string') return bad('Otel seçilmedi.');
  const patch: Record<string, string | null> = {};
  const text = (k: string, max: number, re?: RegExp) => {
    if (!(k in b)) return true;
    const v = b[k];
    if (v === null || v === '') { patch[k] = null; return true; }
    if (typeof v !== 'string' || v.trim().length > max || (re && !re.test(v.trim()))) return false;
    patch[k] = v.trim();
    return true;
  };
  if (!text('legal_name', 200) || !text('tax_office', 80) || !text('tax_number', 11, /^[0-9]{10,11}$/) || !text('address_line', 400))
    return bad('Fatura bilgilerinden biri geçersiz (vergi no 10-11 hane).', 'INVALID_FIELD');
  for (const k of ['invoice_prefix_efatura', 'invoice_prefix_earsiv', 'invoice_prefix_paper']) {
    if (!(k in b)) continue;
    const v = typeof b[k] === 'string' ? (b[k] as string).trim().toUpperCase() : '';
    if (!/^[A-Z0-9]{3}$/.test(v)) return bad('Fatura seri ön eki 3 büyük harf veya rakam olmalı.', 'INVALID_FIELD');
    patch[k] = v;
  }
  if ('einvoice_provider' in b) {
    const v = String(b.einvoice_provider ?? '');
    if (!['NONE', 'DEMO', 'UYUMSOFT', 'IZIBIZ', 'EDM', 'LOGO', 'TURKCELL', 'OTHER'].includes(v)) return bad('Entegratör seçimi geçersiz.', 'INVALID_FIELD');
    patch.einvoice_provider = v;
  }
  if (Object.keys(patch).length === 0) return bad('Değişiklik yok.');
  return { ok: true, value: { propertyId, patch } };
}
