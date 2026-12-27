import { NextResponse, type NextRequest } from 'next/server';
import { parseAccountingAction, parseInvoiceSettings } from '@/lib/accounting/actions';
import { mapDbError, parseUuid } from '@/lib/reservations/api';
import { errorResponse, readJson, withReservationApi } from '@/lib/reservations/server';
import { buildUblTr } from '@/lib/einvoice/ubl';
import { sendUbl } from '@/lib/einvoice/provider';
import type { Invoice, InvoiceLine } from '@/types/accounting';
import type { Property } from '@/types/database';

export const dynamic = 'force-dynamic';
const ok = (body: Record<string, unknown>) => NextResponse.json(body, { headers: { 'Cache-Control': 'no-store' } });

/**
 * POST /api/accounting  { action, ...fields }
 *   Every action calls one checked database function (see src/lib/accounting/actions.ts); success is reported only with
 *   what the database returned. Extra actions handled here:
 *   { action: 'settings', propertyId, legal_name, tax_number, … }  seller / invoice settings (owners, managers)
 *   { action: 'invoice_send', invoiceId }                           send an issued e-invoice to the integrator
 */
export async function POST(req: NextRequest) {
  return withReservationApi(req, async (supabase) => {
    const body = (await readJson(req)) as Record<string, unknown> | null;

    if (body?.action === 'settings') {
      const p = parseInvoiceSettings(body);
      if (!p.ok) return errorResponse(p.error);
      const { data, error } = await supabase.from('properties').update(p.value.patch as Partial<Property>).eq('id', p.value.propertyId).select('id').maybeSingle();
      if (error) return errorResponse({ status: 422, code: 'INVALID_FIELD', message: 'Fatura bilgileri kaydedilemedi; alanları kontrol edin.' });
      if (!data) return errorResponse({ status: 403, code: 'FORBIDDEN', message: 'Fatura ayarlarını yalnızca otel sahibi veya yönetici değiştirebilir.' });
      return ok({ saved: true });
    }

    if (body?.action === 'invoice_send') {
      const id = parseUuid(typeof body.invoiceId === 'string' ? body.invoiceId : '');
      if (!id.ok) return errorResponse(id.error);
      const { data: inv } = await supabase.from('invoices').select('*').eq('id', id.value).maybeSingle();
      if (!inv) return errorResponse({ status: 404, code: 'INV_NOT_FOUND', message: 'Fatura bulunamadı.' });
      const invoice = inv as Invoice;
      if (invoice.status !== 'ISSUED' || invoice.direction !== 'SALES' || invoice.doc_type === 'PAPER')
        return errorResponse({ status: 422, code: 'INV_NOT_ELECTRONIC', message: 'Yalnızca kesilmiş e-fatura / e-arşiv gönderilir.' });
      if (invoice.provider_status === 'SENT' || invoice.provider_status === 'ACCEPTED')
        return errorResponse({ status: 409, code: 'INV_ALREADY_SENT', message: 'Fatura zaten entegratöre gönderildi.' });
      const [{ data: lines }, { data: prop }] = await Promise.all([
        supabase.from('invoice_lines').select('*').eq('invoice_id', invoice.id).order('line_no'),
        supabase.from('properties').select('*').eq('id', invoice.property_id).maybeSingle()
      ]);
      if (!prop) return errorResponse({ status: 404, code: 'INV_NOT_FOUND', message: 'Otel bulunamadı.' });
      let xml: string;
      try {
        xml = buildUblTr(invoice, (lines ?? []) as InvoiceLine[], prop);
      } catch (e) {
        return errorResponse({ status: 422, code: 'INV_XML', message: e instanceof Error ? e.message : 'Fatura belgesi oluşturulamadı.' });
      }
      const result = await sendUbl(xml, prop.einvoice_provider);
      const { data: saved, error } = await supabase.rpc('invoice_provider_result', {
        p_invoice_id: invoice.id, p_status: result.status, p_message: result.message, p_provider_number: result.providerNumber ?? null
      });
      if (error) return errorResponse(mapDbError(error));
      return ok({ invoice: saved, result: { status: result.status, message: result.message } });
    }

    const parsed = parseAccountingAction(body);
    if (!parsed.ok) return errorResponse(parsed.error);
    // the generic call: one action → one database function with validated named arguments
    const { data, error } = await (supabase.rpc as unknown as (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string; code?: string } | null }>)(
      parsed.value.rpc, parsed.value.args);
    if (error) return errorResponse(mapDbError(error));
    if (data === null && parsed.value.name !== 'invoice_delete' && parsed.value.name !== 'stock_move') return errorResponse(mapDbError(null));
    return ok({ result: data });
  });
}
