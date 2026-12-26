'use client';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { MemberRole, OtaChannel, OtaConnection, OtaInboundEvent, OtaRoomMapping, RoomType } from '@/types/database';
import { getBrowserClient } from '@/lib/supabase/client';
import { addDays, todayIn } from '@/lib/reservations/dates';
import { AppNav } from '@/components/AppNav';
import { PreferenceToggles, usePreferences } from '@/components/Preferences';
import type { Lang } from '@/lib/i18n/labels';
import { demoFreeRoom } from '@/lib/demo/crm';
import type { ReservationWithGuest } from '@/types/database';

type Props = {
  property: { id: string; code: string; currency: string };
  role: MemberRole;
  connections: OtaConnection[];
  mappings: OtaRoomMapping[];
  roomTypes: Pick<RoomType, 'id' | 'code' | 'name'>[];
  initialEvents: OtaInboundEvent[];
  openByConnection: Record<string, number>;
  deadByConnection: Record<string, number>;
  /** sales demo: actions run on local state; channel bookings are checked against the demo hotel's rooms */
  demo?: { today: string };
};
const NAME: Record<OtaChannel, string> = { BOOKING: 'Booking.com', EXPEDIA: 'Expedia' };
const T = {
  tr: {
    status: { RECEIVED: 'Alındı', PROCESSED: 'İşlendi', IGNORED: 'Tekrar (yok sayıldı)', FAILED: 'Tekrar denenecek', NEEDS_ATTENTION: 'Müdahale gerekli', DEAD: 'Denemeler bitti', DISMISSED: 'Elle çözüldü' } as Record<string, string>,
    outcome: { CREATED: 'Rezervasyon oluşturuldu', MODIFIED: 'Değişiklik uygulandı', MODIFIED_ROOM_CHANGED: 'Değişiklik uygulandı (oda değişti)', CANCELLED: 'Rezervasyon iptal edildi', DUPLICATE: 'Bu rezervasyon zaten vardı', ALREADY_CANCELLED: 'Zaten iptal edilmişti' } as Record<string, string>,
    manual: 'Elle çözüldü: ',
    kind: { NEW: 'Yeni rezervasyon', MODIFY: 'Değişiklik', CANCEL: 'İptal' } as Record<string, string>,
    locale: 'tr-TR',
    failed: 'İşlem tamamlanamadı.', unreachable: 'Sunucuya ulaşılamadı; işlem kaydedilmedi.',
    demoLive: 'Demo: gerçek moda geçiş için kanalın iş ortağı erişimi ve sunucu anahtarları gerekir.',
    codeChars: 'Kodlar yalnızca harf, rakam ve . _ : - içerebilir.', codeTaken: 'Bu kanal oda kodu başka bir oda tipine bağlı.',
    eventMissing: 'Kanal mesajı bulunamadı.', demoStillFull: '(demo: oda hâlâ dolu; önce bir rezervasyonu taşıyın ya da "Elle çözüldü" deyin)',
    notFound: (ch: string, ext: string) => `OTA_NOT_FOUND: ${ch} rezervasyonu ${ext} henüz sistemde yok; yeni rezervasyon mesajı gelince otomatik işlenecek.`,
    noRoomModify: 'OTA_NO_ROOM: Değişiklik için boş oda yok; rezervasyon eski haliyle duruyor.',
    noMapping: (code: string) => `OTA_MAPPING: Kanal oda kodu "${code}" hiçbir oda tipiyle eşleşmiyor.`,
    noRoom: (ch: string, rt: string) => `OTA_NO_ROOM: ${ch} için seçilen tarihlerde boş ${rt} odası yok. Kanal oda sattı: aşırı rezervasyon, hemen müdahale edin.`,
    demoClosed: 'Bu işlem demoda kapalı.',
    noChanges: 'Gönderilecek müsaitlik/fiyat değişikliği yok.',
    synced: (o: { claimed: number; sent: number; demo: number; retry: number; rejected: number }) => `${o.claimed} gece işlendi: ${o.sent} gönderildi, ${o.demo} DEMO (dışarı gönderilmedi), ${o.retry} tekrar denenecek, ${o.rejected} reddedildi.`,
    title: 'Kanal yöneticisi', subtitle: 'Booking.com · Expedia: müsaitlik, fiyat, rezervasyon, değişiklik ve iptal',
    demoBanner: 'Demo: Booking.com ve Expedia bağlı değil. Sağdaki simülatörle kanaldan rezervasyon, değişiklik veya iptal gelmiş gibi deneyin; boş oda yoksa sistem rezervasyonu sıkıştırmaz, alarm verir. Değişiklikler bu tarayıcıda kalır.',
    alarms: (n: number) => `${n} kanal mesajı müdahale bekliyor (ör. aşırı rezervasyon veya eşleşmeyen oda kodu). Aşağıdaki listeden çözün.`,
    toLive: (ch: string) => `${ch} gerçek moda alındı; 365 gecelik tam gönderim kuyruğa eklendi.`, toDemo: (ch: string) => `${ch} DEMO moduna alındı.`,
    syncNow: 'Şimdi senkronize et', resync: '365 geceyi yeniden gönder', resyncQueued: (n: string) => `Tam gönderim kuyruğa eklendi (${n} gece).`,
    autoSync: 'Otomatik senkronizasyon sunucu zamanlayıcısıyla çalışır; DEMO kanallarda hiçbir şey dışarı gönderilmez.',
    messages: 'Kanal mesajları', noMessages: 'Henüz kanal mesajı yok. DEMO kanallarda sağdaki simülatörle deneyebilirsiniz.',
    result: 'Sonuç', attempt: (n: number) => `${n}. denemede`, nextTry: 'Sonraki otomatik deneme',
    processed: 'Mesaj işlendi.', stillFailing: 'Tekrar denendi; hâlâ çözülemedi.', retryNow: 'Şimdi tekrar dene',
    whatDone: 'Ne yapıldı? (ör. misafir başka odaya alındı, kanal bilgilendirildi)', dismissed: 'Mesaj elle çözüldü olarak kapatıldı.', resolved: 'Elle çözüldü',
    mappingSaved: 'Eşleştirme kaydedildi; bu oda tipi için tam gönderim kuyruğa eklendi.',
    simProcessed: (o: string) => `Kanal mesajı işlendi: ${o}`, simSaved: (st: string) => `Kanal mesajı kaydedildi: ${st}`,
    live: 'Gerçek bağlantı', demoMode: 'DEMO · gerçek API bağlı değil',
    hotelId: 'Otel kimliği', lastPush: 'Son gönderim', pending: 'Bekleyen gece', undelivered: 'Gönderilemeyen', lastError: 'Son hata',
    makeLive: 'Gerçek moda al', makeDemo: 'DEMO\'ya al', liveNeeds: 'Gerçek mod için kanal iş ortağı erişimi ve sunucu anahtarları gerekir (kurulum listesine bakın).',
    mapping: 'Oda eşleştirme', mappingHelp: 'Her oda tipinin kanaldaki oda kodu. Eşleşmeyen oda tipi kanala gönderilmez.', roomCode: 'oda kodu', save: 'Kaydet',
    simulator: 'Kanal simülatörü',
    simHelp: 'DEMO: kanaldan gelmiş gibi bir mesaj oluşturur ve gerçek işleme yolundan geçirir (oda ataması, çakışma koruması, folyo). Oluşan rezervasyon PMS\'te gerçek kayıttır ve “DEMO kanal simülasyonu” notu taşır; deneme bitince iptal edin.',
    channel: 'Kanal', msgType: 'Mesaj türü', resNo: 'Kanal rezervasyon numarası', checkIn: 'Giriş', checkOut: 'Çıkış', guests: 'Kişi', total: 'Toplam', guestName: 'Misafir adı',
    simulate: 'Kanal mesajını simüle et'
  },
  en: {
    status: { RECEIVED: 'Received', PROCESSED: 'Processed', IGNORED: 'Duplicate (ignored)', FAILED: 'Will retry', NEEDS_ATTENTION: 'Needs attention', DEAD: 'Retries exhausted', DISMISSED: 'Resolved manually' } as Record<string, string>,
    outcome: { CREATED: 'Reservation created', MODIFIED: 'Change applied', MODIFIED_ROOM_CHANGED: 'Change applied (room changed)', CANCELLED: 'Reservation cancelled', DUPLICATE: 'This reservation already existed', ALREADY_CANCELLED: 'Already cancelled' } as Record<string, string>,
    manual: 'Resolved manually: ',
    kind: { NEW: 'New reservation', MODIFY: 'Modification', CANCEL: 'Cancellation' } as Record<string, string>,
    locale: 'en-GB',
    failed: 'The action could not be completed.', unreachable: 'Could not reach the server; nothing was saved.',
    demoLive: 'Demo: going live needs the channel\'s partner access and server keys.',
    codeChars: 'Codes may only contain letters, digits and . _ : -', codeTaken: 'This channel room code is already linked to another room type.',
    eventMissing: 'Channel message not found.', demoStillFull: '(demo: the room is still taken; move a reservation first or mark it "Resolved manually")',
    notFound: (ch: string, ext: string) => `OTA_NOT_FOUND: ${ch} reservation ${ext} is not in the system yet; it will be processed automatically when the new-reservation message arrives.`,
    noRoomModify: 'OTA_NO_ROOM: No free room for this change; the reservation stays as it was.',
    noMapping: (code: string) => `OTA_MAPPING: Channel room code "${code}" is not mapped to any room type.`,
    noRoom: (ch: string, rt: string) => `OTA_NO_ROOM: No free ${rt} room on the selected dates for ${ch}. The channel sold a room: overbooking, act now.`,
    demoClosed: 'This action is disabled in the demo.',
    noChanges: 'No availability or rate changes to send.',
    synced: (o: { claimed: number; sent: number; demo: number; retry: number; rejected: number }) => `${o.claimed} nights processed: ${o.sent} sent, ${o.demo} DEMO (not sent out), ${o.retry} will retry, ${o.rejected} rejected.`,
    title: 'Channel manager', subtitle: 'Booking.com · Expedia: availability, rates, reservations, changes and cancellations',
    demoBanner: 'Demo: Booking.com and Expedia are not connected. Use the simulator on the right to act as if a reservation, change or cancellation came from a channel; if no room is free, the system does not squeeze the booking in, it raises an alarm. Changes stay in this browser.',
    alarms: (n: number) => `${n} channel message${n === 1 ? '' : 's'} need attention (e.g. overbooking or an unmapped room code). Resolve them in the list below.`,
    toLive: (ch: string) => `${ch} switched to live; a full 365-night push was queued.`, toDemo: (ch: string) => `${ch} switched to DEMO mode.`,
    syncNow: 'Sync now', resync: 'Resend 365 nights', resyncQueued: (n: string) => `Full push queued (${n} nights).`,
    autoSync: 'Automatic sync runs on a server schedule; nothing is sent out on DEMO channels.',
    messages: 'Channel messages', noMessages: 'No channel messages yet. On DEMO channels you can try the simulator on the right.',
    result: 'Result', attempt: (n: number) => `attempt ${n}`, nextTry: 'Next automatic retry',
    processed: 'Message processed.', stillFailing: 'Retried; still unresolved.', retryNow: 'Retry now',
    whatDone: 'What was done? (e.g. guest moved to another room, channel informed)', dismissed: 'Message closed as resolved manually.', resolved: 'Resolved manually',
    mappingSaved: 'Mapping saved; a full push for this room type was queued.',
    simProcessed: (o: string) => `Channel message processed: ${o}`, simSaved: (st: string) => `Channel message saved: ${st}`,
    live: 'Live connection', demoMode: 'DEMO · real API not connected',
    hotelId: 'Hotel ID', lastPush: 'Last push', pending: 'Pending nights', undelivered: 'Undelivered', lastError: 'Last error',
    makeLive: 'Switch to live', makeDemo: 'Switch to DEMO', liveNeeds: 'Live mode needs channel partner access and server keys (see the setup list).',
    mapping: 'Room mapping', mappingHelp: 'Each room type\'s room code on the channel. Unmapped room types are not sent to the channel.', roomCode: 'room code', save: 'Save',
    simulator: 'Channel simulator',
    simHelp: 'DEMO: creates a message as if it came from the channel and runs it through the real processing path (room assignment, overlap protection, folio). The resulting reservation is a real PMS record noted “DEMO channel simulation”; cancel it when you are done.',
    channel: 'Channel', msgType: 'Message type', resNo: 'Channel reservation number', checkIn: 'Check-in', checkOut: 'Check-out', guests: 'Guests', total: 'Total', guestName: 'Guest name',
    simulate: 'Simulate channel message'
  }
};
type Text = (typeof T)['tr'];
const STATUS_TONE: Record<string, string> = { RECEIVED: 'tone-slate', PROCESSED: 'tone-green', IGNORED: 'tone-slate', FAILED: 'tone-amber', NEEDS_ATTENTION: 'tone-rose', DEAD: 'tone-rose', DISMISSED: 'tone-slate' };
const outcomeText = (t: Text, o: string) => t.outcome[o] ?? o.replace(/^MANUAL: /, t.manual);
const when = (t: Text, v: string | null) => (v ? new Date(v).toLocaleString(t.locale, { dateStyle: 'short', timeStyle: 'short' }) : '-');

