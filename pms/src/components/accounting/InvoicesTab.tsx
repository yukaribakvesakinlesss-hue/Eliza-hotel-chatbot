'use client';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Invoice, InvoiceLine, LedgerAccount, StockItem } from '@/types/accounting';
import { getBrowserClient } from '@/lib/supabase/client';
import { demoAccounting } from '@/lib/demo/accounting';
import { formatDate } from '@/lib/reservations/dates';
import { Card, Field, inputCls, L, Messages, money, parseAmount, ReadOnlyNote, Rows, Table, useAction, type Ctx } from './ui';
import { EXPENSE_LABEL } from './AccountingView';

const DOC: Record<string, [string, string]> = { E_FATURA: ['e-Fatura', 'e-Invoice'], E_ARSIV: ['e-Arşiv', 'e-Archive'], PAPER: ['Kâğıt', 'Paper'] };
const STATUS: Record<string, [string, string]> = { DRAFT: ['Taslak', 'Draft'], ISSUED: ['Kesildi', 'Issued'], CANCELLED: ['İptal', 'Cancelled'] };
const PROVIDER: Record<string, [string, string]> = {
  NOT_APPLICABLE: ['—', '—'], NOT_CONFIGURED: ['Entegratör yok', 'No integrator'], QUEUED: ['Gönderilecek', 'Queued'], DEMO: ['Deneme', 'Test'],
  SENT: ['Gönderildi', 'Sent'], ACCEPTED: ['GİB onayı', 'Accepted'], REJECTED: ['Reddedildi', 'Rejected'], ERROR: ['Hata', 'Error'],
  CANCEL_PENDING: ['Entegratörde iptal edilmeli', 'Cancel at integrator'], CANCELLED: ['İptal edildi', 'Cancelled']
};
const SALES_ACCOUNTS: Record<string, [string, string]> = {
  MISC_INCOME: ['Diğer gelir', 'Misc. income'], FB_FOOD: ['Yiyecek', 'Food'], FB_BEVERAGE: ['İçecek', 'Beverage'], OOD_OTHER: ['Diğer hizmet', 'Other service'],
  ROOMS_TRANSIENT: ['Konaklama', 'Lodging']
};
const UNITS = ['ADET', 'GECE', 'KG', 'LT', 'PAKET', 'SAAT', 'HIZMET'] as const;
const t2 = (m: Record<string, [string, string]>, k: string, lang: 'tr' | 'en') => m[k]?.[lang === 'tr' ? 0 : 1] ?? k;

type Line = { description: string; quantity: string; unit: string; unit_price: string; vat_rate: string; account_code: string; stock_item_id: string };
const emptyLine = (dir: 'SALES' | 'PURCHASE'): Line => ({ description: '', quantity: '1', unit: 'ADET', unit_price: '', vat_rate: '20', account_code: dir === 'SALES' ? 'MISC_INCOME' : 'EXP_SUPPLIES', stock_item_id: '' });

