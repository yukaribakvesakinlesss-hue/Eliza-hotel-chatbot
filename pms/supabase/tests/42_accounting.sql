-- =====================================================================
-- AXON PMS · Accounting core tests (kasalar, döviz, cari hesaplar, ödeme tipleri)
-- Runs after 40_finance in the same database (reuses its users and rooms).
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
select currency as base from public.properties where id = :'PROP' \gset

-- a free room for a fresh stay far in the future of other tests' bookings
create temp table _free as
  select r.id, row_number() over (order by r.number) k from public.rooms r
  where r.property_id = :'PROP' and r.maintenance_status = 'OPERATIONAL'
    and not exists (select 1 from public.reservations x where x.room_id = r.id and x.status not in ('CANCELLED', 'NO_SHOW')
                    and x.stay && daterange(:'today'::date - 3, :'today'::date + 3));
grant select on _free to public;
update public.rooms set occupancy_status = 'VACANT', housekeeping_status = 'CLEAN' where id in (select id from _free where k <= 3);
select id as ra from _free where k = 1 \gset
select id as rb from _free where k = 2 \gset
select id as rc from _free where k = 3 \gset
select pg_temp.check('setup: 3 free rooms', (select count(*) from _free) >= 3);

-- ---------- structure ----------
select pg_temp.check('registers: every property gets default registers (Merkez Kasa, Banka, POS, Online)',
  (select string_agg(kind, ',' order by sort_order) from public.cash_registers where property_id = :'PROP' and sort_order <= 4) = 'CASH,BANK,POS,ONLINE');
select pg_temp.check('registers: a newly created property gets its registers too',
  not exists (select 1 from public.properties p where not exists (select 1 from public.cash_registers r where r.property_id = p.id)));
select pg_temp.check('backfill: older cash-type folio payments have exactly one cash movement',
  not exists (select 1 from public.folio_transactions t where t.txn_type in ('PAYMENT', 'REFUND') and t.payment_method in ('CASH', 'CARD', 'TRANSFER')
              and (select count(*) from public.cash_movements m where m.folio_txn_id = t.id) <> 1));

select id as reg_cash from public.cash_registers where property_id = :'PROP' and kind = 'CASH' order by sort_order limit 1 \gset
select id as reg_pos from public.cash_registers where property_id = :'PROP' and kind = 'POS' order by sort_order limit 1 \gset
select id as reg_bank from public.cash_registers where property_id = :'PROP' and kind = 'BANK' order by sort_order limit 1 \gset

-- ---------- permissions ----------
set role authenticated;
select set_config('request.jwt.claim.sub', :'HK', false);
select pg_temp.check('housekeeping: sees no registers, cari cards or ledgers',
  (select count(*) from public.cash_registers) = 0 and (select count(*) from public.ledger_accounts) = 0
  and (select count(*) from public.cash_movements) = 0 and (select count(*) from public.ledger_entries) = 0);
select pg_temp.check('housekeeping: cannot create a cari card',
  pg_temp.try(format($q$select public.upsert_ledger_account(%L, '{"kind":"AGENCY","name":"X Acenta"}')$q$, :'PROP')) like 'FORBIDDEN:%');

-- ---------- exchange rates ----------
select set_config('request.jwt.claim.sub', :'FD', false);
select pg_temp.check('fx: rates saved for the day (TRY, USD)',
  (select public.set_exchange_rates(:'PROP', :'today'::date, '{"TRY": 0.0181, "USD": 0.9215}')) = 2);
select public.set_exchange_rates(:'PROP', :'today'::date, '{"TRY": 0.0180}') as fx2 \gset
select pg_temp.check('fx: saving the same day again updates instead of duplicating',
  :'fx2'::int = 1
  and (select count(*) from public.exchange_rates where property_id = :'PROP' and currency = 'TRY') = 1
  and (select rate from public.exchange_rates where property_id = :'PROP' and currency = 'TRY') = 0.018);
