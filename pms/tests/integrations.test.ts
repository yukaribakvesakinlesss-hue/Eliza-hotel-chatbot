import { describe, expect, it, vi } from 'vitest';
import { HotelRunnerAdapter, confirmHotelRunnerDelivery, fetchHotelRunnerReservations, mapHotelRunnerReservation } from '@/lib/ota/hotelrunner';
import { otaAdapterFor } from '@/lib/ota/adapters';
import { kbsCsv, type KbsList } from '@/lib/kbs/list';
import { normalizeTrMobile, sendNetgsm, smsParts } from '@/lib/sms/netgsm';
import type { AriItem } from '@/types/database';

const HR = { HOTELRUNNER_TOKEN: 'tok', HOTELRUNNER_HR_ID: '12345' };
const item = (extra: Partial<AriItem> = {}): AriItem => ({ id: 1, channel: 'BOOKING', mode: 'LIVE', hotel_id: 'h1', room_id: 'DBL', rate_plan_id: 'BAR', date: '2027-01-10',
  available: 3, rate: 120, currency: 'EUR', closed: false, attempts: 0, ...extra });
const hrRes = (extra: Record<string, unknown> = {}) => ({
  message_uid: 'm-77', hr_number: 'HR1', provider_number: 'BK-998877', channel: 'booking', state: 'confirmed', checkin_date: '2027-01-10', checkout_date: '2027-01-12',
  total: 240, currency: 'EUR', firstname: 'Ana', lastname: 'Lima', address: { email: 'ana@example.com', phone: '+351 900' },
  rooms: [{ inv_code: 'DBL', rate_code: 'BAR', adult_count: 2, child_count: 0 }], ...extra
});

describe('HotelRunner', () => {
  it('is DEMO without the hotel credentials and is used only when no direct partner access exists', async () => {
    expect(otaAdapterFor('BOOKING', {}).constructor.name).toBe('BookingComAdapter');
    expect(otaAdapterFor('BOOKING', HR)).toBeInstanceOf(HotelRunnerAdapter);
    expect(otaAdapterFor('BOOKING', { ...HR, BOOKING_XML_USERNAME: 'u', BOOKING_XML_PASSWORD: 'p' }).constructor.name).toBe('BookingComAdapter');
    const f = vi.fn();
    expect((await new HotelRunnerAdapter('BOOKING', {}, f as unknown as typeof fetch).pushAri(null, [item()]))[0]!.result).toBe('DEMO');
    expect(f).not.toHaveBeenCalled();
  });
  it('pushes availability, rate and stop-sale for the channel and classifies answers', async () => {
    const ok = vi.fn().mockResolvedValue(new Response('{"status":"ok"}', { status: 200 }));
    const a = new HotelRunnerAdapter('EXPEDIA', HR, ok as unknown as typeof fetch);
    expect((await a.pushAri(null, [item()]))[0]!.result).toBe('SENT');
    const url = new URL(ok.mock.calls[0]![0] as string);
    expect(url.pathname).toBe('/api/v2/apps/rooms/~');
    expect(url.searchParams.get('inv_code')).toBe('DBL');
    expect(url.searchParams.get('availability')).toBe('3');
    expect(url.searchParams.get('price')).toBe('120.00');
    expect(url.searchParams.getAll('channel_codes[]')).toEqual(['expedia']);
    expect(new URL(a.updateUrl(item({ closed: true }))).searchParams.get('stop_sale')).toBe('1');
    const rej = vi.fn().mockResolvedValue(new Response('{"error":"unknown inv_code"}', { status: 200 }));
    expect((await new HotelRunnerAdapter('BOOKING', HR, rej as unknown as typeof fetch).pushAri(null, [item()]))[0]).toMatchObject({ result: 'REJECTED', error: 'unknown inv_code' });
    const busy = vi.fn().mockResolvedValue(new Response('', { status: 503 }));
    expect((await new HotelRunnerAdapter('BOOKING', HR, busy as unknown as typeof fetch).pushAri(null, [item()]))[0]!.result).toBe('RETRY');
  });
  it('maps reservations to the normalised event and refuses unknown channels', () => {
    const r = mapHotelRunnerReservation(hrRes());
    expect(r.channel).toBe('BOOKING');
    expect(r.event).toMatchObject({ event_id: 'hr-m-77', kind: 'NEW', reservation_id: 'BK-998877', room_id: 'DBL', check_in: '2027-01-10', total_amount: 240, adults: 2 });
    expect(r.event?.guest?.name).toBe('Ana Lima');
    expect(mapHotelRunnerReservation(hrRes({ state: 'canceled' })).event?.kind).toBe('CANCEL');
    expect(mapHotelRunnerReservation(hrRes({ modified: true })).event?.kind).toBe('MODIFY');
    const other = mapHotelRunnerReservation(hrRes({ channel: 'etstur' }));
    expect(other.event).toBeNull();
    expect(other.error).toMatch(/etstur/);
    expect(mapHotelRunnerReservation(hrRes({ checkout_date: '2027-01-09' })).event).toBeNull();
    expect(mapHotelRunnerReservation({}).event).toBeNull();
  });
  it('pulls undelivered reservations and confirms delivery', async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ reservations: [hrRes()] }), { status: 200 }));
    const got = await fetchHotelRunnerReservations(HR, f as unknown as typeof fetch);
    expect(got.ok && got.list.length).toBe(1);
    expect(new URL(f.mock.calls[0]![0] as string).searchParams.get('undelivered')).toBe('true');
    expect((await fetchHotelRunnerReservations(HR, vi.fn().mockResolvedValue(new Response('<html>', { status: 200 })) as unknown as typeof fetch)).ok).toBe(false);
    const put = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    expect(await confirmHotelRunnerDelivery(HR, 'm-77', 'R000123', put as unknown as typeof fetch)).toBe(true);
    expect(new URL(put.mock.calls[0]![0] as string).searchParams.get('message_uid')).toBe('m-77');
    expect(await confirmHotelRunnerDelivery({}, 'm-77', null)).toBe(false);
  });
});

