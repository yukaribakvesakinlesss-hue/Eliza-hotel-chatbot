import { redirect } from 'next/navigation';
import { KbsView } from '@/components/kbs/KbsView';
import { demoProperty, demoRole, demoRooms } from '@/lib/demo/data';
import { demoFinance } from '@/lib/demo/reservations';
import { demoGuests } from '@/lib/demo/crm';
import { buildKbsList, type KbsGuest, type KbsStay } from '@/lib/kbs/list';
import { isIsoDate, todayIn } from '@/lib/reservations/dates';
import { isHousekeepingRole } from '@/lib/rooms/rules';
import { getPropertyContext } from '@/lib/supabase/context';
import { getServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function KbsPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const supabase = await getServerClient();

  if (!supabase) {
    // sales demo: list built from the demo hotel's stays (nothing is stored)
    const today = todayIn(demoProperty.timezone);
    const date = isIsoDate(sp.d) ? sp.d : today;
    const stays = demoFinance(today).reservations;
    const nat = new Map(demoGuests(today).guests.map((g) => [g.full_name, g.nationality]));
    const guests: KbsGuest[] = stays.filter((r) => r.guest_name).map((r) => ({ reservation_id: r.id, full_name: r.guest_name!, nationality: nat.get(r.guest_name!) ?? null, is_primary: true }));
    const rooms = new Map(demoRooms().map((r) => [r.id, r.number]));
    return <KbsView demo role={demoRole} propertyCode={demoProperty.code} list={buildKbsList(date, stays, guests, rooms)} />;
  }

  const ctx = await getPropertyContext(supabase);
  if (isHousekeepingRole(ctx.role)) redirect('/housekeeping');
  const date = isIsoDate(sp.d) ? sp.d : todayIn(ctx.property.timezone);

  const { data: stays, error: sErr } = await supabase
    .from('reservations')
    .select('id, code, status, room_id, check_in, check_out, adults, children')
    .eq('property_id', ctx.property.id)
    .or(`check_in.eq.${date},check_out.eq.${date}`)
    .limit(500);
  if (sErr) throw new Error(`reservations: ${sErr.message}`);
  const ids = (stays ?? []).map((s) => s.id);
  let guests: KbsGuest[] = [];
  if (ids.length) {
    const { data, error } = await supabase.from('reservation_guests').select('reservation_id, full_name, nationality, is_primary').in('reservation_id', ids);
    if (error) throw new Error(`reservation_guests: ${error.message}`);
    guests = data ?? [];
  }
  const { data: rooms, error: rErr } = await supabase.from('rooms').select('id, number').eq('property_id', ctx.property.id);
  if (rErr) throw new Error(`rooms: ${rErr.message}`);
  const list = buildKbsList(date, (stays ?? []) as KbsStay[], guests, new Map((rooms ?? []).map((r) => [r.id, r.number])));
  return <KbsView demo={false} role={ctx.role} propertyCode={ctx.property.code} list={list} />;
}