select pg_temp.check('fx: the property currency itself cannot get a rate',
  pg_temp.try(format($q$select public.set_exchange_rates(%L, %L::date, '{"%s": 1}')$q$, :'PROP', :'today', :'base')) like 'FX_BAD_INPUT:%');
select pg_temp.check('fx: zero / text rates are rejected',
  pg_temp.try(format($q$select public.set_exchange_rates(%L, %L::date, '{"GBP": 0}')$q$, :'PROP', :'today')) like 'FX_BAD_INPUT:%'
  and pg_temp.try(format($q$select public.set_exchange_rates(%L, %L::date, '{"GBP": "abc"}')$q$, :'PROP', :'today')) like 'FX_BAD_INPUT:%');

-- ---------- cari cards ----------
select (public.upsert_ledger_account(:'PROP', '{"kind":"AGENCY","name":"Güneş Turizm","tax_office":"Kadıköy","tax_number":"1234567890","email":"Muhasebe@Gunes.example","credit_limit":"5000"}')).id as acc_agency \gset
select (public.upsert_ledger_account(:'PROP', '{"kind":"COMPANY","name":"Deniz Lojistik A.Ş.","tax_number":"9876543210","payment_term_days":"30"}')).id as acc_company \gset
select pg_temp.check('cari: codes follow the kind (ACN-0001, SRK-0001) and e-mail is lowercased',
  (select code from public.ledger_accounts where id = :'acc_agency') = 'ACN-0001'
  and (select code from public.ledger_accounts where id = :'acc_company') = 'SRK-0001'
  and (select email from public.ledger_accounts where id = :'acc_agency') = 'muhasebe@gunes.example');
select pg_temp.check('cari: bad tax number is rejected with a clear message',
  pg_temp.try(format($q$select public.upsert_ledger_account(%L, '{"kind":"COMPANY","name":"Bozuk Şirket","tax_number":"12AB"}')$q$, :'PROP')) like 'ACC_BAD_INPUT:%');
select pg_temp.check('cari: unknown kind is rejected',
  pg_temp.try(format($q$select public.upsert_ledger_account(%L, '{"kind":"BANKA","name":"Yanlış"}')$q$, :'PROP')) like 'ACC_BAD_KIND:%');
select pg_temp.check('cari: channel card needs an existing channel and only one per channel',
  pg_temp.try(format($q$select public.upsert_ledger_account(%L, '{"kind":"CHANNEL","name":"Yok"}')$q$, :'PROP')) like 'ACC_CHANNEL_REQUIRED:%'
  and pg_temp.try(format($q$select public.upsert_ledger_account(%L, '{"kind":"CHANNEL","name":"Airbnb","channel_code":"AIRBNB"}')$q$, :'PROP')) like 'ACC_CHANNEL_REQUIRED:%');
select pg_temp.check('cari: update changes only the given fields',
  (select (public.upsert_ledger_account(:'PROP', '{"phone":"+90 555 000 00 00"}', :'acc_company')).phone) = '+90 555 000 00 00'
  and (select tax_number from public.ledger_accounts where id = :'acc_company') = '9876543210');

-- ---------- a stay paid four ways ----------
select id as res1 from public.create_reservation(:'PROP', :'ra', :'today'::date, :'today'::date + 2, 2, 0, 'Muhasebe Misafir',
  null, null, null, 'phone', 'CONFIRMED', null, 1000, 'DIRECT') \gset
select public.set_reservation_status(:'res1', 'CHECKED_IN');
select public.post_room_charges(:'res1');
select coalesce(sum(amount), 0) as bal0 from public.folio_transactions where reservation_id = :'res1' \gset
select pg_temp.check('stay: tonight posted (1000 + KDV + konaklama vergisi)', :'bal0'::numeric = 1120);

