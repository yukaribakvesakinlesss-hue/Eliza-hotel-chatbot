'use client';
import type { MemberRole } from '@/types/database';
import { AppNav } from '@/components/AppNav';
import { PreferenceToggles, usePreferences } from '@/components/Preferences';
import { GUESTS_T } from '@/lib/i18n/guests';

export function GuestsHeader({ role, propertyCode, kind = 'list', title: custom }: { role: MemberRole; propertyCode: string; kind?: 'list' | 'profile'; title?: string }) {
  const { lang } = usePreferences();
  const title = custom ?? (kind === 'profile' ? GUESTS_T[lang].profileTitle : GUESTS_T[lang].title);
  return (
    <>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">AXON PMS · {propertyCode}</p>
          <h1 className="mt-1 font-display text-[1.6rem] font-semibold tracking-tight text-ink sm:text-[2rem]">{title}</h1>
        </div>
        <PreferenceToggles />
      </header>
      <AppNav role={role} />
    </>
  );
}
