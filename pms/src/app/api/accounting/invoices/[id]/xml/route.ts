import { NextResponse, type NextRequest } from 'next/server';
import { parseUuid } from '@/lib/reservations/api';
import { errorResponse, withReservationApi } from '@/lib/reservations/server';
import { buildUblTr } from '@/lib/einvoice/ubl';
import type { Invoice, InvoiceLine } from '@/types/accounting';

export const dynamic = 'force-dynamic';

/** GET /api/accounting/invoices/:id/xml → UBL-TR file to upload at the integrator's portal (signed-in staff, same origin; RLS decides). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const raw = (await params).id;
  return withReservationApi(req, async (supabase) => {
    const id = parseUuid(raw);
    if (!id.ok) return errorResponse({ status: 404, code: 'INV_NOT_FOUND', message: 'Fatura bulunamadı.' });
    const { data: inv } = await supabase.from('invoices').select('*').eq('id', id.value).maybeSingle();
    if (!inv) return errorResponse({ status: 404, code: 'INV_NOT_FOUND', message: 'Fatura bulunamadı.' });
    const [{ data: lines }, { data: prop }] = await Promise.all([
      supabase.from('invoice_lines').select('*').eq('invoice_id', id.value).order('line_no'),
      supabase.from('properties').select('*').eq('id', (inv as Invoice).property_id).maybeSingle()
    ]);
    if (!prop) return errorResponse({ status: 404, code: 'INV_NOT_FOUND', message: 'Otel bulunamadı.' });
    try {
      const xml = buildUblTr(inv as Invoice, (lines ?? []) as InvoiceLine[], prop);
      return new NextResponse(xml, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Content-Disposition': `attachment; filename="${(inv as Invoice).number}.xml"`, 'Cache-Control': 'no-store' }
      });
    } catch (e) {
      return errorResponse({ status: 422, code: 'INV_XML', message: e instanceof Error ? e.message : 'Fatura dosyası üretilemedi.' });
    }
  });
}
