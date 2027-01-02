/**
 * HotelRunner channel-manager connection (server-only).
 *
 * Why: Booking.com and Expedia open their APIs only to certified connectivity partners. A hotel that already uses
 * HotelRunner keeps it as the certified layer: AXON pushes availability / rates to HotelRunner and pulls the
 * reservations HotelRunner collected from the channels.
 *
 *   HOTELRUNNER_TOKEN  API token of the hotel's HotelRunner account (hotel enters it in the server settings)
 *   HOTELRUNNER_HR_ID  HotelRunner hotel id
 *   HOTELRUNNER_URL    optional, default https://app.hotelrunner.com/api/v2/apps
 *
 * Without token + id nothing leaves the server (DEMO). The calls follow HotelRunner's public PMS API description
 * (rooms update, undelivered reservations, delivery confirmation). They are NOT certified by HotelRunner;
 * the first live test with the hotel's account confirms the field names. Every response is validated, never trusted.
 */
import type { AriItem, OtaChannel } from '@/types/database';
import { classifyHttp, parseOtaEvent, type OtaAdapter, type OtaEvent, type PushResult } from './adapters';

type Env = Record<string, string | undefined>;
const ID = /^[A-Za-z0-9_.:-]{1,80}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** HotelRunner channel code per AXON channel. */
export const HR_CHANNEL: Record<OtaChannel, string> = { BOOKING: 'booking', EXPEDIA: 'expedia' };

export function hotelRunnerConfigured(env: Env): boolean {
  return Boolean(env.HOTELRUNNER_TOKEN && env.HOTELRUNNER_HR_ID && /^[A-Za-z0-9_-]{1,40}$/.test(env.HOTELRUNNER_HR_ID));
}

function base(env: Env) {
  const u = env.HOTELRUNNER_URL ?? 'https://app.hotelrunner.com/api/v2/apps';
  if (!/^https:\/\//.test(u)) throw new Error('HOTELRUNNER_URL must be https');
  return u.replace(/\/$/, '');
}
function auth(env: Env) {
  return new URLSearchParams({ token: env.HOTELRUNNER_TOKEN ?? '', hr_id: env.HOTELRUNNER_HR_ID ?? '' });
}

async function call(fetcher: typeof fetch, method: 'GET' | 'PUT', url: string, timeoutMs = 15_000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetcher(url, { method, headers: { Accept: 'application/json' }, signal: ctrl.signal, cache: 'no-store' });
    return { status: res.status, text: (await res.text().catch(() => '')).slice(0, 500_000) };
  } catch (e) {
    return { status: 0, text: e instanceof Error ? e.message : 'network error' };
  } finally {
    clearTimeout(t);
  }
}
const errorText = (text: string) => {
  try {
    const j = JSON.parse(text) as Record<string, unknown>;
    return String(j.error ?? j.message ?? j.errors ?? '').slice(0, 200) || null;
  } catch {
    return text.slice(0, 120) || null;
  }
};

/** ARI through HotelRunner: one PUT per room code and date (HotelRunner applies it to the given channel). */
export class HotelRunnerAdapter implements OtaAdapter {
  readonly live: boolean;
  constructor(readonly channel: OtaChannel, private env: Env, private fetcher: typeof fetch = fetch) {
    this.live = hotelRunnerConfigured(env);
  }

  updateUrl(i: AriItem): string {
    const q = auth(this.env);
    q.set('inv_code', i.room_id);
    q.set('start_date', i.date);
    q.set('end_date', i.date);
    q.set('availability', String(i.closed ? 0 : i.available));
    if (i.rate !== null && !i.closed) q.set('price', i.rate.toFixed(2));
    q.set('stop_sale', i.closed ? '1' : '0');
    q.append('channel_codes[]', HR_CHANNEL[this.channel]);
    return `${base(this.env)}/rooms/~?${q.toString()}`;
  }

  async pushAri(_hotelId: string | null, items: AriItem[]): Promise<PushResult[]> {
    if (!this.live) return items.map((i) => ({ id: i.id, result: 'DEMO', available: i.closed ? 0 : i.available, rate: i.rate, closed: i.closed }));
    const out: PushResult[] = [];
    for (const i of items) {
      if (!ID.test(i.room_id) || !DATE.test(i.date)) { out.push({ id: i.id, result: 'REJECTED', error: 'invalid room code or date' }); continue; }
      const { status, text } = await call(this.fetcher, 'PUT', this.updateUrl(i));
      let result = status === 0 ? 'RETRY' as const : classifyHttp(status);
      let error: string | undefined;
      if (result === 'SENT') {
        // HotelRunner answers {"status":"ok"} or similar; an explicit error field means it did not apply the update
        try { const j = JSON.parse(text) as Record<string, unknown>; if (j.error || j.status === 'error') { result = 'REJECTED'; error = errorText(text) ?? 'HotelRunner rejected'; } } catch { /* non-JSON 2xx accepted */ }
      } else {
        error = `HotelRunner HTTP ${status}${errorText(text) ? ` · ${errorText(text)}` : ''}`.slice(0, 300);
      }
      out.push({ id: i.id, result, error, available: i.closed ? 0 : i.available, rate: i.rate, closed: i.closed });
    }
    return out;
  }
}

