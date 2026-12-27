'use client';
/** Shared building blocks of the accounting screen (same look as Reports: card, rows, table, tone messages). */
import { useState, type ReactNode } from 'react';
import { formatMoney } from '@/lib/finance/metrics';
import { newIdempotencyKey } from '@/lib/reservations/client';
import type { Lang } from '@/lib/i18n/labels';

export type Ctx = {
  lang: Lang;
  propertyId: string;
  currency: string;
  today: string;
  demo: boolean;
  /** owner / manager */
  admin: boolean;
};

export const L = (lang: Lang, tr: string, en: string) => (lang === 'tr' ? tr : en);
export const money = (n: number | null | undefined, currency: string, lang: Lang) => formatMoney(Math.round(Number(n ?? 0) * 100), currency, lang);
export const parseAmount = (v: FormDataEntryValue | null) => {
  let t = String(v ?? '').trim().replace(/\s/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = Number(t);
  return t !== '' && Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
};

export type ApiResult<T = unknown> = { ok: true; data: T } | { ok: false; message: string };

/** POST /api/accounting. Success only means the database accepted the change and answered. */
export async function accountingCall<T = unknown>(body: Record<string, unknown>): Promise<ApiResult<T>> {
  try {
    const res = await fetch('/api/accounting', { method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store', body: JSON.stringify(body) });
    const data = (await res.json().catch(() => null)) as { result?: T; error?: { message?: string } } & Record<string, unknown> | null;
    if (!res.ok || !data) return { ok: false, message: data?.error?.message ?? `Sunucu hatası (${res.status}).` };
    return { ok: true, data: (data.result ?? data) as T };
  } catch {
    return { ok: false, message: 'Sunucuya ulaşılamadı.' };
  }
}

/** Busy / notice / error state plus a stable idempotency key per form submission. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [key, setKey] = useState(() => newIdempotencyKey());
  const run = async <T,>(body: Record<string, unknown>, success: string, after?: (d: T) => void | Promise<void>) => {
    if (busy) return false;
    setBusy(true);
    setError(null);
    setNotice(null);
    const r = await accountingCall<T>(body);
    setBusy(false);
    if (!r.ok) {
      setError(r.message);
      return false;
    }
    setNotice(success);
    setKey(newIdempotencyKey());
    await after?.(r.data);
    return true;
  };
  return { busy, notice, error, key, run, setError, setNotice };
}

export function Messages({ notice, error }: { notice: string | null; error: string | null }) {
  return (
    <>
      {notice && <p role="status" className="tone tone-green mt-2 rounded-xl px-3 py-2 text-[12.5px]">✓ {notice}</p>}
      {error && <p role="alert" className="tone tone-rose mt-2 rounded-xl px-3 py-2 text-[12.5px] font-medium">{error}</p>}
    </>
  );
}

export function Card({ title, children, className = '', action }: { title: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={`card p-4 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-display text-[15px] font-semibold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className={`card p-4 ${tone ?? ''}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-mist">{label}</p>
      <p className="mt-1 font-display text-[1.45rem] font-semibold leading-tight text-ink">{value}</p>
      {sub && <p className="mt-1 text-[11.5px] text-mist">{sub}</p>}
    </div>
  );
}

export function Rows({ rows }: { rows: [string, string, ('strong' | 'gold')?][] }) {
  return (
    <dl className="divide-y divide-silver/10 text-[13.5px]">
      {rows.map(([k, v, s], i) => (
        <div key={`${k}${i}`} className="flex justify-between gap-4 py-1.5">
          <dt className={s ? 'font-semibold text-ink' : 'text-mist'}>{k}</dt>
          <dd className={`tabular-nums ${s === 'gold' ? 'font-semibold text-gold' : s ? 'font-semibold text-ink' : 'text-ink'}`}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Table; columns listed in `right` are right-aligned (amounts). */
export function Table({ head, rows, right = [], empty, compact }: { head: string[]; rows: ReactNode[][]; right?: number[]; empty: string; compact?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className={`w-full ${compact ? '' : 'min-w-[560px]'} text-left text-[13px]`}>
        <thead>
          <tr className="border-b border-silver/10 text-[11px] uppercase tracking-wider text-mist">
            {head.map((h, i) => <th key={`${h}${i}`} className={`py-2 pr-3 font-semibold ${right.includes(i) ? 'text-right' : ''}`}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={head.length} className="py-3 text-mist">{empty}</td></tr>}
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-silver/[0.06]">
              {r.map((c, j) => <td key={j} className={`py-1.5 pr-3 text-ink ${right.includes(j) ? 'text-right tabular-nums' : ''}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return <label className={`text-[11px] text-mist ${wide ? 'sm:col-span-2' : ''}`}>{label}{children}</label>;
}
export const inputCls = 'field mt-0.5 py-1.5 text-[13px]';

export function ReadOnlyNote({ ctx }: { ctx: Ctx }) {
  if (ctx.demo) return <p className="tone tone-amber rounded-xl px-3 py-2 text-[12.5px]">{L(ctx.lang, 'Demo modu: örnek veriler gösteriliyor, kayıt yapılamaz.', 'Demo mode: sample data, changes are disabled.')}</p>;
  if (!ctx.admin) return <p className="tone tone-slate rounded-xl px-3 py-2 text-[12.5px]">{L(ctx.lang, 'Bu bölümde değişiklik yalnızca otel sahibi veya müdür tarafından yapılabilir.', 'Only owners and managers can change this section.')}</p>;
  return null;
}
