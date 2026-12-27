/**
 * KBS (Kimlik Bildirim Sistemi) guest list.
 *
 * Turkish accommodation businesses must report each guest's arrival and departure to the
 * police/gendarmerie KBS. This module only PREPARES the day's list from data the PMS already
 * holds, so the front desk can enter it into KBS quickly. It sends nothing anywhere and stores
 * no identity numbers: ID / passport numbers are taken from the guest's document at the desk.
 */
import type { ReservationStatus } from '@/types/database';

export type KbsStay = {
  id: string;
  code: string;
  status: ReservationStatus;
  room_id: string;
  check_in: string;
  check_out: string;
  adults: number;
  children: number;
};

export type KbsGuest = { reservation_id: string; full_name: string; nationality: string | null; is_primary: boolean };

export type KbsRow = {
  reservationId: string;
  code: string;
  room: string;
  names: string[];
  nationality: string | null;
  citizen: boolean | null;
  people: number;
  checkIn: string;
  checkOut: string;
  status: ReservationStatus;
};

export type KbsList = { date: string; arrivals: KbsRow[]; departures: KbsRow[] };

const ARRIVING: readonly ReservationStatus[] = ['PENDING', 'CONFIRMED', 'CHECKED_IN'];
const LEAVING: readonly ReservationStatus[] = ['CHECKED_IN', 'CHECKED_OUT'];
const TR = new Set(['tr', 'tur', 'turkey', 'türkiye', 'turkiye', 't.c.', 'tc', 'türk', 'turk']);

/** true = Turkish citizen (needs T.C. kimlik no), false = foreign (passport), null = unknown */
export function isTurkishCitizen(nationality: string | null | undefined): boolean | null {
  const n = (nationality ?? '').trim().toLocaleLowerCase('tr');
  if (!n) return null;
  return TR.has(n);
}

const byRoom = (a: KbsRow, b: KbsRow) => a.room.localeCompare(b.room, undefined, { numeric: true }) || a.code.localeCompare(b.code);

export function buildKbsList(date: string, stays: KbsStay[], guests: KbsGuest[], roomNumbers: Map<string, string>): KbsList {
  const byRes = new Map<string, KbsGuest[]>();
  for (const g of guests) {
    const list = byRes.get(g.reservation_id) ?? [];
    list.push(g);
    byRes.set(g.reservation_id, list);
  }
  const row = (s: KbsStay): KbsRow => {
    const gs = (byRes.get(s.id) ?? []).slice().sort((a, b) => Number(b.is_primary) - Number(a.is_primary));
    const nationality = gs.find((g) => g.nationality)?.nationality ?? null;
    return {
      reservationId: s.id,
      code: s.code,
      room: roomNumbers.get(s.room_id) ?? '?',
      names: gs.map((g) => g.full_name),
      nationality,
      citizen: isTurkishCitizen(nationality),
      people: s.adults + s.children,
      checkIn: s.check_in,
      checkOut: s.check_out,
      status: s.status
    };
  };
  return {
    date,
    arrivals: stays.filter((s) => s.check_in === date && ARRIVING.includes(s.status)).map(row).sort(byRoom),
    departures: stays.filter((s) => s.check_out === date && LEAVING.includes(s.status)).map(row).sort(byRoom)
  };
}

/** A cell that a spreadsheet would run as a formula (=, +, -, @, tab, CR) is prefixed with an apostrophe. */
const cell = (v: string | number) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/**
 * The day's list as a CSV file (Excel, Turkish locale: ";" separated, UTF-8 with BOM), one line per guest name.
 * Empty "Kimlik / pasaport no" column is filled at the desk from the document; nothing is stored here.
 */
export function kbsCsv(list: KbsList): string {
  const head = ['İşlem', 'Tarih', 'Oda', 'Rezervasyon', 'Ad soyad', 'Uyruk', 'Belge', 'Kimlik / pasaport no', 'Kişi', 'Giriş', 'Çıkış'];
  const lines = [head.map(cell).join(';')];
  const add = (kind: string, r: KbsRow) => {
    const names = r.names.length ? r.names : ['(isim girilmemiş)'];
    const doc = r.citizen === true ? 'T.C. kimlik' : r.citizen === false ? 'Pasaport' : 'Uyruk sorulacak';
    for (const n of names) lines.push([kind, list.date, r.room, r.code, n, r.nationality ?? '', doc, '', r.people, r.checkIn, r.checkOut].map(cell).join(';'));
  };
  for (const r of list.arrivals) add('Giriş', r);
  for (const r of list.departures) add('Çıkış', r);
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
