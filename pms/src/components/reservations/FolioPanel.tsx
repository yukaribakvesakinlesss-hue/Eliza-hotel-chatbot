'use client';
import { folioLineLabel } from '@/lib/finance/line-label';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { Folio, FolioTransaction, ReservationWithGuest } from '@/types/database';
import type { CashRegister, LedgerAccount, StockItem } from '@/types/accounting';
import { getBrowserClient } from '@/lib/supabase/client';
import { demoFinance } from '@/lib/demo/reservations';
import { EXTRA_PRESETS } from '@/lib/finance/accounts';
import { formatMoney, toCents } from '@/lib/finance/metrics';
import { newIdempotencyKey } from '@/lib/reservations/client';
import { formatDate } from '@/lib/reservations/dates';
import type { Lang } from '@/lib/i18n/labels';

type PostType = 'EXTRA' | 'ITEM' | 'DISCOUNT' | 'PAYMENT' | 'REFUND';
type RegisterOpt = Pick<CashRegister, 'id' | 'name' | 'kind' | 'currency'>;
type AccountOpt = Pick<LedgerAccount, 'id' | 'name' | 'kind' | 'code'>;
type ItemOpt = Pick<StockItem, 'id' | 'name' | 'sale_price' | 'sale_vat_rate'>;
const PAY_CURRENCIES = ['TRY', 'EUR', 'USD', 'GBP'];
const TYPE_LABEL: Record<Lang, Record<FolioTransaction['txn_type'], string>> = {
  tr: { ROOM_CHARGE: 'Konaklama', TAX: 'Vergi', DISCOUNT: 'İndirim', EXTRA: 'Ek hizmet', PAYMENT: 'Tahsilat', REFUND: 'İade' },
  en: { ROOM_CHARGE: 'Room', TAX: 'Tax', DISCOUNT: 'Discount', EXTRA: 'Extra', PAYMENT: 'Payment', REFUND: 'Refund' }
};
const METHODS: Record<Lang, Record<string, string>> = {
  tr: { CASH: 'Nakit', CARD: 'Kredi kartı', TRANSFER: 'Havale / EFT', CITY_LEDGER: 'Cari hesap', MAIL_ORDER: 'Mail order', OTA: 'Kanal tahsil etti (OTA)', OTHER: 'Diğer' },
  en: { CASH: 'Cash', CARD: 'Credit card', TRANSFER: 'Bank transfer', CITY_LEDGER: 'City ledger', MAIL_ORDER: 'Mail order', OTA: 'Collected by channel (OTA)', OTHER: 'Other' }
};
const NEEDS_ACCOUNT = new Set(['CITY_LEDGER', 'OTA']);

