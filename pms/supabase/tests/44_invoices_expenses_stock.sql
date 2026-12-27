-- =====================================================================
-- AXON PMS · Invoices, expenses, staff and stock tests
-- Runs after 42_accounting in the same database (reuses its users, registers and rates).
-- =====================================================================
\set QUIET on
create temp table _results (n serial, name text, ok boolean, detail text);
grant all on _results to public;
grant all on sequence _results_n_seq to public;
create or replace function pg_temp.check(p_name text, p_ok boolean, p_detail text default null) returns void language sql as $$
  insert into _results (name, ok, detail) values (p_name, coalesce(p_ok, false), p_detail);
$$;
create or replace function pg_temp.try(p_sql text) returns text language plpgsql as $$
begin execute p_sql; return null; exception when others then return sqlerrm; end $$;
\o /dev/null

\set PROP '00000000-0000-4000-a000-000000000101'
\set ORG '00000000-0000-4000-a000-000000000001'
\set OWNER '11111111-1111-4111-8111-111111111111'
\set FD '22222222-2222-4222-8222-222222222222'
\set HK '33333333-3333-4333-8333-333333333333'
\set OTHER '44444444-4444-4444-8444-444444444444'

select (now() at time zone 'Europe/Istanbul')::date as today \gset
select extract(year from :'today'::date)::int as yr \gset

create temp table _free as
  select r.id, row_number() over (order by r.number) k from public.rooms r
  where r.property_id = :'PROP' and r.maintenance_status = 'OPERATIONAL' and r.occupancy_status = 'VACANT' and r.housekeeping_status = 'CLEAN'
    and not exists (select 1 from public.hk_tasks t where t.room_id = r.id and t.status in ('DIRTY', 'IN_PROGRESS', 'INSPECTION_REQUIRED'))
    and not exists (select 1 from public.reservations x where x.room_id = r.id and x.status not in ('CANCELLED', 'NO_SHOW')
                    and x.stay && daterange(:'today'::date - 3, :'today'::date + 4));
grant select on _free to public;
select id as ra from _free where k = 1 \gset
select id as rb from _free where k = 2 \gset
select id as rc from _free where k = 3 \gset
select pg_temp.check('setup: 4 free, clean rooms', (select count(*) from _free) >= 4);
select id as reg_cash from public.cash_registers where property_id = :'PROP' and kind = 'CASH' order by sort_order limit 1 \gset
select id as reg_bank from public.cash_registers where property_id = :'PROP' and kind = 'BANK' order by sort_order limit 1 \gset

-- ---------- a two-night stay with a discount and an extra ----------
set role authenticated;
select set_config('request.jwt.claim.sub', :'FD', false);
select id as res1 from public.create_reservation(:'PROP', :'ra', :'today'::date, :'today'::date + 2, 2, 0, 'Fatura Misafir',
  'fatura.misafir@example.com', null, null, 'phone', 'CONFIRMED', null, 100, 'DIRECT') \gset
select public.set_reservation_status(:'res1', 'CHECKED_IN');
select public.post_room_charges(:'res1');
select public.post_folio_transaction(:'res1', 'DISCOUNT', 30, 'Sadakat indirimi');
select public.post_folio_transaction(:'res1', 'EXTRA', 50, 'Akşam yemeği', 'FB_FOOD', null, 0.10);
-- the second night as the night audit would post it tomorrow (internal helper, database owner only)
reset role;
select app_private.post_room_nights(:'res1', :'today'::date, :'today'::date + 1);
set role authenticated;
select set_config('request.jwt.claim.sub', :'FD', false);
select sum(amount) as folio_charges from public.folio_transactions where reservation_id = :'res1' and txn_type not in ('PAYMENT', 'REFUND') \gset
select pg_temp.check('stay: 2 nights 200 − 30 indirim + vergiler + yemek 55 = 245.40', :'folio_charges'::numeric = 245.40, :'folio_charges');

