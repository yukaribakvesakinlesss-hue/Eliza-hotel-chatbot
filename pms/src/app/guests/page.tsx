import { redirect } from 'next/navigation';
import { demoProperty, demoRole } from '@/lib/demo/data';
import { demoGuests } from '@/lib/demo/crm';
import { todayIn } from '@/lib/reservations/dates';
import { GuestList } from '@/components/guests/GuestList';
import { SmsPanel } from '@/components/guests/SmsPanel';
import { isHousekeepingRole } from '@/lib/rooms/rules';
import { getPropertyContext } from '@/lib/supabase/context';
import { getServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function GuestsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const supabase = await getServerClient();
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 60) : '';
  const vipOnly = sp.vip === '1';
  if (!supabase) {
    // sales demo: sample guests built from the demo hotel's stays (nothing is stored)
    const needle = q.toLocaleLowerCase('tr');
    const list = demoGuests(todayIn(demoProperty.timezone)).guests
      .filter((g) => (!vipOnly || g.vip_level > 0) && (!needle || g.full_name.toLocaleLowerCase('tr').includes(needle) || (g.email ?? '').includes(needle)));
    return <GuestList role={demoRole} propertyCode={demoProperty.code} q={q} vipOnly={vipOnly} guests={list} demo />;
  }
  const ctx = await getPropertyContext(supabase);
  if (isHousekeepingRole(ctx.role)) redirect('/housekeeping');

  let query = supabase.from('guests').select('id, full_name, email, phone, vip_level, last_activity_at, anonymized_at, marketing_consent')
    .eq('organization_id', ctx.property.organization_id).order('last_activity_at', { ascending: false }).limit(200);
  if (q) {
    const safe = q.replace(/[%_,()]/g, ' ');
    const digits = q.replace(/\D/g, '');
    query = query.or([`full_name.ilike.%${safe}%`, `email.ilike.%${safe}%`, ...(digits.length >= 4 ? [`phone_normalized.ilike.%${digits}%`] : [])].join(','));
  }
  if (vipOnly) query = query.gt('vip_level', 0);
  const { data: guests, error } = await query;
  if (error) throw new Error(error.message);
  return (
    <>
      <GuestList role={ctx.role} propertyCode={ctx.property.code} q={q} vipOnly={vipOnly} guests={guests ?? []} />
      {(ctx.role === 'owner' || ctx.role === 'manager') && <div className="px-3 pb-16 sm:px-6"><SmsPanel propertyId={ctx.property.id} demo={false} /></div>}
    </>
  );
}
