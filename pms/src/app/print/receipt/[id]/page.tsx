import { notFound, redirect } from 'next/navigation';
import { PrintButton } from '@/components/print/PrintButton';
import { SellerHeader } from '@/components/print/SellerHeader';
import { getServerClient } from '@/lib/supabase/server';
import { getPropertyContext } from '@/lib/supabase/context';
import { isHousekeepingRole } from '@/lib/rooms/rules';
import { formatMoney, toCents } from '@/lib/finance/metrics';
import { formatDate } from '@/lib/reservations/dates';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Tahsilat fişi · AXON PMS' };
const METHOD: Record<string, string> = { CASH: 'Nakit', CARD: 'Kredi kartı', TRANSFER: 'Havale/EFT', CITY_LEDGER: 'Cari hesap', MAIL_ORDER: 'Mail order', OTA: 'Kanal', OTHER: 'Diğer' };

/** Tahsilat / iade fişi (makbuz) for one folio payment. Not a tax document: the invoice is issued separately. */
export default async function PrintReceipt({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,18}$/.test(id)) notFound();
  const supabase = await getServerClient();
  if (!supabase) return <p className="p-6">Demo modunda yazdırma yok.</p>;
  const ctx = await getPropertyContext(supabase);
  if (isHousekeepingRole(ctx.role)) redirect('/housekeeping');
  const { data: t } = await supabase.from('folio_transactions').select('*').eq('id', Number(id)).maybeSingle();
  if (!t || (t.txn_type !== 'PAYMENT' && t.txn_type !== 'REFUND')) notFound();
  const [{ data: res }, { data: guest }, { data: folio }, { data: reg }] = await Promise.all([
    supabase.from('reservations').select('code, check_in, check_out, room_id').eq('id', t.reservation_id).maybeSingle(),
    supabase.from('reservation_guests').select('full_name').eq('reservation_id', t.reservation_id).eq('is_primary', true).maybeSingle(),
    supabase.from('folios').select('currency').eq('reservation_id', t.reservation_id).maybeSingle(),
    t.cash_register_id ? supabase.from('cash_registers').select('name').eq('id', t.cash_register_id).maybeSingle() : Promise.resolve({ data: null })
  ]);
  const { data: room } = res ? await supabase.from('rooms').select('number').eq('id', res.room_id).maybeSingle() : { data: null };
  const cur = folio?.currency ?? ctx.property.currency;
  const amount = Math.abs(toCents(t.amount));
  const isRefund = t.txn_type === 'REFUND';
  return (
    <main className="min-h-screen bg-neutral-200 py-6 print:bg-white print:py-0">
      <PrintButton />
      <article className="print-sheet mx-auto max-w-[560px] p-8 shadow">
        <SellerHeader property={ctx.property} title={isRefund ? 'İade fişi' : 'Tahsilat fişi'} subtitle={`No: T-${t.id}`} />
        <section className="space-y-1 text-[13px]">
          <p><b>Tarih:</b> {formatDate(t.service_date)}</p>
          <p><b>{isRefund ? 'İade edilen' : 'Ödeyen'}:</b> {guest?.full_name ?? '-'}</p>
          <p><b>Rezervasyon:</b> {res?.code ?? '-'} · Oda {room?.number ?? '-'}{res ? ` · ${formatDate(res.check_in)} – ${formatDate(res.check_out)}` : ''}</p>
          <p><b>Ödeme tipi:</b> {t.payment_method ? METHOD[t.payment_method] ?? t.payment_method : '-'}{reg?.name ? ` · ${reg.name}` : ''}</p>
          {t.orig_currency && t.orig_amount ? <p><b>Döviz:</b> {t.orig_amount} {t.orig_currency} (kur {t.fx_rate})</p> : null}
          {t.description && <p><b>Açıklama:</b> {t.description}</p>}
        </section>
        <p className="my-5 rounded border border-neutral-400 py-3 text-center text-[20px] font-bold">{formatMoney(amount, cur, 'tr')}</p>
        <div className="mt-12 grid grid-cols-2 gap-10 text-[12px]">
          <p className="border-t border-neutral-500 pt-1">{isRefund ? 'Teslim alan' : 'Ödeyen'}</p>
          <p className="border-t border-neutral-500 pt-1">Tahsil eden</p>
        </div>
        <p className="mt-6 text-[10.5px] text-neutral-600">Bu fiş ödeme belgesidir, mali değeri yoktur; fatura ayrıca düzenlenir.</p>
      </article>
    </main>
  );
}
