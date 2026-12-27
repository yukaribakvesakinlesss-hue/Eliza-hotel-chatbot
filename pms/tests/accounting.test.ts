import { describe, expect, it, vi } from 'vitest';
import { ACTIONS, parseAccountingAction, parseInvoiceSettings } from '@/lib/accounting/actions';
import { buildUblTr } from '@/lib/einvoice/ubl';
import { sendUbl } from '@/lib/einvoice/provider';
import { mapDbError, parseFolioAction } from '@/lib/reservations/api';
import type { Invoice, InvoiceLine } from '@/types/accounting';

const U = '11111111-2222-4333-8444-555555555555';
const KEY = 'abcDEF12-3456';

describe('accounting API validation', () => {
  it('maps every action to one database function', () => {
    expect(Object.keys(ACTIONS).length).toBeGreaterThan(15);
    for (const a of Object.values(ACTIONS)) expect(a.rpc).toMatch(/^[a-z_]+$/);
  });
  it('accepts a valid expense and builds named arguments', () => {
    const r = parseAccountingAction({ action: 'expense', registerId: U, accountCode: 'exp_utilities', amount: 120.5, description: ' Elektrik ', vatRate: 0.2, idempotencyKey: KEY });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toEqual({ name: 'expense', rpc: 'post_expense', args: { p_register_id: U, p_account_code: 'EXP_UTILITIES', p_amount: 120.5, p_description: 'Elektrik', p_vat_rate: 0.2, p_idempotency_key: KEY } });
  });
  it('rejects unknown actions, prototype keys, missing and malformed fields', () => {
    expect(parseAccountingAction({ action: 'drop_table' }).ok).toBe(false);
    expect(parseAccountingAction({ action: 'constructor' }).ok).toBe(false);
    expect(parseAccountingAction({ action: 'expense', registerId: U, accountCode: 'EXP_OTHER', amount: 10, idempotencyKey: KEY }).ok).toBe(false); // no description
    expect(parseAccountingAction({ action: 'expense', registerId: 'x', accountCode: 'EXP_OTHER', amount: 10, description: 'a', idempotencyKey: KEY }).ok).toBe(false);
    expect(parseAccountingAction({ action: 'expense', registerId: U, accountCode: 'EXP_OTHER', amount: 10.005, description: 'a', idempotencyKey: KEY }).ok).toBe(false);
    expect(parseAccountingAction({ action: 'expense', registerId: U, accountCode: 'EXP_OTHER', amount: -5, description: 'a', idempotencyKey: KEY }).ok).toBe(false);
    expect(parseAccountingAction({ action: 'expense', registerId: U, accountCode: 'EXP_OTHER', amount: 5, description: 'a', vatRate: 0.9, idempotencyKey: KEY }).ok).toBe(false);
    expect(parseAccountingAction({ action: 'invoice_batch', accountId: U, reservationIds: [] }).ok).toBe(false);
    expect(parseAccountingAction({ action: 'invoice_manual', propertyId: U, header: {}, lines: ['x'] }).ok).toBe(false);
  });
  it('allows a signed amount only where a sign makes sense', () => {
    expect(parseAccountingAction({ action: 'account_adjust', accountId: U, amount: -250 }).ok).toBe(true);
    expect(parseAccountingAction({ action: 'account_cash', accountId: U, direction: 'IN', amount: -250, registerId: U, idempotencyKey: KEY }).ok).toBe(false);
  });
  it('validates seller settings', () => {
    expect(parseInvoiceSettings({ propertyId: U, tax_number: '123' }).ok).toBe(false);
    expect(parseInvoiceSettings({ propertyId: U, invoice_prefix_earsiv: 'ab' }).ok).toBe(false);
    expect(parseInvoiceSettings({ propertyId: U, einvoice_provider: 'HACK' }).ok).toBe(false);
    const ok = parseInvoiceSettings({ propertyId: U, legal_name: ' Otel A.Ş. ', tax_number: '1234567890', invoice_prefix_earsiv: 'abc', einvoice_provider: 'DEMO' });
    expect(ok.ok && ok.value.patch).toEqual({ legal_name: 'Otel A.Ş.', tax_number: '1234567890', invoice_prefix_earsiv: 'ABC', einvoice_provider: 'DEMO' });
  });
  it('turns accounting database errors into readable answers', () => {
    expect(mapDbError({ message: 'INV_SELLER_INFO: Önce otel bilgilerini girin.' })).toEqual({ status: 422, code: 'INV_SELLER_INFO', message: 'Önce otel bilgilerini girin.' });
    expect(mapDbError({ message: 'ACC_NOT_FOUND: Cari bulunamadı.' }).status).toBe(404);
    expect(mapDbError({ message: 'PAYROLL_EXISTS: 12.2026 ayı maaşı zaten tahakkuk etti.' }).status).toBe(409);
  });
});