select (public.create_folio_invoice(:'res1')).id as inv1 \gset
select pg_temp.check('folio invoice: draft, e-arşiv by default, buyer = primary guest',
  (select status || ':' || doc_type || ':' || source || ':' || buyer_name || ':' || buyer_email from public.invoices where id = :'inv1')
  = 'DRAFT:E_ARSIV:FOLIO:Fatura Misafir:fatura.misafir@example.com');
select pg_temp.check('folio invoice: room nights grouped into one line (2 GECE × 100, iskonto 30) and the meal on its own line',
  (select string_agg(quantity::int || ' ' || unit || ' × ' || unit_price::numeric(12,2) || ' − ' || discount_amount || ' = ' || net_amount
                     || ' KDV ' || vat_amount || ' KV ' || lodging_tax_amount, ' | ' order by line_no) from public.invoice_lines where invoice_id = :'inv1')
  = '2 GECE × 100.00 − 30.00 = 170.00 KDV 17.00 KV 3.40 | 1 ADET × 50.00 − 0.00 = 50.00 KDV 5.00 KV 0.00');
select pg_temp.check('folio invoice: total equals the folio charges exactly',
  (select grand_total from public.invoices where id = :'inv1') = :'folio_charges'::numeric);
select pg_temp.check('folio invoice: issuing needs the hotel''s legal name and tax number',
  pg_temp.try(format('select public.issue_invoice(%L)', :'inv1')) like 'INV_SELLER_INFO:%');

select set_config('request.jwt.claim.sub', :'OWNER', false);
update public.properties set legal_name = 'Test Otelcilik A.Ş.', tax_office = 'Beşiktaş', tax_number = '1112223334', address_line = 'Test Cad. 1, İstanbul'
 where id = :'PROP';
select set_config('request.jwt.claim.sub', :'FD', false);
select (public.issue_invoice(:'inv1')).number as inv1_no \gset
select pg_temp.check('issue: GİB number AXA + year + 9 digits, ETTN set, no integrator yet → NOT_CONFIGURED',
  :'inv1_no' = 'AXA' || :'yr' || '000000001'
  and (select provider_uuid is not null and provider_status = 'NOT_CONFIGURED' and status = 'ISSUED' from public.invoices where id = :'inv1'));
select pg_temp.check('issue: issuing twice is refused', pg_temp.try(format('select public.issue_invoice(%L)', :'inv1')) like 'INV_NOT_DRAFT:%');
select pg_temp.check('issue: a folio invoice posts nothing to a cari (the stay is paid on the folio)',
  (select ledger_entry_id from public.invoices where id = :'inv1') is null);
select pg_temp.check('the same charges cannot be invoiced twice',
  pg_temp.try(format('select public.create_folio_invoice(%L)', :'res1')) like 'INV_NOTHING_TO_INVOICE:%');
select pg_temp.check('e-fatura needs a buyer tax number',
  pg_temp.try(format($q$select public.create_folio_invoice(%L, '{}', 'E_FATURA')$q$, :'res1')) like 'INV_TAX_NUMBER_REQUIRED:%');
select pg_temp.check('front desk cannot cancel an invoice', pg_temp.try(format($q$select public.cancel_invoice(%L, 'x')$q$, :'inv1')) like 'FORBIDDEN:%');

select set_config('request.jwt.claim.sub', :'OWNER', false);
select pg_temp.check('cancel needs a reason', pg_temp.try(format($q$select public.cancel_invoice(%L, '  ')$q$, :'inv1')) like 'INV_REASON_REQUIRED:%');
select public.cancel_invoice(:'inv1', 'Misafir şirket adına istedi');
select pg_temp.check('cancel: invoice cancelled, provider status follows', (select status || ':' || provider_status from public.invoices where id = :'inv1') = 'CANCELLED:CANCELLED');
select (public.create_folio_invoice(:'res1', '{"name":"Deniz Lojistik A.Ş.","tax_number":"9876543210","tax_office":"Kadıköy","is_efatura":true}')).id as inv2 \gset
select pg_temp.check('after cancel the charges can be invoiced again; registered taxpayer → e-fatura',
  (select doc_type || ':' || grand_total from public.invoices where id = :'inv2') = 'E_FATURA:245.40');
