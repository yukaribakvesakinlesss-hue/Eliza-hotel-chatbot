'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { MemberRole, Property } from '@/types/database';
import type { AccountingOverview, PropertyInvoiceSettings } from '@/types/accounting';
import { AppNav } from '@/components/AppNav';
import { PreferenceToggles, usePreferences } from '@/components/Preferences';
import { LABELS } from '@/lib/i18n/labels';
import { getBrowserClient } from '@/lib/supabase/client';
import { addDays } from '@/lib/reservations/dates';
import { demoAccounting } from '@/lib/demo/accounting';
import { Card, Field, inputCls, Kpi, L, Messages, money, ReadOnlyNote, Rows, useAction, type Ctx } from './ui';
import { CashTab } from './CashTab';
import { AccountsTab } from './AccountsTab';
import { InvoicesTab } from './InvoicesTab';
import { ExpensesTab, StaffTab } from './ExpensesStaffTabs';
import { StockTab } from './StockTab';

export const TABS = ['overview', 'cash', 'accounts', 'invoices', 'expenses', 'staff', 'stock', 'settings'] as const;
export type Tab = (typeof TABS)[number];
const TAB_LABEL: Record<Tab, [string, string]> = {
  overview: ['Genel bakış', 'Overview'], cash: ['Kasa ve banka', 'Cash & bank'], accounts: ['Cari hesaplar', 'Accounts'],
  invoices: ['Faturalar', 'Invoices'], expenses: ['Giderler', 'Expenses'], staff: ['Personel', 'Staff'], stock: ['Stok', 'Stock'],
  settings: ['Fatura ayarları', 'Invoice settings']
};
/** Front desk sees what it needs at the desk; payroll, expenses and settings stay with owners / managers. */
const DESK_TABS: Tab[] = ['overview', 'cash', 'accounts', 'invoices', 'stock'];

export function AccountingView({ demo, property, role, today }: { demo: boolean; property: Property; role: MemberRole; today: string }) {
  const { lang } = usePreferences();
  const router = useRouter();
  const sp = useSearchParams();
  const admin = role === 'owner' || role === 'manager';
  const tabs = admin ? [...TABS] : DESK_TABS;
  const requested = sp.get('tab') as Tab | null;
  const tab: Tab = requested && tabs.includes(requested) ? requested : 'overview';
  const ctx: Ctx = { lang, propertyId: property.id, currency: property.currency, today, demo, admin };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6">
      {demo && <div role="status" className="tone tone-amber mb-5 rounded-xl px-4 py-2.5 text-[13px] font-medium">{LABELS[lang].ui.demo}</div>}
      <header className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">AXON PMS · {property.code}</p>
          <h1 className="mt-1 font-display text-[1.7rem] font-semibold tracking-tight text-ink sm:text-[2.1rem]">{property.name}</h1>
          <p className="mt-1 text-[13px] text-mist">{L(lang, 'Muhasebe · ön muhasebe, kasa, cari, fatura', 'Accounting · cash, accounts, invoices')}</p>
        </div>
        <PreferenceToggles />
      </header>
      <AppNav role={role} />
      <div role="tablist" className="noscroll mb-5 flex gap-1 overflow-x-auto border-b border-silver/10 text-[13px]">
        {tabs.map((t) => (
          <button key={t} role="tab" type="button" aria-selected={t === tab} onClick={() => router.push(`/accounting?tab=${t}`)}
            className={`whitespace-nowrap border-b-2 px-3 py-2 font-medium transition ${t === tab ? 'border-gold text-gold' : 'border-transparent text-mist hover:text-ink'}`}>
            {TAB_LABEL[t][lang === 'tr' ? 0 : 1]}
          </button>
        ))}
      </div>
      {tab === 'overview' && <OverviewTab ctx={ctx} />}
      {tab === 'cash' && <CashTab ctx={ctx} />}
      {tab === 'accounts' && <AccountsTab ctx={ctx} />}
      {tab === 'invoices' && <InvoicesTab ctx={ctx} focus={sp.get('invoice')} />}
      {tab === 'expenses' && <ExpensesTab ctx={ctx} />}
      {tab === 'staff' && <StaffTab ctx={ctx} />}
      {tab === 'stock' && <StockTab ctx={ctx} />}
      {tab === 'settings' && <SettingsTab ctx={ctx} property={property} />}
    </div>
  );
}

