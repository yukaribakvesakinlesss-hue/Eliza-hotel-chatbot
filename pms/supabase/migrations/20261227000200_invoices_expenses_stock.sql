-- =====================================================================
-- AXON Hotel PMS · Faturalar, giderler, personel, stok
--
-- * invoices / invoice_lines : satış faturası (folyodan, toplu acenta faturası, elle) ve alış faturası
--   e-fatura / e-arşiv / kağıt; GİB biçiminde numara (ABC2026000000001); entegratör durumu
--   (fatura entegratöre AXON sunucusu gönderir; entegratör hesabı otelin kendisinindir)
-- * expense accounts        : gider hesap planı (USALI gider kalemleri)
-- * expenses                : faturasız gider = kasa çıkışı + gider hesabı
-- * staff_profiles          : personel kartı (cari STAFF), maaş tahakkuku, maaş / avans ödemesi
-- * stock_items / movements : stok kartı, giriş / çıkış / sayım; alış faturası stok girer,
--                             folyoya ürün satışı stoktan düşer, folyo iptali stoğa geri koyar
-- * accounting_overview     : genel bakış (gelir, gider, tahsilat, kasa, alacak, borç)
--
-- Every write goes through a checked RPC; ledgers stay append-only. Idempotent.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Chart of accounts: expense codes
-- ---------------------------------------------------------------------
insert into public.usali_accounts (code, name_tr, name_en, kind, usali_schedule, sort_order) values
  ('EXP_FB_COST',     'Yiyecek-içecek maliyeti',          'Food and beverage cost',         'EXPENSE', 'Food and Beverage – cost of sales', 71),
  ('EXP_SUPPLIES',    'Sarf malzemesi / temizlik',         'Operating supplies',             'EXPENSE', 'Rooms – operating supplies', 72),
  ('EXP_LAUNDRY',     'Çamaşırhane',                       'Laundry',                        'EXPENSE', 'Rooms – laundry', 73),
  ('EXP_UTILITIES',   'Elektrik, su, doğalgaz, internet',  'Utilities',                      'EXPENSE', 'Utilities', 74),
  ('EXP_MAINTENANCE', 'Bakım onarım',                      'Maintenance',                    'EXPENSE', 'Property operation and maintenance', 75),
  ('EXP_PAYROLL',     'Personel maaş ve SGK',              'Payroll and related',            'EXPENSE', 'Labor costs', 76),
  ('EXP_MARKETING',   'Reklam ve pazarlama',               'Sales and marketing',            'EXPENSE', 'Sales and marketing', 77),
  ('EXP_ADMIN',       'Yönetim, muhasebe, yazılım',        'Administrative and general',     'EXPENSE', 'Administrative and general', 78),
  ('EXP_RENT',        'Kira',                              'Rent',                           'EXPENSE', 'Non-operating – rent', 79),
  ('EXP_TAX_FEES',    'Vergi, harç, banka masrafı',        'Taxes, fees and bank charges',   'EXPENSE', 'Non-operating – taxes and fees', 80),
  ('EXP_OTHER',       'Diğer giderler',                    'Other expenses',                 'EXPENSE', 'Other expenses', 81)
on conflict (code) do update set name_tr = excluded.name_tr, name_en = excluded.name_en, kind = excluded.kind,
  usali_schedule = excluded.usali_schedule, sort_order = excluded.sort_order;

-- ---------------------------------------------------------------------
-- Property invoice settings (written by owners / managers through the existing properties policies)
-- ---------------------------------------------------------------------
alter table public.properties
  add column if not exists legal_name        text check (legal_name is null or char_length(legal_name) between 2 and 200),
  add column if not exists tax_office        text check (tax_office is null or char_length(tax_office) <= 80),
  add column if not exists tax_number        text check (tax_number is null or tax_number ~ '^[0-9]{10,11}$'),
  add column if not exists address_line      text check (address_line is null or char_length(address_line) <= 400),
  add column if not exists invoice_prefix_efatura text not null default 'AXF' check (invoice_prefix_efatura ~ '^[A-Z0-9]{3}$'),
  add column if not exists invoice_prefix_earsiv  text not null default 'AXA' check (invoice_prefix_earsiv ~ '^[A-Z0-9]{3}$'),
  add column if not exists invoice_prefix_paper   text not null default 'KGT' check (invoice_prefix_paper ~ '^[A-Z0-9]{3}$'),
  add column if not exists einvoice_provider text not null default 'NONE'
    check (einvoice_provider in ('NONE', 'DEMO', 'UYUMSOFT', 'IZIBIZ', 'EDM', 'LOGO', 'TURKCELL', 'OTHER'));

-- ---------------------------------------------------------------------
-- Ledger / cash kinds used by this module
-- ---------------------------------------------------------------------
alter table public.ledger_entries drop constraint if exists ledger_entries_kind_check;
do $$ begin
  alter table public.ledger_entries add constraint ledger_entries_kind_check2 check (kind in ('FOLIO_TRANSFER', 'COLLECTION', 'PAYMENT_OUT',
    'SALES_INVOICE', 'PURCHASE_INVOICE', 'PAYROLL', 'OPENING', 'ADJUSTMENT', 'REVERSAL'));
exception when duplicate_object then null; end $$;

alter table public.cash_movements
  add column if not exists expense_account text references public.usali_accounts(code),
  add column if not exists vat_amount      numeric(12,2);