select (public.issue_invoice(:'inv2')).number as inv2_no \gset
select pg_temp.check('e-fatura series has its own counter (AXF…001)', :'inv2_no' = 'AXF' || :'yr' || '000000001');
select pg_temp.check('integrator result: a well-formed provider number replaces ours',
  (select number || ':' || provider_status from public.invoice_provider_result(:'inv2', 'ACCEPTED', 'GİB onayladı', 'GIB' || :'yr' || '000000777'))
  = 'GIB' || :'yr' || '000000777:ACCEPTED');
select public.cancel_invoice(:'inv2', 'test');
select pg_temp.check('cancel after GİB acceptance → CANCEL_PENDING (must also be cancelled at the integrator)',
  (select provider_status from public.invoices where id = :'inv2') = 'CANCEL_PENDING');

-- ---------- batch invoice to an agency ----------
select set_config('request.jwt.claim.sub', :'FD', false);
select (public.upsert_ledger_account(:'PROP', '{"kind":"AGENCY","name":"Mavi Tur","tax_number":"5554443332","tax_office":"Muratpaşa","payment_term_days":"15"}')).id as acc_mavi \gset
select id as res2 from public.create_reservation(:'PROP', :'rb', :'today'::date, :'today'::date + 1, 2, 0, 'Acente Misafir A',
  null, null, null, 'phone', 'CONFIRMED', null, 80, 'DIRECT') \gset
select id as res3 from public.create_reservation(:'PROP', :'rc', :'today'::date, :'today'::date + 1, 2, 0, 'Acente Misafir B',
  null, null, null, 'phone', 'CONFIRMED', null, 120, 'DIRECT') \gset
select public.set_reservation_status(:'res2', 'CHECKED_IN');
select public.set_reservation_status(:'res3', 'CHECKED_IN');
select public.post_room_charges(:'res2');
select public.post_room_charges(:'res3');
select public.post_folio_payment(:'res3', 'PAYMENT', 20, 'CASH');
select (public.create_batch_invoice(:'acc_mavi', array[:'res2', :'res3']::uuid[])).id as inv3 \gset
select pg_temp.check('batch: one invoice, two room lines, buyer = agency, due date = today + 15',
  (select count(*) from public.invoice_lines where invoice_id = :'inv3') = 2
  and (select buyer_name || ':' || source || ':' || (due_date - issue_date) from public.invoices where id = :'inv3') = 'Mavi Tur:BATCH:15');
select pg_temp.check('batch: invoice total 224.00 (80 + 120 + taxes)', (select grand_total from public.invoices where id = :'inv3') = 224);
select pg_temp.check('batch: open guest balances moved to the agency (224 − 20 already paid = 204)',
  (select balance from public.ledger_account_balances where account_id = :'acc_mavi') = 204
  and (select sum(amount) from public.folio_transactions where reservation_id in (:'res2', :'res3')) = 0);
select public.issue_invoice(:'inv3');
select pg_temp.check('batch: issuing does not post the agency a second time',
  (select balance from public.ledger_account_balances where account_id = :'acc_mavi') = 204);

-- ---------- manual sales invoice ----------
select (public.create_manual_invoice(:'PROP', jsonb_build_object('direction', 'SALES', 'account_id', :'acc_mavi'),
  '[{"description":"Toplantı salonu kirası","quantity":1,"unit":"HIZMET","unit_price":1000,"vat_rate":0.20,"account_code":"MISC_INCOME"}]')).id as inv4 \gset
select pg_temp.check('manual sales: 1000 + KDV 200', (select net_total || ':' || vat_total || ':' || grand_total from public.invoices where id = :'inv4') = '1000.00:200.00:1200.00');
select public.issue_invoice(:'inv4');
select pg_temp.check('manual sales: issuing debits the cari 1200', (select balance from public.ledger_account_balances where account_id = :'acc_mavi') = 1404);
select pg_temp.check('manual sales: a revenue line cannot use an expense account',
  pg_temp.try(format($q$select public.create_manual_invoice(%L, '{"direction":"SALES","buyer":{"name":"Ali Veli"}}', '[{"description":"x","unit_price":1,"account_code":"EXP_OTHER"}]')$q$, :'PROP')) like 'INV_BAD_ACCOUNT:%');