select public.post_folio_payment(:'res1', 'PAYMENT', 200, 'CASH') as p_cash \gset
select pg_temp.check('cash payment: lands in Merkez Kasa as +200 (base and register amount)',
  (select register_id::text || ':' || amount || ':' || base_amount || ':' || kind from public.cash_movements where folio_txn_id = :'p_cash')
  = :'reg_cash' || ':200.00:200.00:FOLIO_PAYMENT');
select pg_temp.check('cash payment: description carries the reservation code',
  (select description from public.cash_movements where folio_txn_id = :'p_cash') like 'R%· Tahsilat');

select public.post_folio_payment(:'res1', 'PAYMENT', 5000, 'CASH', 'TRY') as p_try \gset
select pg_temp.check('foreign currency: 5000 TRY × 0.018 = 90.00 on the folio, original amount and rate kept',
  (select amount || ':' || orig_currency || ':' || orig_amount || ':' || fx_rate from public.folio_transactions where id = :'p_try')
  = '-90.00:TRY:5000.00:0.018000');
select pg_temp.check('foreign currency: description shows the conversion',
  (select description from public.folio_transactions where id = :'p_try') like '%5000.00 TRY × 0.0180%');
select pg_temp.check('foreign currency: a currency without a rate is refused',
  pg_temp.try(format($q$select public.post_folio_payment(%L, 'PAYMENT', 10, 'CASH', 'GBP')$q$, :'res1')) like 'FX_RATE_MISSING:%');

select public.post_folio_payment(:'res1', 'PAYMENT', 100, 'MAIL_ORDER') as p_mo \gset
select pg_temp.check('mail order: settles to its own account and goes to the POS register',
  (select account_code from public.folio_transactions where id = :'p_mo') = 'SETTLEMENT_MAIL_ORDER'
  and (select register_id from public.cash_movements where folio_txn_id = :'p_mo') = :'reg_pos');

select pg_temp.check('city ledger: refused without a cari',
  pg_temp.try(format($q$select public.post_folio_payment(%L, 'PAYMENT', 10, 'CITY_LEDGER')$q$, :'res1')) like 'ACC_REQUIRED:%');
select pg_temp.check('city ledger: a cari is not accepted for a cash payment',
  pg_temp.try(format($q$select public.post_folio_payment(%L, 'PAYMENT', 10, 'CASH', null, null, %L)$q$, :'res1', :'acc_company')) like 'ACC_NOT_ALLOWED:%');
select public.post_folio_payment(:'res1', 'PAYMENT', 0, 'CITY_LEDGER', null, null, :'acc_company', null, null, true) as p_cl \gset
select pg_temp.check('city ledger "tüm borcu öde": the whole open balance (730.00) moves to the company',
  (select amount from public.folio_transactions where id = :'p_cl') = -730
  and (select amount || ':' || kind from public.ledger_entries where folio_txn_id = :'p_cl') = '730.00:FOLIO_TRANSFER'
  and not exists (select 1 from public.cash_movements where folio_txn_id = :'p_cl'));
select pg_temp.check('folio: balance is now 0', (select sum(amount) from public.folio_transactions where reservation_id = :'res1') = 0);
select pg_temp.check('"tüm borcu öde" with nothing due is refused',
  pg_temp.try(format($q$select public.post_folio_payment(%L, 'PAYMENT', 0, 'CASH', null, null, null, null, null, true)$q$, :'res1')) like 'FOLIO_NOTHING_DUE:%');
select pg_temp.check('company balance: 730.00 owed to the hotel',
  (select balance from public.ledger_account_balances where account_id = :'acc_company') = 730);

-- idempotency
select public.post_folio_payment(:'res1', 'REFUND', 50, 'CASH', null, null, null, null, null, false, 'pay-key-0001') as rf1 \gset
select public.post_folio_payment(:'res1', 'REFUND', 50, 'CASH', null, null, null, null, null, false, 'pay-key-0001') as rf2 \gset
select pg_temp.check('idempotency: the same key returns the same payment, nothing posted twice',
  :'rf1' = :'rf2' and (select count(*) from public.folio_transactions where idempotency_key = 'pay-key-0001') = 1);
