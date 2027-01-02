-- =====================================================================
-- AXON Hotel PMS · Accounting core (cari hesaplar, kasalar, döviz)
--
-- * cash_registers   : kasa / banka / POS / online tahsilat hesapları (otel başına)
-- * exchange_rates   : günlük döviz kuru (1 birim döviz = kaç birim otel para birimi)
-- * ledger_accounts  : cari kartlar — acenta, kanal (OTA), şirket, tedarikçi, personel
-- * ledger_entries   : cari hareketler (append-only, + = cari bize borçlu, − = alacaklı)
-- * cash_movements   : kasa hareketleri (append-only, + = giriş, − = çıkış)
-- * folio ödemeleri  : yeni ödeme tipleri (cari hesap, mail order, diğer), dövizli ödeme,
--                      kasa seçimi; her tahsilat/iade otomatik olarak kasa veya cari hareketi
--                      üretir, folyo iptali (ters kayıt) bağlı hareketi de ters çevirir.
-- * rezervasyon      : ödeme sorumlusu (misafir / acenta / şirket / kanal) ve cari hesap
--
-- Every write goes through a checked RPC; ledgers are append-only (corrections are reversals).
-- Idempotent: safe to run more than once.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Permission helper for finance work
--   p_level 'staff'  : owner, manager, front desk (tahsilat, cari hareket)
--   p_level 'admin'  : owner, manager (kasa/cari ayarları, düzeltmeler, giderler)
-- ---------------------------------------------------------------------
create or replace function app_private.require_finance(p_property uuid, p_level text default 'staff')
returns public.member_role language plpgsql stable security definer set search_path = '' as $$
declare v_role public.member_role;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED: Oturum açmanız gerekiyor.' using errcode = '42501';
  end if;
  v_role := app_private.property_role(p_property);
  if v_role is null or v_role = 'housekeeping'
     or (p_level = 'admin' and v_role not in ('owner', 'manager')) then
    raise exception 'FORBIDDEN: Bu muhasebe işlemi için yetkiniz yok.' using errcode = '42501';
  end if;
  return v_role;
end $$;

-- ---------------------------------------------------------------------
-- Cash registers (kasalar)
-- ---------------------------------------------------------------------
create table if not exists public.cash_registers (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null,
  property_id      uuid not null,
  name             text not null check (char_length(name) between 2 and 60),
  kind             text not null check (kind in ('CASH', 'BANK', 'POS', 'ONLINE')),
  currency         char(3) not null check (currency ~ '^[A-Z]{3}$'),
  iban             text check (iban is null or iban ~ '^[A-Z]{2}[0-9A-Z ]{10,40}$'),
  is_active        boolean not null default true,
  sort_order       smallint not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete cascade,
  unique (property_id, name),
  unique (id, property_id)
);
drop trigger if exists cash_registers_touch on public.cash_registers;
create trigger cash_registers_touch before update on public.cash_registers for each row execute function app_private.touch_updated_at();

create or replace function app_private.add_default_registers(p_property uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.cash_registers (organization_id, property_id, name, kind, currency, sort_order)
  select p.organization_id, p.id, x.name, x.kind, p.currency, x.ord
  from public.properties p
  cross join (values ('Merkez Kasa', 'CASH', 1), ('Banka', 'BANK', 2), ('POS', 'POS', 3), ('Online Tahsilat', 'ONLINE', 4)) as x(name, kind, ord)
  where p.id = p_property
  on conflict (property_id, name) do nothing;
$$;

create or replace function app_private.on_property_created_registers() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform app_private.add_default_registers(new.id);
  return null;
end $$;
drop trigger if exists properties_default_registers on public.properties;
create trigger properties_default_registers after insert on public.properties
  for each row execute function app_private.on_property_created_registers();

select app_private.add_default_registers(id) from public.properties;

-- ---------------------------------------------------------------------
-- Exchange rates (günlük kur). rate = 1 unit of `currency` in the property currency.
-- ---------------------------------------------------------------------
create table if not exists public.exchange_rates (
  id               bigint generated always as identity primary key,
  organization_id  uuid not null,
  property_id      uuid not null,
  rate_date        date not null,
  currency         char(3) not null check (currency ~ '^[A-Z]{3}$'),
  rate             numeric(14,6) not null check (rate > 0 and rate < 1000000),
  source           text not null default 'MANUAL' check (source in ('MANUAL', 'TCMB')),
  created_by       uuid references public.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete cascade,
  unique (property_id, rate_date, currency)
);

-- latest rate on or before the date; the property's own currency is always 1
create or replace function app_private.fx_rate(p_property uuid, p_currency text, p_date date)
returns numeric language plpgsql stable security definer set search_path = '' as $$
declare v_base text; v_rate numeric;
begin
  select currency into v_base from public.properties where id = p_property;
  if upper(p_currency) = v_base then return 1; end if;
  select rate into v_rate from public.exchange_rates
   where property_id = p_property and currency = upper(p_currency) and rate_date <= p_date
   order by rate_date desc limit 1;
  if v_rate is null then
    raise exception 'FX_RATE_MISSING: % için % tarihli veya daha eski bir kur girilmemiş.', upper(p_currency), app_private.fmt_date(p_date) using errcode = 'P0001';
  end if;
  return v_rate;
end $$;

create or replace function public.set_exchange_rates(p_property_id uuid, p_rate_date date, p_rates jsonb, p_source text default 'MANUAL')
returns int language plpgsql security definer set search_path = '' as $$
declare v_prop public.properties; v_n int := 0; r record;
begin
  perform app_private.require_finance(p_property_id);
  select * into v_prop from public.properties where id = p_property_id;
  if p_rate_date is null or p_rate_date > app_private.property_today(p_property_id) + 1 then
    raise exception 'FX_BAD_DATE: Kur tarihi geçersiz.' using errcode = 'P0001';
  end if;
  if p_source not in ('MANUAL', 'TCMB') then
    raise exception 'FX_BAD_SOURCE: Kur kaynağı geçersiz.' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_rates) <> 'object' then
    raise exception 'FX_BAD_INPUT: Kurlar {"EUR": 55.41} biçiminde olmalı.' using errcode = 'P0001';
  end if;
  for r in select upper(key) as cur, value from jsonb_each(p_rates) loop
    if r.cur !~ '^[A-Z]{3}$' or r.cur = v_prop.currency or jsonb_typeof(r.value) <> 'number'
       or (r.value)::text::numeric <= 0 or (r.value)::text::numeric >= 1000000 then
      raise exception 'FX_BAD_INPUT: % için kur geçersiz.', r.cur using errcode = 'P0001';
    end if;
    insert into public.exchange_rates (organization_id, property_id, rate_date, currency, rate, source, created_by)
    values (v_prop.organization_id, v_prop.id, p_rate_date, r.cur, round((r.value)::text::numeric, 6), p_source, auth.uid())
    on conflict (property_id, rate_date, currency) do update set rate = excluded.rate, source = excluded.source, created_by = excluded.created_by;
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;

