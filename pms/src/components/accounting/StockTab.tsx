'use client';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { StockLevel, StockMovement } from '@/types/accounting';
import { STOCK_CATEGORIES } from '@/types/accounting';
import { getBrowserClient } from '@/lib/supabase/client';
import { demoAccounting } from '@/lib/demo/accounting';
import { formatDate } from '@/lib/reservations/dates';
import { Card, Field, inputCls, L, Messages, money, parseAmount, ReadOnlyNote, Table, useAction, type Ctx } from './ui';

const CAT: Record<string, [string, string]> = {
  MINIBAR: ['Minibar', 'Minibar'], FOOD: ['Yiyecek', 'Food'], BEVERAGE: ['İçecek', 'Beverage'], CLEANING: ['Temizlik', 'Cleaning'],
  AMENITY: ['Buklet / amenity', 'Amenities'], LINEN: ['Tekstil', 'Linen'], TECHNICAL: ['Teknik', 'Technical'], OTHER: ['Diğer', 'Other']
};
const MOVE: Record<string, [string, string]> = {
  PURCHASE: ['Alış faturası', 'Purchase'], IN: ['Giriş', 'In'], SALE: ['Satış (folyo)', 'Sale (folio)'], CONSUME: ['Kullanım', 'Used'],
  WASTE: ['Fire', 'Waste'], COUNT: ['Sayım farkı', 'Count'], REVERSAL: ['Ters kayıt', 'Reversal']
};
const REV: Record<string, [string, string]> = { FB_BEVERAGE: ['İçecek', 'Beverage'], FB_FOOD: ['Yiyecek', 'Food'], OOD_OTHER: ['Diğer hizmet', 'Other service'], MISC_INCOME: ['Diğer gelir', 'Misc.'] };
const t2 = (m: Record<string, [string, string]>, k: string, lang: 'tr' | 'en') => m[k]?.[lang === 'tr' ? 0 : 1] ?? k;
const qtyFmt = (n: number, lang: 'tr' | 'en') => Number(n).toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-GB', { maximumFractionDigits: 3 });