select pg_temp.check('idempotency: the same key with another amount is refused',
  pg_temp.try(format($q$select public.post_folio_payment(%L, 'REFUND', 49, 'CASH', null, null, null, null, null, false, 'pay-key-0001')$q$, :'res1')) like 'FOLIO_IDEMPOTENCY_MISMATCH:%');
select pg_temp.check('refund: goes out of the register as −50',
  (select m.amount || ':' || m.kind from public.cash_movements m join public.folio_transactions t on t.id = m.folio_txn_id
    where t.idempotency_key = 'pay-key-0001') = '-50.00:FOLIO_REFUND');

-- reversal mirrors the linked movement
select public.reverse_folio_transaction(:'p_cl', 'yanlış cari') as rev_cl \gset
select pg_temp.check('reversal: undoing the city-ledger transfer clears the company balance',
  (select balance from public.ledger_account_balances where account_id = :'acc_company') = 0
  and (select kind from public.ledger_entries where folio_txn_id = :'rev_cl') = 'REVERSAL');
select public.reverse_folio_transaction(:'p_cash') as rev_cash \gset
select pg_temp.check('reversal: undoing the cash payment writes −200 to the same register',
  (select register_id::text || ':' || amount || ':' || kind from public.cash_movements where folio_txn_id = :'rev_cash')
  = :'reg_cash' || ':-200.00:REVERSAL');
select pg_temp.check('ledgers are append-only: cash movements cannot be edited',
  pg_temp.try(format('update public.cash_movements set amount = 1 where folio_txn_id = %s', :'p_try')) is not null);
reset role;
select pg_temp.check('ledgers are append-only even for the database owner (update, delete)',
  pg_temp.try('update public.ledger_entries set amount = 1') like 'LEDGER_IMMUTABLE:%'
  and pg_temp.try('delete from public.cash_movements') like 'LEDGER_IMMUTABLE:%');

-- ---------- old RPC keeps working ----------
set role authenticated;
select set_config('request.jwt.claim.sub', :'FD', false);
select public.post_folio_transaction(:'res1', 'PAYMENT', 30, 'Eski yol', null, null, null, 'CARD') as p_old \gset
select pg_temp.check('old post_folio_transaction: card payment still works and goes to POS',
  (select register_id from public.cash_movements where folio_txn_id = :'p_old') = :'reg_pos');
select pg_temp.check('old post_folio_transaction: city ledger needs the new payment dialog',
  pg_temp.try(format($q$select public.post_folio_transaction(%L, 'PAYMENT', 5, null, null, null, null, 'CITY_LEDGER')$q$, :'res1')) like 'FOLIO_BAD_METHOD:%');

-- ---------- OTA collect goes to the channel account ----------
select id as res2 from public.create_reservation(:'PROP', :'rb', :'today'::date, :'today'::date + 1, 2, 0, 'Booking Misafir',
  null, null, null, 'ota', 'CONFIRMED', null, 500, 'BOOKING') \gset
select public.set_reservation_status(:'res2', 'CHECKED_IN');
select public.post_room_charges(:'res2');
select public.post_folio_payment(:'res2', 'PAYMENT', 0, 'OTA', null, null, null, null, null, true) as p_ota \gset
select pg_temp.check('OTA collect: a channel cari is created on first use (KNL-0001 · Booking.com)',
  (select code || ':' || kind || ':' || channel_code from public.ledger_accounts where property_id = :'PROP' and channel_code = 'BOOKING') = 'KNL-0001:CHANNEL:BOOKING');
select pg_temp.check('OTA collect: Booking owes the hotel the stay (560.00)',
  (select b.balance from public.ledger_account_balances b join public.ledger_accounts a on a.id = b.account_id where a.channel_code = 'BOOKING' and a.property_id = :'PROP') = 560);

