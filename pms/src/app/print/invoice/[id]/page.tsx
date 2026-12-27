import { notFound, redirect } from 'next/navigation';
import { PrintButton } from '@/components/print/PrintButton';
import { SellerHeader } from '@/components/print/SellerHeader';
import { getServerClient } from '@/lib/supabase/server';
import { getPropertyContext } from '@/lib/supabase/context';
import { isHousekeepingRole } from '@/lib/rooms/rules';
import { formatMoney } from '@/lib/finance/metrics';
import { formatDate } from '@/lib/reservations/dates';
import type { Invoice, InvoiceLine } from '@/types/accounting';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Fatura · AXON PMS' };
const DOC: Record<string, string> = { E_FATURA: 'e-Fatura', E_ARSIV: 'e-Arşiv Fatura', PAPER: 'Fatura' };

/**
 * Printable sales invoice. For PAPER invoices this is the document itself (on the hotel's pre-printed form if required);
 * for e-documents it is a preview: the legal copy is the one the integrator produces after GİB submission.
 */
export default async function PrintInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await getServerClient();
  if (!supabase) return <p className="p-6">Demo modunda yazdırma yok.</p>;
  const ctx = await getPropertyContext(supabase);
  if (isHousekeepingRole(ctx.role)) redirect('/housekeeping');
  const { data } = await supabase.from('invoices').select('*').eq('id', id).maybeSingle();
  if (!data || data.direction !== 'SALES') notFound();
  const inv = data as Invoice;
  const { data: l } = await supabase.from('invoice_lines').select('*').eq('invoice_id', id).order('line_no');
  const lines = (l ?? []) as InvoiceLine[];
  const m = (n: number) => formatMoney(Math.round(Number(n) * 100), inv.currency, 'tr');
  const vat = new Map<number, number>();
  for (const x of lines) vat.set(x.vat_rate, (vat.get(x.vat_rate) ?? 0) + Number(x.vat_amount));
  const preview = inv.doc_type !== 'PAPER' || inv.status !== 'ISSUED';
  return (
    <main className="min-h-screen bg-neutral-200 py-6 print:bg-white print:py-0">
      <PrintButton />
      <article className="print-sheet relative mx-auto max-w-[800px] p-8 shadow">
        {preview && <p className="mb-3 rounded border border-amber-500 bg-amber-50 px-3 py-1.5 text-[11.5px] text-amber-900">
          {inv.status === 'DRAFT' ? 'TASLAK — fatura henüz kesilmedi, mali değeri yoktur.' : inv.status === 'CANCELLED' ? 'İPTAL EDİLMİŞ FATURA' : 'Önizleme: yasal e-belge, entegratörün GİB\'e ilettiği nüshadır.'}
        </p>}
        <SellerHeader property={ctx.property} title={DOC[inv.doc_type] ?? 'Fatura'} subtitle={`No: ${inv.number ?? 'taslak'} · ${formatDate(inv.issue_date)}`} />
        <section className="mb-4 text-[12.5px]">
          <p className="font-semibold">Sayın {inv.buyer_name}</p>
          {inv.buyer_address && <p>{inv.buyer_address}</p>}
          <p>{inv.buyer_tax_office ? `Vergi dairesi: ${inv.buyer_tax_office} · ` : ''}{inv.buyer_tax_number ? `VKN/TCKN: ${inv.buyer_tax_number}` : ''}</p>
          {inv.provider_uuid && <p className="text-neutral-600">ETTN: {inv.provider_uuid}</p>}
        </section>
        <table>
          <thead><tr><th>#</th><th>Açıklama</th><th className="num">Miktar</th><th className="num">Birim fiyat</th><th className="num">İndirim</th><th className="num">KDV</th><th className="num">Tutar</th></tr></thead>
          <tbody>
            {lines.map((x) => (
              <tr key={x.id}><td>{x.line_no}</td><td>{x.description}</td><td className="num">{Number(x.quantity)} {x.unit}</td><td className="num">{m(x.unit_price)}</td>
                <td className="num">{x.discount_amount ? m(x.discount_amount) : ''}</td><td className="num">%{Math.round(x.vat_rate * 100)}</td><td className="num">{m(x.net_amount)}</td></tr>
            ))}
          </tbody>
        </table>
        <div className="ml-auto mt-3 w-[300px] text-[12.5px]">
          <p className="flex justify-between"><span>Mal / hizmet toplamı</span><span className="num">{m(inv.net_total)}</span></p>
          {[...vat].map(([r, v]) => <p key={r} className="flex justify-between"><span>KDV %{Math.round(r * 100)}</span><span className="num">{m(v)}</span></p>)}
          {Number(inv.lodging_tax_total) !== 0 && <p className="flex justify-between"><span>Konaklama vergisi</span><span className="num">{m(inv.lodging_tax_total)}</span></p>}
          <p className="flex justify-between border-t border-neutral-400 pt-1 font-bold"><span>Ödenecek tutar</span><span className="num">{m(inv.grand_total)}</span></p>
        </div>
        {inv.notes && <p className="mt-4 text-[12px]">Not: {inv.notes}</p>}
      </article>
    </main>
  );
}
