import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { AccountingView } from '@/components/accounting/AccountingView';
import { demoProperty } from '@/lib/demo/data';
import { todayIn } from '@/lib/reservations/dates';
import { getPropertyContext } from '@/lib/supabase/context';
import { getServerClient } from '@/lib/supabase/server';
import { isHousekeepingRole } from '@/lib/rooms/rules';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Muhasebe · AXON PMS' };

/** Muhasebe: kasa / banka, cari hesaplar, faturalar, giderler, personel, stok. Every number is read from the database under RLS. */
export default async function AccountingPage() {
  const supabase = await getServerClient();
  if (!supabase) {
    return <Suspense><AccountingView demo property={demoProperty} role="owner" today={todayIn(demoProperty.timezone)} /></Suspense>;
  }
  const ctx = await getPropertyContext(supabase);
  if (isHousekeepingRole(ctx.role)) redirect('/housekeeping');
  return <Suspense><AccountingView demo={false} property={ctx.property} role={ctx.role} today={todayIn(ctx.property.timezone)} /></Suspense>;
}
