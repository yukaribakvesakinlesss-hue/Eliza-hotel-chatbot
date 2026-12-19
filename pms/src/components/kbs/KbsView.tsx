'use client';
import type { MemberRole } from '@/types/database';
import type { KbsList, KbsRow } from '@/lib/kbs/list';
import { formatDate } from '@/lib/reservations/dates';
import { GuestsHeader } from '@/components/guests/GuestsHeader';

const STATUS: Record<string, string> = {
  PENDING: 'Beklemede',
  CONFIRMED: 'Gelecek',
  CHECKED_IN: 'Giriş yaptı',
  CHECKED_OUT: 'Çıkış yaptı'
};

function Doc({ row }: { row: KbsRow }) {
  if (row.citizen === true) return <span className="tone tone-blue whitespace-nowrap rounded-full px-2 text-[11.5px] font-semibold">T.C. · kimlik no</span>;
  if (row.citizen === false) return <span className="tone tone-violet whitespace-nowrap rounded-full px-2 text-[11.5px] font-semibold">Yabancı · pasaport no</span>;
  return <span className="tone tone-amber whitespace-nowrap rounded-full px-2 text-[11.5px] font-semibold">Uyruk sorulacak</span>;
}

function Table({ title, hint, rows, empty }: { title: string; hint: string; rows: KbsRow[]; empty: string }) {
  return (
    <section className="mb-6">
      <h2 className="font-display text-[1.15rem] font-semibold text-ink">{title} <span className="text-[13px] font-normal text-mist">({rows.length})</span></h2>
      <p className="mb-2 text-[12.5px] text-mist">{hint}</p>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-[13.5px]">
          <thead className="text-[11.5px] uppercase tracking-wider text-mist">
            <tr className="border-b border-silver/[0.08]">
              <th className="px-3 py-2">Oda</th>
              <th className="px-3 py-2">Misafir</th>
              <th className="px-3 py-2">Uyruk / belge</th>
              <th className="px-3 py-2">Kişi</th>
              <th className="px-3 py-2">Giriş</th>
              <th className="px-3 py-2">Çıkış</th>
              <th className="px-3 py-2">Durum</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-silver/[0.08]">
            {rows.length === 0 && (
              <tr><td colSpan={7} className="px-3 py-4 text-mist">{empty}</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.reservationId}>
                <td className="px-3 py-2.5 font-semibold text-ink">{r.room}</td>
                <td className="px-3 py-2.5 text-ink">
                  {r.names.length ? r.names.join(', ') : <span className="text-mist">İsim girilmemiş</span>}
                  <span className="block text-[11.5px] text-mist">{r.code}</span>
                </td>
                <td className="px-3 py-2.5">{r.nationality && <span className="mr-1.5 text-mist">{r.nationality}</span>}<Doc row={r} /></td>
                <td className="px-3 py-2.5">{r.people}</td>
                <td className="px-3 py-2.5">{formatDate(r.checkIn)}</td>
                <td className="px-3 py-2.5">{formatDate(r.checkOut)}</td>
                <td className="px-3 py-2.5 text-mist">{STATUS[r.status] ?? r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function KbsView({ role, propertyCode, list, demo }: { role: MemberRole; propertyCode: string; list: KbsList; demo: boolean }) {
  return (
    <div className="mx-auto max-w-5xl px-3 pb-16 pt-5 sm:px-6">
      <div className="print:hidden"><GuestsHeader role={role} propertyCode={propertyCode} title="KBS listesi" /></div>
      <h1 className="mb-3 hidden text-[18px] font-semibold print:block">KBS listesi · {propertyCode} · {formatDate(list.date)}</h1>
      {demo && <p className="tone tone-amber mb-3 rounded-xl px-4 py-2.5 text-[13px] print:hidden">Demo: kurgusal misafirler (örnek otel).</p>}
      <p className="mb-4 text-[13.5px] leading-relaxed text-mist print:hidden">
        Kimlik Bildirim Sistemi&apos;ne girilecek günlük misafir listesi. Gelenleri ve ayrılanları oda sırasıyla gösterir. Kimlik ve pasaport numaraları bu sistemde saklanmaz; resepsiyonda misafirin belgesinden alınıp KBS&apos;ye girilir.
      </p>
      <form className="mb-5 flex flex-wrap items-center gap-2 print:hidden" action="/kbs">
        <label className="text-[13px] text-mist" htmlFor="kbs-date">Tarih</label>
        <input id="kbs-date" type="date" name="d" defaultValue={list.date} className="field min-h-[44px] w-auto" />
        <button className="btn-line min-h-[44px]" type="submit">Göster</button>
        <button className="btn-gold min-h-[44px]" type="button" onClick={() => window.print()}>Yazdır</button>
      </form>
      <Table title="Bugün gelenler" hint="Giriş bildirimi yapılacak misafirler." rows={list.arrivals} empty="Bu tarihte giriş yok." />
      <Table title="Bugün ayrılanlar" hint="Çıkış bildirimi yapılacak misafirler." rows={list.departures} empty="Bu tarihte çıkış yok." />
    </div>
  );
}