/** Stok: item cards with sale price (minibar sold from the folio), stock in / use / waste / count, and the movement history. */
export function StockTab({ ctx }: { ctx: Ctx }) {
  const { lang } = ctx;
  const [levels, setLevels] = useState<StockLevel[]>([]);
  const [selected, setSelected] = useState('');
  const [moves, setMoves] = useState<StockMovement[]>([]);
  const [showNew, setShowNew] = useState(false);
  const a = useAction();
  const canWrite = !ctx.demo && ctx.admin;

  const load = useCallback(async () => {
    if (ctx.demo) { setLevels(demoAccounting(ctx.today).stock); return; }
    const supabase = getBrowserClient();
    if (!supabase) return;
    const { data } = await supabase.from('stock_levels').select('*').eq('property_id', ctx.propertyId).order('name');
    setLevels(data ?? []);
  }, [ctx.demo, ctx.propertyId, ctx.today]);
  const loadMoves = useCallback(async () => {
    if (ctx.demo || !selected) { setMoves([]); return; }
    const supabase = getBrowserClient();
    if (!supabase) return;
    const { data } = await supabase.from('stock_movements').select('*').eq('item_id', selected).order('id', { ascending: false }).limit(200);
    setMoves(data ?? []);
  }, [ctx.demo, selected]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void loadMoves(); }, [loadMoves]);
  const refresh = async () => { await load(); await loadMoves(); };
  const item = levels.find((l) => l.item_id === selected);
  const low = levels.filter((l) => l.is_active && l.min_quantity !== null && Number(l.quantity) < Number(l.min_quantity));

  const create = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const data: Record<string, unknown> = {
      code: String(f.get('code') ?? '').trim().toUpperCase(), name: String(f.get('name') ?? '').trim(), category: String(f.get('category')), unit: String(f.get('unit')),
      revenue_account: String(f.get('revenue_account')), sale_vat_rate: String(Number(f.get('vat') ?? 20) / 100)
    };
    const price = parseAmount(f.get('sale_price'));
    if (price >= 0) data.sale_price = String(price);
    const min = parseAmount(f.get('min_quantity'));
    if (min >= 0) data.min_quantity = String(min);
    const ok = await a.run({ action: 'stock_upsert', propertyId: ctx.propertyId, data }, L(lang, 'Stok kartı açıldı.', 'Item created.'), async () => { setShowNew(false); await load(); });
    if (ok) form.reset();
  };
  const move = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const kind = String(f.get('kind'));
    const q = parseAmount(f.get('quantity'));
    if (!selected || !(kind === 'COUNT' ? q >= 0 : q > 0)) { a.setError(L(lang, 'Ürün ve miktar seçin.', 'Pick an item and a quantity.')); return; }
    const cost = parseAmount(f.get('unit_cost'));
    const ok = await a.run({ action: 'stock_move', itemId: selected, kind, quantity: q, note: String(f.get('note') ?? '').trim() || null, unitCost: kind === 'IN' && cost > 0 ? cost : null, date: ctx.today },
      kind === 'COUNT' ? L(lang, 'Sayım kaydedildi (fark stok hareketi olarak yazıldı).', 'Count saved.') : L(lang, 'Stok hareketi kaydedildi.', 'Movement saved.'), refresh);
    if (ok) form.reset();
  };

  return (
    <div className="space-y-4">
      <ReadOnlyNote ctx={ctx} />
      {low.length > 0 && <p className="tone tone-amber rounded-xl px-3 py-2 text-[12.5px]">{L(lang, 'Kritik seviyenin altında: ', 'Below minimum: ')}{low.map((l) => `${l.name} (${qtyFmt(l.quantity, lang)})`).join(', ')}</p>}
      {canWrite && <div className="flex justify-end"><button type="button" className="btn-gold px-4 py-1.5" onClick={() => setShowNew((v) => !v)}>{showNew ? L(lang, 'Vazgeç', 'Cancel') : L(lang, '+ Stok kartı', '+ Stock item')}</button></div>}
      {showNew && canWrite && (
        <Card title={L(lang, 'Yeni stok kartı', 'New stock item')}>
          <form onSubmit={create} className="grid gap-2 sm:grid-cols-4">
            <Field label={L(lang, 'Kod (ör. KOLA33)', 'Code')}><input name="code" required pattern="[A-Za-z0-9]{2,24}" className={inputCls} /></Field>
            <Field label={L(lang, 'Ad', 'Name')}><input name="name" required maxLength={120} className={inputCls} /></Field>
            <Field label={L(lang, 'Kategori', 'Category')}><select name="category" className={inputCls}>{STOCK_CATEGORIES.map((c) => <option key={c} value={c}>{t2(CAT, c, lang)}</option>)}</select></Field>
            <Field label={L(lang, 'Birim', 'Unit')}><select name="unit" className={inputCls}>{['ADET', 'KG', 'LT', 'PAKET'].map((u) => <option key={u}>{u}</option>)}</select></Field>
            <Field label={L(lang, 'Satış fiyatı (KDV hariç, boş: satılmaz)', 'Sale price (excl. VAT)')}><input name="sale_price" inputMode="decimal" className={inputCls} /></Field>
            <Field label={L(lang, 'Satış KDV', 'Sale VAT')}><select name="vat" className={inputCls} defaultValue="20">{['0', '1', '10', '20'].map((v) => <option key={v} value={v}>%{v}</option>)}</select></Field>
            <Field label={L(lang, 'Gelir hesabı', 'Revenue account')}><select name="revenue_account" className={inputCls}>{Object.keys(REV).map((k) => <option key={k} value={k}>{t2(REV, k, lang)}</option>)}</select></Field>
            <Field label={L(lang, 'Kritik seviye', 'Minimum qty')}><input name="min_quantity" inputMode="decimal" className={inputCls} /></Field>
            <div className="flex items-end justify-end sm:col-span-4"><button type="submit" className="btn-gold" disabled={a.busy}>{L(lang, 'Kaydet', 'Save')}</button></div>
          </form>
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-5">
        <Card title={L(lang, 'Stok durumu', 'Stock levels')} className="lg:col-span-3">
          <Table
            empty={L(lang, 'Stok kartı yok.', 'No items.')}
            head={[L(lang, 'Ürün', 'Item'), L(lang, 'Kategori', 'Category'), L(lang, 'Miktar', 'Qty'), L(lang, 'Son maliyet', 'Last cost'), L(lang, 'Satış', 'Price')]}
            right={[2, 3, 4]}
            rows={levels.map((l) => [
              <button key="n" type="button" onClick={() => setSelected(l.item_id)} className={`text-left hover:underline ${selected === l.item_id ? 'text-gold' : ''}`}>{l.name}<span className="ml-1 text-[10.5px] text-mist">· {l.code}</span></button>,
              t2(CAT, l.category, lang),
              <span key="q" className={l.min_quantity !== null && Number(l.quantity) < Number(l.min_quantity) ? 'text-amber-300' : ''}>{qtyFmt(l.quantity, lang)} {l.unit}</span>,
              l.last_cost !== null ? money(l.last_cost, ctx.currency, lang) : '-',
              l.sale_price !== null ? money(l.sale_price, ctx.currency, lang) : '-'
            ])}
          />
          <p className="mt-2 text-[11px] text-mist">{L(lang, 'Satış fiyatı olan ürünler folyoda "Ürün (stoktan)" ile misafire satılır ve stoktan düşer. Alış faturasındaki stok satırları otomatik girer.', 'Items with a price can be sold on the folio; purchase invoice lines add stock automatically.')}</p>
        </Card>
        <div className="space-y-4 lg:col-span-2">
          {canWrite && (
            <Card title={item ? `${item.name} · ${L(lang, 'hareket', 'movement')}` : L(lang, 'Hareket için ürün seçin', 'Pick an item')}>
              <form onSubmit={move} className="grid gap-2">
                <Field label={L(lang, 'Tür', 'Type')}>
                  <select name="kind" className={inputCls}>
                    <option value="IN">{L(lang, 'Giriş (faturasız)', 'In (no invoice)')}</option>
                    <option value="CONSUME">{L(lang, 'Kullanım (otel içi)', 'Used in-house')}</option>
                    <option value="WASTE">{L(lang, 'Fire / bozuk', 'Waste')}</option>
                    <option value="COUNT">{L(lang, 'Sayım (sayılan miktar)', 'Count (counted qty)')}</option>
                  </select>
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label={L(lang, 'Miktar', 'Quantity')}><input name="quantity" inputMode="decimal" required className={inputCls} /></Field>
                  <Field label={L(lang, 'Birim maliyet (giriş)', 'Unit cost (in)')}><input name="unit_cost" inputMode="decimal" className={inputCls} /></Field>
                </div>
                <Field label={L(lang, 'Not', 'Note')}><input name="note" maxLength={200} className={inputCls} /></Field>
                <button type="submit" className="btn-gold" disabled={a.busy || !selected}>{L(lang, 'Kaydet', 'Save')}</button>
              </form>
            </Card>
          )}
          {item && (
            <Card title={L(lang, 'Hareket geçmişi', 'History')}>
              <Table
                empty={L(lang, 'Hareket yok.', 'No movements.')}
                head={[L(lang, 'Tarih', 'Date'), L(lang, 'Tür', 'Type'), L(lang, 'Miktar', 'Qty'), L(lang, 'Not', 'Note')]}
                right={[2]}
                rows={moves.map((m) => [formatDate(m.movement_date, lang), t2(MOVE, m.kind, lang),
                  <span key="q" className={m.quantity < 0 ? 'text-rose-400' : 'text-emerald-400'}>{m.quantity > 0 ? '+' : ''}{qtyFmt(m.quantity, lang)}</span>, m.note ?? ''])}
              />
            </Card>
          )}
        </div>
      </div>
      <Messages notice={a.notice} error={a.error} />
    </div>
  );
}