const REVENUE_LABEL: Record<string, [string, string]> = {
  ROOMS_TRANSIENT: ['Oda geliri', 'Room revenue'], ROOMS_ALLOWANCE: ['Oda indirimleri', 'Room discounts'], ROOMS_NO_SHOW: ['No-show geliri', 'No-show revenue'],
  FB_FOOD: ['Yiyecek', 'Food'], FB_BEVERAGE: ['İçecek', 'Beverage'], OOD_OTHER: ['Diğer hizmetler', 'Other services'], MISC_INCOME: ['Diğer gelirler', 'Misc. income']
};
export const EXPENSE_LABEL: Record<string, [string, string]> = {
  EXP_FB_COST: ['Yiyecek-içecek maliyeti', 'F&B cost'], EXP_SUPPLIES: ['Sarf malzemeleri', 'Supplies'], EXP_LAUNDRY: ['Çamaşırhane', 'Laundry'],
  EXP_UTILITIES: ['Elektrik, su, doğalgaz', 'Utilities'], EXP_MAINTENANCE: ['Bakım-onarım', 'Maintenance'], EXP_PAYROLL: ['Personel maaşları', 'Payroll'],
  EXP_MARKETING: ['Reklam ve pazarlama', 'Marketing'], EXP_ADMIN: ['Genel yönetim', 'Admin'], EXP_RENT: ['Kira', 'Rent'],
  EXP_TAX_FEES: ['Vergi, harç, aidat', 'Taxes & fees'], EXP_OTHER: ['Diğer giderler', 'Other'], ROOMS_COMMISSIONS: ['Kanal komisyonları', 'Channel commissions']
};
export const METHOD_LABEL: Record<string, [string, string]> = {
  CASH: ['Nakit', 'Cash'], CARD: ['Kredi kartı', 'Card'], TRANSFER: ['Havale / EFT', 'Transfer'], CITY_LEDGER: ['Cari hesap', 'City ledger'],
  MAIL_ORDER: ['Mail order', 'Mail order'], OTA: ['Kanal tahsil etti', 'Channel collect'], OTHER: ['Diğer', 'Other']
};
export const lbl = (map: Record<string, [string, string]>, k: string, lang: 'tr' | 'en') => map[k]?.[lang === 'tr' ? 0 : 1] ?? k;

