import { notFound, redirect } from 'next/navigation';
import { PrintButton } from '@/components/print/PrintButton';
import { SellerHeader } from '@/components/print/SellerHeader';
import { getServerClient } from '@/lib/supabase/server';
import { getPropertyContext } from '@/lib/supabase/context';
import { isHousekeepingRole } from '@/lib/rooms/rules';
import { formatMoney, toCents } from '@/lib/finance/metrics';
import { formatDate } from '@/lib/reservations/dates';
import type { FolioTransaction } from '@/types/database';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Folyo · AXON PMS' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const METHOD: Record<string, string> = { CASH: 'Nakit', CARD: 'Kredi kartı', TRANSFER: 'Havale/EFT', CITY_LEDGER: 'Cari hesap', MAIL_ORDER: 'Mail order', OTA: 'Kanal', OTHER: 'Diğer' };

/**
 * Printable guest folio. ?kind=checkin → giriş folyosu (registration with the agreed rate and a signature line);
 * otherwise çıkış folyosu (every entry, payments and balance). Data comes straight from the database under RLS.
 */
export default async function PrintFolio({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ kind?: string }> }) {
  const { id } = await params;
  const kind = (await searchParams).kind === 'checkin' ? 'checkin' : 'checkout';
  if (!UUID.test(id)) notFound();
  const supabase = await getServerClient();
  if (!supabase) return <p className="p-6">Demo modunda yazdırma yok.</p>;
  const ctx = await getPropertyContext(supabase);
  if (isHousekeepingRole(ctx.role)) redirect('/housekeeping');

  const { data: res } = await supabase.from('reservations').select('*').eq('id', id).maybeSingle();
  if (!res) notFound();
  const [{ data: guests }, { data: room }, { data: lines }, { data: folio }, { data: account }] = await Promise.all([
    supabase.from('reservation_guests').select('full_name, nationality, is_primary').eq('reservation_id', id).order('is_primary', { ascending: false }),
    supabase.from('rooms').select('number').eq('id', res.room_id).maybeSingle(),
    supabase.from('folio_transactions').select('*').eq('reservation_id', id).order('id'),
    supabase.from('folios').select('currency, status').eq('reservation_id', id).maybeSingle(),
    res.billing_account_id ? supabase.from('ledger_accounts').select('name').eq('id', res.billing_account_id).maybeSingle() : Promise.resolve({ data: null })
  ]);
  const cur = folio?.currency ?? ctx.property.currency;
  const m = (c: number) => formatMoney(c, cur, 'tr');
  const tx = (lines ?? []) as FolioTransaction[];
  const reversed = new Set(tx.filter((l) => l.reverses_id !== null).map((l) => l.reverses_id));
  const visible = tx.filter((l) => !reversed.has(l.id) && l.reverses_id === null);
  let debit = 0, credit = 0;
  for (const l of tx) { const c = toCents(l.amount); if (c >= 0) debit += c; else credit += -c; }
  const nights = Math.round((Date.parse(res.check_out) - Date.parse(res.check_in)) / 86_400_000);
  const vatRate = ctx.property.vat_rate_rooms, lodging = ctx.property.lodging_tax_rate;
  const nightly = toCents(res.nightly_rate);
  const expected = Math.round(nightly * nights * (1 + vatRate + lodging));
  const primary = guests?.[0];

  return (
    <main className="min-h-screen bg-neutral-200 py-6 print:bg-white print:py-0">
      <PrintButton />
      <article className="print-sheet mx-auto max-w-[800px] p-8 shadow">
        <SellerHeader property={ctx.property} title={kind === 'checkin' ? 'Giriş folyosu' : 'Çıkış folyosu'} subtitle={`Rez. no: ${res.code}`} />
        <section className="mb-4 grid grid-cols-2 gap-x-6 gap-y-1 text-[12.5px]">
          <p><b>Misafir:</b> {primary?.full_name ?? '-'}</p>
          <p><b>Oda:</b> {room?.number ?? '-'}</p>
          <p><b>Giriş:</b> {formatDate(res.check_in)}</p>
          <p><b>Çıkış:</b> {formatDate(res.check_out)} ({nights} gece)</p>
          <p><b>Kişi:</b> {res.adults} yetişkin{res.children ? `, ${res.children} çocuk` : ''}</p>
          <p><b>Kanal:</b> {res.channel_code}</p>
          {(guests?.length ?? 0) > 1 && <p className="col-span-2"><b>Diğer misafirler:</b> {guests!.slice(1).map((g) => g.full_name).join(', ')}</p>}
          {res.payment_responsibility !== 'GUEST' && <p className="col-span-2"><b>Ödeme sorumlusu:</b> {account?.name ?? res.payment_responsibility}</p>}
        </section>

        {kind === 'checkin' ? (
          <>
            <table>
              <thead><tr><th>Açıklama</th><th className="num">Gece</th><th className="num">Gecelik (KDV hariç)</th><th className="num">Toplam (vergiler dahil)</th></tr></thead>
              <tbody>
                <tr>
                  <td>Konaklama{res.is_complimentary ? ' (ücretsiz)' : ''}</td>
                  <td className="num">{nights}</td>
                  <td className="num">{m(nightly)}</td>
                  <td className="num">{m(expected)}</td>
                </tr>
              </tbody>
            </table>
            <p className="mt-2 text-[11.5px]">Fiyata KDV %{Math.round(vatRate * 100)} ve konaklama vergisi %{Math.round(lodging * 100)} dahil edilmiştir. Ekstra harcamalar çıkışta folyoya eklenir.</p>
            {credit > 0 && <p className="mt-1 text-[12px]"><b>Alınan ön ödeme:</b> {m(credit)}</p>}
            <div className="mt-14 grid grid-cols-2 gap-10 text-[12px]">
              <p className="border-t border-neutral-500 pt-1">Misafir imzası</p>
              <p className="border-t border-neutral-500 pt-1">Resepsiyon</p>
            </div>
            <p className="mt-6 text-[10.5px] text-neutral-600">Kişisel verileriniz 6698 sayılı KVKK kapsamında konaklama hizmeti ve yasal bildirim (KBS) amacıyla işlenir.</p>
          </>
        ) : (
          <>
            <table>
              <thead><tr><th>Tarih</th><th>Açıklama</th><th className="num">Borç</th><th className="num">Alacak</th></tr></thead>
              <tbody>
                {visible.map((l) => {
                  const c = toCents(l.amount);
                  return (
                    <tr key={l.id}>
                      <td>{formatDate(l.service_date)}</td>
                      <td style={l.txn_type === 'TAX' ? { paddingLeft: 18, color: '#555' } : undefined}>
                        {l.description}{l.payment_method ? ` · ${METHOD[l.payment_method] ?? l.payment_method}` : ''}
                        {l.orig_currency && l.orig_amount ? ` (${l.orig_amount} ${l.orig_currency} @ ${l.fx_rate})` : ''}
                      </td>
                      <td className="num">{c >= 0 ? m(c) : ''}</td>
                      <td className="num">{c < 0 ? m(-c) : ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="ml-auto mt-3 w-[300px] text-[12.5px]">
              <p className="flex justify-between"><span>Toplam borç</span><span className="num">{m(debit)}</span></p>
              <p className="flex justify-between"><span>Toplam ödeme</span><span className="num">{m(credit)}</span></p>
              <p className="flex justify-between border-t border-neutral-400 pt-1 font-bold"><span>Bakiye</span><span className="num">{m(debit - credit)}</span></p>
            </div>
            <p className="mt-3 text-[10.5px] text-neutral-600">Ters kayıt yapılan satırlar listede gösterilmez; toplamlar tüm hareketleri içerir. Bu belge fatura yerine geçmez.</p>
            <div className="mt-12 grid grid-cols-2 gap-10 text-[12px]">
              <p className="border-t border-neutral-500 pt-1">Misafir imzası</p>
              <p className="border-t border-neutral-500 pt-1">Resepsiyon</p>
            </div>
          </>
        )}
        <p className="mt-6 text-right text-[10px] text-neutral-500">Yazdırma: {new Date().toLocaleString('tr-TR', { timeZone: ctx.property.timezone })} · AXON PMS</p>
      </article>
    </main>
  );
}