-- ---------------------------------------------------------------------
-- Invoices
-- ---------------------------------------------------------------------
create table if not exists public.invoices (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null,
  property_id      uuid not null,
  direction        text not null check (direction in ('SALES', 'PURCHASE')),
  doc_type         text not null check (doc_type in ('E_FATURA', 'E_ARSIV', 'PAPER')),
  source           text not null check (source in ('FOLIO', 'BATCH', 'MANUAL')),
  status           text not null default 'DRAFT' check (status in ('DRAFT', 'ISSUED', 'CANCELLED')),
  number           text,                               -- GİB: 3 characters + year + 9 digits; supplier's number for purchases
  issue_date       date not null,
  due_date         date,
  account_id       uuid,                               -- cari (agency, company, supplier); null = individual guest
  reservation_id   uuid,
  buyer_name       text not null check (char_length(buyer_name) between 2 and 200),
  buyer_tax_number text check (buyer_tax_number is null or buyer_tax_number ~ '^[0-9]{10,11}$'),
  buyer_tax_office text check (buyer_tax_office is null or char_length(buyer_tax_office) <= 80),
  buyer_address    text check (buyer_address is null or char_length(buyer_address) <= 400),
  buyer_country    char(2) check (buyer_country is null or buyer_country ~ '^[A-Z]{2}$'),
  buyer_email      text check (buyer_email is null or (char_length(buyer_email) <= 200 and buyer_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  currency         char(3) not null check (currency ~ '^[A-Z]{3}$'),
  net_total        numeric(14,2) not null default 0,
  vat_total        numeric(14,2) not null default 0,
  lodging_tax_total numeric(14,2) not null default 0,
  grand_total      numeric(14,2) not null default 0,
  notes            text check (notes is null or char_length(notes) <= 1000),
  provider_status  text not null default 'NOT_APPLICABLE'
    check (provider_status in ('NOT_APPLICABLE', 'NOT_CONFIGURED', 'QUEUED', 'DEMO', 'SENT', 'ACCEPTED', 'REJECTED', 'ERROR', 'CANCEL_PENDING', 'CANCELLED')),
  provider_uuid    uuid,                               -- ETTN
  provider_message text check (provider_message is null or char_length(provider_message) <= 500),
  provider_attempts smallint not null default 0,
  ledger_entry_id  bigint references public.ledger_entries(id),
  issued_at        timestamptz,
  issued_by        uuid references public.users(id) on delete set null,
  cancelled_at     timestamptz,
  cancelled_by     uuid references public.users(id) on delete set null,
  cancel_reason    text check (cancel_reason is null or char_length(cancel_reason) <= 300),
  created_by       uuid references public.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete cascade,
  foreign key (account_id, property_id) references public.ledger_accounts(id, property_id),
  foreign key (reservation_id, property_id) references public.reservations(id, property_id),
  unique (id, property_id),
  check (direction = 'SALES' or (account_id is not null and source = 'MANUAL')),
  check (status = 'DRAFT' or number is not null)
);
create unique index if not exists invoices_sales_number_once on public.invoices (property_id, number) where direction = 'SALES' and number is not null;
create unique index if not exists invoices_purchase_number_once on public.invoices (account_id, number) where direction = 'PURCHASE' and status <> 'CANCELLED';
create index if not exists invoices_property_idx on public.invoices (property_id, direction, issue_date desc);
create index if not exists invoices_reservation_idx on public.invoices (reservation_id) where reservation_id is not null;
create index if not exists invoices_provider_queue_idx on public.invoices (property_id) where provider_status = 'QUEUED';
drop trigger if exists invoices_touch on public.invoices;
create trigger invoices_touch before update on public.invoices for each row execute function app_private.touch_updated_at();

create table if not exists public.invoice_lines (
  id               bigint generated always as identity primary key,
  invoice_id       uuid not null,
  property_id      uuid not null,
  line_no          smallint not null,
  description      text not null check (char_length(description) between 1 and 200),
  quantity         numeric(12,3) not null check (quantity > 0),
  unit             text not null default 'ADET' check (unit in ('ADET', 'GECE', 'KG', 'LT', 'PAKET', 'SAAT', 'HIZMET')),
  unit_price       numeric(14,4) not null check (unit_price >= 0),
  discount_amount  numeric(14,2) not null default 0 check (discount_amount >= 0),
  net_amount       numeric(14,2) not null,
  vat_rate         numeric(5,4) not null default 0 check (vat_rate between 0 and 0.5),
  vat_amount       numeric(14,2) not null default 0,
  lodging_tax_rate numeric(5,4) not null default 0 check (lodging_tax_rate between 0 and 0.2),
  lodging_tax_amount numeric(14,2) not null default 0,
  account_code     text not null references public.usali_accounts(code),
  stock_item_id    uuid,
  foreign key (invoice_id, property_id) references public.invoices(id, property_id) on delete cascade,
  unique (invoice_id, line_no),
  check (net_amount >= 0)
);
create index if not exists invoice_lines_invoice_idx on public.invoice_lines (invoice_id);

-- which folio rows an invoice covers (a charge is invoiced once while its invoice is not cancelled)
create table if not exists public.invoice_folio_txns (
  invoice_id       uuid not null references public.invoices(id) on delete cascade,
  folio_txn_id     bigint not null references public.folio_transactions(id),
  primary key (invoice_id, folio_txn_id)
);
create index if not exists invoice_folio_txns_txn_idx on public.invoice_folio_txns (folio_txn_id);

create table if not exists app_private.invoice_counters (
  property_id uuid not null references public.properties(id) on delete cascade,
  prefix      text not null,
  year        int not null,
  last_no     bigint not null default 0,
  primary key (property_id, prefix, year)
);

create or replace function app_private.next_invoice_number(p_property uuid, p_prefix text, p_date date) returns text
language plpgsql security definer set search_path = '' as $$
declare v_no bigint; v_year int := extract(year from p_date)::int;
begin
  insert into app_private.invoice_counters as c (property_id, prefix, year, last_no) values (p_property, p_prefix, v_year, 1)
  on conflict (property_id, prefix, year) do update set last_no = c.last_no + 1
  returning last_no into v_no;
  return p_prefix || v_year::text || lpad(v_no::text, 9, '0');
end $$;

-- a folio charge (with its tax rows) that is live: not a reversal, not reversed
create or replace function app_private.folio_charge_live(p_txn public.folio_transactions) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_txn.reverses_id is null and p_txn.parent_id is null and p_txn.txn_type in ('ROOM_CHARGE', 'EXTRA', 'DISCOUNT')
     and not exists (select 1 from public.folio_transactions r where r.reverses_id = p_txn.id)
$$;

create or replace function app_private.txn_invoiced(p_txn bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.invoice_folio_txns l join public.invoices i on i.id = l.invoice_id
                 where l.folio_txn_id = p_txn and i.status <> 'CANCELLED')
$$;

-- fill invoice lines from un-invoiced live charges of the given folios; returns the number of charges covered
create or replace function app_private.invoice_add_folio_lines(p_invoice public.invoices, p_reservations uuid[]) returns int
language plpgsql security definer set search_path = '' as $$
declare
  g record; d record; v_line smallint; v_n int := 0; v_target bigint; v_left numeric; v_take numeric;
begin
  select coalesce(max(line_no), 0) into v_line from public.invoice_lines where invoice_id = p_invoice.id;

  create temp table if not exists _inv_src (txn_id bigint, reservation_id uuid, res_code text, txn_type text, account_code text,
    service_date date, amount numeric, vat numeric, lodging numeric, vat_rate numeric, lodging_rate numeric, descr text) on commit drop;
  truncate _inv_src;
  insert into _inv_src
  select t.id, t.reservation_id, r.code, t.txn_type::text, t.account_code, t.service_date, t.amount,
         coalesce((select sum(c.amount) from public.folio_transactions c where c.parent_id = t.id and c.account_code = 'TAX_VAT'), 0),
         coalesce((select sum(c.amount) from public.folio_transactions c where c.parent_id = t.id and c.account_code = 'TAX_LODGING'), 0),
         coalesce((select max(c.tax_rate) from public.folio_transactions c where c.parent_id = t.id and c.account_code = 'TAX_VAT'), 0),
         coalesce((select max(c.tax_rate) from public.folio_transactions c where c.parent_id = t.id and c.account_code = 'TAX_LODGING'), 0),
         t.description
  from public.folio_transactions t join public.reservations r on r.id = t.reservation_id
  where t.reservation_id = any(p_reservations) and t.property_id = p_invoice.property_id
    and app_private.folio_charge_live(t) and not app_private.txn_invoiced(t.id);

  create temp table if not exists _inv_groups (gid serial, res_code text, account_code text, unit_amount numeric, vat_rate numeric,
    lodging_rate numeric, first_day date, last_day date, qty int, net numeric, vat numeric, lodging numeric, discount numeric default 0,
    vat_adj numeric default 0, lodging_adj numeric default 0, descr text) on commit drop;
  truncate _inv_groups;
  -- room nights: one line per reservation and nightly price; other charges: one line each
  insert into _inv_groups (res_code, account_code, unit_amount, vat_rate, lodging_rate, first_day, last_day, qty, net, vat, lodging, descr)
  select res_code, account_code, amount, vat_rate, lodging_rate, min(service_date), max(service_date), count(*)::int, sum(amount), sum(vat), sum(lodging), null
  from _inv_src where txn_type = 'ROOM_CHARGE' and account_code = 'ROOMS_TRANSIENT'
  group by res_code, account_code, amount, vat_rate, lodging_rate;
  insert into _inv_groups (res_code, account_code, unit_amount, vat_rate, lodging_rate, first_day, last_day, qty, net, vat, lodging, descr)
  select res_code, account_code, amount, vat_rate, lodging_rate, service_date, service_date, 1, amount, vat, lodging, descr
  from _inv_src where txn_type in ('ROOM_CHARGE', 'EXTRA') and not (txn_type = 'ROOM_CHARGE' and account_code = 'ROOMS_TRANSIENT')
  order by service_date, txn_id;

  -- discounts reduce the room lines of the same reservation (largest first); e-invoices carry no negative lines
  for d in select res_code, -sum(amount) as amt, -sum(vat) as vat, -sum(lodging) as lodging from _inv_src
           where txn_type = 'DISCOUNT' group by res_code loop
    v_left := d.amt;
    for g in select * from _inv_groups where res_code = d.res_code and account_code in ('ROOMS_TRANSIENT', 'ROOMS_NO_SHOW')
             order by net - discount desc loop
      exit when v_left <= 0;
      v_take := least(v_left, g.net - g.discount);
      update _inv_groups set discount = discount + v_take,
        vat_adj = vat_adj + case when d.amt = 0 then 0 else round(d.vat * v_take / d.amt, 2) end,
        lodging_adj = lodging_adj + case when d.amt = 0 then 0 else round(d.lodging * v_take / d.amt, 2) end
      where gid = g.gid;
      v_left := v_left - v_take;
    end loop;
    if v_left > 0.005 then
      raise exception 'INV_DISCOUNT_UNALLOCATED: İndirim, faturalanmamış oda ücretinden büyük; önce indirimi düzeltin.' using errcode = 'P0001';
    end if;
  end loop;
  -- rounding of the split tax goes to the largest line so the invoice total equals the folio exactly
  for d in select res_code, -sum(vat) as vat, -sum(lodging) as lodging from _inv_src where txn_type = 'DISCOUNT' group by res_code loop
    select gid into v_target from _inv_groups where res_code = d.res_code and discount > 0 order by net desc limit 1;
    update _inv_groups set vat_adj = vat_adj + (d.vat - (select sum(vat_adj) from _inv_groups where res_code = d.res_code)),
      lodging_adj = lodging_adj + (d.lodging - (select sum(lodging_adj) from _inv_groups where res_code = d.res_code))
    where gid = v_target;
  end loop;

  for g in select * from _inv_groups order by gid loop
    v_line := v_line + 1;
    insert into public.invoice_lines (invoice_id, property_id, line_no, description, quantity, unit, unit_price, discount_amount, net_amount,
      vat_rate, vat_amount, lodging_tax_rate, lodging_tax_amount, account_code)
    values (p_invoice.id, p_invoice.property_id, v_line,
      left(case when g.account_code = 'ROOMS_TRANSIENT'
                then 'Konaklama ' || g.res_code || ' · ' || to_char(g.first_day, 'DD.MM.YYYY') || ' – ' || to_char(g.last_day + 1, 'DD.MM.YYYY')
                else coalesce(g.descr, 'Hizmet') || ' · ' || g.res_code end, 200),
      g.qty, case when g.account_code = 'ROOMS_TRANSIENT' then 'GECE' else 'ADET' end, g.unit_amount, g.discount, g.net - g.discount,
      g.vat_rate, g.vat - g.vat_adj, g.lodging_rate, g.lodging - g.lodging_adj, g.account_code);
  end loop;

  insert into public.invoice_folio_txns (invoice_id, folio_txn_id) select p_invoice.id, txn_id from _inv_src on conflict do nothing;
  select count(*) into v_n from _inv_src;
  return v_n;
end $$;

create or replace function app_private.invoice_recalc(p_invoice uuid) returns void
language sql security definer set search_path = '' as $$
  update public.invoices i set
    net_total = coalesce(x.net, 0), vat_total = coalesce(x.vat, 0), lodging_tax_total = coalesce(x.lodging, 0),
    grand_total = coalesce(x.net, 0) + coalesce(x.vat, 0) + coalesce(x.lodging, 0)
  from (select sum(net_amount) net, sum(vat_amount) vat, sum(lodging_tax_amount) lodging from public.invoice_lines where invoice_id = p_invoice) x
  where i.id = p_invoice;
$$;

-- buyer fields from jsonb (keys: name, tax_number, tax_office, address, country, email, is_efatura)
create or replace function app_private.invoice_doc_type(p_requested text, p_buyer jsonb, p_tax_number text) returns text
language plpgsql immutable set search_path = '' as $$
begin
  if p_requested is not null then
    if upper(p_requested) not in ('E_FATURA', 'E_ARSIV', 'PAPER') then
      raise exception 'INV_BAD_TYPE: Belge türü e-fatura, e-arşiv veya kağıt olmalı.' using errcode = 'P0001';
    end if;
    if upper(p_requested) = 'E_FATURA' and p_tax_number is null then
      raise exception 'INV_TAX_NUMBER_REQUIRED: E-fatura için alıcının vergi numarası gerekir.' using errcode = 'P0001';
    end if;
    return upper(p_requested);
  end if;
  -- e-fatura only to registered e-invoice taxpayers (the integrator confirms this); everyone else gets e-arşiv
  return case when p_tax_number is not null and coalesce((p_buyer->>'is_efatura')::boolean, false) then 'E_FATURA' else 'E_ARSIV' end;
end $$;

-- sales invoice from one folio (draft); buyer defaults to the billing cari or the primary guest
create or replace function public.create_folio_invoice(p_reservation_id uuid, p_buyer jsonb default '{}'::jsonb,
  p_doc_type text default null, p_account_id uuid default null)
returns public.invoices language plpgsql security definer set search_path = '' as $$
declare v_res public.reservations; v_prop public.properties; v_acc public.ledger_accounts; v_inv public.invoices; v_n int;
  v_buyer jsonb := coalesce(p_buyer, '{}'::jsonb); v_guest public.reservation_guests; v_tax text; v_name text;
begin
  select * into v_res from public.reservations where id = p_reservation_id;
  if v_res.id is null or app_private.property_role(v_res.property_id) is null then
    raise exception 'RES_NOT_FOUND: Rezervasyon bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(v_res.property_id);
  perform 1 from public.folios where reservation_id = v_res.id for update;
  select * into v_prop from public.properties where id = v_res.property_id;
  if p_account_id is not null or v_res.billing_account_id is not null then
    select * into v_acc from public.ledger_accounts where id = coalesce(p_account_id, v_res.billing_account_id) and property_id = v_res.property_id;
    if v_acc.id is null then
      raise exception 'ACC_NOT_FOUND: Cari bulunamadı.' using errcode = 'P0001';
    end if;
  end if;
  select * into v_guest from public.reservation_guests where reservation_id = v_res.id and is_primary limit 1;
  v_name := coalesce(nullif(trim(v_buyer->>'name'), ''), v_acc.name, v_guest.full_name);
  v_tax := coalesce(nullif(regexp_replace(coalesce(v_buyer->>'tax_number', ''), '\s', '', 'g'), ''), v_acc.tax_number);
  begin
    insert into public.invoices (organization_id, property_id, direction, doc_type, source, issue_date, account_id, reservation_id,
      buyer_name, buyer_tax_number, buyer_tax_office, buyer_address, buyer_country, buyer_email, currency, created_by)
    values (v_res.organization_id, v_res.property_id, 'SALES', app_private.invoice_doc_type(p_doc_type, v_buyer, v_tax), 'FOLIO',
      app_private.property_today(v_res.property_id), v_acc.id, v_res.id, v_name, v_tax,
      coalesce(nullif(trim(v_buyer->>'tax_office'), ''), v_acc.tax_office),
      coalesce(nullif(trim(v_buyer->>'address'), ''), v_acc.address),
      coalesce(nullif(upper(trim(v_buyer->>'country')), ''), v_acc.country),
      coalesce(nullif(lower(trim(v_buyer->>'email')), ''), v_acc.email, v_guest.email), v_prop.currency, auth.uid())
    returning * into v_inv;
  exception when check_violation or not_null_violation then
    raise exception 'INV_BAD_BUYER: Alıcı bilgileri eksik veya geçersiz (ad, vergi/TC no 10-11 hane, e-posta).' using errcode = 'P0001';
  end;
  v_n := app_private.invoice_add_folio_lines(v_inv, array[v_res.id]);
  if v_n = 0 then
    raise exception 'INV_NOTHING_TO_INVOICE: Bu folyoda faturalanmamış masraf yok.' using errcode = 'P0001';
  end if;
  perform app_private.invoice_recalc(v_inv.id);
  select * into v_inv from public.invoices where id = v_inv.id;
  return v_inv;
end $$;

-- toplu fatura: several stays billed to one agency / company / channel. Optionally moves the open guest balances to the cari first.
create or replace function public.create_batch_invoice(p_account_id uuid, p_reservation_ids uuid[], p_doc_type text default null,
  p_transfer_balances boolean default true)
returns public.invoices language plpgsql security definer set search_path = '' as $$
declare v_acc public.ledger_accounts; v_prop public.properties; v_inv public.invoices; v_n int; r record; v_bal numeric;
begin
  select * into v_acc from public.ledger_accounts where id = p_account_id;
  if v_acc.id is null or app_private.property_role(v_acc.property_id) is null then
    raise exception 'ACC_NOT_FOUND: Cari bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(v_acc.property_id);
  if v_acc.kind not in ('AGENCY', 'CHANNEL', 'COMPANY') then
    raise exception 'INV_BAD_ACCOUNT: Toplu fatura acenta, kanal veya şirket carisine kesilir.' using errcode = 'P0001';
  end if;
  if p_reservation_ids is null or cardinality(p_reservation_ids) = 0 or cardinality(p_reservation_ids) > 500 then
    raise exception 'INV_NO_RESERVATIONS: 1 ile 500 arasında rezervasyon seçin.' using errcode = 'P0001';
  end if;
  if exists (select 1 from unnest(p_reservation_ids) x(id) left join public.reservations rr on rr.id = x.id
             where rr.id is null or rr.property_id <> v_acc.property_id) then
    raise exception 'RES_NOT_FOUND: Seçilen rezervasyonlardan biri bu otele ait değil.' using errcode = 'P0001';
  end if;
  perform 1 from public.folios where reservation_id = any(p_reservation_ids) order by id for update;
  select * into v_prop from public.properties where id = v_acc.property_id;

  if coalesce(p_transfer_balances, true) then
    for r in select f.reservation_id, f.status from public.folios f where f.reservation_id = any(p_reservation_ids) order by f.id loop
      select coalesce(sum(amount), 0) into v_bal from public.folio_transactions where reservation_id = r.reservation_id;
      if v_bal > 0 and r.status = 'OPEN' then
        perform public.post_folio_payment(r.reservation_id, 'PAYMENT', v_bal, 'CITY_LEDGER', null, null, v_acc.id,
          'Toplu fatura: cariye aktarım', null, false, null);
      end if;
    end loop;
  end if;

  begin
    insert into public.invoices (organization_id, property_id, direction, doc_type, source, issue_date, due_date, account_id,
      buyer_name, buyer_tax_number, buyer_tax_office, buyer_address, buyer_country, buyer_email, currency, created_by)
    values (v_acc.organization_id, v_acc.property_id, 'SALES',
      app_private.invoice_doc_type(p_doc_type, '{}'::jsonb, v_acc.tax_number), 'BATCH',
      app_private.property_today(v_acc.property_id),
      app_private.property_today(v_acc.property_id) + coalesce(v_acc.payment_term_days, 0), v_acc.id,
      v_acc.name, v_acc.tax_number, v_acc.tax_office, v_acc.address, v_acc.country, v_acc.email, v_prop.currency, auth.uid())
    returning * into v_inv;
  exception when check_violation or not_null_violation then
    raise exception 'INV_BAD_BUYER: Cari kartındaki fatura bilgileri eksik veya geçersiz.' using errcode = 'P0001';
  end;
  v_n := app_private.invoice_add_folio_lines(v_inv, p_reservation_ids);
  if v_n = 0 then
    raise exception 'INV_NOTHING_TO_INVOICE: Seçilen rezervasyonlarda faturalanmamış masraf yok.' using errcode = 'P0001';
  end if;
  perform app_private.invoice_recalc(v_inv.id);
  select * into v_inv from public.invoices where id = v_inv.id;
  return v_inv;
end $$;

-- manual invoice: a sales invoice not from a folio (e.g. a hall rental to a company) or a purchase invoice from a supplier.
-- p_header keys: direction, doc_type, number (purchase), issue_date, due_date, account_id, buyer {...}, notes
-- p_lines: [{description, quantity, unit, unit_price, discount, vat_rate, account_code, stock_item_id}]
create or replace function public.create_manual_invoice(p_property_id uuid, p_header jsonb, p_lines jsonb)
returns public.invoices language plpgsql security definer set search_path = '' as $$
declare v_prop public.properties; v_acc public.ledger_accounts; v_inv public.invoices; v_dir text; l jsonb; v_no smallint := 0;
  v_q numeric; v_up numeric; v_disc numeric; v_vr numeric; v_net numeric; v_acc_code text; v_item uuid; v_buyer jsonb;
  v_date date; v_doc text; v_unit text;
begin
  perform app_private.require_finance(p_property_id, case when upper(coalesce(p_header->>'direction', '')) = 'PURCHASE' then 'admin' else 'staff' end);
  select * into v_prop from public.properties where id = p_property_id;
  v_dir := upper(coalesce(p_header->>'direction', ''));
  if v_dir not in ('SALES', 'PURCHASE') then
    raise exception 'INV_BAD_DIRECTION: Fatura yönü satış veya alış olmalı.' using errcode = 'P0001';
  end if;
  if jsonb_typeof(coalesce(p_lines, 'null'::jsonb)) <> 'array' or jsonb_array_length(p_lines) = 0 or jsonb_array_length(p_lines) > 200 then
    raise exception 'INV_NO_LINES: Faturaya en az bir satır ekleyin (en fazla 200).' using errcode = 'P0001';
  end if;
  if nullif(p_header->>'account_id', '') is not null then
    select * into v_acc from public.ledger_accounts where id = (p_header->>'account_id')::uuid and property_id = p_property_id;
    if v_acc.id is null then
      raise exception 'ACC_NOT_FOUND: Cari bulunamadı.' using errcode = 'P0001';
    end if;
  end if;
  if v_dir = 'PURCHASE' then
    if v_acc.id is null or v_acc.kind not in ('SUPPLIER', 'OTHER', 'COMPANY') then
      raise exception 'INV_SUPPLIER_REQUIRED: Alış faturası için tedarikçi carisi seçin.' using errcode = 'P0001';
    end if;
    if nullif(trim(p_header->>'number'), '') is null or char_length(trim(p_header->>'number')) > 40 then
      raise exception 'INV_NUMBER_REQUIRED: Alış faturasının numarasını yazın.' using errcode = 'P0001';
    end if;
  end if;
  v_buyer := coalesce(p_header->'buyer', '{}'::jsonb);
  v_date := coalesce(nullif(p_header->>'issue_date', '')::date, app_private.property_today(p_property_id));
  if v_date > app_private.property_today(p_property_id) then
    raise exception 'INV_FUTURE_DATE: İleri tarihli fatura girilemez.' using errcode = 'P0001';
  end if;
  v_doc := case when v_dir = 'PURCHASE' then upper(coalesce(nullif(p_header->>'doc_type', ''), 'E_FATURA'))
                else app_private.invoice_doc_type(nullif(p_header->>'doc_type', ''), v_buyer,
                       coalesce(nullif(regexp_replace(coalesce(v_buyer->>'tax_number', ''), '\s', '', 'g'), ''), v_acc.tax_number)) end;
  begin
    insert into public.invoices (organization_id, property_id, direction, doc_type, source, number, issue_date, due_date, account_id,
      buyer_name, buyer_tax_number, buyer_tax_office, buyer_address, buyer_country, buyer_email, currency, notes, created_by)
    values (v_prop.organization_id, v_prop.id, v_dir, v_doc, 'MANUAL',
      case when v_dir = 'PURCHASE' then upper(trim(p_header->>'number')) end, v_date,
      coalesce(nullif(p_header->>'due_date', '')::date, v_date + coalesce(v_acc.payment_term_days, 0)), v_acc.id,
      coalesce(nullif(trim(v_buyer->>'name'), ''), v_acc.name),
      coalesce(nullif(regexp_replace(coalesce(v_buyer->>'tax_number', ''), '\s', '', 'g'), ''), v_acc.tax_number),
      coalesce(nullif(trim(v_buyer->>'tax_office'), ''), v_acc.tax_office), coalesce(nullif(trim(v_buyer->>'address'), ''), v_acc.address),
      coalesce(nullif(upper(trim(v_buyer->>'country')), ''), v_acc.country), coalesce(nullif(lower(trim(v_buyer->>'email')), ''), v_acc.email),
      v_prop.currency, nullif(trim(p_header->>'notes'), ''), auth.uid())
    returning * into v_inv;
  exception
    when check_violation or not_null_violation or invalid_text_representation or datetime_field_overflow then
      raise exception 'INV_BAD_INPUT: Fatura bilgileri eksik veya geçersiz (alıcı adı, vergi no, tarih, belge türü).' using errcode = 'P0001';
    when unique_violation then
      raise exception 'INV_DUPLICATE: Bu tedarikçiden aynı numaralı bir fatura zaten kayıtlı.' using errcode = 'P0001';
  end;

  for l in select * from jsonb_array_elements(p_lines) loop
    v_no := v_no + 1;
    begin
      v_q := coalesce(nullif(l->>'quantity', '')::numeric, 1);
      v_up := coalesce(nullif(l->>'unit_price', '')::numeric, -1);
      v_disc := coalesce(nullif(l->>'discount', '')::numeric, 0);
      v_vr := coalesce(nullif(l->>'vat_rate', '')::numeric, 0);
      v_item := nullif(l->>'stock_item_id', '')::uuid;
    exception when invalid_text_representation then
      raise exception 'INV_BAD_LINE: % numaralı satırda sayı alanları geçersiz.', v_no using errcode = 'P0001';
    end;
    v_unit := upper(coalesce(nullif(l->>'unit', ''), 'ADET'));
    v_acc_code := upper(coalesce(nullif(l->>'account_code', ''), case when v_dir = 'SALES' then 'MISC_INCOME' else 'EXP_OTHER' end));
    if v_q <= 0 or v_q > 1000000 or v_up < 0 or v_up > 10000000 or v_disc < 0 or v_vr < 0 or v_vr > 0.5
       or nullif(trim(l->>'description'), '') is null then
      raise exception 'INV_BAD_LINE: % numaralı satır geçersiz (açıklama, miktar, birim fiyat, KDV 0-%%50).', v_no using errcode = 'P0001';
    end if;
    if not exists (select 1 from public.usali_accounts a where a.code = v_acc_code
                   and ((v_dir = 'SALES' and a.kind = 'REVENUE') or (v_dir = 'PURCHASE' and a.kind = 'EXPENSE'))) then
      raise exception 'INV_BAD_ACCOUNT: % numaralı satırın hesabı bu fatura türüne uymuyor.', v_no using errcode = 'P0001';
    end if;
    if v_item is not null and not exists (select 1 from public.stock_items s where s.id = v_item and s.property_id = p_property_id) then
      raise exception 'STOCK_NOT_FOUND: % numaralı satırdaki stok kartı bulunamadı.', v_no using errcode = 'P0001';
    end if;
    v_net := round(v_q * v_up, 2) - round(v_disc, 2);
    if v_net < 0 then
      raise exception 'INV_BAD_LINE: % numaralı satırda iskonto tutarı satır tutarını aşıyor.', v_no using errcode = 'P0001';
    end if;
    begin
      insert into public.invoice_lines (invoice_id, property_id, line_no, description, quantity, unit, unit_price, discount_amount, net_amount,
        vat_rate, vat_amount, account_code, stock_item_id)
      values (v_inv.id, v_inv.property_id, v_no, left(trim(l->>'description'), 200), v_q, v_unit, v_up, round(v_disc, 2), v_net,
        v_vr, round(v_net * v_vr, 2), v_acc_code, v_item);
    exception when check_violation then
      raise exception 'INV_BAD_LINE: % numaralı satırın birimi geçersiz.', v_no using errcode = 'P0001';
    end;
  end loop;
  perform app_private.invoice_recalc(v_inv.id);
  select * into v_inv from public.invoices where id = v_inv.id;
  return v_inv;
end $$;

-- draft → issued: number, cari entry (manual sales / purchases), stock in, provider queue
create or replace function public.issue_invoice(p_invoice_id uuid) returns public.invoices
language plpgsql security definer set search_path = '' as $$
declare v_inv public.invoices; v_prop public.properties; v_acc public.ledger_accounts; v_entry bigint; ln record; v_number text;
begin
  select * into v_inv from public.invoices where id = p_invoice_id for update;
  if v_inv.id is null or app_private.property_role(v_inv.property_id) is null then
    raise exception 'INV_NOT_FOUND: Fatura bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(v_inv.property_id, case when v_inv.direction = 'PURCHASE' then 'admin' else 'staff' end);
  if v_inv.status <> 'DRAFT' then
    raise exception 'INV_NOT_DRAFT: Fatura taslak değil; yeniden kesilemez.' using errcode = 'P0001';
  end if;
  if v_inv.grand_total <= 0 then
    raise exception 'INV_ZERO: Fatura tutarı 0 olamaz.' using errcode = 'P0001';
  end if;
  select * into v_prop from public.properties where id = v_inv.property_id;
  if v_inv.direction = 'SALES' and v_inv.doc_type in ('E_FATURA', 'E_ARSIV') and (v_prop.tax_number is null or v_prop.legal_name is null) then
    raise exception 'INV_SELLER_INFO: Önce Ayarlar > Fatura bilgilerinden otelin unvanını ve vergi numarasını girin.' using errcode = 'P0001';
  end if;
  if v_inv.doc_type = 'E_FATURA' and v_inv.buyer_tax_number is null then
    raise exception 'INV_TAX_NUMBER_REQUIRED: E-fatura için alıcının vergi numarası gerekir.' using errcode = 'P0001';
  end if;
  -- a charge may have been invoiced elsewhere since this draft was made
  if exists (select 1 from public.invoice_folio_txns mine join public.invoice_folio_txns o on o.folio_txn_id = mine.folio_txn_id and o.invoice_id <> mine.invoice_id
             join public.invoices i on i.id = o.invoice_id where mine.invoice_id = v_inv.id and i.status = 'ISSUED') then
    raise exception 'INV_ALREADY_INVOICED: Bu taslaktaki masraflardan biri başka bir faturada kesilmiş; taslağı silip yeniden oluşturun.' using errcode = 'P0001';
  end if;

  if v_inv.account_id is not null then
    select * into v_acc from public.ledger_accounts where id = v_inv.account_id;
  end if;
  if v_inv.direction = 'SALES' then
    v_number := app_private.next_invoice_number(v_inv.property_id,
      case v_inv.doc_type when 'E_FATURA' then v_prop.invoice_prefix_efatura when 'E_ARSIV' then v_prop.invoice_prefix_earsiv
           else v_prop.invoice_prefix_paper end, v_inv.issue_date);
  else
    v_number := v_inv.number;
  end if;
  if v_inv.direction = 'PURCHASE' then
    v_entry := app_private.insert_ledger_entry(v_acc, v_inv.issue_date, 'PURCHASE_INVOICE', left('Alış faturası ' || v_number, 200), -v_inv.grand_total);
    for ln in select * from public.invoice_lines where invoice_id = v_inv.id and stock_item_id is not null loop
      insert into public.stock_movements (organization_id, property_id, item_id, movement_date, kind, quantity, unit_cost, invoice_line_id, note, created_by)
      values (v_inv.organization_id, v_inv.property_id, ln.stock_item_id, v_inv.issue_date, 'PURCHASE', ln.quantity,
        round(ln.net_amount / ln.quantity, 4), ln.id, left('Alış faturası ' || v_number, 200), auth.uid());
    end loop;
  elsif v_inv.source = 'MANUAL' and v_acc.id is not null then
    v_entry := app_private.insert_ledger_entry(v_acc, v_inv.issue_date, 'SALES_INVOICE', left('Satış faturası ' || v_number, 200), v_inv.grand_total);
  end if;

  update public.invoices set status = 'ISSUED', issued_at = now(), issued_by = auth.uid(), ledger_entry_id = v_entry, number = v_number,
    provider_uuid = case when v_inv.direction = 'SALES' and v_inv.doc_type <> 'PAPER' then gen_random_uuid() end,
    provider_status = case when v_inv.direction = 'PURCHASE' or v_inv.doc_type = 'PAPER' then 'NOT_APPLICABLE'
                           when v_prop.einvoice_provider = 'NONE' then 'NOT_CONFIGURED' else 'QUEUED' end
  where id = v_inv.id returning * into v_inv;
  return v_inv;
end $$;

-- delete a draft (nothing was issued, nothing posted)
create or replace function public.delete_invoice_draft(p_invoice_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_inv public.invoices;
begin
  select * into v_inv from public.invoices where id = p_invoice_id for update;
  if v_inv.id is null or app_private.property_role(v_inv.property_id) is null then
    raise exception 'INV_NOT_FOUND: Fatura bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(v_inv.property_id);
  if v_inv.status <> 'DRAFT' then
    raise exception 'INV_NOT_DRAFT: Kesilmiş fatura silinemez; iptal edin.' using errcode = 'P0001';
  end if;
  delete from public.invoices where id = v_inv.id;
end $$;

-- cancel an issued invoice: cari entry reversed, stock taken back, folio charges released for a new invoice.
-- An e-invoice that reached GİB must also be cancelled at the integrator (status CANCEL_PENDING until then).
create or replace function public.cancel_invoice(p_invoice_id uuid, p_reason text) returns public.invoices
language plpgsql security definer set search_path = '' as $$
declare v_inv public.invoices; e public.ledger_entries; v_acc public.ledger_accounts; m record;
begin
  select * into v_inv from public.invoices where id = p_invoice_id for update;
  if v_inv.id is null or app_private.property_role(v_inv.property_id) is null then
    raise exception 'INV_NOT_FOUND: Fatura bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(v_inv.property_id, 'admin');
  if v_inv.status <> 'ISSUED' then
    raise exception 'INV_NOT_ISSUED: Yalnızca kesilmiş fatura iptal edilir.' using errcode = 'P0001';
  end if;
  if nullif(trim(coalesce(p_reason, '')), '') is null then
    raise exception 'INV_REASON_REQUIRED: İptal nedenini yazın.' using errcode = 'P0001';
  end if;
  if v_inv.ledger_entry_id is not null then
    select * into e from public.ledger_entries where id = v_inv.ledger_entry_id;
    select * into v_acc from public.ledger_accounts where id = e.account_id;
    perform app_private.insert_ledger_entry(v_acc, app_private.property_today(v_inv.property_id), 'REVERSAL',
      left('İptal: ' || e.description || ' ' || coalesce(v_inv.number, ''), 200), -e.amount, null, null, e.id);
  end if;
  for m in select s.* from public.stock_movements s join public.invoice_lines l on l.id = s.invoice_line_id
           where l.invoice_id = v_inv.id and s.reverses_id is null loop
    insert into public.stock_movements (organization_id, property_id, item_id, movement_date, kind, quantity, unit_cost, invoice_line_id, reverses_id, note, created_by)
    values (m.organization_id, m.property_id, m.item_id, app_private.property_today(m.property_id), 'REVERSAL', -m.quantity, m.unit_cost,
      m.invoice_line_id, m.id, left('İptal: ' || m.note, 200), auth.uid());
  end loop;
  update public.invoices set status = 'CANCELLED', cancelled_at = now(), cancelled_by = auth.uid(), cancel_reason = left(trim(p_reason), 300),
    provider_status = case when provider_status in ('SENT', 'ACCEPTED') then 'CANCEL_PENDING'
                           when provider_status in ('QUEUED', 'NOT_CONFIGURED', 'DEMO', 'ERROR', 'REJECTED') then 'CANCELLED'
                           else provider_status end
  where id = v_inv.id returning * into v_inv;
  return v_inv;
end $$;

-- the server-side sender reports what the integrator said (staff session; the provider key never reaches the browser)
create or replace function public.invoice_provider_result(p_invoice_id uuid, p_status text, p_message text default null,
  p_provider_number text default null)
returns public.invoices language plpgsql security definer set search_path = '' as $$
declare v_inv public.invoices; v_status text := upper(coalesce(p_status, ''));
begin
  select * into v_inv from public.invoices where id = p_invoice_id for update;
  if v_inv.id is null or app_private.property_role(v_inv.property_id) is null then
    raise exception 'INV_NOT_FOUND: Fatura bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(v_inv.property_id);
  if v_status not in ('DEMO', 'SENT', 'ACCEPTED', 'REJECTED', 'ERROR', 'CANCELLED') then
    raise exception 'INV_BAD_STATUS: Geçersiz entegratör durumu.' using errcode = 'P0001';
  end if;
  if v_inv.direction <> 'SALES' or v_inv.doc_type = 'PAPER' or v_inv.status = 'DRAFT' then
    raise exception 'INV_NOT_ELECTRONIC: Bu fatura entegratöre gönderilmez.' using errcode = 'P0001';
  end if;
  if v_status = 'CANCELLED' and v_inv.status <> 'CANCELLED' then
    raise exception 'INV_BAD_STATUS: Önce faturayı AXON''da iptal edin.' using errcode = 'P0001';
  end if;
  update public.invoices set provider_status = v_status, provider_message = left(nullif(trim(p_message), ''), 500),
    provider_attempts = provider_attempts + 1,
    number = case when p_provider_number ~ '^[A-Z0-9]{3}[0-9]{13}$' and v_status in ('SENT', 'ACCEPTED') then p_provider_number else number end
  where id = v_inv.id returning * into v_inv;
  return v_inv;
end $$;

-- ---------------------------------------------------------------------
-- Expenses without an invoice (kasa çıkışı + gider hesabı)
-- ---------------------------------------------------------------------
-- the expense columns are filled by a BEFORE INSERT trigger from a transaction-local setting (keeps insert_cash_movement generic)
create or replace function app_private.cash_movement_expense_cols() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.kind in ('EXPENSE', 'REVERSAL') and new.expense_account is null and coalesce(current_setting('axon.expense_account', true), '') <> '' then
    new.expense_account := nullif(current_setting('axon.expense_account', true), '');
    new.vat_amount := nullif(current_setting('axon.expense_vat', true), '')::numeric;
  end if;
  return new;
end $$;
drop trigger if exists cash_movements_expense_cols on public.cash_movements;
create trigger cash_movements_expense_cols before insert on public.cash_movements for each row execute function app_private.cash_movement_expense_cols();

create or replace function public.post_expense(p_register_id uuid, p_account_code text, p_amount numeric, p_description text,
  p_vat_rate numeric default 0, p_expense_date date default null, p_idempotency_key text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_reg public.cash_registers; v_id bigint; v_amt numeric := round(coalesce(p_amount, 0), 2); v_date date; v_rate numeric;
  v_code text := upper(coalesce(p_account_code, '')); v_vr numeric := coalesce(p_vat_rate, 0);
begin
  select * into v_reg from public.cash_registers where id = p_register_id;
  if v_reg.id is null or app_private.property_role(v_reg.property_id) is null then
    raise exception 'CASH_REGISTER_REQUIRED: Kasa bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(v_reg.property_id, 'admin');
  if p_idempotency_key is not null then
    select id into v_id from public.cash_movements where property_id = v_reg.property_id and idempotency_key = p_idempotency_key;
    if v_id is not null then return v_id; end if;
  end if;
  if not exists (select 1 from public.usali_accounts where code = v_code and kind = 'EXPENSE') then
    raise exception 'EXP_BAD_ACCOUNT: Gider türü seçin.' using errcode = 'P0001';
  end if;
  if v_amt <= 0 or v_amt > 10000000 then
    raise exception 'EXP_BAD_AMOUNT: Tutar 0''dan büyük olmalı.' using errcode = 'P0001';
  end if;
  if v_vr < 0 or v_vr > 0.5 then
    raise exception 'EXP_BAD_VAT: KDV oranı 0 ile %%50 arasında olmalı.' using errcode = 'P0001';
  end if;
  if nullif(trim(coalesce(p_description, '')), '') is null then
    raise exception 'EXP_DESC_REQUIRED: Açıklama yazın.' using errcode = 'P0001';
  end if;
  v_date := coalesce(p_expense_date, app_private.property_today(v_reg.property_id));
  if v_date > app_private.property_today(v_reg.property_id) then
    raise exception 'EXP_FUTURE_DATE: İleri tarihli gider girilemez.' using errcode = 'P0001';
  end if;
  v_rate := app_private.fx_rate(v_reg.property_id, v_reg.currency, v_date);
  -- the amount includes VAT: VAT part = amount × rate / (1 + rate), in the property currency
  perform set_config('axon.expense_account', v_code, true);
  perform set_config('axon.expense_vat', round(round(v_amt * v_rate, 2) * v_vr / (1 + v_vr), 2)::text, true);
  v_id := app_private.insert_cash_movement(v_reg, v_date, 'EXPENSE', trim(p_description), -round(v_amt * v_rate, 2), -v_amt,
    null, null, null, null, p_idempotency_key);
  perform set_config('axon.expense_account', '', true);
  perform set_config('axon.expense_vat', '', true);
  return v_id;
end $$;

-- reversal from the cash screen now also covers expenses and salary / advance payments
create or replace function public.reverse_cash_movement(p_movement_id bigint, p_reason text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare m public.cash_movements; v_reg public.cash_registers; c record; v_id bigint; v_first bigint;
begin
  select * into m from public.cash_movements where id = p_movement_id;
  if m.id is null then
    raise exception 'CASH_NOT_FOUND: Kasa hareketi bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(m.property_id, 'admin');
  if m.reverses_id is not null then
    raise exception 'CASH_BAD_REVERSAL: Ters kayıt yeniden ters çevrilemez.' using errcode = 'P0001';
  end if;
  if m.folio_txn_id is not null then
    raise exception 'CASH_BAD_REVERSAL: Folyo tahsilatı folyodan iptal edilir.' using errcode = 'P0001';
  end if;
  if m.ledger_entry_id is not null then
    return public.reverse_ledger_entry(m.ledger_entry_id, p_reason);
  end if;
  if m.kind not in ('OTHER_IN', 'OTHER_OUT', 'OPENING', 'ADJUSTMENT', 'TRANSFER', 'EXPENSE') then
    raise exception 'CASH_BAD_REVERSAL: Bu hareket kendi ekranından iptal edilir.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.cash_movements where reverses_id = m.id) then
    raise exception 'CASH_ALREADY_REVERSED: Bu hareket zaten iptal edilmiş.' using errcode = 'P0001';
  end if;
  for c in select * from public.cash_movements
            where (id = m.id or (m.transfer_group is not null and transfer_group = m.transfer_group)) and reverses_id is null order by id loop
    select * into v_reg from public.cash_registers where id = c.register_id;
    v_reg.is_active := true;
    perform set_config('axon.expense_account', coalesce(c.expense_account, ''), true);
    perform set_config('axon.expense_vat', coalesce((-c.vat_amount)::text, ''), true);
    v_id := app_private.insert_cash_movement(v_reg, app_private.property_today(c.property_id), 'REVERSAL',
      left('İptal: ' || c.description || coalesce(' (' || nullif(trim(p_reason), '') || ')', ''), 200), -c.base_amount, -c.amount,
      null, null, c.id, c.transfer_group);
    perform set_config('axon.expense_account', '', true);
    perform set_config('axon.expense_vat', '', true);
    -- reversals of an expense keep the expense account so reports net out
    v_first := coalesce(v_first, v_id);
  end loop;
  return v_first;
end $$;

-- ---------------------------------------------------------------------
-- Staff (personel): profile on a STAFF cari, payroll accrual, salary / advance payment
-- ---------------------------------------------------------------------
create table if not exists public.staff_profiles (
  account_id       uuid primary key,
  property_id      uuid not null,
  organization_id  uuid not null,
  position         text check (position is null or char_length(position) <= 80),
  department       text check (department is null or department in ('FRONT_OFFICE', 'HOUSEKEEPING', 'KITCHEN', 'SERVICE', 'MAINTENANCE', 'MANAGEMENT', 'OTHER')),
  start_date       date,
  end_date         date,
  monthly_salary   numeric(12,2) check (monthly_salary is null or monthly_salary >= 0),
  iban             text check (iban is null or iban ~ '^[A-Z]{2}[0-9A-Z]{10,40}$'),
  user_id          uuid references public.users(id) on delete set null,
  updated_at       timestamptz not null default now(),
  foreign key (account_id, property_id) references public.ledger_accounts(id, property_id) on delete cascade,
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete cascade,
  check (end_date is null or start_date is null or end_date >= start_date)
);
drop trigger if exists staff_profiles_touch on public.staff_profiles;
create trigger staff_profiles_touch before update on public.staff_profiles for each row execute function app_private.touch_updated_at();

-- p_data: name, phone, email, notes (cari) + position, department, start_date, end_date, monthly_salary, iban (profile)
create or replace function public.upsert_staff(p_property_id uuid, p_data jsonb, p_account_id uuid default null)
returns public.staff_profiles language plpgsql security definer set search_path = '' as $$
declare v_acc public.ledger_accounts; v_sp public.staff_profiles;
begin
  perform app_private.require_finance(p_property_id, 'admin');
  if p_account_id is null then
    v_acc := public.upsert_ledger_account(p_property_id, coalesce(p_data, '{}'::jsonb) || '{"kind":"STAFF"}'::jsonb);
  else
    select * into v_acc from public.ledger_accounts where id = p_account_id and property_id = p_property_id and kind = 'STAFF';
    if v_acc.id is null then
      raise exception 'ACC_NOT_FOUND: Personel bulunamadı.' using errcode = 'P0001';
    end if;
    v_acc := public.upsert_ledger_account(p_property_id, coalesce(p_data, '{}'::jsonb) - 'kind', v_acc.id);
  end if;
  begin
    insert into public.staff_profiles as s (account_id, property_id, organization_id, position, department, start_date, end_date, monthly_salary, iban)
    values (v_acc.id, v_acc.property_id, v_acc.organization_id, nullif(trim(p_data->>'position'), ''), nullif(upper(p_data->>'department'), ''),
      nullif(p_data->>'start_date', '')::date, nullif(p_data->>'end_date', '')::date, nullif(p_data->>'monthly_salary', '')::numeric,
      nullif(upper(regexp_replace(coalesce(p_data->>'iban', ''), '\s', '', 'g')), ''))
    on conflict (account_id) do update set
      position = case when p_data ? 'position' then excluded.position else s.position end,
      department = case when p_data ? 'department' then excluded.department else s.department end,
      start_date = case when p_data ? 'start_date' then excluded.start_date else s.start_date end,
      end_date = case when p_data ? 'end_date' then excluded.end_date else s.end_date end,
      monthly_salary = case when p_data ? 'monthly_salary' then excluded.monthly_salary else s.monthly_salary end,
      iban = case when p_data ? 'iban' then excluded.iban else s.iban end
    returning * into v_sp;
  exception when check_violation or invalid_text_representation or datetime_field_overflow then
    raise exception 'STAFF_BAD_INPUT: Personel bilgilerinden biri geçersiz (departman, tarih, maaş, IBAN).' using errcode = 'P0001';
  end;
  return v_sp;
end $$;

-- monthly salary accrual: the hotel owes the employee (cari alacak). Once per employee and month.
create or replace function public.post_payroll(p_account_id uuid, p_period date, p_amount numeric default null, p_description text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_acc public.ledger_accounts; v_sp public.staff_profiles; v_amt numeric; v_key text; v_id bigint; v_month date := date_trunc('month', p_period)::date;
begin
  select * into v_acc from public.ledger_accounts where id = p_account_id;
  if v_acc.id is null or v_acc.kind <> 'STAFF' or app_private.property_role(v_acc.property_id) is null then
    raise exception 'ACC_NOT_FOUND: Personel bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(v_acc.property_id, 'admin');
  if p_period is null or v_month > date_trunc('month', app_private.property_today(v_acc.property_id))::date then
    raise exception 'PAYROLL_BAD_PERIOD: Gelecek ay için maaş tahakkuku yapılamaz.' using errcode = 'P0001';
  end if;
  select * into v_sp from public.staff_profiles where account_id = v_acc.id;
  v_amt := round(coalesce(p_amount, v_sp.monthly_salary, 0), 2);
  if v_amt <= 0 or v_amt > 10000000 then
    raise exception 'PAYROLL_BAD_AMOUNT: Maaş tutarı girin (personel kartında aylık maaş yok).' using errcode = 'P0001';
  end if;
  v_key := 'payroll:' || v_acc.id::text || ':' || to_char(v_month, 'YYYY-MM');
  select id into v_id from public.ledger_entries where property_id = v_acc.property_id and idempotency_key = v_key;
  if v_id is not null then
    raise exception 'PAYROLL_EXISTS: % ayı maaşı bu personel için zaten tahakkuk etti.', to_char(v_month, 'MM.YYYY') using errcode = 'P0001';
  end if;
  return app_private.insert_ledger_entry(v_acc,
    least((v_month + interval '1 month' - interval '1 day')::date, app_private.property_today(v_acc.property_id)),
    'PAYROLL', left(coalesce(nullif(trim(p_description), ''), 'Maaş tahakkuku ' || to_char(v_month, 'MM.YYYY')), 200), -v_amt,
    null, null, null, null, null, null, v_key);
end $$;

-- salary or advance paid out of a register: cari borç (+), kasa çıkış (SALARY / ADVANCE)
create or replace function public.pay_staff(p_account_id uuid, p_amount numeric, p_register_id uuid, p_kind text default 'SALARY',
  p_pay_date date default null, p_description text default null, p_idempotency_key text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_acc public.ledger_accounts; v_reg public.cash_registers; v_amt numeric := round(coalesce(p_amount, 0), 2); v_kind text := upper(coalesce(p_kind, ''));
  v_date date; v_rate numeric; v_base numeric; v_entry bigint; v_desc text;
begin
  select * into v_acc from public.ledger_accounts where id = p_account_id;
  if v_acc.id is null or v_acc.kind <> 'STAFF' or app_private.property_role(v_acc.property_id) is null then
    raise exception 'ACC_NOT_FOUND: Personel bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(v_acc.property_id, 'admin');
  if p_idempotency_key is not null then
    select id into v_entry from public.ledger_entries where property_id = v_acc.property_id and idempotency_key = p_idempotency_key;
    if v_entry is not null then return v_entry; end if;
  end if;
  if v_kind not in ('SALARY', 'ADVANCE') then
    raise exception 'PAYROLL_BAD_KIND: Ödeme türü maaş veya avans olmalı.' using errcode = 'P0001';
  end if;
  if v_amt <= 0 or v_amt > 10000000 then
    raise exception 'PAYROLL_BAD_AMOUNT: Tutar 0''dan büyük olmalı.' using errcode = 'P0001';
  end if;
  select * into v_reg from public.cash_registers where id = p_register_id and property_id = v_acc.property_id;
  if v_reg.id is null then
    raise exception 'CASH_REGISTER_REQUIRED: Kasa bulunamadı.' using errcode = 'P0001';
  end if;
  v_date := coalesce(p_pay_date, app_private.property_today(v_acc.property_id));
  if v_date > app_private.property_today(v_acc.property_id) then
    raise exception 'PAYROLL_FUTURE_DATE: İleri tarihli ödeme girilemez.' using errcode = 'P0001';
  end if;
  v_rate := app_private.fx_rate(v_acc.property_id, v_reg.currency, v_date);
  v_base := round(v_amt * v_rate, 2);
  v_desc := coalesce(nullif(trim(p_description), ''), case when v_kind = 'SALARY' then 'Maaş ödemesi: ' else 'Avans: ' end || v_acc.name);
  v_entry := app_private.insert_ledger_entry(v_acc, v_date, 'PAYMENT_OUT', v_desc, v_base, null, null, null, null, null, null, p_idempotency_key);
  perform app_private.insert_cash_movement(v_reg, v_date, v_kind, v_desc, -v_base, -v_amt, null, v_entry);
  return v_entry;
end $$;

-- ---------------------------------------------------------------------
-- Stock
-- ---------------------------------------------------------------------
create table if not exists public.stock_items (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null,
  property_id      uuid not null,
  code             text not null check (code ~ '^[A-Z0-9_-]{2,24}$'),
  name             text not null check (char_length(name) between 2 and 120),
  category         text not null default 'OTHER' check (category in ('MINIBAR', 'FOOD', 'BEVERAGE', 'CLEANING', 'AMENITY', 'LINEN', 'TECHNICAL', 'OTHER')),
  unit             text not null default 'ADET' check (unit in ('ADET', 'KG', 'LT', 'PAKET')),
  sale_price       numeric(12,2) check (sale_price is null or sale_price >= 0),
  sale_vat_rate    numeric(5,4) not null default 0.20 check (sale_vat_rate between 0 and 0.5),
  revenue_account  text not null default 'FB_BEVERAGE' references public.usali_accounts(code),
  min_quantity     numeric(12,3) check (min_quantity is null or min_quantity >= 0),
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete cascade,
  unique (property_id, code),
  unique (id, property_id)
);
drop trigger if exists stock_items_touch on public.stock_items;
create trigger stock_items_touch before update on public.stock_items for each row execute function app_private.touch_updated_at();

do $$ begin
  alter table public.invoice_lines add constraint invoice_lines_stock_item_fk foreign key (stock_item_id, property_id)
    references public.stock_items(id, property_id);
exception when duplicate_object then null; end $$;

create table if not exists public.stock_movements (
  id               bigint generated always as identity primary key,
  organization_id  uuid not null,
  property_id      uuid not null,
  item_id          uuid not null,
  movement_date    date not null,
  kind             text not null check (kind in ('PURCHASE', 'IN', 'SALE', 'CONSUME', 'WASTE', 'COUNT', 'REVERSAL')),
  quantity         numeric(12,3) not null check (quantity <> 0),   -- + into stock, − out of stock
  unit_cost        numeric(14,4),
  invoice_line_id  bigint references public.invoice_lines(id),
  folio_txn_id     bigint references public.folio_transactions(id),
  reverses_id      bigint unique references public.stock_movements(id),
  note             text check (note is null or char_length(note) <= 200),
  created_by       uuid references public.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  foreign key (item_id, property_id) references public.stock_items(id, property_id) on delete restrict,
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete cascade
);
create index if not exists stock_movements_item_idx on public.stock_movements (item_id, movement_date, id);
create index if not exists stock_movements_folio_idx on public.stock_movements (folio_txn_id) where folio_txn_id is not null;
drop trigger if exists stock_movements_immutable on public.stock_movements;
create trigger stock_movements_immutable before update or delete on public.stock_movements for each row execute function app_private.ledger_immutable();
drop trigger if exists stock_movements_no_truncate on public.stock_movements;
create trigger stock_movements_no_truncate before truncate on public.stock_movements for each statement execute function app_private.ledger_immutable();

create or replace view public.stock_levels with (security_invoker = true) as
  select i.id as item_id, i.property_id, i.organization_id, i.code, i.name, i.category, i.unit, i.sale_price, i.min_quantity, i.is_active,
         coalesce(sum(m.quantity), 0)::numeric(14,3) as quantity,
         (select m2.unit_cost from public.stock_movements m2 where m2.item_id = i.id and m2.kind = 'PURCHASE' and m2.reverses_id is null
            order by m2.movement_date desc, m2.id desc limit 1) as last_cost
  from public.stock_items i left join public.stock_movements m on m.item_id = i.id
  group by i.id;

-- p_data: code, name, category, unit, sale_price, sale_vat_rate, revenue_account, min_quantity, is_active
create or replace function public.upsert_stock_item(p_property_id uuid, p_data jsonb, p_item_id uuid default null)
returns public.stock_items language plpgsql security definer set search_path = '' as $$
declare v_prop public.properties; v_item public.stock_items; v_rev text;
begin
  perform app_private.require_finance(p_property_id, 'admin');
  select * into v_prop from public.properties where id = p_property_id;
  v_rev := upper(nullif(p_data->>'revenue_account', ''));
  if v_rev is not null and v_rev not in ('FB_FOOD', 'FB_BEVERAGE', 'OOD_OTHER', 'MISC_INCOME') then
    raise exception 'STOCK_BAD_ACCOUNT: Satış hesabı yiyecek, içecek, diğer hizmet veya diğer gelir olmalı.' using errcode = 'P0001';
  end if;
  begin
    if p_item_id is null then
      insert into public.stock_items (organization_id, property_id, code, name, category, unit, sale_price, sale_vat_rate, revenue_account, min_quantity)
      values (v_prop.organization_id, v_prop.id, upper(trim(p_data->>'code')), trim(p_data->>'name'),
        upper(coalesce(nullif(p_data->>'category', ''), 'OTHER')), upper(coalesce(nullif(p_data->>'unit', ''), 'ADET')),
        nullif(p_data->>'sale_price', '')::numeric, coalesce(nullif(p_data->>'sale_vat_rate', '')::numeric, 0.20),
        coalesce(v_rev, 'FB_BEVERAGE'), nullif(p_data->>'min_quantity', '')::numeric)
      returning * into v_item;
    else
      update public.stock_items set
        name = coalesce(nullif(trim(p_data->>'name'), ''), name),
        category = coalesce(upper(nullif(p_data->>'category', '')), category),
        unit = coalesce(upper(nullif(p_data->>'unit', '')), unit),
        sale_price = case when p_data ? 'sale_price' then nullif(p_data->>'sale_price', '')::numeric else sale_price end,
        sale_vat_rate = coalesce(nullif(p_data->>'sale_vat_rate', '')::numeric, sale_vat_rate),
        revenue_account = coalesce(v_rev, revenue_account),
        min_quantity = case when p_data ? 'min_quantity' then nullif(p_data->>'min_quantity', '')::numeric else min_quantity end,
        is_active = case when p_data ? 'is_active' then (p_data->>'is_active')::boolean else is_active end
      where id = p_item_id and property_id = p_property_id returning * into v_item;
      if v_item.id is null then
        raise exception 'STOCK_NOT_FOUND: Stok kartı bulunamadı.' using errcode = 'P0001';
      end if;
    end if;
  exception
    when check_violation or not_null_violation or invalid_text_representation then
      raise exception 'STOCK_BAD_INPUT: Stok kartı bilgileri geçersiz (kod 2-24 büyük harf/rakam, ad, kategori, birim, fiyat).' using errcode = 'P0001';
    when unique_violation then
      raise exception 'STOCK_DUPLICATE: Bu kodla bir stok kartı zaten var.' using errcode = 'P0001';
  end;
  return v_item;
end $$;

-- manual stock movement: IN (giriş), CONSUME (kullanım), WASTE (fire), COUNT (sayım: p_quantity = counted quantity)
create or replace function public.post_stock_movement(p_item_id uuid, p_kind text, p_quantity numeric, p_note text default null,
  p_unit_cost numeric default null, p_movement_date date default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_item public.stock_items; v_kind text := upper(coalesce(p_kind, '')); v_q numeric := round(coalesce(p_quantity, 0), 3); v_have numeric;
  v_id bigint; v_date date;
begin
  select * into v_item from public.stock_items where id = p_item_id;
  if v_item.id is null or app_private.property_role(v_item.property_id) is null then
    raise exception 'STOCK_NOT_FOUND: Stok kartı bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(v_item.property_id, case when v_kind = 'CONSUME' then 'staff' else 'admin' end);
  if v_kind not in ('IN', 'CONSUME', 'WASTE', 'COUNT') then
    raise exception 'STOCK_BAD_KIND: Hareket türü giriş, kullanım, fire veya sayım olmalı.' using errcode = 'P0001';
  end if;
  if (v_kind = 'COUNT' and v_q < 0) or (v_kind <> 'COUNT' and v_q <= 0) or v_q > 1000000 then
    raise exception 'STOCK_BAD_QTY: Miktar geçersiz.' using errcode = 'P0001';
  end if;
  if p_unit_cost is not null and (p_unit_cost < 0 or p_unit_cost > 10000000) then
    raise exception 'STOCK_BAD_COST: Birim maliyet geçersiz.' using errcode = 'P0001';
  end if;
  v_date := coalesce(p_movement_date, app_private.property_today(v_item.property_id));
  if v_date > app_private.property_today(v_item.property_id) then
    raise exception 'STOCK_FUTURE_DATE: İleri tarihli stok hareketi girilemez.' using errcode = 'P0001';
  end if;
  perform 1 from public.stock_items where id = v_item.id for update;
  select coalesce(sum(quantity), 0) into v_have from public.stock_movements where item_id = v_item.id;
  if v_kind = 'COUNT' then
    if v_q = v_have then return null; end if;
    v_q := v_q - v_have;
  elsif v_kind in ('CONSUME', 'WASTE') then
    v_q := -v_q;
  end if;
  insert into public.stock_movements (organization_id, property_id, item_id, movement_date, kind, quantity, unit_cost, note, created_by)
  values (v_item.organization_id, v_item.property_id, v_item.id, v_date, v_kind, v_q, p_unit_cost, left(nullif(trim(p_note), ''), 200), auth.uid())
  returning id into v_id;
  return v_id;
end $$;

-- sell a stock item to a guest: folio extra line + stock out (negative stock allowed: minibar is counted after use)
create or replace function public.post_folio_item(p_reservation_id uuid, p_item_id uuid, p_quantity numeric default 1, p_idempotency_key text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_folio public.folios; v_item public.stock_items; v_q numeric := round(coalesce(p_quantity, 0), 3); v_txn bigint;
begin
  v_folio := app_private.lock_folio_for(p_reservation_id);
  select * into v_item from public.stock_items where id = p_item_id and property_id = v_folio.property_id;
  if v_item.id is null then
    raise exception 'STOCK_NOT_FOUND: Stok kartı bulunamadı.' using errcode = 'P0001';
  end if;
  if not v_item.is_active or v_item.sale_price is null or v_item.sale_price <= 0 then
    raise exception 'STOCK_NOT_FOR_SALE: % satışa açık değil (satış fiyatı yok).', v_item.name using errcode = 'P0001';
  end if;
  if v_q <= 0 or v_q > 1000 or v_q <> trunc(v_q) then
    raise exception 'STOCK_BAD_QTY: Adet 1 ile 1000 arasında tam sayı olmalı.' using errcode = 'P0001';
  end if;
  if p_idempotency_key is not null and exists (select 1 from public.folio_transactions where folio_id = v_folio.id and idempotency_key = p_idempotency_key) then
    return (select id from public.folio_transactions where folio_id = v_folio.id and idempotency_key = p_idempotency_key);
  end if;
  v_txn := public.post_folio_transaction(p_reservation_id, 'EXTRA', round(v_item.sale_price * v_q, 2),
    left(v_item.name || case when v_q > 1 then ' × ' || trim(to_char(v_q, 'FM9999990')) else '' end, 200),
    v_item.revenue_account, null, v_item.sale_vat_rate, null, p_idempotency_key);
  insert into public.stock_movements (organization_id, property_id, item_id, movement_date, kind, quantity, folio_txn_id, note, created_by)
  values (v_item.organization_id, v_item.property_id, v_item.id, app_private.property_today(v_item.property_id), 'SALE', -v_q, v_txn,
    left((select code from public.reservations where id = p_reservation_id) || ' · folyo satışı', 200), auth.uid());
  return v_txn;
end $$;

-- a folio reversal puts sold items back
create or replace function app_private.folio_txn_stock_reversal() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m record;
begin
  if new.reverses_id is null or new.txn_type <> 'EXTRA' then return null; end if;
  for m in select * from public.stock_movements where folio_txn_id = new.reverses_id and reverses_id is null loop
    insert into public.stock_movements (organization_id, property_id, item_id, movement_date, kind, quantity, folio_txn_id, reverses_id, note, created_by)
    values (m.organization_id, m.property_id, m.item_id, new.service_date, 'REVERSAL', -m.quantity, new.id, m.id, left('İptal: ' || coalesce(m.note, ''), 200), auth.uid());
  end loop;
  return null;
end $$;
drop trigger if exists folio_txn_stock_reversal on public.folio_transactions;
create trigger folio_txn_stock_reversal after insert on public.folio_transactions for each row execute function app_private.folio_txn_stock_reversal();

-- ---------------------------------------------------------------------
-- Overview (Genel Bakış) for a period
-- ---------------------------------------------------------------------
create or replace function public.accounting_overview(p_property_id uuid, p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v jsonb;
begin
  perform app_private.require_finance(p_property_id);
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 400 then
    raise exception 'REPORT_BAD_PERIOD: Tarih aralığı geçersiz (en fazla 400 gün).' using errcode = 'P0001';
  end if;
  select jsonb_build_object(
    'currency', (select currency from public.properties where id = p_property_id),
    'revenue', coalesce((select jsonb_object_agg(account_code, amt) from (
        select t.account_code, sum(t.amount) amt from public.folio_transactions t join public.usali_accounts a on a.code = t.account_code
        where t.property_id = p_property_id and t.service_date between p_from and p_to and a.kind in ('REVENUE', 'ALLOWANCE')
        group by t.account_code) x), '{}'::jsonb)
      || coalesce((select jsonb_object_agg('INVOICE_' || account_code, amt) from (
        select l.account_code, sum(l.net_amount) amt from public.invoice_lines l join public.invoices i on i.id = l.invoice_id
        where i.property_id = p_property_id and i.direction = 'SALES' and i.source = 'MANUAL' and i.status = 'ISSUED'
          and i.issue_date between p_from and p_to group by l.account_code) x), '{}'::jsonb),
    'taxes', coalesce((select jsonb_object_agg(account_code, amt) from (
        select account_code, sum(amount) amt from public.folio_transactions
        where property_id = p_property_id and service_date between p_from and p_to and account_code in ('TAX_VAT', 'TAX_LODGING')
        group by account_code) x), '{}'::jsonb),
    'collections', coalesce((select jsonb_object_agg(payment_method, amt) from (
        select payment_method, -sum(amount) amt from public.folio_transactions
        where property_id = p_property_id and service_date between p_from and p_to and txn_type in ('PAYMENT', 'REFUND')
        group by payment_method) x), '{}'::jsonb),
    'expenses', coalesce((select jsonb_object_agg(code, amt) from (
        select code, sum(amt) amt from (
          select l.account_code code, l.net_amount amt from public.invoice_lines l join public.invoices i on i.id = l.invoice_id
           where i.property_id = p_property_id and i.direction = 'PURCHASE' and i.status = 'ISSUED' and i.issue_date between p_from and p_to
          union all
          select m.expense_account, -m.base_amount - coalesce(m.vat_amount, 0)
            from public.cash_movements m where m.property_id = p_property_id and m.expense_account is not null and m.movement_date between p_from and p_to
          union all
          select 'EXP_PAYROLL', -e.amount from public.ledger_entries e join public.ledger_accounts a on a.id = e.account_id
           where e.property_id = p_property_id and a.kind = 'STAFF' and (e.kind = 'PAYROLL' or (e.kind = 'REVERSAL' and exists (
                 select 1 from public.ledger_entries o where o.id = e.reverses_id and o.kind = 'PAYROLL')))
             and e.entry_date between p_from and p_to
          union all
          select 'ROOMS_COMMISSIONS', round(t.amount * r.commission_rate, 2) from public.folio_transactions t join public.reservations r on r.id = t.reservation_id
           where t.property_id = p_property_id and t.service_date between p_from and p_to and t.account_code in ('ROOMS_TRANSIENT', 'ROOMS_ALLOWANCE', 'ROOMS_NO_SHOW')
             and r.commission_rate > 0
        ) u group by code) x), '{}'::jsonb),
    'cash', coalesce((select jsonb_agg(jsonb_build_object('register_id', register_id, 'name', name, 'kind', kind, 'currency', currency,
        'balance', balance, 'base_balance', base_balance) order by name) from public.cash_register_balances where property_id = p_property_id and is_active), '[]'::jsonb),
    'receivables', coalesce((select sum(balance) from public.ledger_account_balances where property_id = p_property_id and balance > 0), 0),
    'payables', coalesce((select -sum(balance) from public.ledger_account_balances where property_id = p_property_id and balance < 0), 0),
    'open_guest_balances', coalesce((select sum(t.amount) from public.folio_transactions t join public.folios f on f.id = t.folio_id
        where t.property_id = p_property_id and f.status = 'OPEN'), 0),
    'invoices', jsonb_build_object(
        'sales_count', (select count(*) from public.invoices where property_id = p_property_id and direction = 'SALES' and status = 'ISSUED' and issue_date between p_from and p_to),
        'sales_total', coalesce((select sum(grand_total) from public.invoices where property_id = p_property_id and direction = 'SALES' and status = 'ISSUED' and issue_date between p_from and p_to), 0),
        'purchase_count', (select count(*) from public.invoices where property_id = p_property_id and direction = 'PURCHASE' and status = 'ISSUED' and issue_date between p_from and p_to),
        'purchase_total', coalesce((select sum(grand_total) from public.invoices where property_id = p_property_id and direction = 'PURCHASE' and status = 'ISSUED' and issue_date between p_from and p_to), 0),
        'uninvoiced_stays', (select count(distinct t.reservation_id) from public.folio_transactions t
           where t.property_id = p_property_id and t.service_date between p_from and p_to and t.txn_type in ('ROOM_CHARGE', 'EXTRA')
             and t.reverses_id is null and not exists (select 1 from public.folio_transactions r where r.reverses_id = t.id)
             and not app_private.txn_invoiced(t.id)),
        'provider_problems', (select count(*) from public.invoices where property_id = p_property_id and provider_status in ('ERROR', 'REJECTED', 'CANCEL_PENDING')))
  ) into v;
  return v;
end $$;

-- ---------------------------------------------------------------------
-- RLS and privileges
-- ---------------------------------------------------------------------
alter table public.invoices           enable row level security;
alter table public.invoice_lines      enable row level security;
alter table public.invoice_folio_txns enable row level security;
alter table public.staff_profiles     enable row level security;
alter table public.stock_items        enable row level security;
alter table public.stock_movements    enable row level security;

drop policy if exists inv_select on public.invoices;
create policy inv_select on public.invoices for select to authenticated
  using (app_private.property_role(property_id) in ('owner', 'manager', 'front_desk'));
drop policy if exists invl_select on public.invoice_lines;
create policy invl_select on public.invoice_lines for select to authenticated
  using (app_private.property_role(property_id) in ('owner', 'manager', 'front_desk'));
drop policy if exists invf_select on public.invoice_folio_txns;
create policy invf_select on public.invoice_folio_txns for select to authenticated
  using (exists (select 1 from public.invoices i where i.id = invoice_id and app_private.property_role(i.property_id) in ('owner', 'manager', 'front_desk')));
-- salaries: owners and managers only
drop policy if exists staff_select on public.staff_profiles;
create policy staff_select on public.staff_profiles for select to authenticated
  using (app_private.property_role(property_id) in ('owner', 'manager'));
drop policy if exists stk_select on public.stock_items;
create policy stk_select on public.stock_items for select to authenticated
  using (app_private.property_role(property_id) in ('owner', 'manager', 'front_desk'));
drop policy if exists stkm_select on public.stock_movements;
create policy stkm_select on public.stock_movements for select to authenticated
  using (app_private.property_role(property_id) in ('owner', 'manager', 'front_desk'));

revoke all on public.invoices, public.invoice_lines, public.invoice_folio_txns, public.staff_profiles, public.stock_items,
              public.stock_movements, public.stock_levels from anon, authenticated;
grant select on public.invoices, public.invoice_lines, public.invoice_folio_txns, public.staff_profiles, public.stock_items,
                public.stock_movements, public.stock_levels to authenticated;
revoke all on app_private.invoice_counters from public, anon, authenticated;

revoke all on function app_private.next_invoice_number(uuid, text, date) from public, authenticated;
revoke all on function app_private.folio_charge_live(public.folio_transactions) from public, authenticated;
revoke all on function app_private.txn_invoiced(bigint) from public, authenticated;
revoke all on function app_private.invoice_add_folio_lines(public.invoices, uuid[]) from public, authenticated;
revoke all on function app_private.invoice_recalc(uuid) from public, authenticated;
revoke all on function app_private.invoice_doc_type(text, jsonb, text) from public, authenticated;

do $$
declare f text;
begin
  foreach f in array array[
    'public.create_folio_invoice(uuid, jsonb, text, uuid)',
    'public.create_batch_invoice(uuid, uuid[], text, boolean)',
    'public.create_manual_invoice(uuid, jsonb, jsonb)',
    'public.issue_invoice(uuid)',
    'public.delete_invoice_draft(uuid)',
    'public.cancel_invoice(uuid, text)',
    'public.invoice_provider_result(uuid, text, text, text)',
    'public.post_expense(uuid, text, numeric, text, numeric, date, text)',
    'public.reverse_cash_movement(bigint, text)',
    'public.upsert_staff(uuid, jsonb, uuid)',
    'public.post_payroll(uuid, date, numeric, text)',
    'public.pay_staff(uuid, numeric, uuid, text, date, text, text)',
    'public.upsert_stock_item(uuid, jsonb, uuid)',
    'public.post_stock_movement(uuid, text, numeric, text, numeric, date)',
    'public.post_folio_item(uuid, uuid, numeric, text)',
    'public.accounting_overview(uuid, date, date)'] loop
    execute 'revoke all on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end $$;

-- audit trail; personal data of the buyer and bank details stay out of the log (KVKK)
drop trigger if exists audit_row on public.invoices;
create trigger audit_row after insert or update or delete on public.invoices for each row
  execute function app_private.audit_row('buyer_name', 'buyer_email', 'buyer_tax_number', 'buyer_address', 'buyer_tax_office', 'provider_message');
drop trigger if exists audit_row on public.staff_profiles;
create trigger audit_row after insert or update or delete on public.staff_profiles for each row execute function app_private.audit_row('iban');
drop trigger if exists audit_row on public.stock_items;
create trigger audit_row after insert or update or delete on public.stock_items for each row execute function app_private.audit_row();
