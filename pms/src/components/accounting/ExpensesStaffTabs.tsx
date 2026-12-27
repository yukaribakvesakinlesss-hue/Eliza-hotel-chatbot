'use client';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { CashMovement, CashRegister, LedgerAccountBalance, StaffProfile } from '@/types/accounting';
import { STAFF_DEPARTMENTS } from '@/types/accounting';
import { getBrowserClient } from '@/lib/supabase/client';
import { demoAccounting } from '@/lib/demo/accounting';
import { formatDate } from '@/lib/reservations/dates';
import { Card, Field, inputCls, L, Messages, money, parseAmount, ReadOnlyNote, Table, useAction, type Ctx } from './ui';
import { EXPENSE_LABEL, lbl } from './AccountingView';

type Reg = Pick<CashRegister, 'id' | 'name' | 'currency'>;
function useRegisters(ctx: Ctx) {
  const [regs, setRegs] = useState<Reg[]>([]);
  useEffect(() => {
    if (ctx.demo) return;
    const supabase = getBrowserClient();
    if (!supabase) return;
    void supabase.from('cash_registers').select('id, name, currency').eq('property_id', ctx.propertyId).eq('is_active', true).order('sort_order')
      .then(({ data }) => setRegs(data ?? []));
  }, [ctx.demo, ctx.propertyId]);
  return regs;
}

/** Giderler: paid expenses (cash out with expense type and VAT part) plus the latest list. Purchase invoices live under Faturalar. */
export function ExpensesTab({ ctx }: { ctx: Ctx }) {
  const { lang } = ctx;
  const regs = useRegisters(ctx);
  const [rows, setRows] = useState<CashMovement[]>([]);
  const a = useAction();
  const canWrite = !ctx.demo && ctx.admin;
  const load = useCallback(async () => {
    if (ctx.demo) return;
    const supabase = getBrowserClient();
    if (!supabase) return;
    const { data } = await supabase.from('cash_movements').select('*').eq('property_id', ctx.propertyId).not('expense_account', 'is', null).order('id', { ascending: false }).limit(200);
    setRows(data ?? []);
  }, [ctx.demo, ctx.propertyId]);
  useEffect(() => { void load(); }, [load]);
  const reversed = new Set(rows.filter((r) => r.reverses_id !== null).map((r) => r.reverses_id));
  const regName = (id: string) => regs.find((r) => r.id === id)?.name ?? '';

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const amount = parseAmount(f.get('amount'));
    if (!(amount > 0) || !f.get('register')) { a.setError(L(lang, 'Tutar ve kasa seçin.', 'Enter amount and register.')); return; }
    const ok = await a.run({ action: 'expense', registerId: String(f.get('register')), accountCode: String(f.get('account')), amount,
      description: String(f.get('description') ?? '').trim(), vatRate: Number(f.get('vat') ?? 0) / 100, date: String(f.get('date') || ctx.today), idempotencyKey: a.key },
      L(lang, 'Gider kaydedildi, kasadan düşüldü.', 'Expense saved.'), load);
    if (ok) form.reset();
  };

  return (
    <div className="space-y-4">
      <ReadOnlyNote ctx={ctx} />
      <div className="grid gap-4 lg:grid-cols-3">
        {canWrite && (
          <Card title={L(lang, 'Gider gir (ödendi)', 'Record a paid expense')}>
            <form onSubmit={submit} className="grid gap-2">
              <Field label={L(lang, 'Gider türü', 'Expense type')}>
                <select name="account" className={inputCls}>
                  {Object.keys(EXPENSE_LABEL).filter((k) => k.startsWith('EXP_') && k !== 'EXP_PAYROLL').map((k) => <option key={k} value={k}>{lbl(EXPENSE_LABEL, k, lang)}</option>)}
                </select>
              </Field>
              <Field label={L(lang, 'Ödendiği kasa', 'Paid from')}>
                <select name="register" required className={inputCls} defaultValue=""><option value="">{L(lang, 'Seçin', 'Select')}</option>{regs.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.currency}</option>)}</select>
              </Field>
              <div className="grid grid-cols-[1fr_90px] gap-2">
                <Field label={L(lang, 'Tutar (KDV dahil)', 'Amount (incl. VAT)')}><input name="amount" inputMode="decimal" required className={inputCls} /></Field>
                <Field label="KDV"><select name="vat" className={inputCls} defaultValue="20">{['0', '1', '10', '20'].map((v) => <option key={v} value={v}>%{v}</option>)}</select></Field>
              </div>
              <Field label={L(lang, 'Tarih', 'Date')}><input name="date" type="date" defaultValue={ctx.today} max={ctx.today} className={inputCls} /></Field>
              <Field label={L(lang, 'Açıklama (fiş no, firma)', 'Description (receipt no, vendor)')}><input name="description" required maxLength={200} className={inputCls} /></Field>
              <button type="submit" className="btn-gold" disabled={a.busy}>{L(lang, 'Kaydet', 'Save')}</button>
            </form>
            <p className="mt-2 text-[11px] text-mist">{L(lang, 'Faturalı ve vadeli alımları "Faturalar > Alış faturası" ile girin; o zaman tedarikçi carisine borç yazılır ve stok güncellenir.', 'Enter supplier invoices on credit under Invoices > Purchase.')}</p>
          </Card>
        )}
        <Card title={L(lang, 'Son giderler', 'Recent expenses')} className={canWrite ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <Table
            empty={ctx.demo ? L(lang, 'Demo modunda gider listesi boştur.', 'No expenses in demo.') : L(lang, 'Gider yok.', 'No expenses.')}
            head={[L(lang, 'Tarih', 'Date'), L(lang, 'Tür', 'Type'), L(lang, 'Açıklama', 'Description'), L(lang, 'Kasa', 'Register'), 'KDV', L(lang, 'Tutar', 'Amount'), '']}
            right={[4, 5]}
            rows={rows.map((r) => [
              formatDate(r.movement_date, lang), lbl(EXPENSE_LABEL, r.expense_account ?? '', lang),
              <span key="d" className={reversed.has(r.id) || r.kind === 'REVERSAL' ? 'line-through opacity-60' : ''}>{r.description}</span>,
              regName(r.register_id), money(r.vat_amount ?? 0, ctx.currency, lang), money(-r.amount, ctx.currency, lang),
              canWrite && r.kind === 'EXPENSE' && !reversed.has(r.id)
                ? <button key="x" type="button" className="text-[11px] text-rose-400 hover:underline" disabled={a.busy} onClick={() => void a.run({ action: 'cash_reverse', movementId: r.id }, L(lang, 'Gider iptal edildi.', 'Expense reversed.'), load)}>{L(lang, 'Ters kayıt', 'Reverse')}</button>
                : ''
            ])}
          />
        </Card>
      </div>
      <Messages notice={a.notice} error={a.error} />
    </div>
  );
}

