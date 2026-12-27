'use client';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { CashMovement, CashRegisterBalance, ExchangeRate } from '@/types/accounting';
import { getBrowserClient } from '@/lib/supabase/client';
import { demoAccounting } from '@/lib/demo/accounting';
import { formatDate } from '@/lib/reservations/dates';
import { Card, Field, inputCls, L, Messages, money, parseAmount, ReadOnlyNote, Table, useAction, type Ctx } from './ui';

const KIND_LABEL: Record<string, [string, string]> = {
  FOLIO_PAYMENT: ['Folyo tahsilatı', 'Folio payment'], FOLIO_REFUND: ['Folyo iadesi', 'Folio refund'], COLLECTION: ['Cari tahsilat', 'Account collection'],
  PAYMENT_OUT: ['Cari ödeme', 'Account payment'], EXPENSE: ['Gider', 'Expense'], SALARY: ['Maaş', 'Salary'], ADVANCE: ['Avans', 'Advance'],
  TRANSFER: ['Virman', 'Transfer'], OPENING: ['Açılış', 'Opening'], ADJUSTMENT: ['Düzeltme', 'Adjustment'], OTHER_IN: ['Diğer giriş', 'Other in'],
  OTHER_OUT: ['Diğer çıkış', 'Other out'], REVERSAL: ['Ters kayıt', 'Reversal']
};
const REG_KIND: Record<string, [string, string]> = { CASH: ['Nakit kasa', 'Cash'], BANK: ['Banka', 'Bank'], POS: ['POS', 'POS'], ONLINE: ['Online', 'Online'] };
const t2 = (m: Record<string, [string, string]>, k: string, lang: 'tr' | 'en') => m[k]?.[lang === 'tr' ? 0 : 1] ?? k;

