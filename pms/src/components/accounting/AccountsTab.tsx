'use client';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type { AccountKind, CashRegister, LedgerAccount, LedgerAccountBalance, LedgerEntry } from '@/types/accounting';
import type { DistributionChannel } from '@/types/database';
import { getBrowserClient } from '@/lib/supabase/client';
import { demoAccounting } from '@/lib/demo/accounting';
import { formatDate } from '@/lib/reservations/dates';
import { Card, Field, inputCls, L, Messages, money, parseAmount, ReadOnlyNote, Table, useAction, type Ctx } from './ui';

export const ACC_KIND: Record<AccountKind, [string, string]> = {
  AGENCY: ['Acenta', 'Agency'], CHANNEL: ['Kanal', 'Channel'], COMPANY: ['Şirket', 'Company'], SUPPLIER: ['Tedarikçi', 'Supplier'],
  STAFF: ['Personel', 'Staff'], OTHER: ['Diğer', 'Other']
};
const ENTRY_KIND: Record<string, [string, string]> = {
  FOLIO_TRANSFER: ['Folyodan aktarım', 'From folio'], COLLECTION: ['Tahsilat', 'Collection'], PAYMENT_OUT: ['Ödeme', 'Payment'],
  SALES_INVOICE: ['Satış faturası', 'Sales invoice'], PURCHASE_INVOICE: ['Alış faturası', 'Purchase invoice'], PAYROLL: ['Maaş tahakkuku', 'Payroll'],
  OPENING: ['Açılış', 'Opening'], ADJUSTMENT: ['Düzeltme', 'Adjustment'], REVERSAL: ['Ters kayıt', 'Reversal']
};
const k2 = (m: Record<string, [string, string]>, k: string, lang: 'tr' | 'en') => m[k]?.[lang === 'tr' ? 0 : 1] ?? k;

type ResRow = { id: string; code: string; check_in: string; check_out: string; status: string; guest_name: string | null };