-- ---------------------------------------------------------------------
-- Ledger accounts (cari kartlar)
-- ---------------------------------------------------------------------
create table if not exists public.ledger_accounts (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null,
  property_id      uuid not null,
  code             text not null check (code ~ '^[A-Z]{3}-[0-9]{4,6}$'),
  kind             text not null check (kind in ('AGENCY', 'CHANNEL', 'COMPANY', 'SUPPLIER', 'STAFF', 'OTHER')),
  name             text not null check (char_length(name) between 2 and 160),
  tax_office       text check (tax_office is null or char_length(tax_office) <= 80),
  tax_number       text check (tax_number is null or tax_number ~ '^[0-9]{10,11}$'),
  address          text check (address is null or char_length(address) <= 400),
  city             text check (city is null or char_length(city) <= 80),
  country          char(2) check (country is null or country ~ '^[A-Z]{2}$'),
  email            text check (email is null or (char_length(email) <= 200 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  phone            text check (phone is null or char_length(phone) <= 40),
  contact_name     text check (contact_name is null or char_length(contact_name) <= 120),
  channel_code     text,
  credit_limit     numeric(12,2) check (credit_limit is null or credit_limit >= 0),
  payment_term_days smallint check (payment_term_days is null or payment_term_days between 0 and 365),
  notes            text check (notes is null or char_length(notes) <= 1000),
  is_active        boolean not null default true,
  created_by       uuid references public.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete cascade,
  foreign key (organization_id, channel_code) references public.distribution_channels(organization_id, code),
  unique (property_id, code),
  unique (id, property_id),
  check ((kind = 'CHANNEL') = (channel_code is not null))
);
create unique index if not exists ledger_accounts_channel_once on public.ledger_accounts (property_id, channel_code) where channel_code is not null;
create index if not exists ledger_accounts_property_idx on public.ledger_accounts (property_id, kind, name);
drop trigger if exists ledger_accounts_touch on public.ledger_accounts;
create trigger ledger_accounts_touch before update on public.ledger_accounts for each row execute function app_private.touch_updated_at();

create or replace function app_private.next_account_code(p_property uuid, p_kind text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_prefix text := case p_kind when 'AGENCY' then 'ACN' when 'CHANNEL' then 'KNL' when 'COMPANY' then 'SRK'
                                     when 'SUPPLIER' then 'TDR' when 'STAFF' then 'PRS' else 'DGR' end;
        v_n int;
begin
  perform pg_advisory_xact_lock(hashtext('ledger_account_code:' || p_property::text));
  select coalesce(max(substring(code from 5)::int), 0) + 1 into v_n from public.ledger_accounts
   where property_id = p_property and code like v_prefix || '-%';
  return v_prefix || '-' || lpad(v_n::text, 4, '0');
end $$;

-- the CHANNEL account of a distribution channel (created on first use)
create or replace function app_private.channel_account(p_property uuid, p_channel text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_ch public.distribution_channels; v_prop public.properties;
begin
  select id into v_id from public.ledger_accounts where property_id = p_property and channel_code = p_channel;
  if v_id is not null then return v_id; end if;
  select * into v_prop from public.properties where id = p_property;
  select * into v_ch from public.distribution_channels where organization_id = v_prop.organization_id and code = p_channel;
  if v_ch.id is null then return null; end if;
  insert into public.ledger_accounts (organization_id, property_id, code, kind, name, channel_code, created_by)
  values (v_prop.organization_id, p_property, app_private.next_account_code(p_property, 'CHANNEL'), 'CHANNEL', v_ch.name, v_ch.code, auth.uid())
  on conflict (property_id, channel_code) where channel_code is not null do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from public.ledger_accounts where property_id = p_property and channel_code = p_channel;
  end if;
  return v_id;
end $$;

-- create or update a cari card. p_data keys: kind, name, tax_office, tax_number, address, city, country, email, phone,
-- contact_name, channel_code, credit_limit, payment_term_days, notes, is_active
create or replace function public.upsert_ledger_account(p_property_id uuid, p_data jsonb, p_account_id uuid default null)
returns public.ledger_accounts language plpgsql security definer set search_path = '' as $$
declare v_prop public.properties; v_acc public.ledger_accounts; v_kind text; v_name text;
begin
  perform app_private.require_finance(p_property_id);
  select * into v_prop from public.properties where id = p_property_id;
  if jsonb_typeof(coalesce(p_data, 'null'::jsonb)) <> 'object' then
    raise exception 'ACC_BAD_INPUT: Cari bilgileri eksik.' using errcode = 'P0001';
  end if;
  v_name := nullif(trim(coalesce(p_data->>'name', '')), '');
  if p_account_id is null then
    v_kind := upper(coalesce(p_data->>'kind', ''));
    if v_kind not in ('AGENCY', 'CHANNEL', 'COMPANY', 'SUPPLIER', 'STAFF', 'OTHER') then
      raise exception 'ACC_BAD_KIND: Cari türü acenta, kanal, şirket, tedarikçi, personel veya diğer olmalı.' using errcode = 'P0001';
    end if;
    if v_name is null or char_length(v_name) < 2 then
      raise exception 'ACC_NAME_REQUIRED: Cari adı en az 2 karakter olmalı.' using errcode = 'P0001';
    end if;
    if v_kind = 'CHANNEL' and nullif(p_data->>'channel_code', '') is null then
      raise exception 'ACC_CHANNEL_REQUIRED: Kanal carisi için satış kanalı seçin.' using errcode = 'P0001';
    end if;
    begin
      insert into public.ledger_accounts (organization_id, property_id, code, kind, name, tax_office, tax_number, address, city, country,
        email, phone, contact_name, channel_code, credit_limit, payment_term_days, notes, created_by)
      values (v_prop.organization_id, v_prop.id, app_private.next_account_code(v_prop.id, v_kind), v_kind, v_name,
        nullif(trim(p_data->>'tax_office'), ''), nullif(regexp_replace(coalesce(p_data->>'tax_number', ''), '\s', '', 'g'), ''),
        nullif(trim(p_data->>'address'), ''), nullif(trim(p_data->>'city'), ''), nullif(upper(trim(p_data->>'country')), ''),
        nullif(lower(trim(p_data->>'email')), ''), nullif(trim(p_data->>'phone'), ''), nullif(trim(p_data->>'contact_name'), ''),
        case when v_kind = 'CHANNEL' then upper(p_data->>'channel_code') end,
        nullif(p_data->>'credit_limit', '')::numeric, nullif(p_data->>'payment_term_days', '')::smallint,
        nullif(trim(p_data->>'notes'), ''), auth.uid())
      returning * into v_acc;
    exception
      when check_violation then
        raise exception 'ACC_BAD_INPUT: Cari bilgilerinden biri geçersiz (vergi no 10-11 hane, e-posta, ülke kodu).' using errcode = 'P0001';
      when unique_violation then
        raise exception 'ACC_DUPLICATE: Bu kanal için zaten bir cari var.' using errcode = 'P0001';
      when foreign_key_violation then
        raise exception 'ACC_CHANNEL_REQUIRED: Satış kanalı bulunamadı.' using errcode = 'P0001';
    end;
    return v_acc;
  end if;

  select * into v_acc from public.ledger_accounts where id = p_account_id and property_id = p_property_id for update;
  if v_acc.id is null then
    raise exception 'ACC_NOT_FOUND: Cari bulunamadı.' using errcode = 'P0001';
  end if;
  begin
    update public.ledger_accounts set
      name = coalesce(v_name, name),
      tax_office = case when p_data ? 'tax_office' then nullif(trim(p_data->>'tax_office'), '') else tax_office end,
      tax_number = case when p_data ? 'tax_number' then nullif(regexp_replace(coalesce(p_data->>'tax_number', ''), '\s', '', 'g'), '') else tax_number end,
      address = case when p_data ? 'address' then nullif(trim(p_data->>'address'), '') else address end,
      city = case when p_data ? 'city' then nullif(trim(p_data->>'city'), '') else city end,
      country = case when p_data ? 'country' then nullif(upper(trim(p_data->>'country')), '') else country end,
      email = case when p_data ? 'email' then nullif(lower(trim(p_data->>'email')), '') else email end,
      phone = case when p_data ? 'phone' then nullif(trim(p_data->>'phone'), '') else phone end,
      contact_name = case when p_data ? 'contact_name' then nullif(trim(p_data->>'contact_name'), '') else contact_name end,
      credit_limit = case when p_data ? 'credit_limit' then nullif(p_data->>'credit_limit', '')::numeric else credit_limit end,
      payment_term_days = case when p_data ? 'payment_term_days' then nullif(p_data->>'payment_term_days', '')::smallint else payment_term_days end,
      notes = case when p_data ? 'notes' then nullif(trim(p_data->>'notes'), '') else notes end,
      is_active = case when p_data ? 'is_active' then (p_data->>'is_active')::boolean else is_active end
    where id = v_acc.id returning * into v_acc;
  exception when check_violation then
    raise exception 'ACC_BAD_INPUT: Cari bilgilerinden biri geçersiz (vergi no 10-11 hane, e-posta, ülke kodu).' using errcode = 'P0001';
  end;
  return v_acc;
end $$;

-- ---------------------------------------------------------------------
-- Ledger entries (cari hareketler) and cash movements (kasa hareketleri)
-- ---------------------------------------------------------------------
create table if not exists public.ledger_entries (
  id               bigint generated always as identity primary key,
  organization_id  uuid not null,
  property_id      uuid not null,
  account_id       uuid not null,
  entry_date       date not null,
  kind             text not null check (kind in ('FOLIO_TRANSFER', 'COLLECTION', 'PAYMENT_OUT', 'SALES_INVOICE', 'PURCHASE_INVOICE',
                                                 'OPENING', 'ADJUSTMENT', 'REVERSAL')),
  description      text not null check (char_length(description) between 1 and 200),
  -- property currency; + = the account owes the hotel (borç), − = the hotel owes the account (alacak)
  amount           numeric(12,2) not null check (amount <> 0),
  orig_currency    char(3) check (orig_currency is null or orig_currency ~ '^[A-Z]{3}$'),
  orig_amount      numeric(14,2),
  fx_rate          numeric(14,6) check (fx_rate is null or fx_rate > 0),
  reservation_id   uuid,
  folio_txn_id     bigint references public.folio_transactions(id),
  reverses_id      bigint unique references public.ledger_entries(id),
  idempotency_key  text check (idempotency_key is null or char_length(idempotency_key) between 8 and 100),
  created_by       uuid references public.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  foreign key (account_id, property_id) references public.ledger_accounts(id, property_id) on delete restrict,
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete cascade,
  unique (property_id, idempotency_key)
);
create index if not exists ledger_entries_account_idx on public.ledger_entries (account_id, entry_date, id);
create index if not exists ledger_entries_property_idx on public.ledger_entries (property_id, entry_date);
create index if not exists ledger_entries_folio_txn_idx on public.ledger_entries (folio_txn_id) where folio_txn_id is not null;

create table if not exists public.cash_movements (
  id               bigint generated always as identity primary key,
  organization_id  uuid not null,
  property_id      uuid not null,
  register_id      uuid not null,
  movement_date    date not null,
  kind             text not null check (kind in ('FOLIO_PAYMENT', 'FOLIO_REFUND', 'COLLECTION', 'PAYMENT_OUT', 'EXPENSE', 'SALARY',
                                                 'ADVANCE', 'TRANSFER', 'OPENING', 'ADJUSTMENT', 'OTHER_IN', 'OTHER_OUT', 'REVERSAL')),
  description      text not null check (char_length(description) between 1 and 200),
  amount           numeric(14,2) not null check (amount <> 0),   -- register currency; + in, − out
  base_amount      numeric(12,2) not null,                       -- property currency
  fx_rate          numeric(14,6) not null default 1 check (fx_rate > 0),
  folio_txn_id     bigint references public.folio_transactions(id),
  ledger_entry_id  bigint references public.ledger_entries(id),
  transfer_group   uuid,
  reverses_id      bigint unique references public.cash_movements(id),
  idempotency_key  text check (idempotency_key is null or char_length(idempotency_key) between 8 and 100),
  created_by       uuid references public.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  foreign key (register_id, property_id) references public.cash_registers(id, property_id) on delete restrict,
  foreign key (property_id, organization_id) references public.properties(id, organization_id) on delete cascade,
  unique (property_id, idempotency_key),
  check (sign(amount) = sign(base_amount) or base_amount = 0)
);
create index if not exists cash_movements_register_idx on public.cash_movements (register_id, movement_date, id);
create index if not exists cash_movements_property_idx on public.cash_movements (property_id, movement_date);
create index if not exists cash_movements_folio_txn_idx on public.cash_movements (folio_txn_id) where folio_txn_id is not null;
create index if not exists cash_movements_entry_idx on public.cash_movements (ledger_entry_id) where ledger_entry_id is not null;

create or replace function app_private.ledger_immutable() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'LEDGER_IMMUTABLE: Kasa ve cari hareketleri değiştirilemez veya silinemez; düzeltme için ters kayıt kullanın.' using errcode = '42501';
end $$;
drop trigger if exists ledger_entries_immutable on public.ledger_entries;
create trigger ledger_entries_immutable before update or delete on public.ledger_entries for each row execute function app_private.ledger_immutable();
drop trigger if exists ledger_entries_no_truncate on public.ledger_entries;
create trigger ledger_entries_no_truncate before truncate on public.ledger_entries for each statement execute function app_private.ledger_immutable();
drop trigger if exists cash_movements_immutable on public.cash_movements;
create trigger cash_movements_immutable before update or delete on public.cash_movements for each row execute function app_private.ledger_immutable();
drop trigger if exists cash_movements_no_truncate on public.cash_movements;
create trigger cash_movements_no_truncate before truncate on public.cash_movements for each statement execute function app_private.ledger_immutable();

-- internal writers (callers check permissions first)
create or replace function app_private.insert_ledger_entry(p_account public.ledger_accounts, p_date date, p_kind text, p_desc text,
  p_amount numeric, p_reservation uuid default null, p_folio_txn bigint default null, p_reverses bigint default null,
  p_orig_currency text default null, p_orig_amount numeric default null, p_fx numeric default null, p_key text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_id bigint;
begin
  insert into public.ledger_entries (organization_id, property_id, account_id, entry_date, kind, description, amount,
    orig_currency, orig_amount, fx_rate, reservation_id, folio_txn_id, reverses_id, idempotency_key, created_by)
  values (p_account.organization_id, p_account.property_id, p_account.id, p_date, p_kind, left(p_desc, 200), round(p_amount, 2),
    p_orig_currency, p_orig_amount, p_fx, p_reservation, p_folio_txn, p_reverses, p_key, auth.uid())
  returning id into v_id;
  return v_id;
end $$;

-- p_base: signed amount in property currency. The register amount follows the register currency.
create or replace function app_private.insert_cash_movement(p_register public.cash_registers, p_date date, p_kind text, p_desc text,
  p_base numeric, p_register_amount numeric default null, p_folio_txn bigint default null, p_entry bigint default null,
  p_reverses bigint default null, p_group uuid default null, p_key text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_id bigint; v_rate numeric; v_amt numeric;
begin
  if p_register.id is null then
    raise exception 'CASH_REGISTER_REQUIRED: Kasa bulunamadı. Muhasebe > Kasa ve Banka ekranından bir kasa tanımlayın.' using errcode = 'P0001';
  end if;
  if not p_register.is_active then
    raise exception 'CASH_REGISTER_INACTIVE: % pasif; başka bir kasa seçin.', p_register.name using errcode = 'P0001';
  end if;
  v_rate := app_private.fx_rate(p_register.property_id, p_register.currency, p_date);
  v_amt := coalesce(p_register_amount, round(p_base / v_rate, 2));
  if v_amt = 0 then v_amt := sign(p_base) * 0.01; end if;
  insert into public.cash_movements (organization_id, property_id, register_id, movement_date, kind, description, amount, base_amount,
    fx_rate, folio_txn_id, ledger_entry_id, transfer_group, reverses_id, idempotency_key, created_by)
  values (p_register.organization_id, p_register.property_id, p_register.id, p_date, p_kind, left(p_desc, 200), round(v_amt, 2),
    round(p_base, 2), v_rate, p_folio_txn, p_entry, p_group, p_reverses, p_key, auth.uid())
  returning id into v_id;
  return v_id;
end $$;

create or replace function app_private.default_register(p_property uuid, p_method text) returns public.cash_registers
language sql stable security definer set search_path = '' as $$
  select r.* from public.cash_registers r join public.properties p on p.id = r.property_id
  where r.property_id = p_property and r.is_active
    and r.kind = case p_method when 'CARD' then 'POS' when 'MAIL_ORDER' then 'POS' when 'TRANSFER' then 'BANK'
                               when 'ONLINE' then 'ONLINE' else 'CASH' end
  order by (r.currency = p.currency) desc, r.sort_order, r.created_at
  limit 1
$$;

-- ---------------------------------------------------------------------
-- Folio payments: new methods, foreign currency, register and cari links
-- ---------------------------------------------------------------------
insert into public.usali_accounts (code, name_tr, name_en, kind, usali_schedule, sort_order) values
  ('SETTLEMENT_CITY_LEDGER', 'Tahsilat – cari hesaba aktarım', 'Settlement – city ledger',   'SETTLEMENT', 'Balance sheet – accounts receivable', 64),
  ('SETTLEMENT_MAIL_ORDER',  'Tahsilat – mail order',          'Settlement – mail order',    'SETTLEMENT', 'Balance sheet – cash / guest ledger', 65),
  ('SETTLEMENT_OTHER',       'Tahsilat – diğer',               'Settlement – other',         'SETTLEMENT', 'Balance sheet – cash / guest ledger', 66)
on conflict (code) do update set name_tr = excluded.name_tr, name_en = excluded.name_en, kind = excluded.kind,
  usali_schedule = excluded.usali_schedule, sort_order = excluded.sort_order;

alter table public.folio_transactions
  add column if not exists cash_register_id  uuid references public.cash_registers(id),
  add column if not exists ledger_account_id uuid references public.ledger_accounts(id),
  add column if not exists orig_currency     char(3) check (orig_currency is null or orig_currency ~ '^[A-Z]{3}$'),
  add column if not exists orig_amount       numeric(14,2),
  add column if not exists fx_rate           numeric(14,6) check (fx_rate is null or fx_rate > 0);

alter table public.folio_transactions drop constraint if exists folio_transactions_payment_method_check;
do $$ begin
  alter table public.folio_transactions add constraint folio_txn_payment_method_check
    check (payment_method in ('CASH', 'CARD', 'TRANSFER', 'OTA', 'CITY_LEDGER', 'MAIL_ORDER', 'OTHER'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.folio_transactions add constraint folio_txn_city_ledger_account
    check (payment_method is distinct from 'CITY_LEDGER' or ledger_account_id is not null or reverses_id is not null);
exception when duplicate_object then null; end $$;

-- every payment / refund becomes a cash movement (or a cari entry for city ledger / OTA collect);
-- a reversal mirrors whatever the original produced
create or replace function app_private.folio_txn_settlement() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_reg public.cash_registers; v_acc public.ledger_accounts; v_res public.reservations; c record; e record; v_entry bigint;
  v_kind text; v_label text; v_acc_id uuid;
begin
  if new.txn_type not in ('PAYMENT', 'REFUND') then return null; end if;

  if new.reverses_id is not null then
    for e in select * from public.ledger_entries where folio_txn_id = new.reverses_id and reverses_id is null loop
      select * into v_acc from public.ledger_accounts where id = e.account_id;
      perform app_private.insert_ledger_entry(v_acc, new.service_date, 'REVERSAL', left('İptal: ' || e.description, 200), -e.amount,
        e.reservation_id, new.id, e.id, e.orig_currency, -e.orig_amount, e.fx_rate);
    end loop;
    for c in select * from public.cash_movements where folio_txn_id = new.reverses_id and reverses_id is null loop
      select * into v_reg from public.cash_registers where id = c.register_id;
      v_reg.is_active := true; -- a reversal must succeed even if the register was deactivated since
      perform app_private.insert_cash_movement(v_reg, new.service_date, 'REVERSAL', left('İptal: ' || c.description, 200),
        -c.base_amount, -c.amount, new.id, null, c.id);
    end loop;
    return null;
  end if;

  select * into v_res from public.reservations where id = new.reservation_id;
  v_label := coalesce(v_res.code, '') || ' · ' || new.description;

  if new.payment_method in ('CITY_LEDGER', 'OTA') then
    if new.ledger_account_id is not null then
      select * into v_acc from public.ledger_accounts where id = new.ledger_account_id;
    elsif new.payment_method = 'OTA' and v_res.channel_code <> 'DIRECT' then
      v_acc_id := app_private.channel_account(new.property_id, v_res.channel_code); -- may create the card: read it in a new statement
      select * into v_acc from public.ledger_accounts where id = v_acc_id;
    end if;
    if v_acc.id is not null then
      -- the guest's debt moves to the account: payment (−) on the folio = debit (+) on the account
      perform app_private.insert_ledger_entry(v_acc, new.service_date, 'FOLIO_TRANSFER', v_label, -new.amount,
        new.reservation_id, new.id, null, new.orig_currency, new.orig_amount, new.fx_rate);
    end if;
    return null;
  end if;

  if new.cash_register_id is not null then
    select * into v_reg from public.cash_registers where id = new.cash_register_id;
  else
    v_reg := app_private.default_register(new.property_id, new.payment_method);
  end if;
  v_kind := case when new.txn_type = 'PAYMENT' then 'FOLIO_PAYMENT' else 'FOLIO_REFUND' end;
  perform app_private.insert_cash_movement(v_reg, new.service_date, v_kind, v_label, -new.amount,
    case when new.orig_currency = v_reg.currency then sign(-new.amount) * abs(new.orig_amount) end, new.id);
  return null;
end $$;
drop trigger if exists folio_txn_settlement on public.folio_transactions;
create trigger folio_txn_settlement after insert on public.folio_transactions
  for each row execute function app_private.folio_txn_settlement();

-- full payment RPC used by the payment dialog
--   p_amount       : amount in p_currency (defaults to the folio currency)
--   p_method       : CASH, CARD, TRANSFER, OTA, CITY_LEDGER, MAIL_ORDER, OTHER
--   p_register_id  : kasa (optional; defaults by method)
--   p_account_id   : cari (required for CITY_LEDGER; optional for OTA — defaults to the channel's account)
--   p_pay_all      : ignore p_amount and settle the whole open balance
create or replace function public.post_folio_payment(
  p_reservation_id  uuid,
  p_type            public.folio_txn_type,
  p_amount          numeric,
  p_method          text,
  p_currency        text default null,
  p_register_id     uuid default null,
  p_account_id      uuid default null,
  p_description     text default null,
  p_service_date    date default null,
  p_pay_all         boolean default false,
  p_idempotency_key text default null
) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_folio public.folios; v_existing public.folio_transactions; v_reg public.cash_registers; v_acc public.ledger_accounts;
  v_res public.reservations; v_cur text; v_rate numeric := null; v_orig numeric; v_amount numeric(12,2); v_balance numeric; v_paid numeric;
  v_date date; v_desc text := nullif(trim(coalesce(p_description, '')), ''); v_method text := upper(coalesce(p_method, '')); v_id bigint;
begin
  v_folio := app_private.lock_folio_for(p_reservation_id);
  perform app_private.require_finance(v_folio.property_id);
  select * into v_res from public.reservations where id = p_reservation_id;

  if p_type not in ('PAYMENT', 'REFUND') then
    raise exception 'FOLIO_BAD_TYPE: Bu işlem yalnızca tahsilat veya iade içindir.' using errcode = 'P0001';
  end if;
  if v_method not in ('CASH', 'CARD', 'TRANSFER', 'OTA', 'CITY_LEDGER', 'MAIL_ORDER', 'OTHER') then
    raise exception 'FOLIO_BAD_METHOD: Ödeme tipi nakit, kredi kartı, havale, cari hesap, mail order, OTA veya diğer olmalı.' using errcode = 'P0001';
  end if;

  if p_idempotency_key is not null then
    select * into v_existing from public.folio_transactions where folio_id = v_folio.id and idempotency_key = p_idempotency_key;
    if v_existing.id is not null then
      if v_existing.txn_type <> p_type or v_existing.payment_method <> v_method
         or (not coalesce(p_pay_all, false) and round(coalesce(p_amount, 0), 2) <> coalesce(v_existing.orig_amount, abs(v_existing.amount))) then
        raise exception 'FOLIO_IDEMPOTENCY_MISMATCH: Bu işlem anahtarı farklı bir hareket için kullanılmış.' using errcode = 'P0001';
      end if;
      return v_existing.id;
    end if;
  end if;

  v_date := coalesce(p_service_date, app_private.property_today(v_folio.property_id));
  if v_date > app_private.property_today(v_folio.property_id) then
    raise exception 'FOLIO_FUTURE_DATE: İleri tarihli tahsilat girilemez.' using errcode = 'P0001';
  end if;
  v_cur := upper(coalesce(nullif(p_currency, ''), v_folio.currency));
  if v_cur !~ '^[A-Z]{3}$' then
    raise exception 'FX_BAD_INPUT: Para birimi geçersiz.' using errcode = 'P0001';
  end if;

  select coalesce(sum(amount), 0) into v_balance from public.folio_transactions where folio_id = v_folio.id;
  if coalesce(p_pay_all, false) then
    if p_type <> 'PAYMENT' or v_balance <= 0 then
      raise exception 'FOLIO_NOTHING_DUE: Ödenecek açık bakiye yok.' using errcode = 'P0001';
    end if;
    v_amount := v_balance;
    if v_cur <> v_folio.currency then
      v_rate := app_private.fx_rate(v_folio.property_id, v_cur, v_date);
      v_orig := round(v_balance / v_rate, 2);
    end if;
  else
    v_orig := round(coalesce(p_amount, 0), 2);
    if v_orig <= 0 or v_orig > 10000000 then
      raise exception 'FOLIO_INVALID_AMOUNT: Tutar 0''dan büyük olmalı.' using errcode = 'P0001';
    end if;
    if v_cur <> v_folio.currency then
      v_rate := app_private.fx_rate(v_folio.property_id, v_cur, v_date);
      v_amount := round(v_orig * v_rate, 2);
    else
      v_amount := v_orig;
    end if;
  end if;
  if v_amount <= 0 or v_amount > 1000000 then
    raise exception 'FOLIO_INVALID_AMOUNT: Tutar 0''dan büyük ve en fazla 1.000.000 olmalı.' using errcode = 'P0001';
  end if;

  if p_type = 'REFUND' then
    select coalesce(-sum(amount), 0) into v_paid from public.folio_transactions
     where folio_id = v_folio.id and txn_type in ('PAYMENT', 'REFUND');
    if v_amount > v_paid then
      raise exception 'FOLIO_REFUND_EXCEEDS: İade tutarı, alınan net ödemeyi (% %) aşamaz.', v_paid, v_folio.currency using errcode = 'P0001';
    end if;
  end if;

  if v_method in ('CITY_LEDGER', 'OTA') then
    if p_account_id is not null then
      select * into v_acc from public.ledger_accounts where id = p_account_id and property_id = v_folio.property_id;
      if v_acc.id is null then
        raise exception 'ACC_NOT_FOUND: Cari bulunamadı.' using errcode = 'P0001';
      end if;
      if not v_acc.is_active then
        raise exception 'ACC_INACTIVE: % pasif bir cari.', v_acc.name using errcode = 'P0001';
      end if;
    elsif v_method = 'CITY_LEDGER' then
      raise exception 'ACC_REQUIRED: Cari hesaba aktarım için bir cari (acenta, şirket) seçin.' using errcode = 'P0001';
    end if;
    if v_acc.id is not null and v_acc.credit_limit is not null and p_type = 'PAYMENT' then
      if (select coalesce(sum(amount), 0) from public.ledger_entries where account_id = v_acc.id) + v_amount > v_acc.credit_limit then
        raise exception 'ACC_CREDIT_LIMIT: % için kredi limiti (% %) aşılıyor.', v_acc.name, v_acc.credit_limit, v_folio.currency using errcode = 'P0001';
      end if;
    end if;
  else
    if p_account_id is not null then
      raise exception 'ACC_NOT_ALLOWED: Cari yalnızca cari hesap veya OTA tahsilatında seçilir.' using errcode = 'P0001';
    end if;
    if p_register_id is not null then
      select * into v_reg from public.cash_registers where id = p_register_id and property_id = v_folio.property_id;
      if v_reg.id is null then
        raise exception 'CASH_REGISTER_REQUIRED: Kasa bulunamadı.' using errcode = 'P0001';
      end if;
    else
      v_reg := app_private.default_register(v_folio.property_id, v_method);
      if v_reg.id is null then
        raise exception 'CASH_REGISTER_REQUIRED: Bu ödeme tipi için tanımlı kasa yok.' using errcode = 'P0001';
      end if;
    end if;
  end if;

  insert into public.folio_transactions (organization_id, property_id, folio_id, reservation_id, txn_type, account_code, description,
    service_date, amount, payment_method, idempotency_key, created_by, cash_register_id, ledger_account_id, orig_currency, orig_amount, fx_rate)
  values (v_folio.organization_id, v_folio.property_id, v_folio.id, v_folio.reservation_id, p_type, 'SETTLEMENT_' || v_method,
    left(coalesce(v_desc,
      case when p_type = 'REFUND' then 'İade'
           when v_method = 'CITY_LEDGER' then 'Cari hesaba aktarım: ' || v_acc.name
           when v_method = 'OTA' then 'Kanal tahsilatı' || coalesce(': ' || v_acc.name, '')
           else 'Tahsilat' end)
      || case when v_rate is not null then ' (' || to_char(v_orig, 'FM999999990.00') || ' ' || v_cur || ' × ' || to_char(v_rate, 'FM999990.0000') || ')' else '' end, 200),
    v_date, case when p_type = 'PAYMENT' then -v_amount else v_amount end, v_method, p_idempotency_key, auth.uid(),
    v_reg.id, v_acc.id, case when v_rate is not null then v_cur end, case when v_rate is not null then v_orig end, v_rate)
  returning id into v_id;
  return v_id;
end $$;

-- the original RPC keeps working; it now also accepts the new cash-type methods (with their default register)
create or replace function public.post_folio_transaction(
  p_reservation_id  uuid,
  p_type            public.folio_txn_type,
  p_amount          numeric,
  p_description     text default null,
  p_account_code    text default null,
  p_service_date    date default null,
  p_tax_rate        numeric default null,
  p_payment_method  text default null,
  p_idempotency_key text default null
) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_folio public.folios; v_prop public.properties; v_id bigint; v_existing public.folio_transactions;
  v_amount numeric(12,2) := round(coalesce(p_amount, 0), 2);
  v_date date; v_account text; v_desc text := nullif(trim(coalesce(p_description, '')), '');
  v_room_net numeric;
begin
  v_folio := app_private.lock_folio_for(p_reservation_id);
  select * into v_prop from public.properties where id = v_folio.property_id;

  if p_type in ('PAYMENT', 'REFUND') then
    if p_payment_method is null or p_payment_method not in ('CASH', 'CARD', 'TRANSFER', 'OTA', 'MAIL_ORDER', 'OTHER') then
      raise exception 'FOLIO_BAD_METHOD: Ödeme yöntemi nakit, kart, havale, mail order, OTA veya diğer olmalı.' using errcode = 'P0001';
    end if;
    return public.post_folio_payment(p_reservation_id, p_type, p_amount, p_payment_method, null, null, null, p_description,
      p_service_date, false, p_idempotency_key);
  end if;

  if p_idempotency_key is not null then
    select * into v_existing from public.folio_transactions where folio_id = v_folio.id and idempotency_key = p_idempotency_key;
    if v_existing.id is not null then
      if v_existing.txn_type <> p_type or abs(v_existing.amount) <> v_amount then
        raise exception 'FOLIO_IDEMPOTENCY_MISMATCH: Bu işlem anahtarı farklı bir hareket için kullanılmış.' using errcode = 'P0001';
      end if;
      return v_existing.id; -- replay: nothing posted twice
    end if;
  end if;

  if v_amount <= 0 or v_amount > 1000000 then
    raise exception 'FOLIO_INVALID_AMOUNT: Tutar 0''dan büyük ve en fazla 1.000.000 olmalı.' using errcode = 'P0001';
  end if;
  v_date := coalesce(p_service_date, app_private.property_today(v_folio.property_id));

  if p_type = 'EXTRA' then
    v_account := coalesce(p_account_code, 'OOD_OTHER');
    if v_account not in ('FB_FOOD', 'FB_BEVERAGE', 'OOD_OTHER', 'MISC_INCOME') then
      raise exception 'FOLIO_BAD_ACCOUNT: Ek hizmet için geçersiz hesap.' using errcode = 'P0001';
    end if;
    if coalesce(p_tax_rate, 0) < 0 or coalesce(p_tax_rate, 0) > 0.5 then
      raise exception 'FOLIO_BAD_TAX: KDV oranı 0 ile %%50 arasında olmalı.' using errcode = 'P0001';
    end if;
    v_id := app_private.insert_folio_txn(v_folio, 'EXTRA', v_account, coalesce(v_desc, 'Ek hizmet'), v_date, v_amount,
      null, null, null, null, null, p_idempotency_key);
    perform app_private.insert_tax_lines(v_folio, v_id, v_amount, v_date, coalesce(p_tax_rate, 0), 0);

  elsif p_type = 'DISCOUNT' then
    select coalesce(sum(amount), 0) into v_room_net from public.folio_transactions
     where folio_id = v_folio.id and account_code in ('ROOMS_TRANSIENT', 'ROOMS_ALLOWANCE');
    if v_amount > v_room_net then
      raise exception 'FOLIO_DISCOUNT_EXCEEDS: İndirim, işlenmiş oda ücretini (% %) aşamaz.', v_room_net, v_folio.currency using errcode = 'P0001';
    end if;
    v_id := app_private.insert_folio_txn(v_folio, 'DISCOUNT', 'ROOMS_ALLOWANCE', coalesce(v_desc, 'Oda indirimi'), v_date, -v_amount,
      null, null, null, null, null, p_idempotency_key);
    perform app_private.insert_tax_lines(v_folio, v_id, -v_amount, v_date, v_prop.vat_rate_rooms, v_prop.lodging_tax_rate);
  else
    raise exception 'FOLIO_BAD_TYPE: Konaklama ücreti ve vergi satırları otomatik işlenir; bu türde elle hareket eklenemez.' using errcode = 'P0001';
  end if;
  return v_id;
end $$;

-- payments recorded before this migration get their cash movement once (cash-type methods only)
insert into public.cash_movements (organization_id, property_id, register_id, movement_date, kind, description, amount, base_amount, fx_rate, folio_txn_id)
select t.organization_id, t.property_id, reg.id, t.service_date,
       case when t.reverses_id is not null then 'REVERSAL' when t.txn_type = 'PAYMENT' then 'FOLIO_PAYMENT' else 'FOLIO_REFUND' end,
       left(coalesce(r.code, '') || ' · ' || t.description, 200), -t.amount, -t.amount, 1, t.id
from public.folio_transactions t
join public.reservations r on r.id = t.reservation_id
cross join lateral (select * from app_private.default_register(t.property_id, t.payment_method)) reg
where t.txn_type in ('PAYMENT', 'REFUND') and t.payment_method in ('CASH', 'CARD', 'TRANSFER', 'MAIL_ORDER', 'OTHER')
  and reg.id is not null
  and not exists (select 1 from public.cash_movements m where m.folio_txn_id = t.id);

-- ---------------------------------------------------------------------
-- Reservation billing: who pays (misafir / acenta / şirket / kanal)
-- ---------------------------------------------------------------------
alter table public.reservations
  add column if not exists payment_responsibility text not null default 'GUEST'
    check (payment_responsibility in ('GUEST', 'AGENCY', 'COMPANY', 'CHANNEL')),
  add column if not exists billing_account_id uuid references public.ledger_accounts(id);

create or replace function public.set_reservation_billing(p_reservation_id uuid, p_responsibility text, p_account_id uuid default null)
returns public.reservations language plpgsql security definer set search_path = '' as $$
declare v_res public.reservations; v_acc public.ledger_accounts; v_acc_id uuid; v_resp text := upper(coalesce(p_responsibility, ''));
begin
  select * into v_res from public.reservations where id = p_reservation_id for update;
  if v_res.id is null then
    raise exception 'RES_NOT_FOUND: Rezervasyon bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(v_res.property_id);
  if v_resp not in ('GUEST', 'AGENCY', 'COMPANY', 'CHANNEL') then
    raise exception 'RES_BAD_BILLING: Ödeme sorumlusu misafir, acenta, şirket veya kanal olmalı.' using errcode = 'P0001';
  end if;
  if v_resp = 'GUEST' then
    if p_account_id is not null then
      raise exception 'RES_BAD_BILLING: Misafir ödemeli rezervasyonda cari seçilmez.' using errcode = 'P0001';
    end if;
  elsif v_resp = 'CHANNEL' and p_account_id is null then
    if v_res.channel_code = 'DIRECT' then
      raise exception 'RES_BAD_BILLING: Direkt rezervasyonda kanal ödemeli seçilemez.' using errcode = 'P0001';
    end if;
    v_acc_id := app_private.channel_account(v_res.property_id, v_res.channel_code);
    select * into v_acc from public.ledger_accounts where id = v_acc_id;
  else
    select * into v_acc from public.ledger_accounts where id = p_account_id and property_id = v_res.property_id;
    if v_acc.id is null then
      raise exception 'ACC_REQUIRED: Acenta veya şirket ödemeli rezervasyon için cari seçin.' using errcode = 'P0001';
    end if;
    if (v_resp = 'AGENCY' and v_acc.kind not in ('AGENCY', 'CHANNEL')) or (v_resp = 'COMPANY' and v_acc.kind <> 'COMPANY')
       or (v_resp = 'CHANNEL' and v_acc.kind <> 'CHANNEL') then
      raise exception 'RES_BAD_BILLING: Seçilen cari türü ödeme sorumlusuyla uyuşmuyor.' using errcode = 'P0001';
    end if;
  end if;
  update public.reservations set payment_responsibility = v_resp, billing_account_id = v_acc.id, updated_by = auth.uid()
   where id = v_res.id returning * into v_res;
  return v_res;
end $$;

-- ---------------------------------------------------------------------
-- Cari collections / payments and manual cash movements
-- ---------------------------------------------------------------------
-- p_direction 'IN'  : tahsilat — the account pays the hotel (cari alacak, kasa giriş)
-- p_direction 'OUT' : ödeme — the hotel pays the account (cari borç, kasa çıkış), e.g. a supplier
create or replace function public.post_account_cash(
  p_account_id uuid, p_direction text, p_amount numeric, p_register_id uuid, p_entry_date date default null,
  p_description text default null, p_currency text default null, p_idempotency_key text default null
) returns bigint language plpgsql security definer set search_path = '' as $$
declare v_acc public.ledger_accounts; v_reg public.cash_registers; v_prop public.properties; v_date date; v_cur text; v_rate numeric;
  v_orig numeric := round(coalesce(p_amount, 0), 2); v_base numeric; v_entry bigint; v_dir text := upper(coalesce(p_direction, ''));
  v_desc text := nullif(trim(coalesce(p_description, '')), '');
begin
  select * into v_acc from public.ledger_accounts where id = p_account_id;
  if v_acc.id is null then
    raise exception 'ACC_NOT_FOUND: Cari bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(v_acc.property_id);
  if p_idempotency_key is not null then
    select id into v_entry from public.ledger_entries where property_id = v_acc.property_id and idempotency_key = p_idempotency_key;
    if v_entry is not null then return v_entry; end if;
  end if;
  if v_dir not in ('IN', 'OUT') then
    raise exception 'ACC_BAD_DIRECTION: Hareket yönü tahsilat veya ödeme olmalı.' using errcode = 'P0001';
  end if;
  if v_orig <= 0 or v_orig > 10000000 then
    raise exception 'ACC_BAD_AMOUNT: Tutar 0''dan büyük olmalı.' using errcode = 'P0001';
  end if;
  select * into v_reg from public.cash_registers where id = p_register_id and property_id = v_acc.property_id;
  if v_reg.id is null then
    raise exception 'CASH_REGISTER_REQUIRED: Kasa bulunamadı.' using errcode = 'P0001';
  end if;
  select * into v_prop from public.properties where id = v_acc.property_id;
  v_date := coalesce(p_entry_date, app_private.property_today(v_acc.property_id));
  if v_date > app_private.property_today(v_acc.property_id) then
    raise exception 'ACC_FUTURE_DATE: İleri tarihli hareket girilemez.' using errcode = 'P0001';
  end if;
  v_cur := upper(coalesce(nullif(p_currency, ''), v_reg.currency));
  v_rate := app_private.fx_rate(v_acc.property_id, v_cur, v_date);
  v_base := round(v_orig * v_rate, 2);
  v_entry := app_private.insert_ledger_entry(v_acc, v_date, case when v_dir = 'IN' then 'COLLECTION' else 'PAYMENT_OUT' end,
    coalesce(v_desc, case when v_dir = 'IN' then 'Tahsilat: ' else 'Ödeme: ' end || v_acc.name),
    case when v_dir = 'IN' then -v_base else v_base end, null, null, null,
    case when v_cur <> v_prop.currency then v_cur end, case when v_cur <> v_prop.currency then v_orig end,
    case when v_cur <> v_prop.currency then v_rate end, p_idempotency_key);
  perform app_private.insert_cash_movement(v_reg, v_date, case when v_dir = 'IN' then 'COLLECTION' else 'PAYMENT_OUT' end,
    coalesce(v_desc, case when v_dir = 'IN' then 'Tahsilat: ' else 'Ödeme: ' end || v_acc.name),
    case when v_dir = 'IN' then v_base else -v_base end,
    case when v_cur = v_reg.currency then case when v_dir = 'IN' then v_orig else -v_orig end end, null, v_entry);
  return v_entry;
end $$;

-- opening balance or correction on a cari card (owner / manager)
create or replace function public.post_account_adjustment(p_account_id uuid, p_amount numeric, p_kind text default 'ADJUSTMENT',
  p_entry_date date default null, p_description text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_acc public.ledger_accounts; v_amt numeric := round(coalesce(p_amount, 0), 2); v_kind text := upper(coalesce(p_kind, 'ADJUSTMENT'));
begin
  select * into v_acc from public.ledger_accounts where id = p_account_id;
  if v_acc.id is null then
    raise exception 'ACC_NOT_FOUND: Cari bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(v_acc.property_id, 'admin');
  if v_kind not in ('OPENING', 'ADJUSTMENT') then
    raise exception 'ACC_BAD_KIND: Düzeltme türü açılış veya düzeltme olmalı.' using errcode = 'P0001';
  end if;
  if v_amt = 0 or abs(v_amt) > 10000000 then
    raise exception 'ACC_BAD_AMOUNT: Tutar 0 olamaz.' using errcode = 'P0001';
  end if;
  return app_private.insert_ledger_entry(v_acc, coalesce(p_entry_date, app_private.property_today(v_acc.property_id)), v_kind,
    coalesce(nullif(trim(coalesce(p_description, '')), ''), case when v_kind = 'OPENING' then 'Açılış bakiyesi' else 'Düzeltme' end), v_amt);
end $$;

-- reverse a cari entry made by hand (and its paired cash movement); folio-linked entries are reversed from the folio
create or replace function public.reverse_ledger_entry(p_entry_id bigint, p_reason text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare e public.ledger_entries; v_acc public.ledger_accounts; v_reg public.cash_registers; c record; v_id bigint;
begin
  select * into e from public.ledger_entries where id = p_entry_id;
  if e.id is null then
    raise exception 'ACC_ENTRY_NOT_FOUND: Cari hareketi bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(e.property_id, 'admin');
  if e.reverses_id is not null then
    raise exception 'ACC_BAD_REVERSAL: Ters kayıt yeniden ters çevrilemez.' using errcode = 'P0001';
  end if;
  if e.folio_txn_id is not null then
    raise exception 'ACC_BAD_REVERSAL: Folyodan gelen hareket folyodan iptal edilir.' using errcode = 'P0001';
  end if;
  if e.kind in ('SALES_INVOICE', 'PURCHASE_INVOICE') then
    raise exception 'ACC_BAD_REVERSAL: Fatura hareketi faturayı iptal ederek geri alınır.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.ledger_entries where reverses_id = e.id) then
    raise exception 'ACC_ALREADY_REVERSED: Bu hareket zaten iptal edilmiş.' using errcode = 'P0001';
  end if;
  select * into v_acc from public.ledger_accounts where id = e.account_id;
  v_id := app_private.insert_ledger_entry(v_acc, app_private.property_today(e.property_id), 'REVERSAL',
    left('İptal: ' || e.description || coalesce(' (' || nullif(trim(p_reason), '') || ')', ''), 200), -e.amount,
    e.reservation_id, null, e.id, e.orig_currency, -e.orig_amount, e.fx_rate);
  for c in select * from public.cash_movements where ledger_entry_id = e.id and reverses_id is null loop
    select * into v_reg from public.cash_registers where id = c.register_id;
    v_reg.is_active := true;
    perform app_private.insert_cash_movement(v_reg, app_private.property_today(e.property_id), 'REVERSAL',
      left('İptal: ' || c.description, 200), -c.base_amount, -c.amount, null, v_id, c.id);
  end loop;
  return v_id;
end $$;

-- manual cash movement: other income / other payout / opening / adjustment / transfer between registers
create or replace function public.post_cash_movement(p_register_id uuid, p_kind text, p_amount numeric, p_description text,
  p_movement_date date default null, p_target_register_id uuid default null, p_idempotency_key text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_reg public.cash_registers; v_target public.cash_registers; v_kind text := upper(coalesce(p_kind, ''));
  v_amt numeric := round(coalesce(p_amount, 0), 2); v_date date; v_rate numeric; v_base numeric; v_id bigint; v_group uuid;
  v_desc text := nullif(trim(coalesce(p_description, '')), '');
begin
  select * into v_reg from public.cash_registers where id = p_register_id;
  if v_reg.id is null then
    raise exception 'CASH_REGISTER_REQUIRED: Kasa bulunamadı.' using errcode = 'P0001';
  end if;
  perform app_private.require_finance(v_reg.property_id, case when v_kind in ('OTHER_IN', 'TRANSFER') then 'staff' else 'admin' end);
  if p_idempotency_key is not null then
    select id into v_id from public.cash_movements where property_id = v_reg.property_id and idempotency_key = p_idempotency_key;
    if v_id is not null then return v_id; end if;
  end if;
  if v_kind not in ('OTHER_IN', 'OTHER_OUT', 'OPENING', 'ADJUSTMENT', 'TRANSFER') then
    raise exception 'CASH_BAD_KIND: Hareket türü diğer giriş, diğer çıkış, açılış, düzeltme veya virman olmalı.' using errcode = 'P0001';
  end if;
  if v_desc is null then
    raise exception 'CASH_DESC_REQUIRED: Açıklama yazın.' using errcode = 'P0001';
  end if;
  if v_amt = 0 or abs(v_amt) > 10000000 or (v_kind in ('OTHER_IN', 'OTHER_OUT', 'TRANSFER') and v_amt < 0) then
    raise exception 'CASH_BAD_AMOUNT: Tutar geçersiz.' using errcode = 'P0001';
  end if;
  v_date := coalesce(p_movement_date, app_private.property_today(v_reg.property_id));
  if v_date > app_private.property_today(v_reg.property_id) then
    raise exception 'CASH_FUTURE_DATE: İleri tarihli kasa hareketi girilemez.' using errcode = 'P0001';
  end if;
  v_rate := app_private.fx_rate(v_reg.property_id, v_reg.currency, v_date);
  if v_kind = 'OTHER_OUT' then v_amt := -v_amt; end if;
  if v_kind = 'TRANSFER' then
    select * into v_target from public.cash_registers where id = p_target_register_id and property_id = v_reg.property_id;
    if v_target.id is null or v_target.id = v_reg.id then
      raise exception 'CASH_BAD_TRANSFER: Virman için farklı bir hedef kasa seçin.' using errcode = 'P0001';
    end if;
    v_group := gen_random_uuid();
    v_base := round(v_amt * v_rate, 2);
    v_id := app_private.insert_cash_movement(v_reg, v_date, 'TRANSFER', 'Virman → ' || v_target.name || ': ' || v_desc, -v_base, -v_amt,
      null, null, null, v_group, p_idempotency_key);
    perform app_private.insert_cash_movement(v_target, v_date, 'TRANSFER', 'Virman ← ' || v_reg.name || ': ' || v_desc, v_base,
      case when v_target.currency = v_reg.currency then v_amt end, null, null, null, v_group);
    return v_id;
  end if;
  return app_private.insert_cash_movement(v_reg, v_date, v_kind, v_desc, round(v_amt * v_rate, 2), v_amt, null, null, null, null, p_idempotency_key);
end $$;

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
  if m.kind not in ('OTHER_IN', 'OTHER_OUT', 'OPENING', 'ADJUSTMENT', 'TRANSFER') then
    raise exception 'CASH_BAD_REVERSAL: Bu hareket kendi ekranından (gider, maaş, fatura) iptal edilir.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.cash_movements where reverses_id = m.id) then
    raise exception 'CASH_ALREADY_REVERSED: Bu hareket zaten iptal edilmiş.' using errcode = 'P0001';
  end if;
  for c in select * from public.cash_movements
            where (id = m.id or (m.transfer_group is not null and transfer_group = m.transfer_group)) and reverses_id is null order by id loop
    select * into v_reg from public.cash_registers where id = c.register_id;
    v_reg.is_active := true;
    v_id := app_private.insert_cash_movement(v_reg, app_private.property_today(c.property_id), 'REVERSAL',
      left('İptal: ' || c.description || coalesce(' (' || nullif(trim(p_reason), '') || ')', ''), 200), -c.base_amount, -c.amount,
      null, null, c.id, c.transfer_group);
    v_first := coalesce(v_first, v_id);
  end loop;
  return v_first;
end $$;

-- cash register settings (owner / manager)
create or replace function public.upsert_cash_register(p_property_id uuid, p_name text, p_kind text, p_currency text default null,
  p_iban text default null, p_is_active boolean default true, p_register_id uuid default null)
returns public.cash_registers language plpgsql security definer set search_path = '' as $$
declare v_prop public.properties; v_reg public.cash_registers; v_name text := nullif(trim(coalesce(p_name, '')), '');
begin
  perform app_private.require_finance(p_property_id, 'admin');
  select * into v_prop from public.properties where id = p_property_id;
  begin
    if p_register_id is null then
      if upper(coalesce(p_kind, '')) not in ('CASH', 'BANK', 'POS', 'ONLINE') then
        raise exception 'CASH_BAD_KIND: Kasa türü nakit, banka, POS veya online olmalı.' using errcode = 'P0001';
      end if;
      insert into public.cash_registers (organization_id, property_id, name, kind, currency, iban, is_active, sort_order)
      values (v_prop.organization_id, v_prop.id, v_name, upper(p_kind), upper(coalesce(nullif(p_currency, ''), v_prop.currency)),
        nullif(upper(regexp_replace(coalesce(p_iban, ''), '\s', '', 'g')), ''), coalesce(p_is_active, true),
        (select coalesce(max(sort_order), 0) + 1 from public.cash_registers where property_id = v_prop.id))
      returning * into v_reg;
    else
      -- currency cannot change once a register has movements
      update public.cash_registers set name = coalesce(v_name, name),
        iban = nullif(upper(regexp_replace(coalesce(p_iban, iban, ''), '\s', '', 'g')), ''),
        is_active = coalesce(p_is_active, is_active)
      where id = p_register_id and property_id = p_property_id returning * into v_reg;
      if v_reg.id is null then
        raise exception 'CASH_REGISTER_REQUIRED: Kasa bulunamadı.' using errcode = 'P0001';
      end if;
    end if;
  exception
    when check_violation or not_null_violation then
      raise exception 'CASH_BAD_INPUT: Kasa adı (2-60 karakter), para birimi veya IBAN geçersiz.' using errcode = 'P0001';
    when unique_violation then
      raise exception 'CASH_DUPLICATE: Bu adla bir kasa zaten var.' using errcode = 'P0001';
  end;
  return v_reg;
end $$;

-- ---------------------------------------------------------------------
-- Read helpers: balances
-- ---------------------------------------------------------------------
create or replace view public.ledger_account_balances with (security_invoker = true) as
  select a.id as account_id, a.property_id, a.organization_id, a.kind, a.code, a.name,
         coalesce(sum(e.amount), 0)::numeric(14,2) as balance,
         coalesce(sum(e.amount) filter (where e.amount > 0), 0)::numeric(14,2) as debit,
         coalesce(-sum(e.amount) filter (where e.amount < 0), 0)::numeric(14,2) as credit,
         max(e.entry_date) as last_entry_date
  from public.ledger_accounts a left join public.ledger_entries e on e.account_id = a.id
  group by a.id;

create or replace view public.cash_register_balances with (security_invoker = true) as
  select r.id as register_id, r.property_id, r.organization_id, r.name, r.kind, r.currency, r.is_active,
         coalesce(sum(m.amount), 0)::numeric(14,2) as balance,
         coalesce(sum(m.base_amount), 0)::numeric(14,2) as base_balance
  from public.cash_registers r left join public.cash_movements m on m.register_id = r.id
  group by r.id;

-- ---------------------------------------------------------------------
-- RLS and privileges
-- ---------------------------------------------------------------------
alter table public.cash_registers  enable row level security;
alter table public.exchange_rates  enable row level security;
alter table public.ledger_accounts enable row level security;
alter table public.ledger_entries  enable row level security;
alter table public.cash_movements  enable row level security;

drop policy if exists creg_select on public.cash_registers;
create policy creg_select on public.cash_registers for select to authenticated
  using (app_private.property_role(property_id) in ('owner', 'manager', 'front_desk'));
drop policy if exists fx_select on public.exchange_rates;
create policy fx_select on public.exchange_rates for select to authenticated
  using (app_private.property_role(property_id) in ('owner', 'manager', 'front_desk'));
drop policy if exists lacc_select on public.ledger_accounts;
create policy lacc_select on public.ledger_accounts for select to authenticated
  using (app_private.property_role(property_id) in ('owner', 'manager', 'front_desk'));
drop policy if exists lent_select on public.ledger_entries;
create policy lent_select on public.ledger_entries for select to authenticated
  using (app_private.property_role(property_id) in ('owner', 'manager', 'front_desk'));
drop policy if exists cmov_select on public.cash_movements;
create policy cmov_select on public.cash_movements for select to authenticated
  using (app_private.property_role(property_id) in ('owner', 'manager', 'front_desk'));

revoke all on public.cash_registers, public.exchange_rates, public.ledger_accounts, public.ledger_entries, public.cash_movements,
              public.ledger_account_balances, public.cash_register_balances from anon, authenticated;
grant select on public.cash_registers, public.exchange_rates, public.ledger_accounts, public.ledger_entries, public.cash_movements,
                public.ledger_account_balances, public.cash_register_balances to authenticated;

revoke all on function app_private.require_finance(uuid, text) from public, authenticated;
revoke all on function app_private.add_default_registers(uuid) from public, authenticated;
revoke all on function app_private.fx_rate(uuid, text, date) from public, authenticated;
revoke all on function app_private.next_account_code(uuid, text) from public, authenticated;
revoke all on function app_private.channel_account(uuid, text) from public, authenticated;
revoke all on function app_private.insert_ledger_entry(public.ledger_accounts, date, text, text, numeric, uuid, bigint, bigint, text, numeric, numeric, text) from public, authenticated;
revoke all on function app_private.insert_cash_movement(public.cash_registers, date, text, text, numeric, numeric, bigint, bigint, bigint, uuid, text) from public, authenticated;
revoke all on function app_private.default_register(uuid, text) from public, authenticated;

do $$
declare f text;
begin
  foreach f in array array[
    'public.set_exchange_rates(uuid, date, jsonb, text)',
    'public.upsert_ledger_account(uuid, jsonb, uuid)',
    'public.post_folio_payment(uuid, public.folio_txn_type, numeric, text, text, uuid, uuid, text, date, boolean, text)',
    'public.post_folio_transaction(uuid, public.folio_txn_type, numeric, text, text, date, numeric, text, text)',
    'public.set_reservation_billing(uuid, text, uuid)',
    'public.post_account_cash(uuid, text, numeric, uuid, date, text, text, text)',
    'public.post_account_adjustment(uuid, numeric, text, date, text)',
    'public.reverse_ledger_entry(bigint, text)',
    'public.post_cash_movement(uuid, text, numeric, text, date, uuid, text)',
    'public.reverse_cash_movement(bigint, text)',
    'public.upsert_cash_register(uuid, text, text, text, text, boolean, uuid)'] loop
    execute 'revoke all on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end $$;

-- audit trail for the configuration tables (ledgers are append-only and carry created_by)
do $$
declare t text;
begin
  foreach t in array array['cash_registers', 'ledger_accounts'] loop
    execute format('drop trigger if exists audit_row on public.%I', t);
    execute format('create trigger audit_row after insert or update or delete on public.%I for each row execute function app_private.audit_row()', t);
  end loop;
end $$;

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.cash_movements; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.ledger_entries; exception when duplicate_object then null; end;
  end if;
end $$;