export type HrReservation = { messageUid: string; channel: OtaChannel | null; channelName: string; event: OtaEvent | null; error?: string };

/** HotelRunner reservation JSON → normalised event (null + error when it cannot be used). */
export function mapHotelRunnerReservation(r: unknown): HrReservation {
  const o = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>;
  const messageUid = typeof o.message_uid === 'string' || typeof o.message_uid === 'number' ? String(o.message_uid) : '';
  const channelName = String(o.channel ?? o.channel_display ?? '').toLowerCase();
  const channel: OtaChannel | null = channelName.includes('booking') ? 'BOOKING' : channelName.includes('expedia') ? 'EXPEDIA' : null;
  const fail = (error: string): HrReservation => ({ messageUid, channel, channelName, event: null, error });
  if (!messageUid || !ID.test(messageUid)) return fail('message_uid missing');
  if (!channel) return fail(`channel "${channelName || '?'}" is not connected in AXON`);
  const resId = String(o.provider_number ?? o.hr_number ?? '');
  const state = String(o.state ?? '').toLowerCase();
  const kind = state.startsWith('cancel') ? 'CANCEL' : o.modified === true || state === 'modified' ? 'MODIFY' : 'NEW';
  const rooms = Array.isArray(o.rooms) ? (o.rooms as Record<string, unknown>[]) : [];
  const room = rooms[0] ?? {};
  const address = (o.address && typeof o.address === 'object' ? o.address : {}) as Record<string, unknown>;
  const name = [o.firstname, o.lastname].filter((x) => typeof x === 'string' && x).join(' ') || (typeof o.guest === 'string' ? o.guest : undefined);
  const raw: Record<string, unknown> = {
    event_id: `hr-${messageUid}`.slice(0, 70),
    kind,
    reservation_id: resId.replace(/[^A-Za-z0-9_.:-]/g, '').slice(0, 50),
    room_id: room.inv_code ?? room.room_code,
    rate_plan_id: room.rate_code,
    check_in: o.checkin_date,
    check_out: o.checkout_date,
    adults: Number(room.adult_count ?? room.total_adult ?? o.total_adult ?? 2) || 2,
    children: Number(room.child_count ?? room.total_child ?? o.total_child ?? 0) || 0,
    total_amount: Number(o.total ?? o.total_price),
    currency: o.currency,
    notes: typeof o.note === 'string' ? o.note : undefined,
    guest: { name, email: address.email ?? o.email, phone: address.phone ?? o.phone }
  };
  if (rooms.length > 1) raw.notes = `${raw.notes ? `${raw.notes} · ` : ''}HotelRunner: ${rooms.length} oda; yalnız ilk oda içe alındı, diğerlerini kontrol edin.`;
  const parsed = parseOtaEvent(raw);
  return parsed.ok ? { messageUid, channel, channelName, event: parsed.event } : fail(parsed.error);
}

export async function fetchHotelRunnerReservations(env: Env, fetcher: typeof fetch = fetch): Promise<{ ok: true; list: unknown[] } | { ok: false; error: string }> {
  if (!hotelRunnerConfigured(env)) return { ok: true, list: [] };
  const q = auth(env);
  q.set('undelivered', 'true');
  q.set('per_page', '50');
  const { status, text } = await call(fetcher, 'GET', `${base(env)}/reservations?${q.toString()}`);
  if (status < 200 || status >= 300) return { ok: false, error: `HotelRunner HTTP ${status}` };
  try {
    const j = JSON.parse(text) as { reservations?: unknown };
    return Array.isArray(j.reservations) ? { ok: true, list: j.reservations.slice(0, 50) } : { ok: false, error: 'HotelRunner answer has no reservations list' };
  } catch {
    return { ok: false, error: 'HotelRunner answer is not JSON' };
  }
}

/** Tells HotelRunner the reservation is stored in AXON, so it is not delivered again. */
export async function confirmHotelRunnerDelivery(env: Env, messageUid: string, pmsNumber: string | null, fetcher: typeof fetch = fetch): Promise<boolean> {
  if (!hotelRunnerConfigured(env) || !ID.test(messageUid)) return false;
  const q = auth(env);
  q.set('message_uid', messageUid);
  if (pmsNumber) q.set('pms_number', pmsNumber);
  const { status } = await call(fetcher, 'PUT', `${base(env)}/reservations/~?${q.toString()}`);
  return status >= 200 && status < 300;
}