export function AccountsTab({ ctx }: { ctx: Ctx }) {
  const { lang } = ctx;
  const [filter, setFilter] = useState<AccountKind | 'ALL'>('ALL');
  const [balances, setBalances] = useState<LedgerAccountBalance[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [card, setCard] = useState<LedgerAccount | null>(null);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [registers, setRegisters] = useState<Pick<CashRegister, 'id' | 'name' | 'currency'>[]>([]);
  const [channels, setChannels] = useState<Pick<DistributionChannel, 'code' | 'name'>[]>([]);
  const [stays, setStays] = useState<ResRow[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [showNew, setShowNew] = useState(false);
  const a = useAction();
  const canWrite = !ctx.demo;

  const load = useCallback(async () => {
    if (ctx.demo) { setBalances(demoAccounting(ctx.today).accounts); return; }
    const supabase = getBrowserClient();
    if (!supabase) return;
    const [{ data: b }, { data: r }, { data: ch }] = await Promise.all([
      supabase.from('ledger_account_balances').select('*').eq('property_id', ctx.propertyId).order('name'),
      supabase.from('cash_registers').select('id, name, currency').eq('property_id', ctx.propertyId).eq('is_active', true).order('sort_order'),
      supabase.from('distribution_channels').select('code, name').eq('is_active', true).order('name')
    ]);
    setBalances(b ?? []);
    setRegisters(r ?? []);
    setChannels(ch ?? []);
  }, [ctx.demo, ctx.propertyId, ctx.today]);

  const loadAccount = useCallback(async () => {
    setPicked(new Set());
    if (ctx.demo || !selected) { setCard(null); setEntries([]); setStays([]); return; }
    const supabase = getBrowserClient();
    if (!supabase) return;
    const [{ data: c }, { data: e }, { data: res }] = await Promise.all([
      supabase.from('ledger_accounts').select('*').eq('id', selected).maybeSingle(),
      supabase.from('ledger_entries').select('*').eq('account_id', selected).order('entry_date').order('id').limit(1000),
      supabase.from('reservations').select('id, code, check_in, check_out, status').eq('billing_account_id', selected).in('status', ['CHECKED_IN', 'CHECKED_OUT']).order('check_in', { ascending: false }).limit(100)
    ]);
    setCard(c ?? null);
    setEntries(e ?? []);
    const ids = (res ?? []).map((r) => r.id);
    const names = new Map<string, string>();
    if (ids.length) {
      const { data: g } = await supabase.from('reservation_guests').select('reservation_id, full_name').in('reservation_id', ids).eq('is_primary', true);
      for (const x of g ?? []) names.set(x.reservation_id, x.full_name);
    }
    setStays((res ?? []).map((r) => ({ ...r, guest_name: names.get(r.id) ?? null })));
  }, [ctx.demo, selected]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void loadAccount(); }, [loadAccount]);
  const refresh = async () => { await load(); await loadAccount(); };

  const shown = balances.filter((b) => filter === 'ALL' ? b.kind !== 'STAFF' : b.kind === filter);
  const bal = balances.find((b) => b.account_id === selected);
  const reversed = new Set(entries.filter((e) => e.reverses_id !== null).map((e) => e.reverses_id));
  const statement = useMemo(() => {
    let run = 0;
    return entries.map((e) => { run = Math.round((run + Number(e.amount)) * 100) / 100; return { e, run }; }).reverse();
  }, [entries]);

  const createAccount = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    const f = new FormData(form);
    const data: Record<string, unknown> = {};
    for (const k of ['kind', 'name', 'tax_office', 'tax_number', 'address', 'city', 'country', 'email', 'phone', 'contact_name', 'channel_code', 'credit_limit', 'payment_term_days', 'notes']) {
      const v = String(f.get(k) ?? '').trim();
      if (v) data[k] = k === 'credit_limit' ? String(parseAmount(v)) : v;
    }
    const ok = await a.run<LedgerAccount>({ action: 'account_upsert', propertyId: ctx.propertyId, data }, L(lang, 'Cari kart açıldı.', 'Account created.'),
      async (acc) => { setShowNew(false); await load(); setSelected(acc.id); });
    if (ok) form.reset();
  };
  const cashForm = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    const f = new FormData(form);
    const amount = parseAmount(f.get('amount'));
    if (!(amount > 0) || !f.get('register')) { a.setError(L(lang, 'Tutar ve kasa seçin.', 'Enter an amount and a register.')); return; }
    const ok = await a.run({ action: 'account_cash', accountId: selected, direction: String(f.get('direction')), amount, registerId: String(f.get('register')),
      date: String(f.get('date') || ctx.today), description: String(f.get('description') ?? '').trim() || null, currency: String(f.get('currency') || '') || null, idempotencyKey: a.key },
      L(lang, 'Cari hareketi ve kasa kaydı oluştu.', 'Account and cash movement saved.'), refresh);
    if (ok) form.reset();
  };
  const adjustForm = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    const f = new FormData(form);
    const amount = parseAmount(f.get('amount'));
    if (!amount) { a.setError(L(lang, 'Tutar yazın (+ alacak, − borç).', 'Enter an amount.')); return; }
    const ok = await a.run({ action: 'account_adjust', accountId: selected, amount, kind: String(f.get('kind')), date: String(f.get('date') || ctx.today),
      description: String(f.get('description') ?? '').trim() || null }, L(lang, 'Kayıt eklendi.', 'Entry added.'), refresh);
    if (ok) form.reset();
  };
  const batchInvoice = () => a.run<{ id: string }>({ action: 'invoice_batch', accountId: selected, reservationIds: [...picked], transferBalances: true },
    L(lang, 'Toplu fatura taslağı oluştu; Faturalar sekmesinden kesebilirsiniz.', 'Batch invoice draft created.'),
    (inv) => { window.location.href = `/accounting?tab=invoices&invoice=${inv.id}`; });

  return (
    <div className="space-y-4">
      <ReadOnlyNote ctx={{ ...ctx, admin: true }} />
      <div className="flex flex-wrap items-center gap-2">
        {(['ALL', 'AGENCY', 'CHANNEL', 'COMPANY', 'SUPPLIER', 'OTHER'] as const).map((k) => (
          <button key={k} type="button" onClick={() => setFilter(k)} className={`btn-line px-3 py-1.5 ${filter === k ? 'border-gold/60 text-gold' : ''}`}>
            {k === 'ALL' ? L(lang, 'Tümü', 'All') : k2(ACC_KIND, k, lang)}
          </button>
        ))}
        {canWrite && <button type="button" className="btn-gold ml-auto px-4 py-1.5" onClick={() => setShowNew((v) => !v)}>{showNew ? L(lang, 'Vazgeç', 'Cancel') : L(lang, '+ Yeni cari', '+ New account')}</button>}
      </div>

      {showNew && canWrite && (
        <Card title={L(lang, 'Yeni cari kart', 'New account')}>
          <form onSubmit={createAccount} className="grid gap-2 sm:grid-cols-4">
            <Field label={L(lang, 'Tür', 'Type')}>
              <select name="kind" className={inputCls} defaultValue="AGENCY">
                {(['AGENCY', 'COMPANY', 'CHANNEL', 'SUPPLIER', 'OTHER'] as AccountKind[]).map((k) => <option key={k} value={k}>{k2(ACC_KIND, k, lang)}</option>)}
              </select>
            </Field>
            <Field label={L(lang, 'Ad / unvan', 'Name')} wide><input name="name" required minLength={2} maxLength={200} className={inputCls} /></Field>
            <Field label={L(lang, 'Kanal (yalnız kanal carisi)', 'Channel (channel accounts)')}>
              <select name="channel_code" className={inputCls} defaultValue=""><option value="">—</option>{channels.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select>
            </Field>
            <Field label={L(lang, 'Vergi dairesi', 'Tax office')}><input name="tax_office" maxLength={80} className={inputCls} /></Field>
            <Field label={L(lang, 'Vergi no / TCKN', 'Tax number')}><input name="tax_number" inputMode="numeric" pattern="[0-9]{10,11}" className={inputCls} /></Field>
            <Field label={L(lang, 'Yetkili', 'Contact')}><input name="contact_name" maxLength={120} className={inputCls} /></Field>
            <Field label={L(lang, 'Telefon', 'Phone')}><input name="phone" maxLength={30} className={inputCls} /></Field>
            <Field label="E-posta"><input name="email" type="email" maxLength={200} className={inputCls} /></Field>
            <Field label={L(lang, 'Şehir', 'City')}><input name="city" maxLength={80} className={inputCls} /></Field>
            <Field label={L(lang, 'Ülke (TR, DE…)', 'Country (ISO)')}><input name="country" maxLength={2} className={inputCls} /></Field>
            <Field label={L(lang, 'Kredi limiti', 'Credit limit')}><input name="credit_limit" inputMode="decimal" className={inputCls} /></Field>
            <Field label={L(lang, 'Vade (gün)', 'Payment term (days)')}><input name="payment_term_days" type="number" min={0} max={365} className={inputCls} /></Field>
            <Field label={L(lang, 'Adres', 'Address')} wide><input name="address" maxLength={400} className={inputCls} /></Field>
            <Field label={L(lang, 'Not', 'Note')} wide><input name="notes" maxLength={500} className={inputCls} /></Field>
            <div className="flex items-end justify-end sm:col-span-4"><button type="submit" className="btn-gold" disabled={a.busy}>{L(lang, 'Kaydet', 'Save')}</button></div>
          </form>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-5">
        <Card title={L(lang, 'Cari hesaplar', 'Accounts')} className="lg:col-span-2">
          <Table
            compact
            empty={L(lang, 'Cari kart yok. Kanal carileri ilk OTA ödemesinde otomatik açılır.', 'No accounts yet. Channel accounts open automatically.')}
            head={[L(lang, 'Kod', 'Code'), L(lang, 'Ad', 'Name'), L(lang, 'Bakiye', 'Balance')]}
            right={[2]}
            rows={shown.map((b) => [
              <span key="c" className="text-mist">{b.code}</span>,
              <button key="n" type="button" onClick={() => setSelected(b.account_id)} className={`text-left hover:underline ${selected === b.account_id ? 'text-gold' : ''}`}>{b.name}<span className="ml-1 text-[10.5px] text-mist">· {k2(ACC_KIND, b.kind, lang)}</span></button>,
              <span key="b" className={b.balance > 0 ? 'text-amber-300' : b.balance < 0 ? 'text-sky-300' : ''}>{money(b.balance, ctx.currency, lang)}</span>
            ])}
          />
          <p className="mt-2 text-[11px] text-mist">{L(lang, 'Pozitif bakiye: cari otele borçlu (alacağımız). Negatif: otel cariye borçlu.', 'Positive: the account owes the hotel. Negative: the hotel owes the account.')}</p>
        </Card>

        <div className="space-y-4 lg:col-span-3">
          {!selected && <p className="tone tone-slate rounded-xl px-3 py-2 text-[12.5px]">{L(lang, 'Ekstre ve işlemler için soldan bir cari seçin.', 'Pick an account to see its statement.')}</p>}
          {selected && (
            <Card title={`${card?.name ?? bal?.name ?? ''} · ${L(lang, 'ekstre', 'statement')}`} action={<span className="font-display text-[15px] font-semibold text-gold">{money(bal?.balance ?? 0, ctx.currency, lang)}</span>}>
              {card && (
                <p className="mb-2 text-[12px] text-mist">
                  {card.code} · {k2(ACC_KIND, card.kind, lang)}{card.tax_number ? ` · VKN ${card.tax_number}` : ''}{card.credit_limit ? ` · ${L(lang, 'limit', 'limit')} ${money(card.credit_limit, ctx.currency, lang)}` : ''}{card.payment_term_days ? ` · ${card.payment_term_days} ${L(lang, 'gün vade', 'days term')}` : ''}
                </p>
              )}
              <Table
                empty={L(lang, 'Hareket yok.', 'No entries.')}
                head={[L(lang, 'Tarih', 'Date'), L(lang, 'İşlem', 'Type'), L(lang, 'Açıklama', 'Description'), L(lang, 'Borç', 'Debit'), L(lang, 'Alacak', 'Credit'), L(lang, 'Bakiye', 'Balance'), '']}
                right={[3, 4, 5]}
                rows={statement.map(({ e, run }) => [
                  formatDate(e.entry_date, lang),
                  k2(ENTRY_KIND, e.kind, lang),
                  <span key="d" className={reversed.has(e.id) ? 'line-through opacity-60' : ''}>{e.description}{e.orig_currency ? ` (${e.orig_amount} ${e.orig_currency})` : ''}</span>,
                  e.amount > 0 ? money(e.amount, ctx.currency, lang) : '',
                  e.amount < 0 ? money(-e.amount, ctx.currency, lang) : '',
                  money(run, ctx.currency, lang),
                  canWrite && ctx.admin && e.reverses_id === null && !reversed.has(e.id) && e.folio_txn_id === null && !['SALES_INVOICE', 'PURCHASE_INVOICE'].includes(e.kind)
                    ? <button key="r" type="button" className="text-[11px] text-rose-400 hover:underline" disabled={a.busy}
                        onClick={() => void a.run({ action: 'ledger_reverse', entryId: e.id }, L(lang, 'Ters kayıt yapıldı.', 'Reversed.'), refresh)}>{L(lang, 'Ters kayıt', 'Reverse')}</button>
                    : ''
                ])}
              />
            </Card>
          )}

          {selected && canWrite && (
            <div className="grid gap-4 md:grid-cols-2">
              <Card title={L(lang, 'Tahsilat / ödeme', 'Collect / pay')}>
                <form onSubmit={cashForm} className="grid gap-2">
                  <Field label={L(lang, 'İşlem', 'Direction')}>
                    <select name="direction" className={inputCls} defaultValue="IN">
                      <option value="IN">{L(lang, 'Tahsilat (cariden para geldi)', 'Collection (money in)')}</option>
                      {ctx.admin && <option value="OUT">{L(lang, 'Ödeme (cariye para gitti)', 'Payment (money out)')}</option>}
                    </select>
                  </Field>
                  <Field label={L(lang, 'Kasa / banka', 'Register')}>
                    <select name="register" required className={inputCls} defaultValue="">
                      <option value="">{L(lang, 'Seçin', 'Select')}</option>
                      {registers.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.currency}</option>)}
                    </select>
                  </Field>
                  <div className="grid grid-cols-[1fr_80px] gap-2">
                    <Field label={L(lang, 'Tutar', 'Amount')}><input name="amount" inputMode="decimal" required className={inputCls} /></Field>
                    <Field label={L(lang, 'Döviz', 'Cur.')}><select name="currency" className={inputCls} defaultValue=""><option value="">{ctx.currency}</option>{['TRY', 'EUR', 'USD', 'GBP'].filter((c) => c !== ctx.currency).map((c) => <option key={c}>{c}</option>)}</select></Field>
                  </div>
                  <Field label={L(lang, 'Tarih', 'Date')}><input name="date" type="date" defaultValue={ctx.today} max={ctx.today} className={inputCls} /></Field>
                  <Field label={L(lang, 'Açıklama', 'Description')}><input name="description" maxLength={200} className={inputCls} /></Field>
                  <button type="submit" className="btn-gold" disabled={a.busy}>{L(lang, 'Kaydet', 'Save')}</button>
                </form>
              </Card>
              {ctx.admin && (
                <Card title={L(lang, 'Açılış / düzeltme kaydı', 'Opening / adjustment')}>
                  <form onSubmit={adjustForm} className="grid gap-2">
                    <Field label={L(lang, 'Tür', 'Type')}>
                      <select name="kind" className={inputCls}><option value="OPENING">{L(lang, 'Açılış bakiyesi', 'Opening balance')}</option><option value="ADJUSTMENT">{L(lang, 'Düzeltme', 'Adjustment')}</option></select>
                    </Field>
                    <Field label={L(lang, 'Tutar (+ cari borçlu, − otel borçlu)', 'Amount (+ owes hotel, − hotel owes)')}><input name="amount" inputMode="decimal" required className={inputCls} placeholder="-1250,00" /></Field>
                    <Field label={L(lang, 'Tarih', 'Date')}><input name="date" type="date" defaultValue={ctx.today} max={ctx.today} className={inputCls} /></Field>
                    <Field label={L(lang, 'Açıklama', 'Description')}><input name="description" maxLength={200} className={inputCls} /></Field>
                    <button type="submit" className="btn-line" disabled={a.busy}>{L(lang, 'Kaydet', 'Save')}</button>
                  </form>
                </Card>
              )}
            </div>
          )}

          {selected && canWrite && card && ['AGENCY', 'CHANNEL', 'COMPANY'].includes(card.kind) && (
            <Card title={L(lang, 'Toplu fatura (bu cariye bağlı konaklamalar)', 'Batch invoice (stays billed to this account)')}>
              <Table
                empty={L(lang, 'Bu cariye bağlı konaklama yok. Rezervasyonda "Ödeme sorumlusu" bu cari seçilmelidir.', 'No stays billed to this account.')}
                head={['', L(lang, 'Rez.', 'Res.'), L(lang, 'Misafir', 'Guest'), L(lang, 'Tarih', 'Dates'), L(lang, 'Durum', 'Status')]}
                rows={stays.map((r) => [
                  <input key="c" type="checkbox" checked={picked.has(r.id)} onChange={(e) => setPicked((p) => { const n = new Set(p); if (e.target.checked) n.add(r.id); else n.delete(r.id); return n; })} />,
                  r.code, r.guest_name ?? '-', `${formatDate(r.check_in, lang)} – ${formatDate(r.check_out, lang)}`, r.status === 'CHECKED_OUT' ? L(lang, 'Çıkış yaptı', 'Checked out') : L(lang, 'Konaklıyor', 'In house')
                ])}
              />
              <div className="mt-2 flex justify-end">
                <button type="button" className="btn-gold" disabled={a.busy || picked.size === 0} onClick={() => void batchInvoice()}>
                  {L(lang, `${picked.size} konaklama için fatura taslağı`, `Draft invoice for ${picked.size} stay(s)`)}
                </button>
              </div>
              <p className="mt-2 text-[11px] text-mist">{L(lang, 'Faturalanmamış tüm satırlar tek faturada toplanır; folyo bakiyeleri cariye aktarılır.', 'All uninvoiced lines go on one invoice; folio balances move to the account.')}</p>
            </Card>
          )}
        </div>
      </div>
      <Messages notice={a.notice} error={a.error} />
    </div>
  );
}