describe('folio payment dialog', () => {
  it('accepts the extended payment types, currency, register, account and pay-all', () => {
    const r = parseFolioAction({ action: 'pay', type: 'PAYMENT', method: 'CITY_LEDGER', amount: 0, payAll: true, accountId: U, idempotencyKey: KEY });
    expect(r.ok && r.value).toMatchObject({ action: 'pay', method: 'CITY_LEDGER', payAll: true, accountId: U, registerId: null });
    expect(parseFolioAction({ action: 'pay', type: 'PAYMENT', method: 'CASH', amount: 50, currency: 'EUR', registerId: U, idempotencyKey: KEY }).ok).toBe(true);
  });
  it('rejects bad payments', () => {
    expect(parseFolioAction({ action: 'pay', type: 'EXTRA', method: 'CASH', amount: 5, idempotencyKey: KEY }).ok).toBe(false);
    expect(parseFolioAction({ action: 'pay', type: 'PAYMENT', method: 'BITCOIN', amount: 5, idempotencyKey: KEY }).ok).toBe(false);
    expect(parseFolioAction({ action: 'pay', type: 'PAYMENT', method: 'CASH', amount: 0, idempotencyKey: KEY }).ok).toBe(false);
    expect(parseFolioAction({ action: 'pay', type: 'PAYMENT', method: 'CASH', amount: 5, currency: 'eur', idempotencyKey: KEY }).ok).toBe(false);
    expect(parseFolioAction({ action: 'pay', type: 'PAYMENT', method: 'CASH', amount: 5 }).ok).toBe(false);
    expect(parseFolioAction({ action: 'sell_item', itemId: U, quantity: 0, idempotencyKey: KEY }).ok).toBe(false);
    expect(parseFolioAction({ action: 'sell_item', itemId: U, quantity: 2, idempotencyKey: KEY }).ok).toBe(true);
  });
});

const invoice = (extra: Partial<Invoice> = {}): Invoice => ({
  id: U, organization_id: U, property_id: U, direction: 'SALES', doc_type: 'E_ARSIV', source: 'FOLIO', status: 'ISSUED', number: 'AXA2026000000001',
  issue_date: '2026-12-27', due_date: null, account_id: null, reservation_id: U, buyer_name: 'Ayşe Yılmaz', buyer_tax_number: null, buyer_tax_office: null,
  buyer_address: null, buyer_country: 'TR', buyer_email: null, currency: 'TRY', net_total: 1000, vat_total: 100, lodging_tax_total: 20, grand_total: 1120,
  notes: 'Oda 101 <test> & "x"', provider_status: 'QUEUED', provider_uuid: '9f1c2b3a-1111-4222-8333-444455556666', provider_message: null, provider_attempts: 0,
  ledger_entry_id: null, issued_at: null, issued_by: null, cancelled_at: null, cancelled_by: null, cancel_reason: null, created_by: null, created_at: '', updated_at: '', ...extra
});
const line = (extra: Partial<InvoiceLine> = {}): InvoiceLine => ({
  id: 1, invoice_id: U, property_id: U, line_no: 1, description: 'Konaklama', quantity: 2, unit: 'GECE', unit_price: 500, discount_amount: 0, net_amount: 1000,
  vat_rate: 0.1, vat_amount: 100, lodging_tax_rate: 0.02, lodging_tax_amount: 20, account_code: 'ROOMS_TRANSIENT', stock_item_id: null, ...extra
});
const seller = { name: 'Otel', legal_name: 'Örnek Otelcilik A.Ş.', tax_office: 'Beyoğlu', tax_number: '1234567890', address_line: 'İstanbul',
  invoice_prefix_efatura: 'AXF', invoice_prefix_earsiv: 'AXA', invoice_prefix_paper: 'KGT', einvoice_provider: 'DEMO' as const };

