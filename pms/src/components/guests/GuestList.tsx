'use client';
import Link from 'next/link';
import type { Guest, MemberRole } from '@/types/database';
import { GuestsHeader } from '@/components/guests/GuestsHeader';
import { usePreferences } from '@/components/Preferences';
import { maskEmail, maskPhone } from '@/lib/crm/api';
import { GUESTS_T } from '@/lib/i18n/guests';

const VIP = ['', '★ VIP', '★★ VIP', '★★★ VIP'];

export type ListGuest = Pick<Guest, 'id' | 'full_name' | 'email' | 'phone' | 'vip_level' | 'last_activity_at' | 'anonymized_at' | 'marketing_consent'>;

export function GuestList({ role, propertyCode, q, vipOnly, guests, demo = false }: { role: MemberRole; propertyCode: string; q: string; vipOnly: boolean; guests: ListGuest[]; demo?: boolean }) {
  const { lang } = usePreferences();
  const t = GUESTS_T[lang];
  return (
    <div className="mx-auto max-w-5xl px-3 pb-16 pt-5 sm:px-6">
      <GuestsHeader role={role} propertyCode={propertyCode} />
      {demo && <p className="tone tone-amber mb-3 rounded-xl px-4 py-2.5 text-[13px]">{t.listDemo}</p>}
      <form className="mb-4 flex flex-wrap gap-2" action="/guests">
        <input name="q" defaultValue={q} placeholder={t.search} className="field min-h-[44px] flex-1" />
        <label className="flex items-center gap-2 text-[13px] text-mist"><input type="checkbox" name="vip" value="1" defaultChecked={vipOnly} className="h-5 w-5" /> {t.vipOnly}</label>
        <button className="btn-gold min-h-[44px]" type="submit">{t.find}</button>
      </form>
      <p className="mb-2 text-[12px] text-mist">{t.masked}</p>
      <ul className="card divide-y divide-silver/[0.08]">
        {guests.length === 0 && <li className="p-4 text-[14px] text-mist">{t.none}</li>}
        {guests.map((g) => (
          <li key={g.id}>
            <Link href={`/guests/${g.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 transition hover:bg-silver/[0.05]">
              <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink">{g.full_name}</span>
              {g.vip_level > 0 && <span className="tone tone-amber rounded-full px-2 text-[11.5px] font-semibold">{VIP[g.vip_level]}</span>}
              {g.anonymized_at && <span className="tone tone-slate rounded-full px-2 text-[11.5px]">{t.anonymizedTag}</span>}
              <span className="w-full text-[12.5px] text-mist sm:w-auto">{[maskEmail(g.email), maskPhone(g.phone)].filter(Boolean).join(' · ')}</span>
              <span className="text-[11.5px] text-mist">{t.lastActivity} {new Date(g.last_activity_at).toLocaleDateString(t.locale)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