select pg_temp.check('manual sales: front desk cannot enter a purchase invoice',
  pg_temp.try(format($q$select public.create_manual_invoice(%L, '{"direction":"PURCHASE"}', '[]')$q$, :'PROP')) like 'FORBIDDEN:%');
select pg_temp.check('draft can be deleted, issued cannot',
  pg_temp.try(format('select public.delete_invoice_draft(%L)', :'inv4')) like 'INV_NOT_DRAFT:%');

-- ---------- stock + purchase invoice ----------
select set_config('request.jwt.claim.sub', :'OWNER', false);
select (public.upsert_stock_item(:'PROP', '{"code":"SU-05","name":"Su 0,5 L","category":"MINIBAR","sale_price":"2.50","sale_vat_rate":"0.10","revenue_account":"FB_BEVERAGE","min_quantity":"24"}')).id as item_su \gset
select pg_temp.check('stock: duplicate code refused',
  pg_temp.try(format($q$select public.upsert_stock_item(%L, '{"code":"SU-05","name":"Tekrar"}')$q$, :'PROP')) like 'STOCK_DUPLICATE:%');
select (public.upsert_ledger_account(:'PROP', '{"kind":"SUPPLIER","name":"Toptan Gıda Ltd.","tax_number":"4445556667"}')).id as acc_sup \gset
select pg_temp.check('batch: only agency, channel or company cari can get a batch invoice',
  pg_temp.try(format('select public.create_batch_invoice(%L, array[%L]::uuid[])', :'acc_sup', :'res2')) like 'INV_BAD_ACCOUNT:%');
select (public.create_manual_invoice(:'PROP', jsonb_build_object('direction', 'PURCHASE', 'account_id', :'acc_sup', 'number', 'tgl2026000000123', 'doc_type', 'E_FATURA'),
  jsonb_build_array(jsonb_build_object('description', 'Su 0,5 L koli', 'quantity', 48, 'unit_price', 0.80, 'vat_rate', 0.01, 'account_code', 'EXP_FB_COST', 'stock_item_id', :'item_su'),
                    jsonb_build_object('description', 'Temizlik malzemesi', 'quantity', 1, 'unit_price', 300, 'vat_rate', 0.20, 'account_code', 'EXP_SUPPLIES')))).id as inv5 \gset
select pg_temp.check('purchase: supplier number kept (upper-cased), totals 38.40 + 300 + KDV',
  (select number || ':' || net_total || ':' || vat_total || ':' || grand_total from public.invoices where id = :'inv5') = 'TGL2026000000123:338.40:60.38:398.78');
select public.issue_invoice(:'inv5');
select pg_temp.check('purchase: hotel owes the supplier 398.78, 48 units into stock at 0.80',
  (select balance from public.ledger_account_balances where account_id = :'acc_sup') = -398.78
  and (select quantity || ':' || last_cost from public.stock_levels where item_id = :'item_su') = '48.000:0.8000');
select pg_temp.check('purchase: the same supplier number twice is refused',
  pg_temp.try(format($q$select public.create_manual_invoice(%L, '{"direction":"PURCHASE","account_id":"%s","number":"TGL2026000000123"}', '[{"description":"x","unit_price":1,"account_code":"EXP_OTHER"}]')$q$, :'PROP', :'acc_sup')) like 'INV_DUPLICATE:%');
select public.post_account_cash(:'acc_sup', 'OUT', 398.78, :'reg_bank', null, 'Tedarikçi ödemesi');
select pg_temp.check('supplier paid from the bank: balance 0', (select balance from public.ledger_account_balances where account_id = :'acc_sup') = 0);

-- folio sale of a stock item
select set_config('request.jwt.claim.sub', :'FD', false);
select id as res4 from public.create_reservation(:'PROP', (select id from _free where k = 4), :'today'::date, :'today'::date + 1, 1, 0, 'Minibar Misafir',
  null, null, null, 'phone', 'CONFIRMED', null, 90, 'DIRECT') \gset