describe('UBL-TR invoice document', () => {
  it('builds an e-Arşiv with KDV and konaklama vergisi subtotals that add up', () => {
    const xml = buildUblTr(invoice(), [line()], seller);
    expect(xml).toContain('<cbc:ProfileID>EARSIVFATURA</cbc:ProfileID>');
    expect(xml).toContain('<cbc:ID>AXA2026000000001</cbc:ID>');
    expect(xml).toContain('<cbc:UUID>9f1c2b3a-1111-4222-8333-444455556666</cbc:UUID>');
    expect(xml).toContain('<cbc:TaxTypeCode>0015</cbc:TaxTypeCode>');
    expect(xml).toContain('<cbc:TaxTypeCode>0059</cbc:TaxTypeCode>');
    expect(xml).toContain('<cbc:PayableAmount currencyID="TRY">1120.00</cbc:PayableAmount>');
    expect(xml).toContain('<cbc:TaxAmount currencyID="TRY">120.00</cbc:TaxAmount>');
    expect(xml).toContain('schemeID="TCKN">11111111111'); // individual without an ID number
    expect(xml).toContain('schemeID="VKN">1234567890');
    expect(xml).toContain('unitCode="DAY"');
  });
  it('escapes text so a buyer name or note cannot break the XML', () => {
    const xml = buildUblTr(invoice({ buyer_name: 'A&B <Ltd>', buyer_tax_number: '9876543210' }), [line()], seller);
    expect(xml).toContain('A&amp;B &lt;Ltd&gt;');
    expect(xml).toContain('Oda 101 &lt;test&gt; &amp; &quot;x&quot;');
    expect(xml).not.toContain('<Ltd>');
  });
  it('uses TEMELFATURA for e-Fatura and refuses drafts, purchases, paper and missing seller data', () => {
    expect(buildUblTr(invoice({ doc_type: 'E_FATURA', buyer_tax_number: '9876543210' }), [line()], seller)).toContain('TEMELFATURA');
    expect(() => buildUblTr(invoice({ status: 'DRAFT', number: null }), [line()], seller)).toThrow();
    expect(() => buildUblTr(invoice({ direction: 'PURCHASE' }), [line()], seller)).toThrow();
    expect(() => buildUblTr(invoice({ doc_type: 'PAPER' }), [line()], seller)).toThrow();
    expect(() => buildUblTr(invoice(), [line()], { ...seller, tax_number: null })).toThrow();
  });
});

describe('e-invoice sender', () => {
  const xml = '<Invoice/>';
  it('sends nothing without an integrator (DEMO)', async () => {
    const f = vi.fn();
    expect((await sendUbl(xml, 'UYUMSOFT', {}, f as unknown as typeof fetch)).status).toBe('DEMO');
    expect((await sendUbl(xml, 'DEMO', { EINVOICE_API_URL: 'https://x', EINVOICE_API_KEY: 'k' }, f as unknown as typeof fetch)).status).toBe('DEMO');
    expect(f).not.toHaveBeenCalled();
  });
  it('requires https and maps answers to SENT / REJECTED / ERROR', async () => {
    const env = { EINVOICE_API_URL: 'https://api.example.test/ubl', EINVOICE_API_KEY: 'secret' };
    expect((await sendUbl(xml, 'IZIBIZ', { ...env, EINVOICE_API_URL: 'http://x' })).status).toBe('ERROR');
    const ok = vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: 'alındı', invoiceNumber: 'GIB123' }), { status: 200 }));
    expect(await sendUbl(xml, 'IZIBIZ', env, ok as unknown as typeof fetch)).toEqual({ status: 'SENT', message: 'alındı', providerNumber: 'GIB123' });
    const call = ok.mock.calls[0]!;
    expect(call[0]).toBe(env.EINVOICE_API_URL);
    expect((call[1] as RequestInit).headers).toMatchObject({ Authorization: 'Bearer secret' });
    const bad = vi.fn().mockResolvedValue(new Response('{"error":"VKN hatalı"}', { status: 400 }));
    expect(await sendUbl(xml, 'IZIBIZ', env, bad as unknown as typeof fetch)).toEqual({ status: 'REJECTED', message: 'VKN hatalı' });
    const down = vi.fn().mockResolvedValue(new Response('', { status: 503 }));
    expect((await sendUbl(xml, 'IZIBIZ', env, down as unknown as typeof fetch)).status).toBe('ERROR');
    const net = vi.fn().mockRejectedValue(new Error('ECONNRESET'));
    expect((await sendUbl(xml, 'IZIBIZ', env, net as unknown as typeof fetch)).status).toBe('ERROR');
  });
});
