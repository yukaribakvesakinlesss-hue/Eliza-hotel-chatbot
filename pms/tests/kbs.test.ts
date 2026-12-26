import { describe, expect, it } from 'vitest';
import { buildKbsList, isTurkishCitizen, type KbsStay } from '@/lib/kbs/list';

const stay = (id: string, status: KbsStay['status'], check_in: string, check_out: string, room_id = 'r1'): KbsStay => ({
  id, code: `R${id}`, status, room_id, check_in, check_out, adults: 2, children: 1
});
const rooms = new Map([['r1', '101'], ['r2', '205']]);

describe('KBS guest list', () => {
  it('lists arrivals and departures of the day, skipping cancelled and no-show stays', () => {
    const stays = [
      stay('a', 'CONFIRMED', '2026-12-16', '2026-12-18', 'r2'),
      stay('b', 'CHECKED_IN', '2026-12-16', '2026-12-17'),
      stay('c', 'CANCELLED', '2026-12-16', '2026-12-18'),
      stay('d', 'CHECKED_OUT', '2026-12-14', '2026-12-16'),
      stay('e', 'NO_SHOW', '2026-12-13', '2026-12-16'),
      stay('f', 'CONFIRMED', '2026-12-17', '2026-12-19')
    ];
    const guests = [
      { reservation_id: 'a', full_name: 'Second Guest', nationality: null, is_primary: false },
      { reservation_id: 'a', full_name: 'Lukas Weber', nationality: 'DE', is_primary: true },
      { reservation_id: 'b', full_name: 'Ayşe Yılmaz', nationality: 'TR', is_primary: true }
    ];
    const list = buildKbsList('2026-12-16', stays, guests, rooms);
    expect(list.arrivals.map((r) => r.code)).toEqual(['Rb', 'Ra']);
    expect(list.departures.map((r) => r.code)).toEqual(['Rd']);
    const a = list.arrivals.find((r) => r.code === 'Ra')!;
    expect(a.room).toBe('205');
    expect(a.names).toEqual(['Lukas Weber', 'Second Guest']);
    expect(a.citizen).toBe(false);
    expect(a.people).toBe(3);
    expect(list.arrivals.find((r) => r.code === 'Rb')!.citizen).toBe(true);
    expect(list.departures[0]!.names).toEqual([]);
  });

  it('recognises Turkish nationality spellings and unknowns', () => {
    expect(isTurkishCitizen('TR')).toBe(true);
    expect(isTurkishCitizen('Türkiye')).toBe(true);
    expect(isTurkishCitizen('T.C.')).toBe(true);
    expect(isTurkishCitizen('DE')).toBe(false);
    expect(isTurkishCitizen('')).toBeNull();
    expect(isTurkishCitizen(null)).toBeNull();
  });
});