select public.set_reservation_status(:'res4', 'CHECKED_IN');
select public.post_folio_item(:'res4', :'item_su', 3) as sale1 \gset
select pg_temp.check('folio sale: 3 × 2.50 = 7.50 + KDV 0.75 on the folio, stock 48 → 45',
  (select amount || ':' || account_code from public.folio_transactions where id = :'sale1') = '7.50:FB_BEVERAGE'
  and (select amount from public.folio_transactions where parent_id = :'sale1') = 0.75
  and (select quantity from public.stock_levels where item_id = :'item_su') = 45);
select public.reverse_folio_transaction(:'sale1', 'yanlış oda');
select pg_temp.check('folio sale reversal puts the items back (45 → 48)', (select quantity from public.stock_levels where item_id = :'item_su') = 48);
select pg_temp.check('front desk records consumption but not a count',
  pg_temp.try(format($q$select public.post_stock_movement(%L, 'CONSUME', 2, 'Lobi')$q$, :'item_su')) is null
  and pg_temp.try(format($q$select public.post_stock_movement(%L, 'COUNT', 40)$q$, :'item_su')) like 'FORBIDDEN:%');
select set_config('request.jwt.claim.sub', :'OWNER', false);
select public.post_stock_movement(:'item_su', 'COUNT', 40, 'Ay sonu sayım');
select pg_temp.check('count: stock set to the counted 40 with one adjustment of −6',
  (select quantity from public.stock_levels where item_id = :'item_su') = 40
  and (select quantity from public.stock_movements where item_id = :'item_su' and kind = 'COUNT') = -6);
select pg_temp.check('count: counting the same quantity again writes nothing',
  (select public.post_stock_movement(:'item_su', 'COUNT', 40)) is null);
select public.cancel_invoice(:'inv5', 'Yanlış tedarikçi');
select pg_temp.check('purchase cancel: supplier entry reversed, the 48 units taken out again',
  (select balance from public.ledger_account_balances where account_id = :'acc_sup') = 398.78
  and (select quantity from public.stock_levels where item_id = :'item_su') = -8);

-- ---------- expenses ----------
select public.post_expense(:'reg_cash', 'EXP_UTILITIES', 120, 'Elektrik faturası (Aralık)', 0.20) as exp1 \gset
select pg_temp.check('expense: −120 from the register, gider hesabı and KDV 20 kept',
  (select amount || ':' || expense_account || ':' || vat_amount || ':' || kind from public.cash_movements where id = :'exp1') = '-120.00:EXP_UTILITIES:20.00:EXPENSE');
select pg_temp.check('expense: needs an expense account', pg_temp.try(format($q$select public.post_expense(%L, 'ROOMS_TRANSIENT', 5, 'x')$q$, :'reg_cash')) like 'EXP_BAD_ACCOUNT:%');
select pg_temp.check('overview: utilities expense counted net of VAT (100)',
  (select (public.accounting_overview(:'PROP', :'today'::date, :'today'::date)->'expenses'->>'EXP_UTILITIES')::numeric) = 100);
select public.reverse_cash_movement(:'exp1', 'mükerrer');
select pg_temp.check('expense reversal nets the report to 0',
  (select (public.accounting_overview(:'PROP', :'today'::date, :'today'::date)->'expenses'->>'EXP_UTILITIES')::numeric) = 0);

-- ---------- staff ----------
select (public.upsert_staff(:'PROP', '{"name":"Ayşe Kaya","position":"Resepsiyonist","department":"FRONT_OFFICE","start_date":"2026-01-01","monthly_salary":"30000"}')).account_id as st1 \gset
select pg_temp.check('staff: card created as a STAFF cari (PRS-0001) with the profile',
  (select code || ':' || kind from public.ledger_accounts where id = :'st1') = 'PRS-0001:STAFF'
  and (select monthly_salary from public.staff_profiles where account_id = :'st1') = 30000);