const DEPT: Record<string, [string, string]> = {
  FRONT_OFFICE: ['Ön büro', 'Front office'], HOUSEKEEPING: ['Kat hizmetleri', 'Housekeeping'], KITCHEN: ['Mutfak', 'Kitchen'], SERVICE: ['Servis', 'Service'],
  MAINTENANCE: ['Teknik', 'Maintenance'], MANAGEMENT: ['Yönetim', 'Management'], OTHER: ['Diğer', 'Other']
};

/** Personel: staff cards (cari kind STAFF + profile), monthly payroll accrual and salary / advance payments. */
export function StaffTab({ ctx }: { ctx: Ctx }) {
  const { lang } = ctx;
  const regs = useRegisters(ctx);
  const [staff, setStaff] = useState<(LedgerAccountBalance & { profile?: StaffProfile })[]>([]);
  const [showNew, setShowNew] = useState(false);
  const a = useAction();
  const canWrite = !ctx.demo && ctx.admin;
  const month = `${ctx.today.slice(0, 7)}-01`;

  const load = useCallback(async () => {
    if (ctx.demo) { setStaff(demoAccounting(ctx.today).accounts.filter((x) => x.kind === 'STAFF')); return; }
    const supabase = getBrowserClient();
    if (!supabase) return;
    const [{ data: b }, { data: p }] = await Promise.all([
      supabase.from('ledger_account_balances').select('*').eq('property_id', ctx.propertyId).eq('kind', 'STAFF').order('name'),
      supabase.from('staff_profiles').select('*').eq('property_id', ctx.propertyId)
    ]);
    const prof = new Map((p ?? []).map((x) => [x.account_id, x]));
    setStaff((b ?? []).map((x) => ({ ...x, profile: prof.get(x.account_id) })));
  }, [ctx.demo, ctx.propertyId, ctx.today]);
  useEffect(() => { void load(); }, [load]);

  const create = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const data: Record<string, unknown> = {};
    for (const k of ['name', 'position', 'department', 'start_date', 'phone', 'email', 'iban', 'tax_number']) { const v = String(f.get(k) ?? '').trim(); if (v) data[k] = v; }
    const sal = parseAmount(f.get('monthly_salary'));
    if (sal > 0) data.monthly_salary = String(sal);
    const ok = await a.run({ action: 'staff_upsert', propertyId: ctx.propertyId, data }, L(lang, 'Personel kartı açıldı.', 'Staff card created.'), async () => { setShowNew(false); await load(); });
    if (ok) form.reset();
  };
  const payroll = (id: string) => a.run({ action: 'payroll', accountId: id, period: month }, L(lang, 'Bu ayın maaşı tahakkuk etti (personele borç yazıldı).', 'Payroll accrued for this month.'), load);
  const pay = async (id: string, e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const amount = parseAmount(f.get('amount'));
    if (!(amount > 0) || !f.get('register')) { a.setError(L(lang, 'Tutar ve kasa seçin.', 'Enter amount and register.')); return; }
    const ok = await a.run({ action: 'staff_pay', accountId: id, amount, registerId: String(f.get('register')), kind: String(f.get('kind')), date: ctx.today, idempotencyKey: a.key },
      L(lang, 'Ödeme kaydedildi.', 'Payment saved.'), load);
    if (ok) form.reset();
  };

  return (
    <div className="space-y-4">
      <ReadOnlyNote ctx={ctx} />
      {canWrite && <div className="flex justify-end"><button type="button" className="btn-gold px-4 py-1.5" onClick={() => setShowNew((v) => !v)}>{showNew ? L(lang, 'Vazgeç', 'Cancel') : L(lang, '+ Personel ekle', '+ Add staff')}</button></div>}
      {showNew && canWrite && (
        <Card title={L(lang, 'Yeni personel', 'New staff member')}>
          <form onSubmit={create} className="grid gap-2 sm:grid-cols-4">
            <Field label={L(lang, 'Ad soyad', 'Full name')} wide><input name="name" required minLength={2} maxLength={200} className={inputCls} /></Field>
            <Field label={L(lang, 'Görev', 'Position')}><input name="position" maxLength={80} className={inputCls} /></Field>
            <Field label={L(lang, 'Departman', 'Department')}><select name="department" className={inputCls}>{STAFF_DEPARTMENTS.map((d) => <option key={d} value={d}>{lbl(DEPT, d, lang)}</option>)}</select></Field>
            <Field label={L(lang, 'İşe giriş', 'Start date')}><input name="start_date" type="date" className={inputCls} /></Field>
            <Field label={L(lang, 'Aylık net maaş', 'Monthly salary')}><input name="monthly_salary" inputMode="decimal" className={inputCls} /></Field>
            <Field label={L(lang, 'Telefon', 'Phone')}><input name="phone" maxLength={30} className={inputCls} /></Field>
            <Field label="IBAN"><input name="iban" maxLength={34} className={inputCls} /></Field>
            <div className="flex items-end justify-end sm:col-span-4"><button type="submit" className="btn-gold" disabled={a.busy}>{L(lang, 'Kaydet', 'Save')}</button></div>
          </form>
          <p className="mt-2 text-[11px] text-mist">{L(lang, 'TC kimlik no ve SGK bilgileri burada tutulmaz; bordro ve SGK bildirimi mali müşavir tarafından yapılır.', 'ID numbers and social security data are not stored here; payroll filings stay with your accountant.')}</p>
        </Card>
      )}
      <Card title={L(lang, 'Personel ve hakediş bakiyeleri', 'Staff and balances')}>
        <Table
          empty={L(lang, 'Personel kartı yok.', 'No staff yet.')}
          head={[L(lang, 'Personel', 'Staff'), L(lang, 'Görev', 'Position'), L(lang, 'Aylık maaş', 'Salary'), L(lang, 'Bakiye', 'Balance'), L(lang, 'İşlem', 'Actions')]}
          right={[2, 3]}
          rows={staff.map((s) => [
            <span key="n">{s.name}<span className="ml-1 text-[10.5px] text-mist">· {s.code}</span></span>,
            [s.profile?.position, s.profile?.department ? lbl(DEPT, s.profile.department, lang) : null].filter(Boolean).join(' · ') || '-',
            s.profile?.monthly_salary ? money(s.profile.monthly_salary, ctx.currency, lang) : '-',
            <span key="b" className={s.balance < 0 ? 'text-sky-300' : s.balance > 0 ? 'text-amber-300' : ''}>{money(s.balance, ctx.currency, lang)}</span>,
            canWrite ? (
              <div key="a" className="flex flex-wrap items-center gap-2">
                <button type="button" className="btn-line px-2 py-1 text-[11.5px]" disabled={a.busy} onClick={() => void payroll(s.account_id)}>{L(lang, 'Bu ayın maaşını tahakkuk et', 'Accrue this month')}</button>
                <form onSubmit={(e) => void pay(s.account_id, e)} className="flex items-center gap-1">
                  <select name="kind" className="field w-[86px] py-1 text-[12px]"><option value="SALARY">{L(lang, 'Maaş', 'Salary')}</option><option value="ADVANCE">{L(lang, 'Avans', 'Advance')}</option></select>
                  <select name="register" className="field w-[110px] py-1 text-[12px]" defaultValue=""><option value="">{L(lang, 'Kasa', 'Register')}</option>{regs.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
                  <input name="amount" inputMode="decimal" placeholder="0,00" className="field w-[90px] py-1 text-[12px]" />
                  <button type="submit" className="btn-line px-2 py-1 text-[11.5px]" disabled={a.busy}>{L(lang, 'Öde', 'Pay')}</button>
                </form>
              </div>
            ) : ''
          ])}
        />
        <p className="mt-2 text-[11px] text-mist">{L(lang, 'Negatif bakiye: otelin personele ödenmemiş maaş borcu. Tahakkuk ayda bir kez yapılır; avans bakiyeden düşer.', 'Negative balance: unpaid salary owed. Accrual once a month; advances reduce it.')}</p>
      </Card>
      <Messages notice={a.notice} error={a.error} />
    </div>
  );
}