function OverviewTab({ ctx }: { ctx: Ctx }) {
  const { lang, currency } = ctx;
  const monthStart = `${ctx.today.slice(0, 8)}01`;
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(ctx.today);
  const [data, setData] = useState<AccountingOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const m = (n: number) => money(n, data?.currency ?? currency, lang);

  const load = useCallback(async () => {
    setError(null);
    if (ctx.demo) { setData(demoAccounting(ctx.today).overview); return; }
    const supabase = getBrowserClient();
    if (!supabase) return;
    const { data: d, error: e } = await supabase.rpc('accounting_overview', { p_property_id: ctx.propertyId, p_from: from, p_to: to });
    if (e) { setError(e.message.replace(/^[A-Z_]+:\s*/, '')); return; }
    setData(d);
  }, [ctx.demo, ctx.propertyId, ctx.today, from, to]);
  useEffect(() => { void load(); }, [load]);

  const sum = (o: Record<string, number> | undefined) => Object.values(o ?? {}).reduce((s, v) => s + Number(v), 0);
  const revenue = sum(data?.revenue);
  const expenses = sum(data?.expenses);
  const cashTotal = (data?.cash ?? []).reduce((s, c) => s + Number(c.base_balance), 0);

  return (
    <div className="space-y-4">
      <form className="flex flex-wrap items-end gap-2" onSubmit={(e: FormEvent) => { e.preventDefault(); void load(); }}>
        <Field label={L(lang, 'Başlangıç', 'From')}><input type="date" className={`${inputCls} w-[150px]`} value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label={L(lang, 'Bitiş (dahil)', 'To (incl.)')}><input type="date" className={`${inputCls} w-[150px]`} value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        <button type="button" className="btn-line px-3 py-1.5" onClick={() => { setFrom(monthStart); setTo(ctx.today); }}>{L(lang, 'Bu ay', 'This month')}</button>
        <button type="button" className="btn-line px-3 py-1.5" onClick={() => { setFrom(addDays(ctx.today, -29)); setTo(ctx.today); }}>{L(lang, 'Son 30 gün', 'Last 30 days')}</button>
      </form>
      {error && <p role="alert" className="tone tone-rose rounded-xl px-3 py-2 text-[12.5px]">{error}</p>}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label={L(lang, 'Net gelir (vergi hariç)', 'Net revenue (excl. tax)')} value={m(revenue)} />
            <Kpi label={L(lang, 'Giderler (KDV hariç)', 'Expenses (excl. VAT)')} value={m(expenses)} />
            <Kpi label={L(lang, 'Brüt faaliyet sonucu', 'Gross operating result')} value={m(revenue - expenses)} sub={L(lang, 'gelir − gider (amortisman ve vergi öncesi)', 'revenue − expenses (before depreciation and tax)')} />
            <Kpi label={L(lang, 'Kasa + banka', 'Cash + bank')} value={m(cashTotal)} sub={L(lang, 'tüm kasaların bugünkü toplamı', 'all registers today')} />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Card title={L(lang, 'Gelirler', 'Revenue')}>
              <Rows rows={[
                ...Object.entries(data.revenue).map(([k, v]) => [k.startsWith('INVOICE_') ? `${lbl(REVENUE_LABEL, k.slice(8), lang)} (${L(lang, 'fatura', 'invoice')})` : lbl(REVENUE_LABEL, k, lang), m(v)] as [string, string]),
                [L(lang, 'Toplam', 'Total'), m(revenue), 'strong'],
                [L(lang, 'KDV (tahsil edilen)', 'VAT collected'), m(Number(data.taxes.TAX_VAT ?? 0))],
                [L(lang, 'Konaklama vergisi', 'Lodging tax'), m(Number(data.taxes.TAX_LODGING ?? 0))]
              ]} />
            </Card>
            <Card title={L(lang, 'Giderler', 'Expenses')}>
              <Rows rows={[
                ...Object.entries(data.expenses).map(([k, v]) => [lbl(EXPENSE_LABEL, k, lang), m(v)] as [string, string]),
                [L(lang, 'Toplam', 'Total'), m(expenses), 'strong']
              ]} />
            </Card>
            <Card title={L(lang, 'Tahsilatlar (ödeme tipine göre)', 'Collections by payment type')}>
              <Rows rows={[
                ...Object.entries(data.collections).map(([k, v]) => [lbl(METHOD_LABEL, k, lang), m(v)] as [string, string]),
                [L(lang, 'Toplam', 'Total'), m(sum(data.collections)), 'strong']
              ]} />
            </Card>
            <Card title={L(lang, 'Kasalar', 'Registers')}>
              <Rows rows={data.cash.map((c) => [c.name, money(c.balance, c.currency, lang)] as [string, string])} />
            </Card>
            <Card title={L(lang, 'Alacak / borç', 'Receivables / payables')}>
              <Rows rows={[
                [L(lang, 'Carilerden alacak', 'Receivable from accounts'), m(data.receivables)],
                [L(lang, 'Carilere borç', 'Payable to accounts'), m(data.payables)],
                [L(lang, 'Açık folyo bakiyeleri (misafir)', 'Open guest folio balances'), m(data.open_guest_balances)]
              ]} />
            </Card>
            <Card title={L(lang, 'Faturalar', 'Invoices')}>
              <Rows rows={[
                [L(lang, 'Kesilen satış faturası', 'Sales invoices issued'), `${data.invoices.sales_count} · ${m(data.invoices.sales_total)}`],
                [L(lang, 'Girilen alış faturası', 'Purchase invoices'), `${data.invoices.purchase_count} · ${m(data.invoices.purchase_total)}`],
                [L(lang, 'Faturası kesilmemiş konaklama', 'Stays not invoiced yet'), String(data.invoices.uninvoiced_stays), data.invoices.uninvoiced_stays > 0 ? 'gold' : undefined],
                [L(lang, 'Entegratör sorunu olan fatura', 'Invoices with integrator issues'), String(data.invoices.provider_problems), data.invoices.provider_problems > 0 ? 'gold' : undefined]
              ]} />
            </Card>
          </div>
          <p className="text-[11.5px] text-mist">{L(lang,
            'Ön muhasebe özetidir; resmi defter ve beyanname için mali müşavirinize kesilen fatura listesini ve kasa hareketlerini verin. Kur farkı ve amortisman hesaplanmaz.',
            'Management summary; give your accountant the invoice list and cash movements for the official books. FX differences and depreciation are not calculated.')}</p>
        </>
      )}
    </div>
  );
}

const PROVIDERS: PropertyInvoiceSettings['einvoice_provider'][] = ['NONE', 'DEMO', 'UYUMSOFT', 'IZIBIZ', 'EDM', 'LOGO', 'TURKCELL', 'OTHER'];