async function post<T>(url: string, body: Record<string, unknown>, t: Text): Promise<{ ok: true; data: T } | { ok: false; message: string }> {
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' });
    const json = (await res.json().catch(() => null)) as (T & { error?: { message?: string } }) | null;
    return res.ok && json ? { ok: true, data: json } : { ok: false, message: json?.error?.message ?? t.failed };
  } catch {
    return { ok: false, message: t.unreachable };
  }
}

export function ChannelsBoard({ property, role, connections: initialConnections, mappings: initialMappings, roomTypes, initialEvents, openByConnection, deadByConnection, demo }: Props) {
  const { lang } = usePreferences();
  const t = T[lang as Lang];
  const [connections, setConnections] = useState(initialConnections);
  const [mappings, setMappings] = useState(initialMappings);
  const [events, setEvents] = useState(initialEvents);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const canManage = role === 'owner' || role === 'manager';
  const [open, setOpen] = useState(openByConnection);
  const [demoStays, setDemoStays] = useState<(ReservationWithGuest & { ext: string })[]>([]);
  const alarms = events.filter((e) => e.status === 'NEEDS_ATTENTION' || e.status === 'DEAD');
  const connName = useMemo(() => new Map(connections.map((c) => [c.id, NAME[c.channel_code]])), [connections]);

  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => setFlash(null), 6000);
    return () => clearTimeout(id);
  }, [flash]);

  const reload = async () => {
    const supabase = getBrowserClient();
    if (!supabase) return;
    const [{ data: e }, { data: c }, { data: m }] = await Promise.all([
      supabase.from('ota_inbound_events').select('*').eq('property_id', property.id).order('id', { ascending: false }).limit(50),
      supabase.from('ota_connections').select('*').eq('property_id', property.id).order('channel_code'),
      supabase.from('ota_room_mappings').select('*').eq('property_id', property.id)
    ]);
    if (e) setEvents(e);
    if (c) setConnections(c);
    if (m) setMappings(m);
  };

  useEffect(() => {
    const supabase = getBrowserClient();
    if (!supabase) return;
    const ch = supabase.channel(`ota-${property.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ota_inbound_events', filter: `property_id=eq.${property.id}` }, () => void reload())
      .subscribe();
    return () => void supabase.removeChannel(ch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [property.id]);

  /** sales demo: same flow on local state (overbooking check against the demo hotel's rooms) */
  const demoRun = (url: string, body: Record<string, unknown>): { ok: true; data: Record<string, unknown> } | { ok: false; message: string } => {
    const now = new Date().toISOString();
    const queue = (nights: number) => setOpen((o) => Object.fromEntries(connections.map((c) => [c.id, (o[c.id] ?? 0) + nights * roomTypes.length])));
    if (url === '/api/ota/sync') {
      const claimed = Object.values(open).reduce((a, b) => a + b, 0);
      setOpen(Object.fromEntries(connections.map((c) => [c.id, 0])));
      setConnections((list) => list.map((c) => ({ ...c, last_push_at: now })));
      return { ok: true, data: { ota: { claimed, sent: 0, demo: claimed, retry: 0, rejected: 0, retriedOk: 0 } } };
    }
    switch (body.action) {
      case 'configure':
        return body.mode === 'LIVE' ? { ok: false, message: t.demoLive } : { ok: true, data: {} };
      case 'resync':
        queue(366);
        return { ok: true, data: { queued: 366 * roomTypes.length * connections.length } };
      case 'mapping': {
        const conn = connections.find((c) => c.channel_code === body.channel)!;
        const code = String(body.externalRoomId ?? '').trim();
        if (code && !/^[A-Za-z0-9_.:-]{1,40}$/.test(code)) return { ok: false, message: t.codeChars };
        if (code && mappings.some((m) => m.connection_id === conn.id && m.external_room_id === code && m.room_type_id !== body.roomTypeId)) return { ok: false, message: t.codeTaken };
        setMappings((list) => [...list.filter((m) => !(m.connection_id === conn.id && m.room_type_id === body.roomTypeId)),
          ...(code ? [{ id: crypto.randomUUID(), organization_id: conn.organization_id, property_id: conn.property_id, connection_id: conn.id, room_type_id: String(body.roomTypeId), external_room_id: code, external_rate_plan_id: String(body.ratePlanId ?? 'BAR'), created_at: now }] : [])]);
        if (code) setOpen((o) => ({ ...o, [conn.id]: (o[conn.id] ?? 0) + 366 }));
        return { ok: true, data: {} };
      }
      case 'retry':
      case 'dismiss': {
        const ev = events.find((e) => e.id === body.eventId);
        if (!ev) return { ok: false, message: t.eventMissing };
        const next: OtaInboundEvent = body.action === 'dismiss'
          ? { ...ev, status: 'DISMISSED', outcome: `MANUAL: ${String(body.note).slice(0, 200)}`, processed_at: now }
          : { ...ev, attempts: ev.attempts + 1, last_error: `${ev.last_error ?? ''} ${t.demoStillFull}`.trim() };
        setEvents((list) => list.map((e) => (e.id === ev.id ? next : e)));
        return { ok: true, data: { event: next } };
      }
      case 'simulate': {
        const e = body.event as { event_id: string; kind: OtaInboundEvent['kind']; reservation_id: string; room_id?: string; check_in?: string; check_out?: string; total_amount?: number };
        const conn = connections.find((c) => c.channel_code === body.channel)!;
        const ext = `demo-${e.reservation_id}`;
        const base: OtaInboundEvent = { id: Date.now(), organization_id: conn.organization_id, property_id: conn.property_id, connection_id: conn.id, external_event_id: `demo-${e.event_id}`,
          kind: e.kind, external_reservation_id: ext, payload: {}, is_demo: true, status: 'PROCESSED', outcome: null, attempts: 1, next_attempt_at: null, last_error: null,
          reservation_id: null, received_at: now, processed_at: now, handled_by: null };
        const existing = demoStays.find((r) => r.ext === ext && r.status !== 'CANCELLED');
        let ev: OtaInboundEvent;
        if (e.kind === 'CANCEL' || e.kind === 'MODIFY') {
          if (!existing) ev = { ...base, status: 'FAILED', processed_at: null, next_attempt_at: new Date(Date.now() + 120_000).toISOString(), last_error: t.notFound(NAME[conn.channel_code], ext) };
          else if (e.kind === 'CANCEL') {
            setDemoStays((l) => l.map((r) => (r.ext === ext ? { ...r, status: 'CANCELLED' } : r)));
            ev = { ...base, outcome: 'CANCELLED' };
          } else {
            const map = mappings.find((m) => m.connection_id === conn.id && m.external_room_id === e.room_id);
            const others = demoStays.filter((r) => r.ext !== ext);
            const room = map ? demoFreeRoom(demo!.today, map.room_type_id, e.check_in!, e.check_out!, others) : null;
            if (!room) ev = { ...base, status: 'NEEDS_ATTENTION', processed_at: null, last_error: t.noRoomModify };
            else {
              setDemoStays((l) => l.map((r) => (r.ext === ext ? { ...r, room_id: room, check_in: e.check_in!, check_out: e.check_out! } : r)));
              ev = { ...base, outcome: room === existing.room_id ? 'MODIFIED' : 'MODIFIED_ROOM_CHANGED' };
            }
          }
        } else if (existing) {
          ev = { ...base, status: 'IGNORED', outcome: 'DUPLICATE' };
        } else {
          const map = mappings.find((m) => m.connection_id === conn.id && m.external_room_id === e.room_id);
          const room = map ? demoFreeRoom(demo!.today, map.room_type_id, e.check_in!, e.check_out!, demoStays) : null;
          if (!map) ev = { ...base, status: 'NEEDS_ATTENTION', processed_at: null, last_error: t.noMapping(String(e.room_id)) };
          else if (!room) ev = { ...base, status: 'NEEDS_ATTENTION', processed_at: null, last_error: t.noRoom(NAME[conn.channel_code], roomTypes.find((r) => r.id === map.room_type_id)?.name ?? '') };
          else {
            setDemoStays((l) => [...l, { id: crypto.randomUUID(), room_id: room, check_in: e.check_in!, check_out: e.check_out!, status: 'CONFIRMED', ext } as ReservationWithGuest & { ext: string }]);
            ev = { ...base, outcome: 'CREATED' };
            queue(Math.max(1, Math.round((Date.parse(e.check_out!) - Date.parse(e.check_in!)) / 86_400_000)) / roomTypes.length);
          }
        }
        setEvents((list) => [ev, ...list]);
        return { ok: true, data: { event: ev } };
      }
      default:
        return { ok: false, message: t.demoClosed };
    }
  };

  const run = async (url: string, body: Record<string, unknown>, success: (d: Record<string, unknown>) => string) => {
    if (demo) {
      const r = demoRun(url, body);
      if (!r.ok) {
        setFlash({ ok: false, text: r.message });
        return false;
      }
      setFlash({ ok: true, text: `${success(r.data)} (demo)` });
      return true;
    }
    setBusy(true);
    const r = await post<Record<string, unknown>>(url, body, t);
    setBusy(false);
    if (!r.ok) {
      setFlash({ ok: false, text: r.message });
      return false;
    }
    setFlash({ ok: true, text: success(r.data) });
    await reload();
    return true;
  };

  const sync = () => run('/api/ota/sync', { propertyId: property.id }, (d) => {
    const o = d.ota as { claimed: number; sent: number; demo: number; retry: number; rejected: number; retriedOk: number };
    if (!o.claimed) return t.noChanges;
    return t.synced(o);
  });

  return (
    <div className="mx-auto max-w-[1400px] px-3 pb-16 pt-5 sm:px-6">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">AXON PMS · {property.code}</p>
          <h1 className="mt-1 font-display text-[1.6rem] font-semibold tracking-tight text-ink sm:text-[2rem]">{t.title}</h1>
          <p className="mt-0.5 text-[13px] text-mist">{t.subtitle}</p>
        </div>
        <PreferenceToggles />
      </header>
      <AppNav role={role} />
      {demo && <p className="tone tone-amber mb-3 rounded-xl px-4 py-2.5 text-[13px]">{t.demoBanner}</p>}

      {alarms.length > 0 && (
        <p role="alert" className="tone tone-rose mb-3 rounded-xl px-4 py-3 text-[14px] font-semibold">
          {t.alarms(alarms.length)}
        </p>
      )}

      <section className="grid gap-3 md:grid-cols-2">
        {connections.map((c) => (
          <ConnectionCard key={c.id} t={t} c={c} open={open[c.id] ?? 0} dead={deadByConnection[c.id] ?? 0} canManage={canManage} busy={busy}
            onSave={(mode, hotelId) => run('/api/ota', { action: 'configure', propertyId: property.id, channel: c.channel_code, mode, hotelId },
              () => (mode === 'LIVE' ? t.toLive(NAME[c.channel_code]) : t.toDemo(NAME[c.channel_code])))} />
        ))}
      </section>

      <div className="mt-3 flex flex-wrap gap-2">
        {canManage && <button type="button" disabled={busy} onClick={sync} className="btn-gold min-h-[48px]">{busy ? '…' : t.syncNow}</button>}
        {canManage && (
          <button type="button" disabled={busy} className="btn-line min-h-[48px]"
            onClick={() => run('/api/ota', { action: 'resync', propertyId: property.id }, (d) => t.resyncQueued(String(d.queued)))}>
            {t.resync}
          </button>
        )}
        <p className="self-center text-[12.5px] text-mist">{t.autoSync}</p>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="card overflow-hidden">
          <h2 className="border-b border-silver/10 px-4 py-3 text-[15px] font-semibold text-ink">{t.messages}</h2>
          <ul className="max-h-[70vh] overflow-y-auto">
            {events.length === 0 && <li className="p-4 text-[13px] text-mist">{t.noMessages}</li>}
            {events.map((e) => (
              <li key={e.id} className="border-b border-silver/[0.06] px-4 py-3 text-[13px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-ink">{connName.get(e.connection_id)} · {t.kind[e.kind]}</span>
                  <span className="text-mist">#{e.external_reservation_id}</span>
                  {e.is_demo && <span className="tone tone-amber rounded px-1.5 text-[11px] font-semibold">DEMO</span>}
                  <span className={`tone ${STATUS_TONE[e.status] ?? 'tone-slate'} rounded px-1.5 text-[11px] font-semibold`}>{t.status[e.status] ?? e.status}</span>
                  <span className="ml-auto text-[11.5px] text-mist">{when(t, e.received_at)}</span>
                </div>
                {e.outcome && <p className="mt-1 text-mist">{t.result}: {outcomeText(t, e.outcome)}{e.attempts > 1 ? ` · ${t.attempt(e.attempts)}` : ''}</p>}
                {e.last_error && <p className="mt-1 break-words text-rose-300">{e.last_error}</p>}
                {e.status === 'FAILED' && e.next_attempt_at && <p className="mt-1 text-mist">{t.nextTry}: {when(t, e.next_attempt_at)}</p>}
                {(e.status === 'FAILED' || e.status === 'NEEDS_ATTENTION' || e.status === 'DEAD') && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" disabled={busy} className="btn-line min-h-[40px]"
                      onClick={() => run('/api/ota', { action: 'retry', eventId: e.id }, (d) => ((d.event as OtaInboundEvent).status === 'PROCESSED' ? t.processed : t.stillFailing))}>{t.retryNow}</button>
                    {canManage && (
                      <button type="button" disabled={busy} className="btn-line min-h-[40px]" onClick={() => {
                        const note = window.prompt(t.whatDone);
                        if (note) void run('/api/ota', { action: 'dismiss', eventId: e.id, note }, () => t.dismissed);
                      }}>{t.resolved}</button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>

        <aside className="flex flex-col gap-3">
          <Mappings t={t} connections={connections} mappings={mappings} roomTypes={roomTypes} canManage={canManage} busy={busy}
            onSave={(channel, roomTypeId, externalRoomId, ratePlanId) => run('/api/ota', { action: 'mapping', propertyId: property.id, channel, roomTypeId, externalRoomId, ratePlanId }, () => t.mappingSaved)} />
          <Simulator t={t} connections={connections} mappings={mappings} roomTypes={roomTypes} currency={property.currency} busy={busy}
            onSend={(channel, event) => run('/api/ota', { action: 'simulate', propertyId: property.id, channel, event }, (d) => {
              const ev = d.event as OtaInboundEvent;
              return ev.status === 'PROCESSED' ? t.simProcessed(outcomeText(t, ev.outcome ?? '')) : t.simSaved(t.status[ev.status] ?? ev.status);
            })} />
        </aside>
      </div>

      {flash && (
        <div role={flash.ok ? 'status' : 'alert'} className={`tone ${flash.ok ? 'tone-green' : 'tone-rose'} fixed inset-x-3 bottom-4 z-[60] mx-auto max-w-md rounded-2xl px-4 py-3 text-[14px] font-semibold shadow-2xl backdrop-blur`}>
          {flash.ok ? '✓ ' : ''}{flash.text}
        </div>
      )}
    </div>
  );
}

function ConnectionCard({ t, c, open, dead, canManage, busy, onSave }: {
  t: Text; c: OtaConnection; open: number; dead: number; canManage: boolean; busy: boolean; onSave: (mode: 'DEMO' | 'LIVE', hotelId: string | null) => Promise<boolean>;
}) {
  const [hotelId, setHotelId] = useState(c.external_hotel_id ?? '');
  return (
    <div className="card p-4 text-[13px]">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[16px] font-semibold text-ink">{NAME[c.channel_code]}</h2>
        <span className={`tone ${c.mode === 'LIVE' ? 'tone-green' : 'tone-amber'} rounded px-2 py-0.5 text-[12px] font-semibold`}>
          {c.mode === 'LIVE' ? t.live : t.demoMode}
        </span>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5">
        <dt className="text-mist">{t.hotelId}</dt><dd className="text-ink">{c.external_hotel_id ?? '-'}</dd>
        <dt className="text-mist">{t.lastPush}</dt><dd className="text-ink">{when(t, c.last_push_at)}</dd>
        <dt className="text-mist">{t.pending}</dt><dd className="text-ink">{open}</dd>
        <dt className="text-mist">{t.undelivered}</dt><dd className={dead ? 'font-semibold text-rose-300' : 'text-ink'}>{dead}</dd>
      </dl>
      {c.last_error && <p className="mt-2 break-words text-rose-300">{t.lastError}: {c.last_error}</p>}
      {canManage && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input aria-label={`${NAME[c.channel_code]} ${t.hotelId}`} className="field min-h-[44px] w-[150px]" value={hotelId} placeholder={t.hotelId} onChange={(e) => setHotelId(e.target.value)} />
          {c.mode === 'DEMO' ? (
            <button type="button" disabled={busy} className="btn-line min-h-[44px]" onClick={() => onSave('LIVE', hotelId.trim() || null)}>{t.makeLive}</button>
          ) : (
            <button type="button" disabled={busy} className="btn-line min-h-[44px]" onClick={() => onSave('DEMO', null)}>{t.makeDemo}</button>
          )}
        </div>
      )}
      {c.mode === 'DEMO' && <p className="mt-2 text-[12px] text-mist">{t.liveNeeds}</p>}
    </div>
  );
}

function Mappings({ t, connections, mappings, roomTypes, canManage, busy, onSave }: {
  t: Text; connections: OtaConnection[]; mappings: OtaRoomMapping[]; roomTypes: Props['roomTypes']; canManage: boolean; busy: boolean;
  onSave: (channel: OtaChannel, roomTypeId: string, externalRoomId: string, ratePlanId: string) => Promise<boolean>;
}) {
  const key = (cid: string, rt: string) => `${cid}:${rt}`;
  const [draft, setDraft] = useState<Record<string, string>>(() => Object.fromEntries(mappings.map((m) => [key(m.connection_id, m.room_type_id), m.external_room_id])));
  return (
    <section className="card p-4 text-[13px]">
      <h2 className="text-[15px] font-semibold text-ink">{t.mapping}</h2>
      <p className="mb-2 text-[12px] text-mist">{t.mappingHelp}</p>
      {connections.map((c) => (
        <div key={c.id} className="mt-2">
          <p className="font-semibold text-ink">{NAME[c.channel_code]}</p>
          <ul className="mt-1 space-y-1.5">
            {roomTypes.map((rt) => {
              const k = key(c.id, rt.id);
              const current = mappings.find((m) => m.connection_id === c.id && m.room_type_id === rt.id);
              return (
                <li key={rt.id} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-ink">{rt.name}</span>
                  {canManage ? (
                    <>
                      <input aria-label={`${NAME[c.channel_code]} ${rt.name} ${t.roomCode}`} className="field w-[120px] py-1.5" value={draft[k] ?? ''} placeholder="-"
                        onChange={(e) => setDraft((s) => ({ ...s, [k]: e.target.value }))} />
                      <button type="button" disabled={busy} className="btn-line px-3 py-1.5" onClick={() => onSave(c.channel_code, rt.id, draft[k] ?? '', current?.external_rate_plan_id ?? 'BAR')}>{t.save}</button>
                    </>
                  ) : (
                    <span className="text-mist">{current?.external_room_id ?? '-'}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

function Simulator({ t, connections, mappings, roomTypes, currency, busy, onSend }: {
  t: Text; connections: OtaConnection[]; mappings: OtaRoomMapping[]; roomTypes: Props['roomTypes']; currency: string; busy: boolean;
  onSend: (channel: OtaChannel, event: Record<string, unknown>) => Promise<boolean>;
}) {
  const demo = connections.filter((c) => c.mode === 'DEMO');
  const [channel, setChannel] = useState<OtaChannel>(demo[0]?.channel_code ?? 'BOOKING');
  const [kind, setKind] = useState<'NEW' | 'MODIFY' | 'CANCEL'>('NEW');
  const conn = connections.find((c) => c.channel_code === channel);
  const rooms = mappings.filter((m) => m.connection_id === conn?.id);
  const today = todayIn('Europe/Istanbul');
  if (demo.length === 0) return null;
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const event: Record<string, unknown> = { event_id: crypto.randomUUID().slice(0, 18), kind, reservation_id: String(f.get('res')).trim() };
    if (kind !== 'CANCEL') {
      Object.assign(event, {
        room_id: String(f.get('room')), check_in: String(f.get('in')), check_out: String(f.get('out')), adults: Number(f.get('adults')),
        total_amount: Number(String(f.get('total')).replace(',', '.')), currency, guest: { name: String(f.get('name')) }
      });
    }
    await onSend(channel, event);
  };
  return (
    <form onSubmit={submit} className="card flex flex-col gap-2 p-4 text-[13px]">
      <h2 className="text-[15px] font-semibold text-ink">{t.simulator}</h2>
      <p className="tone tone-amber rounded-lg px-2 py-1.5 text-[12px]">{t.simHelp}</p>
      <div className="grid grid-cols-2 gap-2">
        <select aria-label={t.channel} className="field min-h-[44px]" value={channel} onChange={(e) => setChannel(e.target.value as OtaChannel)}>
          {demo.map((c) => <option key={c.id} value={c.channel_code}>{NAME[c.channel_code]}</option>)}
        </select>
        <select aria-label={t.msgType} className="field min-h-[44px]" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
          <option value="NEW">{t.kind.NEW}</option>
          <option value="MODIFY">{t.kind.MODIFY}</option>
          <option value="CANCEL">{t.kind.CANCEL}</option>
        </select>
      </div>
      <input name="res" required pattern="[A-Za-z0-9_.:\-]{1,50}" aria-label={t.resNo} className="field min-h-[44px]" defaultValue={`T${Date.now().toString().slice(-6)}`} />
      {kind !== 'CANCEL' && (
        <>
          <select name="room" aria-label={`${t.channel} ${t.roomCode}`} className="field min-h-[44px]" required>
            {rooms.map((m) => <option key={m.id} value={m.external_room_id}>{m.external_room_id} · {roomTypes.find((r) => r.id === m.room_type_id)?.name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-mist">{t.checkIn}<input name="in" type="date" required className="field min-h-[44px]" defaultValue={addDays(today, 30)} /></label>
            <label className="flex flex-col gap-1 text-mist">{t.checkOut}<input name="out" type="date" required className="field min-h-[44px]" defaultValue={addDays(today, 32)} /></label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-mist">{t.guests}<input name="adults" type="number" min={1} max={6} defaultValue={2} className="field min-h-[44px]" /></label>
            <label className="flex flex-col gap-1 text-mist">{t.total} ({currency})<input name="total" inputMode="decimal" required defaultValue="240" className="field min-h-[44px]" /></label>
          </div>
          <input name="name" aria-label={t.guestName} className="field min-h-[44px]" defaultValue="Hans Müller" />
        </>
      )}
      <button type="submit" disabled={busy || (kind !== 'CANCEL' && rooms.length === 0)} className="btn-gold min-h-[48px]">{t.simulate}</button>
    </form>
  );
}