select public.pay_staff(:'st1', 5000, :'reg_cash', 'ADVANCE', null, null) as adv \gset
select public.post_payroll(:'st1', :'today'::date) as pr1 \gset
select pg_temp.check('payroll: accrual of the month once (−30000), second time refused',
  (select amount from public.ledger_entries where id = :'pr1') = -30000
  and pg_temp.try(format('select public.post_payroll(%L, %L::date)', :'st1', :'today')) like 'PAYROLL_EXISTS:%');
select public.pay_staff(:'st1', 25000, :'reg_bank', 'SALARY') as sal \gset
select pg_temp.check('payroll: advance 5000 + salary 25000 settle the month (balance 0)',
  (select balance from public.ledger_account_balances where account_id = :'st1') = 0
  and (select kind from public.cash_movements where ledger_entry_id = :'sal') = 'SALARY');
select pg_temp.check('payroll: future month refused', pg_temp.try(format('select public.post_payroll(%L, %L::date + 40)', :'st1', :'today')) like 'PAYROLL_BAD_PERIOD:%');
select pg_temp.check('overview: payroll expense 30000 in the month',
  (select (public.accounting_overview(:'PROP', date_trunc('month', :'today'::date)::date, :'today'::date)->'expenses'->>'EXP_PAYROLL')::numeric) = 30000);
select set_config('request.jwt.claim.sub', :'FD', false);
select pg_temp.check('front desk does not see salaries', (select count(*) from public.staff_profiles) = 0);
select pg_temp.check('front desk cannot pay staff', pg_temp.try(format('select public.pay_staff(%L, 1, %L)', :'st1', :'reg_cash')) like 'FORBIDDEN:%');

-- ---------- overview shape ----------
select pg_temp.check('overview: has every section',
  (select public.accounting_overview(:'PROP', :'today'::date - 30, :'today'::date) ?& array['revenue', 'taxes', 'collections', 'expenses', 'cash',
     'receivables', 'payables', 'open_guest_balances', 'invoices']));
select pg_temp.check('overview: period longer than 400 days refused',
  pg_temp.try(format('select public.accounting_overview(%L, %L::date - 500, %L::date)', :'PROP', :'today', :'today')) like 'REPORT_BAD_PERIOD:%');

-- ---------- isolation ----------
select set_config('request.jwt.claim.sub', :'HK', false);
select pg_temp.check('housekeeping: no invoices, stock or staff',
  (select count(*) from public.invoices) = 0 and (select count(*) from public.stock_items) = 0 and (select count(*) from public.staff_profiles) = 0);
select pg_temp.check('housekeeping: cannot open the overview', pg_temp.try(format('select public.accounting_overview(%L, %L::date, %L::date)', :'PROP', :'today', :'today')) like 'FORBIDDEN:%');
select set_config('request.jwt.claim.sub', :'OTHER', false);
select pg_temp.check('tenant B: sees no invoices, lines, stock or staff of tenant A',
  (select count(*) from public.invoices where property_id = :'PROP') = 0 and (select count(*) from public.invoice_lines where property_id = :'PROP') = 0
  and (select count(*) from public.stock_movements where property_id = :'PROP') = 0 and (select count(*) from public.invoice_folio_txns) = 0);
select pg_temp.check('tenant B: cannot invoice or cancel tenant A documents',
  pg_temp.try(format('select public.create_folio_invoice(%L)', :'res2')) like 'RES_NOT_FOUND:%'
  and pg_temp.try(format($q$select public.cancel_invoice(%L, 'x')$q$, :'inv3')) like 'INV_NOT_FOUND:%');
reset role;
select pg_temp.check('stock movements are append-only', pg_temp.try('delete from public.stock_movements') like 'LEDGER_IMMUTABLE:%');

\o
\set QUIET off
select n, case when ok then 'PASS' else 'FAIL' end as result, name, detail from _results order by n;
do $$ declare f int; begin
  select count(*) into f from _results where not ok;
  if f > 0 then raise exception '% test(s) failed', f; end if;
  raise notice 'ALL % INVOICE/EXPENSE/STOCK TESTS PASSED', (select count(*) from _results);
end $$;