function SettingsTab({ ctx, property }: { ctx: Ctx; property: Property }) {
  const { lang } = ctx;
  const router = useRouter();
  const a = useAction();
  const disabled = ctx.demo || !ctx.admin;
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body: Record<string, unknown> = { action: 'settings', propertyId: ctx.propertyId };
    for (const k of ['legal_name', 'tax_office', 'tax_number', 'address_line', 'invoice_prefix_efatura', 'invoice_prefix_earsiv', 'invoice_prefix_paper', 'einvoice_provider'])
      body[k] = String(f.get(k) ?? '').trim();
    await a.run(body, L(lang, 'Fatura ayarları kaydedildi.', 'Invoice settings saved.'), () => router.refresh());
  };
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title={L(lang, 'Otelin fatura bilgileri', 'Hotel invoice details')}>
        <ReadOnlyNote ctx={ctx} />
        <form onSubmit={submit} className="mt-2 grid gap-2 sm:grid-cols-2">
          <Field label={L(lang, 'Ticari unvan', 'Legal name')} wide><input name="legal_name" defaultValue={property.legal_name ?? ''} maxLength={200} className={inputCls} disabled={disabled} /></Field>
          <Field label={L(lang, 'Vergi dairesi', 'Tax office')}><input name="tax_office" defaultValue={property.tax_office ?? ''} maxLength={80} className={inputCls} disabled={disabled} /></Field>
          <Field label={L(lang, 'Vergi no / TCKN', 'Tax number')}><input name="tax_number" defaultValue={property.tax_number ?? ''} inputMode="numeric" pattern="[0-9]{10,11}" className={inputCls} disabled={disabled} /></Field>
          <Field label={L(lang, 'Adres', 'Address')} wide><input name="address_line" defaultValue={property.address_line ?? ''} maxLength={400} className={inputCls} disabled={disabled} /></Field>
          <Field label={L(lang, 'e-Fatura seri', 'e-Invoice series')}><input name="invoice_prefix_efatura" defaultValue={property.invoice_prefix_efatura} maxLength={3} className={inputCls} disabled={disabled} /></Field>
          <Field label={L(lang, 'e-Arşiv seri', 'e-Archive series')}><input name="invoice_prefix_earsiv" defaultValue={property.invoice_prefix_earsiv} maxLength={3} className={inputCls} disabled={disabled} /></Field>
          <Field label={L(lang, 'Kâğıt fatura seri', 'Paper invoice series')}><input name="invoice_prefix_paper" defaultValue={property.invoice_prefix_paper} maxLength={3} className={inputCls} disabled={disabled} /></Field>
          <Field label={L(lang, 'e-Fatura entegratörü', 'e-Invoice integrator')}>
            <select name="einvoice_provider" defaultValue={property.einvoice_provider} className={inputCls} disabled={disabled}>
              {PROVIDERS.map((p) => <option key={p} value={p}>{p === 'NONE' ? L(lang, 'Henüz yok', 'None yet') : p === 'DEMO' ? L(lang, 'Deneme (gönderim yok)', 'Test (nothing sent)') : p}</option>)}
            </select>
          </Field>
          {!disabled && <div className="sm:col-span-2 flex justify-end"><button type="submit" className="btn-gold" disabled={a.busy}>{a.busy ? '…' : L(lang, 'Kaydet', 'Save')}</button></div>}
        </form>
        <Messages notice={a.notice} error={a.error} />
      </Card>
      <Card title={L(lang, 'e-Fatura / e-Arşiv nasıl çalışır?', 'How e-invoicing works')}>
        <ol className="list-decimal space-y-1.5 pl-5 text-[13px] text-ink">
          <li>{L(lang, 'Otel, GİB lisanslı bir özel entegratörle (ör. Uyumsoft, İzibiz, EDM, Logo, Turkcell) sözleşme yapar; kontör ücretini otel öder.', 'The hotel signs with a GİB-licensed integrator and pays its fees.')}</li>
          <li>{L(lang, 'Entegratörün verdiği API adresi ve anahtarı, AXON sunucu ayarlarına güvenli şekilde girilir (sohbet veya e-postayla paylaşılmaz).', 'The integrator API address and key are entered in the AXON server settings (never shared by chat or e-mail).')}</li>
          <li>{L(lang, 'Folyodan "Fatura kes" → taslak oluşur → "Kes" ile numara alır → "Entegratöre gönder" ile GİB\'e iletilir.', 'Folio "Create invoice" → draft → "Issue" assigns the number → "Send" submits it.')}</li>
          <li>{L(lang, 'Alıcının vergi numarası varsa ve e-fatura mükellefiyse e-Fatura, değilse e-Arşiv kesilir.', 'Registered e-invoice buyers get an e-Fatura, everyone else an e-Arşiv.')}</li>
          <li>{L(lang, 'Entegratör bağlanana kadar her fatura için UBL-TR XML dosyası indirilebilir; entegratör portalına elle yüklenebilir.', 'Until connected, each invoice can be downloaded as UBL-TR XML and uploaded at the integrator portal.')}</li>
        </ol>
        <p className="mt-3 text-[11.5px] text-mist">{L(lang, 'Konaklama vergisi ve KDV oranlarını mali müşavirinizle doğrulayın.', 'Confirm VAT and lodging tax rates with your accountant.')}</p>
      </Card>
    </div>
  );
}