async function folioCall(reservationId: string, body: Record<string, unknown>): Promise<{ ok: boolean; message: string; data?: Record<string, unknown> }> {
  try {
    const res = await fetch(`/api/reservations/${reservationId}/folio`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' });
    const data = (await res.json().catch(() => null)) as Record<string, unknown> & { error?: { message?: string } } | null;
    if (res.ok && data) return { ok: true, message: '', data };
    return { ok: false, message: data?.error?.message ?? 'İşlem tamamlanamadı.' };
  } catch {
    return { ok: false, message: 'Sunucuya ulaşılamadı; işlem doğrulanamadı. Tekrar gönderirseniz aynı işlem anahtarı kullanılır, çift kayıt oluşmaz.' };
  }
}

/** Guest folio: append-only ledger view + cashiering actions (all saved through the API). */
export function FolioPanel({ lang, demo, canEdit, reservation, today, currency }: {
  lang: Lang; demo: boolean; canEdit: boolean; reservation: ReservationWithGuest; today: string; currency: string;
}) {
  const [folio, setFolio] = useState<Pick<Folio, 'status' | 'currency'> | null>(null);
  const [lines, setLines] = useState<FolioTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [type, setType] = useState<PostType>('PAYMENT');
  const [preset, setPreset] = useState<string>(EXTRA_PRESETS[1].account);
  const [method, setMethod] = useState('CARD');
  const [registers, setRegisters] = useState<RegisterOpt[]>([]);
  const [accounts, setAccounts] = useState<AccountOpt[]>([]);
  const [items, setItems] = useState<ItemOpt[]>([]);
  const [registerId, setRegisterId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [payCurrency, setPayCurrency] = useState('');
  const [payAll, setPayAll] = useState(false);
  const [itemId, setItemId] = useState('');
  const [invoiceBusy, setInvoiceBusy] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState(false);
  const key = useRef(newIdempotencyKey());
  const money = (v: number | string) => formatMoney(toCents(v), folio?.currency ?? currency, lang);
  const tr = lang === 'tr';

  const load = useCallback(async () => {
    setLoading(true);
    if (demo) {
      setFolio({ status: 'OPEN', currency });
      setLines(demoFinance(today).transactions.filter((t) => t.reservation_id === reservation.id));
      setLoading(false);
      return;
    }
    const supabase = getBrowserClient();
    if (!supabase) return;
    const [{ data: f }, { data: tx, error: e }] = await Promise.all([
      supabase.from('folios').select('status, currency').eq('reservation_id', reservation.id).maybeSingle(),
      supabase.from('folio_transactions').select('*').eq('reservation_id', reservation.id).order('id')
    ]);
    setLoading(false);
    if (e) {
      setError(tr ? 'Folyo yüklenemedi.' : 'Could not load the folio.');
      return;
    }
    setFolio(f ?? null);
    setLines(tx ?? []);
    // payment dialog choices (registers, cari cards, stock items); a role without access simply gets empty lists
    const [{ data: regs }, { data: accs }, { data: its }] = await Promise.all([
      supabase.from('cash_registers').select('id, name, kind, currency').eq('property_id', reservation.property_id).eq('is_active', true).order('sort_order'),
      supabase.from('ledger_accounts').select('id, name, kind, code').eq('property_id', reservation.property_id).eq('is_active', true)
        .in('kind', ['AGENCY', 'CHANNEL', 'COMPANY', 'OTHER']).order('name'),
      supabase.from('stock_items').select('id, name, sale_price, sale_vat_rate').eq('property_id', reservation.property_id).eq('is_active', true)
        .not('sale_price', 'is', null).order('name')
    ]);
    setRegisters(regs ?? []);
    setAccounts(accs ?? []);
    setItems(its ?? []);
  }, [demo, reservation.id, reservation.property_id, today, currency, tr]);

  useEffect(() => {
    void load();
  }, [load]);

  const reversed = useMemo(() => new Set(lines.filter((l) => l.reverses_id !== null).map((l) => l.reverses_id)), [lines]);
  const totals = useMemo(() => {
    let charges = 0, credits = 0, balance = 0;
    for (const l of lines) {
      const c = toCents(l.amount);
      balance += c;
      if (l.txn_type === 'PAYMENT' || l.txn_type === 'REFUND') credits += -c;
      else charges += c;
    }
    return { charges, credits, balance };
  }, [lines]);

  const writable = canEdit && !demo && folio?.status === 'OPEN';
  const inHouse = reservation.status === 'CHECKED_IN' || reservation.status === 'CHECKED_OUT';
  const finished = reservation.status === 'CHECKED_OUT' || reservation.status === 'CANCELLED' || reservation.status === 'NO_SHOW';

  const act = async (body: Record<string, unknown>, success: (d?: Record<string, unknown>) => string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const r = await folioCall(reservation.id, body);
    setBusy(false);
    if (!r.ok) {
      setError(r.message);
      return false;
    }
    setNotice(success(r.data));
    await load();
    return true;
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const isPay = type === 'PAYMENT' || type === 'REFUND';
    if (type === 'ITEM') {
      const qty = Number(String(f.get('quantity') ?? '1'));
      if (!itemId || !Number.isInteger(qty) || qty < 1) {
        setError(tr ? 'Ürün ve adet seçin.' : 'Pick an item and a quantity.');
        return;
      }
      const okItem = await act({ action: 'sell_item', itemId, quantity: qty, idempotencyKey: key.current },
        () => (tr ? 'Ürün folyoya işlendi, stoktan düşüldü.' : 'Item posted and taken out of stock.'));
      if (okItem) { key.current = newIdempotencyKey(); form.reset(); }
      return;
    }
    const amount = Number(String(f.get('amount') ?? '').replace(',', '.'));
    if (!(isPay && payAll && type === 'PAYMENT') && (!Number.isFinite(amount) || amount <= 0)) {
      setError(tr ? 'Tutar 0\'dan büyük olmalı.' : 'Amount must be greater than 0.');
      return;
    }
    if (isPay && method === 'CITY_LEDGER' && !accountId) {
      setError(tr ? 'Cari hesaba aktarım için acenta / şirket seçin.' : 'Pick the agency / company for the city ledger.');
      return;
    }
    if (isPay) {
      const okPay = await act(
        {
          action: 'pay', type, method,
          amount: payAll && type === 'PAYMENT' ? 0 : Math.round(amount * 100) / 100,
          payAll: payAll && type === 'PAYMENT',
          currency: payCurrency || null,
          registerId: NEEDS_ACCOUNT.has(method) ? null : registerId || null,
          accountId: NEEDS_ACCOUNT.has(method) ? accountId || null : null,
          description: String(f.get('description') ?? '').trim() || null,
          idempotencyKey: key.current
        },
        () => (tr ? 'Ödeme folyoya işlendi.' : 'Payment posted.')
      );
      if (okPay) { key.current = newIdempotencyKey(); form.reset(); setPayAll(false); }
      return;
    }
    const p = EXTRA_PRESETS.find((x) => x.account === preset);
    const ok = await act(
      {
        action: 'post',
        type,
        amount: Math.round(amount * 100) / 100,
        description: String(f.get('description') ?? '').trim() || null,
        accountCode: type === 'EXTRA' ? preset : null,
        taxRate: type === 'EXTRA' ? p?.taxRate ?? 0 : null,
        paymentMethod: null,
        idempotencyKey: key.current
      },
      () => (tr ? 'Hareket folyoya işlendi.' : 'Posted to the folio.')
    );
    if (ok) {
      key.current = newIdempotencyKey(); // next entry is a new operation
      form.reset();
    }
  };

  const makeInvoice = async (e?: FormEvent<HTMLFormElement>) => {
    e?.preventDefault();
    if (invoiceBusy) return;
    // empty form = invoice to the guest; a company name and tax number make it a company invoice (e-Fatura if registered)
    const f = e ? new FormData(e.currentTarget) : null;
    const buyer: Record<string, unknown> = {};
    for (const k of ['name', 'tax_number', 'tax_office', 'address', 'email']) {
      const v = String(f?.get(k) ?? '').trim();
      if (v) buyer[k] = v;
    }
    if (f?.get('is_efatura') === 'on') buyer.is_efatura = true;
    setInvoiceBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/accounting', { method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ action: 'invoice_folio', reservationId: reservation.id, buyer }) });
      const data = (await res.json().catch(() => null)) as { result?: { id?: string }; error?: { message?: string } } | null;
      if (!res.ok || !data?.result?.id) { setError(data?.error?.message ?? (tr ? 'Fatura taslağı oluşturulamadı.' : 'Could not create the invoice draft.')); return; }
      window.location.href = `/accounting?tab=invoices&invoice=${data.result.id}`;
    } catch {
      setError(tr ? 'Sunucuya ulaşılamadı.' : 'Server unreachable.');
    } finally {
      setInvoiceBusy(false);
    }
  };

  if (loading) return <p className="text-[13px] text-mist">…</p>;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat label={tr ? 'Masraflar' : 'Charges'} value={formatMoney(totals.charges, folio?.currency ?? currency, lang)} />
        <Stat label={tr ? 'Ödemeler' : 'Payments'} value={formatMoney(totals.credits, folio?.currency ?? currency, lang)} />
        <Stat label={tr ? 'Bakiye' : 'Balance'} value={formatMoney(totals.balance, folio?.currency ?? currency, lang)} tone={totals.balance === 0 ? 'tone-green' : totals.balance > 0 ? 'tone-amber' : 'tone-blue'} />
      </div>
      <p className="text-[11.5px] text-mist">
        {tr ? 'Folyo' : 'Folio'}: {folio?.status === 'CLOSED' ? (tr ? 'kapalı' : 'closed') : tr ? 'açık' : 'open'} ·{' '}
        {tr ? 'Hareketler değiştirilemez; düzeltme ters kayıtla yapılır.' : 'Entries are immutable; corrections are reversals.'}
      </p>
      {!demo && (
        <div className="flex flex-wrap gap-2 text-[12px]">
          <a className="btn-line" href={`/print/folio/${reservation.id}?kind=checkin`} target="_blank" rel="noopener">{tr ? 'Giriş folyosu' : 'Check-in folio'}</a>
          <a className="btn-line" href={`/print/folio/${reservation.id}?kind=checkout`} target="_blank" rel="noopener">{tr ? 'Çıkış folyosu' : 'Check-out folio'}</a>
          {canEdit && (
            <button type="button" className="btn-line" disabled={invoiceBusy} onClick={() => setInvoiceForm((v) => !v)}>
              {tr ? 'Fatura kes' : 'Create invoice'}
            </button>
          )}
        </div>
      )}

      {invoiceForm && canEdit && !demo && (
        <form onSubmit={makeInvoice} className="grid grid-cols-2 gap-2 rounded-xl border border-silver/10 p-3 sm:grid-cols-3">
          <p className="col-span-2 text-[11.5px] text-mist sm:col-span-3">{tr ? 'Misafir adına kesmek için boş bırakın. Şirket adına kesilecekse unvan ve vergi numarasını yazın.' : 'Leave empty to invoice the guest; enter a company name and tax number for a company invoice.'}</p>
          <label className="text-[11px] text-mist">{tr ? 'Unvan / ad' : 'Name'}<input name="name" maxLength={200} className="field mt-0.5 py-1.5 text-[13px]" /></label>
          <label className="text-[11px] text-mist">{tr ? 'VKN / TCKN' : 'Tax no.'}<input name="tax_number" inputMode="numeric" pattern="[0-9]{10,11}" className="field mt-0.5 py-1.5 text-[13px]" /></label>
          <label className="text-[11px] text-mist">{tr ? 'Vergi dairesi' : 'Tax office'}<input name="tax_office" maxLength={80} className="field mt-0.5 py-1.5 text-[13px]" /></label>
          <label className="col-span-2 text-[11px] text-mist">{tr ? 'Adres' : 'Address'}<input name="address" maxLength={400} className="field mt-0.5 py-1.5 text-[13px]" /></label>
          <label className="text-[11px] text-mist">E-posta<input name="email" type="email" maxLength={200} className="field mt-0.5 py-1.5 text-[13px]" /></label>
          <label className="flex items-center gap-2 text-[12px] text-ink"><input type="checkbox" name="is_efatura" />{tr ? 'e-Fatura mükellefi' : 'Registered for e-invoice'}</label>
          <div className="col-span-2 flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-line" onClick={() => setInvoiceForm(false)}>{tr ? 'Vazgeç' : 'Cancel'}</button>
            <button type="submit" className="btn-gold" disabled={invoiceBusy}>{invoiceBusy ? '…' : tr ? 'Taslak oluştur' : 'Create draft'}</button>
          </div>
        </form>
      )}

      <div className="max-h-[260px] overflow-y-auto rounded-xl border border-silver/10">
        <table className="w-full text-[12.5px]">
          <tbody>
            {lines.length === 0 && (
              <tr><td className="px-3 py-3 text-mist">{tr ? 'Henüz hareket yok.' : 'No entries yet.'}</td></tr>
            )}
            {lines.map((l) => {
              const isReversed = reversed.has(l.id);
              const isChild = l.parent_id !== null && l.txn_type === 'TAX';
              return (
                <tr key={l.id} className="border-b border-silver/[0.06]">
                  <td className="whitespace-nowrap px-3 py-1.5 text-mist">{formatDate(l.service_date, lang)}</td>
                  <td className={`px-2 py-1.5 ${isChild ? 'pl-6 text-mist' : 'text-ink'} ${isReversed ? 'line-through opacity-60' : ''}`}>
                    {folioLineLabel(l, lang)}
                    {!isChild && <span className="ml-1 text-[10.5px] text-mist">· {TYPE_LABEL[lang][l.txn_type]}{l.payment_method ? ` · ${METHODS[lang][l.payment_method] ?? l.payment_method}` : ''}</span>}
                    {!demo && (l.txn_type === 'PAYMENT' || l.txn_type === 'REFUND') && l.reverses_id === null && (
                      <a href={`/print/receipt/${l.id}`} target="_blank" rel="noopener" className="ml-2 text-[10.5px] text-gold hover:underline">{tr ? 'Fiş' : 'Receipt'}</a>
                    )}
                  </td>
                  <td className={`whitespace-nowrap px-2 py-1.5 text-right tabular-nums ${toCents(l.amount) < 0 ? 'text-emerald-400' : 'text-ink'}`}>{money(l.amount)}</td>
                  <td className="w-[70px] px-2 py-1.5 text-right">
                    {writable && !isChild && l.reverses_id === null && !isReversed && (
                      <button type="button" disabled={busy} className="text-[11px] text-rose-400 hover:underline"
                        onClick={() => act({ action: 'reverse', transactionId: l.id, reason: null }, () => (tr ? 'Ters kayıt oluşturuldu.' : 'Reversal posted.'))}>
                        {tr ? 'Ters kayıt' : 'Reverse'}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {demo && <p className="tone tone-amber rounded-xl px-3 py-2 text-[12.5px]">{tr ? 'Demo modu: folyo örnek veridir, işlem yapılamaz.' : 'Demo mode: sample folio, actions disabled.'}</p>}

      {writable && (
        <>
          {inHouse && (
            <button type="button" className="btn-line" disabled={busy}
              onClick={() => act({ action: 'post_charges' }, (d) => (tr ? `${Number(d?.posted ?? 0)} gece işlendi.` : `${Number(d?.posted ?? 0)} night(s) posted.`))}>
              {tr ? 'Konaklama ücretlerini işle (bu geceye kadar)' : 'Post room charges (through tonight)'}
            </button>
          )}
          <form onSubmit={submit} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <label className="text-[11px] text-mist">
              {tr ? 'Tür' : 'Type'}
              <select className="field mt-0.5 py-1.5 text-[13px]" value={type} onChange={(e) => setType(e.target.value as PostType)}>
                <option value="PAYMENT">{TYPE_LABEL[lang].PAYMENT}</option>
                <option value="EXTRA">{TYPE_LABEL[lang].EXTRA}</option>
                {items.length > 0 && <option value="ITEM">{tr ? 'Ürün (stoktan)' : 'Item (from stock)'}</option>}
                <option value="DISCOUNT">{TYPE_LABEL[lang].DISCOUNT}</option>
                <option value="REFUND">{TYPE_LABEL[lang].REFUND}</option>
              </select>
            </label>
            {type === 'EXTRA' && (
              <label className="text-[11px] text-mist">
                {tr ? 'Hizmet' : 'Service'}
                <select className="field mt-0.5 py-1.5 text-[13px]" value={preset} onChange={(e) => setPreset(e.target.value)}>
                  {EXTRA_PRESETS.map((p) => <option key={p.account} value={p.account}>{p[lang]} · KDV %{p.taxRate * 100}</option>)}
                </select>
              </label>
            )}
            {type === 'ITEM' && (
              <>
                <label className="text-[11px] text-mist">
                  {tr ? 'Ürün' : 'Item'}
                  <select className="field mt-0.5 py-1.5 text-[13px]" value={itemId} onChange={(e) => setItemId(e.target.value)} required>
                    <option value="">{tr ? 'Seçin' : 'Select'}</option>
                    {items.map((it) => <option key={it.id} value={it.id}>{it.name} · {money(it.sale_price ?? 0)}</option>)}
                  </select>
                </label>
                <label className="text-[11px] text-mist">
                  {tr ? 'Adet' : 'Qty'}
                  <input name="quantity" type="number" min={1} max={1000} step={1} defaultValue={1} className="field mt-0.5 py-1.5 text-[13px]" />
                </label>
              </>
            )}
            {(type === 'PAYMENT' || type === 'REFUND') && (
              <label className="text-[11px] text-mist">
                {tr ? 'Ödeme tipi' : 'Payment type'}
                <select className="field mt-0.5 py-1.5 text-[13px]" value={method} onChange={(e) => setMethod(e.target.value)}>
                  {Object.entries(METHODS[lang]).filter(([k]) => type === 'PAYMENT' || k !== 'CITY_LEDGER').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
            )}
            {(type === 'PAYMENT' || type === 'REFUND') && NEEDS_ACCOUNT.has(method) && (
              <label className="text-[11px] text-mist">
                {tr ? (method === 'OTA' ? 'Kanal carisi (boş: rezervasyonun kanalı)' : 'Cari (acenta / şirket)') : method === 'OTA' ? 'Channel account (empty: booking channel)' : 'Account (agency / company)'}
                <select className="field mt-0.5 py-1.5 text-[13px]" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                  <option value="">{tr ? 'Seçin' : 'Select'}</option>
                  {accounts.filter((a) => method !== 'OTA' || a.kind === 'CHANNEL').map((a) => <option key={a.id} value={a.id}>{a.name} · {a.code}</option>)}
                </select>
              </label>
            )}
            {(type === 'PAYMENT' || type === 'REFUND') && !NEEDS_ACCOUNT.has(method) && registers.length > 0 && (
              <label className="text-[11px] text-mist">
                {tr ? 'Kasa adı' : 'Register'}
                <select className="field mt-0.5 py-1.5 text-[13px]" value={registerId} onChange={(e) => setRegisterId(e.target.value)}>
                  <option value="">{tr ? 'Otomatik (ödeme tipine göre)' : 'Automatic (by payment type)'}</option>
                  {registers.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.currency}</option>)}
                </select>
              </label>
            )}
            {type !== 'ITEM' && (
              <label className="text-[11px] text-mist">
                {tr ? (type === 'EXTRA' ? 'Tutar (KDV hariç)' : 'Tutar') : type === 'EXTRA' ? 'Amount (excl. VAT)' : 'Amount'}
                <span className="mt-0.5 flex gap-1">
                  <input name="amount" inputMode="decimal" required={!(payAll && type === 'PAYMENT')} disabled={payAll && type === 'PAYMENT'}
                    className="field py-1.5 text-[13px]" placeholder={payAll && type === 'PAYMENT' ? (tr ? 'Tüm bakiye' : 'Full balance') : '0,00'} />
                  {(type === 'PAYMENT' || type === 'REFUND') && (
                    <select aria-label={tr ? 'Para birimi' : 'Currency'} className="field w-[78px] py-1.5 text-[13px]" value={payCurrency} onChange={(e) => setPayCurrency(e.target.value)}>
                      <option value="">{folio?.currency ?? currency}</option>
                      {PAY_CURRENCIES.filter((c) => c !== (folio?.currency ?? currency)).map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  )}
                </span>
              </label>
            )}
            {type === 'PAYMENT' && (
              <label className="flex items-end gap-2 pb-2 text-[12px] text-ink">
                <input type="checkbox" checked={payAll} onChange={(e) => setPayAll(e.target.checked)} />
                {tr ? 'Tüm borcu öde' : 'Settle full balance'}
              </label>
            )}
            <label className="text-[11px] text-mist">
              {tr ? 'Açıklama' : 'Description'}
              <input name="description" maxLength={200} className="field mt-0.5 py-1.5 text-[13px]" />
            </label>
            <div className="col-span-2 flex flex-wrap justify-end gap-2 sm:col-span-4">
              {finished && (
                <button type="button" className="btn-line" disabled={busy}
                  onClick={() => act({ action: 'close' }, () => (tr ? 'Folyo kapatıldı.' : 'Folio closed.'))}>
                  {tr ? 'Folyoyu kapat' : 'Close folio'}
                </button>
              )}
              <button type="submit" className="btn-gold" disabled={busy}>{busy ? '…' : tr ? (type === 'PAYMENT' ? 'Ödemeyi ekle' : 'Folyoya işle') : 'Post'}</button>
            </div>
          </form>
        </>
      )}
      {writable && payCurrency && (type === 'PAYMENT' || type === 'REFUND') && (
        <p className="text-[11.5px] text-mist">{tr ? `Döviz ödemesi günün kuruyla çevrilir (Muhasebe > Kasa ve Banka > Günlük kur). Kur girilmemişse ödeme kaydedilmez.` : 'Foreign currency uses the day\'s rate (Accounting > Cash & bank > Daily rates). Without a rate the payment is refused.'}</p>
      )}
      {notice && <p role="status" className="tone tone-green rounded-xl px-3 py-2 text-[12.5px]">✓ {notice}</p>}
      {error && <p role="alert" className="tone tone-rose rounded-xl px-3 py-2 text-[12.5px] font-medium">{error}</p>}
    </div>
  );
}

function Stat({ label, value, tone = 'tone-slate' }: { label: string; value: string; tone?: string }) {
  return (
    <div className={`tone ${tone} rounded-xl px-2 py-2`}>
      <p className="text-[10.5px] uppercase tracking-wider opacity-80">{label}</p>
      <p className="mt-0.5 font-display text-[15px] font-semibold tabular-nums">{value}</p>
    </div>
  );
}