export function InvoicesTab({ ctx, focus }: { ctx: Ctx; focus: string | null }) {
  const { lang } = ctx;
  const [dir, setDir] = useState<'SALES' | 'PURCHASE'>('SALES');
  const [list, setList] = useState<Invoice[]>([]);
  const [selected, setSelected] = useState<string>(focus ?? '');
  const [inv, setInv] = useState<Invoice | null>(null);
  const [lines, setLines] = useState<InvoiceLine[]>([]);
  const [accounts, setAccounts] = useState<Pick<LedgerAccount, 'id' | 'name' | 'kind' | 'code'>[]>([]);
  const [items, setItems] = useState<Pick<StockItem, 'id' | 'name' | 'code'>[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [newDir, setNewDir] = useState<'SALES' | 'PURCHASE'>('PURCHASE');
  const [draft, setDraft] = useState<Line[]>([emptyLine('PURCHASE')]);
  const a = useAction();
  const canWrite = !ctx.demo;

  const load = useCallback(async () => {
    if (ctx.demo) { setList(demoAccounting(ctx.today).invoices.filter((i) => i.direction === dir)); return; }
    const supabase = getBrowserClient();
    if (!supabase) return;
    const [{ data }, { data: acc }, { data: it }] = await Promise.all([
      supabase.from('invoices').select('*').eq('property_id', ctx.propertyId).eq('direction', dir).order('created_at', { ascending: false }).limit(300),
      supabase.from('ledger_accounts').select('id, name, kind, code').eq('property_id', ctx.propertyId).eq('is_active', true).neq('kind', 'STAFF').order('name'),
      supabase.from('stock_items').select('id, name, code').eq('property_id', ctx.propertyId).eq('is_active', true).order('name')
    ]);
    setList(data ?? []);
    setAccounts(acc ?? []);
    setItems(it ?? []);
  }, [ctx.demo, ctx.propertyId, ctx.today, dir]);
  const loadOne = useCallback(async () => {
    if (ctx.demo) { setInv(demoAccounting(ctx.today).invoices.find((i) => i.id === selected) ?? null); setLines([]); return; }
    if (!selected) { setInv(null); setLines([]); return; }
    const supabase = getBrowserClient();
    if (!supabase) return;
    const [{ data: i }, { data: l }] = await Promise.all([
      supabase.from('invoices').select('*').eq('id', selected).maybeSingle(),
      supabase.from('invoice_lines').select('*').eq('invoice_id', selected).order('line_no')
    ]);
    setInv(i ?? null);
    setLines(l ?? []);
    if (i && i.direction !== dir) setDir(i.direction);
  }, [ctx.demo, ctx.today, selected, dir]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void loadOne(); }, [loadOne]);
  const refresh = async () => { await load(); await loadOne(); };

  const m = (n: number) => money(n, inv?.currency ?? ctx.currency, lang);

  const sendToProvider = async () => {
    if (!inv || a.busy) return;
    await a.run<{ status?: string; message?: string }>({ action: 'invoice_send', invoiceId: inv.id }, L(lang, 'Entegratör yanıtı kaydedildi.', 'Integrator answer saved.'), async (d) => {
      if (d.status) a.setNotice(`${t2(PROVIDER, d.status, lang)} · ${d.message ?? ''}`);
      await refresh();
    });
  };
  const cancel = async () => {
    if (!inv) return;
    const reason = window.prompt(L(lang, 'İptal nedeni:', 'Cancel reason:'));
    if (!reason?.trim()) return;
    await a.run({ action: 'invoice_cancel', invoiceId: inv.id, reason: reason.trim() }, L(lang, 'Fatura iptal edildi.', 'Invoice cancelled.'), refresh);
  };

  const setLine = (i: number, patch: Partial<Line>) => setDraft((d) => d.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const createManual = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    const outLines = [];
    for (const [i, l] of draft.entries()) {
      const price = parseAmount(l.unit_price), qty = parseAmount(l.quantity), vat = parseAmount(l.vat_rate);
      if (!l.description.trim() || !(qty > 0) || !(price >= 0) || !(vat >= 0)) { a.setError(L(lang, `${i + 1}. satır eksik veya hatalı.`, `Line ${i + 1} is incomplete.`)); return; }
      outLines.push({ description: l.description.trim(), quantity: qty, unit: l.unit, unit_price: price, vat_rate: vat / 100, account_code: l.account_code, stock_item_id: l.stock_item_id || null });
    }
    const header: Record<string, unknown> = {
      direction: newDir, account_id: String(f.get('account_id') || '') || null, number: String(f.get('number') ?? '').trim() || null,
      issue_date: String(f.get('issue_date') || ctx.today), due_date: String(f.get('due_date') || '') || null, doc_type: String(f.get('doc_type') || '') || null,
      notes: String(f.get('notes') ?? '').trim() || null
    };
    if (newDir === 'SALES' && !header.account_id) header.buyer = { name: String(f.get('buyer_name') ?? '').trim(), tax_number: String(f.get('buyer_tax') ?? '').trim() || null };
    await a.run<Invoice>({ action: 'invoice_manual', propertyId: ctx.propertyId, header, lines: outLines },
      newDir === 'PURCHASE' ? L(lang, 'Alış faturası taslağı oluştu. Kontrol edip "Kaydet ve işle" deyin.', 'Purchase invoice draft created.') : L(lang, 'Satış faturası taslağı oluştu.', 'Sales invoice draft created.'),
      async (created) => { setShowNew(false); setDraft([emptyLine(newDir)]); setDir(created.direction); setSelected(created.id); await load(); });
  };

  const vatTotals = lines.reduce<Record<string, number>>((acc, l) => { const k = `%${Math.round(l.vat_rate * 100)}`; acc[k] = (acc[k] ?? 0) + Number(l.vat_amount); return acc; }, {});

  return (
    <div className="space-y-4">
      <ReadOnlyNote ctx={{ ...ctx, admin: true }} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setDir('SALES')} className={`btn-line px-3 py-1.5 ${dir === 'SALES' ? 'border-gold/60 text-gold' : ''}`}>{L(lang, 'Satış faturaları', 'Sales invoices')}</button>
        <button type="button" onClick={() => setDir('PURCHASE')} className={`btn-line px-3 py-1.5 ${dir === 'PURCHASE' ? 'border-gold/60 text-gold' : ''}`}>{L(lang, 'Alış faturaları', 'Purchase invoices')}</button>
        {canWrite && <button type="button" className="btn-gold ml-auto px-4 py-1.5" onClick={() => setShowNew((v) => !v)}>{showNew ? L(lang, 'Vazgeç', 'Cancel') : L(lang, '+ Fatura gir', '+ New invoice')}</button>}
      </div>

      {showNew && canWrite && (
        <Card title={newDir === 'PURCHASE' ? L(lang, 'Alış faturası girişi', 'Purchase invoice') : L(lang, 'Serbest satış faturası', 'Manual sales invoice')}>
          <div className="mb-2 flex gap-2">
            {ctx.admin && <button type="button" onClick={() => { setNewDir('PURCHASE'); setDraft([emptyLine('PURCHASE')]); }} className={`btn-line px-3 py-1 ${newDir === 'PURCHASE' ? 'border-gold/60 text-gold' : ''}`}>{L(lang, 'Alış', 'Purchase')}</button>}
            <button type="button" onClick={() => { setNewDir('SALES'); setDraft([emptyLine('SALES')]); }} className={`btn-line px-3 py-1 ${newDir === 'SALES' ? 'border-gold/60 text-gold' : ''}`}>{L(lang, 'Satış', 'Sales')}</button>
          </div>
          <form onSubmit={createManual} className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-4">
              <Field label={newDir === 'PURCHASE' ? L(lang, 'Tedarikçi (cari)', 'Supplier') : L(lang, 'Müşteri carisi (isteğe bağlı)', 'Customer account (optional)')}>
                <select name="account_id" required={newDir === 'PURCHASE'} className={inputCls} defaultValue="">
                  <option value="">—</option>
                  {accounts.filter((x) => newDir === 'PURCHASE' ? ['SUPPLIER', 'OTHER', 'COMPANY'].includes(x.kind) : x.kind !== 'SUPPLIER').map((x) => <option key={x.id} value={x.id}>{x.name} · {x.code}</option>)}
                </select>
              </Field>
              {newDir === 'PURCHASE' ? (
                <Field label={L(lang, 'Fatura numarası', 'Invoice number')}><input name="number" required maxLength={40} className={inputCls} placeholder="ABC2026000000123" /></Field>
              ) : (
                <>
                  <Field label={L(lang, 'Alıcı adı (cari yoksa)', 'Buyer name (no account)')}><input name="buyer_name" maxLength={200} className={inputCls} /></Field>
                  <Field label={L(lang, 'Alıcı VKN/TCKN', 'Buyer tax no.')}><input name="buyer_tax" inputMode="numeric" pattern="[0-9]{10,11}" className={inputCls} /></Field>
                </>
              )}
              <Field label={L(lang, 'Belge türü', 'Document')}>
                <select name="doc_type" className={inputCls} defaultValue="">
                  <option value="">{L(lang, 'Otomatik', 'Automatic')}</option>
                  {Object.keys(DOC).map((k) => <option key={k} value={k}>{t2(DOC, k, lang)}</option>)}
                </select>
              </Field>
              <Field label={L(lang, 'Fatura tarihi', 'Issue date')}><input name="issue_date" type="date" defaultValue={ctx.today} max={ctx.today} className={inputCls} /></Field>
              <Field label={L(lang, 'Vade tarihi', 'Due date')}><input name="due_date" type="date" className={inputCls} /></Field>
              <Field label={L(lang, 'Not', 'Note')} wide><input name="notes" maxLength={500} className={inputCls} /></Field>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-[12.5px]">
                <thead><tr className="text-left text-[11px] uppercase tracking-wider text-mist">
                  <th className="pr-2">{L(lang, 'Açıklama', 'Description')}</th><th className="w-[70px] pr-2">{L(lang, 'Miktar', 'Qty')}</th><th className="w-[90px] pr-2">{L(lang, 'Birim', 'Unit')}</th>
                  <th className="w-[100px] pr-2">{L(lang, 'Birim fiyat (KDV hariç)', 'Unit price (excl.)')}</th><th className="w-[70px] pr-2">KDV %</th><th className="w-[160px] pr-2">{L(lang, 'Hesap', 'Account')}</th>
                  {newDir === 'PURCHASE' && <th className="w-[150px] pr-2">{L(lang, 'Stok kartı', 'Stock item')}</th>}<th />
                </tr></thead>
                <tbody>
                  {draft.map((l, i) => (
                    <tr key={i}>
                      <td className="pr-2"><input value={l.description} onChange={(e) => setLine(i, { description: e.target.value })} maxLength={300} className={inputCls} /></td>
                      <td className="pr-2"><input value={l.quantity} onChange={(e) => setLine(i, { quantity: e.target.value })} inputMode="decimal" className={inputCls} /></td>
                      <td className="pr-2"><select value={l.unit} onChange={(e) => setLine(i, { unit: e.target.value })} className={inputCls}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></td>
                      <td className="pr-2"><input value={l.unit_price} onChange={(e) => setLine(i, { unit_price: e.target.value })} inputMode="decimal" className={inputCls} placeholder="0,00" /></td>
                      <td className="pr-2"><select value={l.vat_rate} onChange={(e) => setLine(i, { vat_rate: e.target.value })} className={inputCls}>{['0', '1', '10', '20'].map((v) => <option key={v} value={v}>%{v}</option>)}</select></td>
                      <td className="pr-2">
                        <select value={l.account_code} onChange={(e) => setLine(i, { account_code: e.target.value })} className={inputCls}>
                          {Object.entries(newDir === 'SALES' ? SALES_ACCOUNTS : Object.fromEntries(Object.entries(EXPENSE_LABEL).filter(([k]) => k.startsWith('EXP_')))).map(([k, v]) => <option key={k} value={k}>{v[lang === 'tr' ? 0 : 1]}</option>)}
                        </select>
                      </td>
                      {newDir === 'PURCHASE' && (
                        <td className="pr-2"><select value={l.stock_item_id} onChange={(e) => setLine(i, { stock_item_id: e.target.value })} className={inputCls}><option value="">—</option>{items.map((it) => <option key={it.id} value={it.id}>{it.name}</option>)}</select></td>
                      )}
                      <td>{draft.length > 1 && <button type="button" className="text-rose-400" aria-label="sil" onClick={() => setDraft((d) => d.filter((_, j) => j !== i))}>×</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <button type="button" className="btn-line px-3 py-1.5" onClick={() => setDraft((d) => [...d, emptyLine(newDir)])}>{L(lang, '+ Satır', '+ Line')}</button>
              <button type="submit" className="btn-gold" disabled={a.busy}>{L(lang, 'Taslak oluştur', 'Create draft')}</button>
            </div>
            {newDir === 'PURCHASE' && <p className="text-[11px] text-mist">{L(lang, 'Stok kartı seçilen satırlar "Kaydet ve işle" sonrası stoğa girer; tutar tedarikçi carisine borç olarak yazılır.', 'Lines with a stock item enter stock when posted; the total is credited to the supplier.')}</p>}
          </form>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-5">
        <Card title={dir === 'SALES' ? L(lang, 'Satış faturaları', 'Sales invoices') : L(lang, 'Alış faturaları', 'Purchase invoices')} className="lg:col-span-2">
          <Table
            compact
            empty={L(lang, 'Fatura yok.', 'No invoices.')}
            head={[L(lang, 'No / tarih', 'No / date'), L(lang, 'Cari / alıcı', 'Party'), L(lang, 'Tutar', 'Total')]}
            right={[2]}
            rows={list.map((i) => [
              <button key="n" type="button" onClick={() => setSelected(i.id)} className={`text-left hover:underline ${selected === i.id ? 'text-gold' : ''}`}>
                {i.number ?? L(lang, 'Taslak', 'Draft')}<br /><span className="text-[10.5px] text-mist">{formatDate(i.issue_date, lang)} · {t2(DOC, i.doc_type, lang)} · {t2(STATUS, i.status, lang)}</span>
              </button>,
              i.buyer_name,
              <span key="t" className={i.status === 'CANCELLED' ? 'line-through opacity-60' : ''}>{money(i.grand_total, i.currency, lang)}</span>
            ])}
          />
        </Card>

        <div className="lg:col-span-3">
          {!inv && <p className="tone tone-slate rounded-xl px-3 py-2 text-[12.5px]">{L(lang, 'Ayrıntı için soldan bir fatura seçin. Konaklama faturası folyodaki "Fatura kes" düğmesiyle, toplu fatura Cari hesaplar sekmesinden oluşturulur.', 'Pick an invoice. Stay invoices start from the folio, batch invoices from Accounts.')}</p>}
          {inv && (
            <Card title={`${t2(DOC, inv.doc_type, lang)} · ${inv.number ?? L(lang, 'taslak', 'draft')}`} action={<span className="tone tone-slate rounded-full px-2 py-0.5 text-[11px]">{t2(STATUS, inv.status, lang)}</span>}>
              <div className="grid gap-x-6 text-[12.5px] sm:grid-cols-2">
                <p><span className="text-mist">{inv.direction === 'SALES' ? L(lang, 'Alıcı', 'Buyer') : L(lang, 'Tedarikçi', 'Supplier')}:</span> {inv.buyer_name}</p>
                <p><span className="text-mist">VKN/TCKN:</span> {inv.buyer_tax_number ?? '-'}{inv.buyer_tax_office ? ` · ${inv.buyer_tax_office}` : ''}</p>
                <p><span className="text-mist">{L(lang, 'Tarih', 'Date')}:</span> {formatDate(inv.issue_date, lang)}{inv.due_date ? ` · ${L(lang, 'vade', 'due')} ${formatDate(inv.due_date, lang)}` : ''}</p>
                <p><span className="text-mist">{L(lang, 'Kaynak', 'Source')}:</span> {inv.source === 'FOLIO' ? L(lang, 'Folyo', 'Folio') : inv.source === 'BATCH' ? L(lang, 'Toplu', 'Batch') : L(lang, 'Elle', 'Manual')}</p>
                {inv.direction === 'SALES' && inv.doc_type !== 'PAPER' && <p className="sm:col-span-2"><span className="text-mist">{L(lang, 'Entegratör', 'Integrator')}:</span> {t2(PROVIDER, inv.provider_status, lang)}{inv.provider_message ? ` · ${inv.provider_message}` : ''}{inv.provider_uuid ? ` · ETTN ${inv.provider_uuid}` : ''}</p>}
                {inv.cancel_reason && <p className="sm:col-span-2 text-rose-300">{L(lang, 'İptal nedeni', 'Cancel reason')}: {inv.cancel_reason}</p>}
              </div>
              <div className="mt-3">
                <Table
                  empty={L(lang, 'Satır yok.', 'No lines.')}
                  head={['#', L(lang, 'Açıklama', 'Description'), L(lang, 'Miktar', 'Qty'), L(lang, 'Birim fiyat', 'Unit price'), L(lang, 'İndirim', 'Discount'), 'KDV', L(lang, 'Tutar', 'Net')]}
                  right={[2, 3, 4, 5, 6]}
                  rows={lines.map((l) => [l.line_no, l.description, `${Number(l.quantity)} ${l.unit}`, m(l.unit_price), l.discount_amount ? m(l.discount_amount) : '', `%${Math.round(l.vat_rate * 100)}`, m(l.net_amount)])}
                />
              </div>
              <div className="ml-auto mt-2 max-w-[320px]">
                <Rows rows={[
                  [L(lang, 'Ara toplam (KDV hariç)', 'Net total'), m(inv.net_total)],
                  ...Object.entries(vatTotals).map(([k, v]) => [`KDV ${k}`, m(v)] as [string, string]),
                  ...(inv.lodging_tax_total ? [[L(lang, 'Konaklama vergisi', 'Lodging tax'), m(inv.lodging_tax_total)] as [string, string]] : []),
                  [L(lang, 'Genel toplam', 'Grand total'), m(inv.grand_total), 'gold']
                ]} />
              </div>
              {canWrite && (
                <div className="mt-3 flex flex-wrap justify-end gap-2">
                  {inv.status === 'DRAFT' && <button type="button" className="btn-line text-rose-300" disabled={a.busy} onClick={() => void a.run({ action: 'invoice_delete', invoiceId: inv.id }, L(lang, 'Taslak silindi.', 'Draft deleted.'), async () => { setSelected(''); await load(); })}>{L(lang, 'Taslağı sil', 'Delete draft')}</button>}
                  {inv.status === 'DRAFT' && <button type="button" className="btn-gold" disabled={a.busy} onClick={() => void a.run({ action: 'invoice_issue', invoiceId: inv.id }, inv.direction === 'PURCHASE' ? L(lang, 'Alış faturası işlendi (cari + stok).', 'Purchase invoice posted.') : L(lang, 'Fatura kesildi, numara verildi.', 'Invoice issued.'), refresh)}>{inv.direction === 'PURCHASE' ? L(lang, 'Kaydet ve işle', 'Post') : L(lang, 'Faturayı kes', 'Issue invoice')}</button>}
                  {inv.status === 'ISSUED' && inv.direction === 'SALES' && inv.doc_type !== 'PAPER' && ['QUEUED', 'NOT_CONFIGURED', 'DEMO', 'ERROR', 'REJECTED'].includes(inv.provider_status) && (
                    <button type="button" className="btn-gold" disabled={a.busy} onClick={() => void sendToProvider()}>{L(lang, 'Entegratöre gönder', 'Send to integrator')}</button>
                  )}
                  {inv.status === 'ISSUED' && inv.direction === 'SALES' && inv.doc_type !== 'PAPER' && <a className="btn-line" href={`/api/accounting/invoices/${inv.id}/xml`}>{L(lang, 'UBL-TR XML indir', 'Download UBL-TR XML')}</a>}
                  {inv.direction === 'SALES' && <a className="btn-line" href={`/print/invoice/${inv.id}`} target="_blank" rel="noopener">{L(lang, 'Yazdır', 'Print')}</a>}
                  {inv.status === 'ISSUED' && ctx.admin && <button type="button" className="btn-line text-rose-300" disabled={a.busy} onClick={() => void cancel()}>{L(lang, 'İptal et', 'Cancel')}</button>}
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
      <Messages notice={a.notice} error={a.error} />
    </div>
  );
}