-- ---------- reservation billing ----------
select pg_temp.check('billing: agency-paid needs an agency card',
  pg_temp.try(format($q$select public.set_reservation_billing(%L, 'AGENCY', %L)$q$, :'res2', :'acc_company')) like 'RES_BAD_BILLING:%');
select pg_temp.check('billing: company-paid with the company card is saved',
  (select payment_responsibility || ':' || billing_account_id from public.set_reservation_billing(:'res1', 'COMPANY', :'acc_company'))
  = 'COMPANY:' || :'acc_company');
select pg_temp.check('billing: channel-paid picks the channel card automatically',
  (select a.channel_code from public.set_reservation_billing(:'res2', 'CHANNEL') r join public.ledger_accounts a on a.id = r.billing_account_id) = 'BOOKING');

-- ---------- credit limit ----------
select id as res3 from public.create_reservation(:'PROP', :'rc', :'today'::date, :'today'::date + 1, 1, 0, 'Limit Misafir',
  null, null, null, 'phone', 'CONFIRMED', null, 6000, 'DIRECT') \gset
select public.set_reservation_status(:'res3', 'CHECKED_IN');
select public.post_room_charges(:'res3');
select pg_temp.check('credit limit: moving 6720 to an agency with a 5000 limit is refused',
  pg_temp.try(format($q$select public.post_folio_payment(%L, 'PAYMENT', 0, 'CITY_LEDGER', null, null, %L, null, null, true)$q$, :'res3', :'acc_agency')) like 'ACC_CREDIT_LIMIT:%');
select public.post_folio_payment(:'res3', 'PAYMENT', 4000, 'CITY_LEDGER', null, null, :'acc_agency') as p_ag \gset
select pg_temp.check('credit limit: 4000 within the limit is accepted', (select balance from public.ledger_account_balances where account_id = :'acc_agency') = 4000);

-- ---------- cari collection and cash movements ----------
select public.post_account_cash(:'acc_agency', 'IN', 1500, :'reg_bank', null, 'Havale ile kısmi ödeme') as col1 \gset
select pg_temp.check('cari collection: agency balance drops to 2500, bank register +1500',
  (select balance from public.ledger_account_balances where account_id = :'acc_agency') = 2500
  and (select amount from public.cash_movements where ledger_entry_id = :'col1') = 1500);
select public.post_account_cash(:'acc_agency', 'IN', 100, :'reg_bank', null, null, null, 'col-key-0001') as ck1 \gset
select public.post_account_cash(:'acc_agency', 'IN', 100, :'reg_bank', null, null, null, 'col-key-0001') as ck2 \gset
select pg_temp.check('cari collection: idempotent with a key',
  :'ck1' = :'ck2' and (select count(*) from public.ledger_entries where idempotency_key = 'col-key-0001') = 1);
select pg_temp.check('cari collection: front desk cannot reverse it (managers only)',
  pg_temp.try(format('select public.reverse_ledger_entry(%s)', :'col1')) like 'FORBIDDEN:%');
select pg_temp.check('cash: front desk may record other income but not a payout',
  pg_temp.try(format($q$select public.post_cash_movement(%L, 'OTHER_IN', 25, 'Çamaşır')$q$, :'reg_cash')) is null
  and pg_temp.try(format($q$select public.post_cash_movement(%L, 'OTHER_OUT', 25, 'Kargo')$q$, :'reg_cash')) like 'FORBIDDEN:%');
select pg_temp.check('cash: folio-linked movement cannot be reversed from the cash screen',
  pg_temp.try(format('select public.reverse_cash_movement((select id from public.cash_movements where folio_txn_id = %s))', :'p_mo')) is not null);

select set_config('request.jwt.claim.sub', :'OWNER', false);
select public.reverse_ledger_entry(:'col1', 'yanlış banka') as rcol \gset
select pg_temp.check('owner reverses the collection: agency back to 3900 (4000 − 100 kept), bank leg reversed',
  (select balance from public.ledger_account_balances where account_id = :'acc_agency') = 3900
  and (select sum(amount) from public.cash_movements where ledger_entry_id in (:'col1', :'rcol')) = 0);
