import { NextResponse, type NextRequest } from 'next/server';
import { errorResponse, readJson, withReservationApi } from '@/lib/reservations/server';
import { normalizeTrMobile, sendNetgsm, smsParts, type SmsKind } from '@/lib/sms/netgsm';
import { addDays, todayIn } from '@/lib/reservations/dates';
import { log } from '@/lib/log';

export const dynamic = 'force-dynamic';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const AUDIENCES = ['MARKETING_CONSENT', 'IN_HOUSE', 'ARRIVALS_TOMORROW', 'DEPARTURES_TODAY'] as const;
type Audience = (typeof AUDIENCES)[number];

/**
 * POST /api/sms { propertyId, audience, message, send }
 *   send=false → preview: how many valid numbers, SMS parts (nothing sent)
 *   send=true  → sends through Netgsm (owners / managers only)
 * MARKETING_CONSENT = guests who gave marketing permission (ticari, İYS filter on). The other audiences are
 * informational messages to current stays and must not contain advertising.
 */
export async function POST(req: NextRequest) {
  return withReservationApi(req, async (supabase) => {
    const b = (await readJson(req)) as Record<string, unknown> | null;
    const propertyId = typeof b?.propertyId === 'string' && UUID.test(b.propertyId) ? b.propertyId : null;
    const audience = AUDIENCES.includes(b?.audience as Audience) ? (b!.audience as Audience) : null;
    const message = typeof b?.message === 'string' ? b.message.trim() : '';
    if (!propertyId || !audience) return errorResponse({ status: 400, code: 'BAD_REQUEST', message: 'Otel ve alıcı grubu seçilmeli.' });
    if (message.length < 5 || [...message].length > 600) return errorResponse({ status: 400, code: 'BAD_REQUEST', message: 'Mesaj 5–600 karakter olmalı.' });
    if (audience === 'MARKETING_CONSENT' && !/\b(ret|iptal|red)\b/i.test(message) && !/B\d{3}/.test(message))
      return errorResponse({ status: 400, code: 'SMS_OPT_OUT', message: 'Ticari mesajda ret/iptal yolu bulunmalı (ör. "Almamak için RET yazıp …\'e gönderin").' });

    const { data: user } = await supabase.auth.getUser();
    const { data: prop } = await supabase.from('properties').select('id, organization_id, timezone').eq('id', propertyId).maybeSingle();
    if (!prop || !user.user) return errorResponse({ status: 404, code: 'FORBIDDEN', message: 'Otel bulunamadı.' });
    const { data: ms } = await supabase.from('memberships').select('role, property_id').eq('user_id', user.user.id).eq('organization_id', prop.organization_id);
    const role = ms?.find((m) => m.property_id === propertyId)?.role ?? ms?.find((m) => m.property_id === null)?.role;
    if (role !== 'owner' && role !== 'manager') return errorResponse({ status: 403, code: 'FORBIDDEN', message: 'Toplu SMS\'i yalnızca otel sahibi veya müdür gönderebilir.' });

    let phones: (string | null)[] = [];
    if (audience === 'MARKETING_CONSENT') {
      const { data } = await supabase.from('guests').select('phone_normalized, phone').eq('organization_id', prop.organization_id)
        .eq('marketing_consent', true).is('anonymized_at', null).limit(5000);
      phones = (data ?? []).map((g) => g.phone_normalized ?? g.phone);
    } else {
      const today = todayIn(prop.timezone);
      let q = supabase.from('reservations').select('id').eq('property_id', propertyId);
      if (audience === 'IN_HOUSE') q = q.eq('status', 'CHECKED_IN');
      if (audience === 'ARRIVALS_TOMORROW') q = q.eq('check_in', addDays(today, 1)).in('status', ['CONFIRMED', 'PENDING']);
      if (audience === 'DEPARTURES_TODAY') q = q.eq('check_out', today).eq('status', 'CHECKED_IN');
      const { data: res } = await q.limit(1000);
      const ids = (res ?? []).map((r) => r.id);
      if (ids.length) {
        const { data: g } = await supabase.from('reservation_guests').select('phone').in('reservation_id', ids).eq('is_primary', true);
        phones = (g ?? []).map((x) => x.phone);
      }
    }
    const valid = [...new Set(phones.map(normalizeTrMobile).filter((x): x is string => x !== null))];
    const preview = { recipients: valid.length, skipped: phones.length - valid.length, parts: smsParts(message) };
    if (b?.send !== true) return NextResponse.json({ preview }, { headers: { 'Cache-Control': 'no-store' } });

    const kind: SmsKind = audience === 'MARKETING_CONSENT' ? 'MARKETING' : 'INFO';
    const result = await sendNetgsm(valid, message, kind);
    // counts only: no phone numbers or message text in the logs (KVKK)
    log('info', 'sms_campaign', { propertyId, audience, recipients: valid.length, status: result.status, by: user.user.id });
    return NextResponse.json({ preview, result }, { status: result.status === 'ERROR' ? 502 : 200, headers: { 'Cache-Control': 'no-store' } });
  });
}