describe('KBS CSV', () => {
  const list: KbsList = {
    date: '2027-01-10',
    arrivals: [{ reservationId: 'r1', code: 'R1', room: '101', names: ['Ali Veli', '=HYPERLINK("x")'], nationality: 'TR', citizen: true, people: 2, checkIn: '2027-01-10', checkOut: '2027-01-12', status: 'CONFIRMED' }],
    departures: [{ reservationId: 'r2', code: 'R2', room: '102', names: [], nationality: null, citizen: null, people: 1, checkIn: '2027-01-08', checkOut: '2027-01-10', status: 'CHECKED_IN' }]
  };
  it('writes one line per guest, Excel-friendly, with formulas neutralised and no ID numbers', () => {
    const csv = kbsCsv(list);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    const lines = csv.trim().split('\r\n');
    expect(lines).toHaveLength(4);
    expect(lines[1]).toContain('Giriş;2027-01-10;101;R1;Ali Veli;TR;T.C. kimlik;;2');
    expect(lines[2]).toContain(`"'=HYPERLINK(""x"")"`);
    expect(lines[3]).toContain('Çıkış;2027-01-10;102;R2;(isim girilmemiş);;Uyruk sorulacak');
  });
});

describe('Netgsm SMS', () => {
  it('normalises Turkish mobiles and drops everything else', () => {
    expect(normalizeTrMobile('0532 111 22 33')).toBe('905321112233');
    expect(normalizeTrMobile('+90 (532) 111-2233')).toBe('905321112233');
    expect(normalizeTrMobile('5321112233')).toBe('905321112233');
    expect(normalizeTrMobile('0212 111 22 33')).toBeNull();
    expect(normalizeTrMobile('+44 7700 900000')).toBeNull();
    expect(smsParts('a'.repeat(155))).toBe(1);
    expect(smsParts('a'.repeat(156))).toBe(2);
  });
  it('is DEMO without an account and sends with the İYS filter for commercial messages', async () => {
    const f = vi.fn();
    expect((await sendNetgsm(['05321112233'], 'Merhaba', 'INFO', {}, f as unknown as typeof fetch)).status).toBe('DEMO');
    expect(f).not.toHaveBeenCalled();
    const env = { NETGSM_USERCODE: 'u', NETGSM_PASSWORD: 'p', NETGSM_HEADER: 'OTEL' };
    const ok = vi.fn().mockResolvedValue(new Response('{"code":"00","jobid":"J1"}', { status: 200 }));
    const r = await sendNetgsm(['05321112233', '+905321112233', '02121112233'], 'İndirim! RET yazın', 'MARKETING', env, ok as unknown as typeof fetch);
    expect(r).toMatchObject({ status: 'SENT', jobId: 'J1', sent: 1 });
    const body = JSON.parse((ok.mock.calls[0]![1] as RequestInit).body as string);
    expect(body).toMatchObject({ msgheader: 'OTEL', iysfilter: '11', encoding: 'TR', messages: [{ no: '905321112233' }] });
    const bad = vi.fn().mockResolvedValue(new Response('{"code":"30","description":"Geçersiz kullanıcı"}', { status: 200 }));
    expect((await sendNetgsm(['05321112233'], 'x', 'INFO', env, bad as unknown as typeof fetch)).status).toBe('ERROR');
    expect((await sendNetgsm(['02121112233'], 'x', 'INFO', env, ok as unknown as typeof fetch)).status).toBe('ERROR');
  });
});