export function CashTab({ ctx }: { ctx: Ctx }) {
  const { lang } = ctx;
  const [regs, setRegs] = useState<CashRegisterBalance[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [moves, setMoves] = useState<CashMovement[]>([]);
  const [rates, setRates] = useState<ExchangeRate[]>([]);
  const a = useAction();
  const canWrite = !ctx.demo;

  const load = useCallback(async () => {
    if (ctx.demo) { setRegs(demoAccounting(ctx.today).registers); return; }
    const supabase = getBrowserClient();
    if (!supabase) return;
    const [{ data: r }, { data: fx }] = await Promise.all([
      supabase.from('cash_register_balances').select('*').eq('property_id', ctx.propertyId).order('name'),
      supabase.from('exchange_rates').select('*').eq('property_id', ctx.propertyId).order('rate_date', { ascending: false }).limit(12)
    ]);
    setRegs(r ?? []);
    setRates(fx ?? []);
  }, [ctx.demo, ctx.propertyId, ctx.today]);
  const loadMoves = useCallback(async () => {
    if (ctx.demo || !selected) { setMoves([]); return; }
    const supabase = getBrowserClient();
    if (!supabase) return;
    const { data } = await supabase.from('cash_movements').select('*').eq('register_id', selected).order('id', { ascending: false }).limit(200);
    setMoves(data ?? []);
  }, [ctx.demo, selected]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void loadMoves(); }, [loadMoves]);
  const refresh = async () => { await load(); await loadMoves(); };

  const reg = regs.find((r) => r.register_id === selected);
  const reversed = new Set(moves.filter((m) => m.reverses_id !== null).map((m) => m.reverses_id));

  const postMove = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const kind = String(f.get('kind'));
    const amount = parseAmount(f.get('amount'));
    if (!selected || !(amount > 0)) { a.setError(L(lang, 'Kasa ve tutar seçin.', 'Pick a register and an amount.')); return; }
    // OTHER_OUT is entered positive (the database books it as money out); only opening / adjustment carry a sign
    const signed = (kind === 'ADJUSTMENT' || kind === 'OPENING') && f.get('sign') === '-' ? -amount : amount;
    const ok = await a.run({
      action: 'cash_post', registerId: selected, kind, amount: signed, description: String(f.get('description') ?? '').trim() || t2(KIND_LABEL, kind, lang),
      date: String(f.get('date') || ctx.today), targetRegisterId: kind === 'TRANSFER' ? String(f.get('target') || '') || null : null, idempotencyKey: a.key
    }, L(lang, 'Kasa hareketi kaydedildi.', 'Movement saved.'), refresh);
    if (ok) form.reset();
  };
  const reverse = (id: number) => a.run({ action: 'cash_reverse', movementId: id }, L(lang, 'Ters kayıt yapıldı.', 'Reversed.'), refresh);

  const saveRates = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r: Record<string, number> = {};
    for (const c of ['EUR', 'USD', 'GBP', 'TRY']) {
      if (c === ctx.currency) continue;
      const v = parseAmount(f.get(c));
      if (v > 0) r[c] = v;
    }
    if (Object.keys(r).length === 0) { a.setError(L(lang, 'En az bir kur yazın.', 'Enter at least one rate.')); return; }
    await a.run({ action: 'fx_set', propertyId: ctx.propertyId, date: String(f.get('date') || ctx.today), rates: r }, L(lang, 'Kurlar kaydedildi.', 'Rates saved.'), load);
  };

  const addRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const ok = await a.run({ action: 'register_upsert', propertyId: ctx.propertyId, name: String(f.get('name') ?? '').trim(), kind: String(f.get('kind')),
      currency: String(f.get('currency') || ctx.currency), iban: String(f.get('iban') ?? '').trim() || null }, L(lang, 'Kasa eklendi.', 'Register added.'), load);
    if (ok) form.reset();
  };

  return (
    <div className="space-y-4">
      <ReadOnlyNote ctx={{ ...ctx, admin: true }} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {regs.filter((r) => r.is_active).map((r) => (
          <button key={r.register_id} type="button" onClick={() => setSelected(r.register_id)}
            className={`card p-4 text-left transition ${selected === r.register_id ? 'border-gold/60' : 'hover:border-silver/30'}`}>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-mist">{r.name} · {t2(REG_KIND, r.kind, lang)}</p>
            <p className="mt-1 font-display text-[1.35rem] font-semibold text-ink">{money(r.balance, r.currency, lang)}</p>
            {r.currency !== ctx.currency && <p className="text-[11.5px] text-mist">≈ {money(r.base_balance, ctx.currency, lang)}</p>}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title={reg ? `${reg.name} · ${L(lang, 'hareketler', 'movements')}` : L(lang, 'Hareketleri görmek için bir kasa seçin', 'Pick a register to see movements')} className="lg:col-span-2">
          <Table
            empty={L(lang, 'Hareket yok.', 'No movements.')}
            head={[L(lang, 'Tarih', 'Date'), L(lang, 'Tür', 'Type'), L(lang, 'Açıklama', 'Description'), L(lang, 'Tutar', 'Amount'), '']}
            right={[3]}
            rows={moves.map((m) => [
              formatDate(m.movement_date, lang),
              t2(KIND_LABEL, m.kind, lang),
              <span key="d" className={reversed.has(m.id) ? 'line-through opacity-60' : ''}>{m.description}</span>,
              <span key="a" className={m.amount < 0 ? 'text-rose-400' : 'text-emerald-400'}>{money(m.amount, reg?.currency ?? ctx.currency, lang)}</span>,
              canWrite && m.reverses_id === null && !reversed.has(m.id) && m.folio_txn_id === null && m.ledger_entry_id === null
                ? <button key="r" type="button" className="text-[11px] text-rose-400 hover:underline" disabled={a.busy} onClick={() => void reverse(m.id)}>{L(lang, 'Ters kayıt', 'Reverse')}</button>
                : ''
            ])}
          />
          <p className="mt-2 text-[11px] text-mist">{L(lang, 'Folyo ve cari kaynaklı hareketler kendi ekranlarından ters kaydedilir (folyo satırı / cari ekstresi).', 'Folio and account movements are reversed from their own screens.')}</p>
        </Card>

        <div className="space-y-4">
          {canWrite && (
            <Card title={L(lang, 'Kasa hareketi', 'Cash movement')}>
              <form onSubmit={postMove} className="grid gap-2">
                <Field label={L(lang, 'Tür', 'Type')}>
                  <select name="kind" className={inputCls} defaultValue="OTHER_IN">
                    <option value="OTHER_IN">{t2(KIND_LABEL, 'OTHER_IN', lang)}</option>
                    <option value="TRANSFER">{L(lang, 'Virman (kasadan kasaya)', 'Transfer (between registers)')}</option>
                    {ctx.admin && <option value="OTHER_OUT">{t2(KIND_LABEL, 'OTHER_OUT', lang)}</option>}
                    {ctx.admin && <option value="OPENING">{L(lang, 'Açılış bakiyesi', 'Opening balance')}</option>}
                    {ctx.admin && <option value="ADJUSTMENT">{L(lang, 'Sayım farkı / düzeltme', 'Count difference')}</option>}
                  </select>
                </Field>
                <Field label={L(lang, 'Hedef kasa (virman)', 'Target register (transfer)')}>
                  <select name="target" className={inputCls} defaultValue="">
                    <option value="">—</option>
                    {regs.filter((r) => r.register_id !== selected && r.is_active).map((r) => <option key={r.register_id} value={r.register_id}>{r.name}</option>)}
                  </select>
                </Field>
                <div className="grid grid-cols-[1fr_70px] gap-2">
                  <Field label={L(lang, 'Tutar', 'Amount')}><input name="amount" inputMode="decimal" required className={inputCls} placeholder="0,00" /></Field>
                  <Field label="±"><select name="sign" className={inputCls}><option value="+">+</option><option value="-">−</option></select></Field>
                </div>
                <Field label={L(lang, 'Tarih', 'Date')}><input name="date" type="date" defaultValue={ctx.today} max={ctx.today} className={inputCls} /></Field>
                <Field label={L(lang, 'Açıklama', 'Description')}><input name="description" maxLength={200} className={inputCls} /></Field>
                <button type="submit" className="btn-gold" disabled={a.busy || !selected}>{selected ? L(lang, 'Kaydet', 'Save') : L(lang, 'Önce kasa seçin', 'Pick a register first')}</button>
              </form>
            </Card>
          )}
          <Card title={L(lang, 'Günlük döviz kuru', 'Daily exchange rates')}>
            <p className="mb-2 text-[11.5px] text-mist">{L(lang, `1 birim döviz = kaç ${ctx.currency}. Döviz ile alınan ödemeler bu kurla çevrilir.`, `1 unit = how many ${ctx.currency}. Foreign currency payments use this rate.`)}</p>
            {canWrite && (
              <form onSubmit={saveRates} className="grid grid-cols-2 gap-2">
                <Field label={L(lang, 'Tarih', 'Date')} wide><input name="date" type="date" defaultValue={ctx.today} className={inputCls} /></Field>
                {['EUR', 'USD', 'GBP', 'TRY'].filter((c) => c !== ctx.currency).map((c) => (
                  <Field key={c} label={c}><input name={c} inputMode="decimal" className={inputCls} placeholder="0,0000" /></Field>
                ))}
                <button type="submit" className="btn-line col-span-2" disabled={a.busy}>{L(lang, 'Kurları kaydet', 'Save rates')}</button>
              </form>
            )}
            <ul className="mt-2 space-y-0.5 text-[12px] text-mist">
              {rates.map((r) => <li key={r.id}>{formatDate(r.rate_date, lang)} · 1 {r.currency} = {Number(r.rate).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-GB', { maximumFractionDigits: 6 })} {ctx.currency}</li>)}
            </ul>
          </Card>
          {canWrite && ctx.admin && (
            <Card title={L(lang, 'Yeni kasa / banka hesabı', 'New register / bank account')}>
              <form onSubmit={addRegister} className="grid gap-2">
                <Field label={L(lang, 'Ad', 'Name')}><input name="name" required maxLength={60} className={inputCls} placeholder={L(lang, 'Ör. Ziraat TL hesabı', 'e.g. Main bank account')} /></Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label={L(lang, 'Tür', 'Type')}><select name="kind" className={inputCls}>{Object.keys(REG_KIND).map((k) => <option key={k} value={k}>{t2(REG_KIND, k, lang)}</option>)}</select></Field>
                  <Field label={L(lang, 'Para birimi', 'Currency')}><select name="currency" className={inputCls} defaultValue={ctx.currency}>{['TRY', 'EUR', 'USD', 'GBP'].map((c) => <option key={c}>{c}</option>)}</select></Field>
                </div>
                <Field label="IBAN"><input name="iban" maxLength={34} className={inputCls} /></Field>
                <button type="submit" className="btn-line" disabled={a.busy}>{L(lang, 'Ekle', 'Add')}</button>
              </form>
            </Card>
          )}
        </div>
      </div>
      <Messages notice={a.notice} error={a.error} />
    </div>
  );
}
