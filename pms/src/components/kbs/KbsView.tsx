'use client';
import type { MemberRole } from '@/types/database';
import { kbsCsv, type KbsList, type KbsRow } from '@/lib/kbs/list';
import { formatDate } from '@/lib/reservations/dates';
import { GuestsHeader } from '@/components/guests/GuestsHeader';
import { usePreferences } from '@/components/Preferences';
import type { Lang } from '@/lib/i18n/labels';

const T = {
  tr: {
    status: { PENDING: 'Beklemede', CONFIRMED: 'Gelecek', CHECKED_IN: 'Giriş yaptı', CHECKED_OUT: 'Çıkış yaptı' } as Record<string, string>,
    citizen: 'T.C. · kimlik no', foreign: 'Yabancı · pasaport no', askNat: 'Uyruk sorulacak',
    room: 'Oda', guest: 'Misafir', doc: 'Uyruk / belge', people: 'Kişi', checkIn: 'Giriş', checkOut: 'Çıkış', state: 'Durum', noName: 'İsim girilmemiş',
    title: 'KBS listesi', demo: 'Demo: kurgusal misafirler (örnek otel).',
    intro: "Kimlik Bildirim Sistemi'ne girilecek günlük misafir listesi. Gelenleri ve ayrılanları oda sırasıyla gösterir. Kimlik ve pasaport numaraları bu sistemde saklanmaz; resepsiyonda misafirin belgesinden alınıp KBS'ye girilir.",
    date: 'Tarih', show: 'Göster', print: 'Yazdır', csv: 'Excel (CSV) indir',
    arrivals: 'Bugün gelenler', arrivalsHint: 'Giriş bildirimi yapılacak misafirler.', noArrivals: 'Bu tarihte giriş yok.',
    departures: 'Bugün ayrılanlar', departuresHint: 'Çıkış bildirimi yapılacak misafirler.', noDepartures: 'Bu tarihte çıkış yok.'
  },
  en: {
    status: { PENDING: 'Pending', CONFIRMED: 'Expected', CHECKED_IN: 'Checked in', CHECKED_OUT: 'Checked out' } as Record<string, string>,
    citizen: 'Turkish citizen · ID no', foreign: 'Foreign · passport no', askNat: 'Ask nationality',
    room: 'Room', guest: 'Guest', doc: 'Nationality / document', people: 'Guests', checkIn: 'Check-in', checkOut: 'Check-out', state: 'Status', noName: 'No name entered',
    title: 'KBS list', demo: 'Demo: fictional guests (sample hotel).',
    intro: "Daily guest list for the Turkish police guest registration system (KBS). Shows arrivals and departures in room order. ID and passport numbers are not stored in this system; reception takes them from the guest's document and enters them in KBS.",
    date: 'Date', show: 'Show', print: 'Print', csv: 'Download CSV',
    arrivals: 'Arrivals today', arrivalsHint: 'Guests whose arrival must be reported.', noArrivals: 'No arrivals on this date.',
    departures: 'Departures today', departuresHint: 'Guests whose departure must be reported.', noDepartures: 'No departures on this date.'
  }
};
type Text = (typeof T)['tr'];

function Doc({ row, t }: { row: KbsRow; t: Text }) {
  if (row.citizen === true) return <span className="tone tone-blue whitespace-nowrap rounded-full px-2 text-[11.5px] font-semibold">{t.citizen}</span>;
  if (row.citizen === false) return <span className="tone tone-violet whitespace-nowrap rounded-full px-2 text-[11.5px] font-semibold">{t.foreign}</span>;
  return <span className="tone tone-amber whitespace-nowrap rounded-full px-2 text-[11.5px] font-semibold">{t.askNat}</span>;
}

function Table({ t, title, hint, rows, empty }: { t: Text; title: string; hint: string; rows: KbsRow[]; empty: string }) {
  return (
    <section className="mb-6">
      <h2 className="font-display text-[1.15rem] font-semibold text-ink">{title} <span className="text-[13px] font-normal text-mist">({rows.length})</span></h2>
      <p className="mb-2 text-[12.5px] text-mist">{hint}</p>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-[13.5px]">
          <thead className="text-[11.5px] uppercase tracking-wider text-mist">
            <tr className="border-b border-silver/[0.08]">
              <th className="px-3 py-2">{t.room}</th>
              <th className="px-3 py-2">{t.guest}</th>
              <th className="px-3 py-2">{t.doc}</th>
              <th className="px-3 py-2">{t.people}</th>
              <th className="px-3 py-2">{t.checkIn}</th>
              <th className="px-3 py-2">{t.checkOut}</th>
              <th className="px-3 py-2">{t.state}</th>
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
                  {r.names.length ? r.names.join(', ') : <span className="text-mist">{t.noName}</span>}
                  <span className="block text-[11.5px] text-mist">{r.code}</span>
                </td>
                <td className="px-3 py-2.5">{r.nationality && <span className="mr-1.5 text-mist">{r.nationality}</span>}<Doc row={r} t={t} /></td>
                <td className="px-3 py-2.5">{r.people}</td>
                <td className="px-3 py-2.5">{formatDate(r.checkIn)}</td>
                <td className="px-3 py-2.5">{formatDate(r.checkOut)}</td>
                <td className="px-3 py-2.5 text-mist">{t.status[r.status] ?? r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function KbsView({ role, propertyCode, list, demo }: { role: MemberRole; propertyCode: string; list: KbsList; demo: boolean }) {
  const { lang } = usePreferences();
  const t = T[lang as Lang];
  return (
    <div className="mx-auto max-w-5xl px-3 pb-16 pt-5 sm:px-6">
      <div className="print:hidden"><GuestsHeader role={role} propertyCode={propertyCode} title={t.title} /></div>
      <h1 className="mb-3 hidden text-[18px] font-semibold print:block">{t.title} · {propertyCode} · {formatDate(list.date)}</h1>
      {demo && <p className="tone tone-amber mb-3 rounded-xl px-4 py-2.5 text-[13px] print:hidden">{t.demo}</p>}
      <p className="mb-4 text-[13.5px] leading-relaxed text-mist print:hidden">
        {t.intro}
      </p>
      <form className="mb-5 flex flex-wrap items-center gap-2 print:hidden" action="/kbs">
        <label className="text-[13px] text-mist" htmlFor="kbs-date">{t.date}</label>
        <input id="kbs-date" type="date" name="d" defaultValue={list.date} className="field min-h-[44px] w-auto" />
        <button className="btn-line min-h-[44px]" type="submit">{t.show}</button>
        <button className="btn-gold min-h-[44px]" type="button" onClick={() => window.print()}>{t.print}</button>
        <button className="btn-line min-h-[44px]" type="button" onClick={() => {
          const url = URL.createObjectURL(new Blob([kbsCsv(list)], { type: 'text/csv;charset=utf-8' }));
          const a = document.createElement('a');
          a.href = url;
          a.download = `kbs-${propertyCode}-${list.date}.csv`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }}>{t.csv}</button>
      </form>
      <Table t={t} title={t.arrivals} hint={t.arrivalsHint} rows={list.arrivals} empty={t.noArrivals} />
      <Table t={t} title={t.departures} hint={t.departuresHint} rows={list.departures} empty={t.noDepartures} />
    </div>
  );
}