select pg_temp.check('reversal twice is refused', pg_temp.try(format('select public.reverse_ledger_entry(%s)', :'col1')) like 'ACC_ALREADY_REVERSED:%');
select public.post_cash_movement(:'reg_cash', 'TRANSFER', 100, 'Bankaya yatırıldı', null, :'reg_bank') as tr1 \gset
select pg_temp.check('transfer (virman): −100 cash, +100 bank, same group',
  (select string_agg(amount::text, ',' order by amount) from public.cash_movements
     where transfer_group = (select transfer_group from public.cash_movements where id = :'tr1')) = '-100.00,100.00');
select public.reverse_cash_movement(:'tr1') as rtr \gset
select pg_temp.check('transfer reversal undoes both legs',
  (select sum(amount) from public.cash_movements where transfer_group = (select transfer_group from public.cash_movements where id = :'tr1')) = 0
  and (select count(*) from public.cash_movements where transfer_group = (select transfer_group from public.cash_movements where id = :'tr1')) = 4);
select public.post_account_adjustment(:'acc_company', 1200, 'OPENING', null, null) as op1 \gset
select pg_temp.check('opening balance on a cari (owner)', (select balance from public.ledger_account_balances where account_id = :'acc_company') = 1200);
select pg_temp.check('register settings: owner adds a EUR register, duplicate name refused',
  (select kind from public.upsert_cash_register(:'PROP', 'Döviz Kasası', 'CASH', 'USD')) = 'CASH'
  and pg_temp.try(format($q$select public.upsert_cash_register(%L, 'Döviz Kasası', 'CASH')$q$, :'PROP')) like 'CASH_DUPLICATE:%');
select id as reg_usd from public.cash_registers where property_id = :'PROP' and name = 'Döviz Kasası' \gset
select public.post_folio_payment(:'res3', 'PAYMENT', 100, 'CASH', 'USD', :'reg_usd') as p_usd \gset
select pg_temp.check('USD payment into the USD register: register gets 100 USD, folio 92.15',
  (select amount || ':' || base_amount from public.cash_movements where folio_txn_id = :'p_usd') = '100.00:92.15');
select pg_temp.check('register balances view adds up per register',
  (select balance from public.cash_register_balances where register_id = :'reg_usd') = 100);

-- ---------- tenant isolation ----------
select set_config('request.jwt.claim.sub', :'OTHER', false);
select pg_temp.check('tenant B: sees no registers, cari cards, entries or movements of tenant A',
  (select count(*) from public.cash_registers where property_id = :'PROP') = 0
  and (select count(*) from public.ledger_accounts where property_id = :'PROP') = 0
  and (select count(*) from public.ledger_entries where property_id = :'PROP') = 0
  and (select count(*) from public.cash_movements where property_id = :'PROP') = 0);
select pg_temp.check('tenant B: cannot collect on a tenant A cari or post to its registers',
  pg_temp.try(format($q$select public.post_account_cash(%L, 'IN', 1, %L)$q$, :'acc_agency', :'reg_bank')) like 'FORBIDDEN:%'
  and pg_temp.try(format($q$select public.post_cash_movement(%L, 'OTHER_IN', 1, 'x')$q$, :'reg_cash')) like 'FORBIDDEN:%');
reset role;
set role anon;
select pg_temp.check('anon: no access to accounting tables', pg_temp.try('select count(*) from public.ledger_entries') is not null
  and pg_temp.try('select count(*) from public.cash_registers') is not null);
reset role;

\o
\set QUIET off
select n, case when ok then 'PASS' else 'FAIL' end as result, name, detail from _results order by n;
do $$ declare f int; begin
  select count(*) into f from _results where not ok;
  if f > 0 then raise exception '% test(s) failed', f; end if;
  raise notice 'ALL % ACCOUNTING TESTS PASSED', (select count(*) from _results);
end $$;
