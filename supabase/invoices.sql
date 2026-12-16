-- =========================================================
-- INVOICES: clients, bank accounts, invoices, price changes and payments
-- Run in the Supabase SQL Editor after migration.sql (needs is_admin(), set_updated_at() and services).
-- Only adds things, and is safe to run again.
--
-- clients ──< invoices ──< invoice_items >── services
--                │ ├──< invoice_bank_accounts >── bank_accounts
--                │ ├──< invoice_adjustments   (extra cost or discount)
--                │ └──< payments              (money in, one receipt each)
-- Total = price + adjustments. Paid = sum of payments. Neither is stored, so they cannot drift apart.
-- =========================================================
begin;

-- 1. Tables ------------------------------------------------

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  -- some clients do not want to be named, so one of the two is enough
  name text check (char_length(btrim(name)) between 1 and 120),
  whatsapp text unique check (whatsapp ~ '^[0-9]{8,15}$'), -- international digits: 62812...
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint clients_name_or_whatsapp check (name is not null or whatsapp is not null)
);

create table if not exists public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  bank_name text not null check (char_length(btrim(bank_name)) between 1 and 60),
  account_number text not null check (char_length(btrim(account_number)) between 1 and 40),
  account_holder text not null check (char_length(btrim(account_holder)) between 1 and 120),
  logo_path text check (char_length(logo_path) <= 300), -- in site-media, because clients see it
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- The last invoice number of each month, so a deleted invoice's number is never given out again.
create table if not exists public.invoice_counters (
  month text primary key check (month ~ '^[0-9]{6}$'),
  last_number integer not null
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  client_id uuid not null references public.clients(id) on delete restrict,
  price bigint not null check (price between 1 and 10000000000), -- agreed price in rupiah
  invoice_date timestamptz not null,
  target_date timestamptz,
  due_date timestamptz not null,
  revision text check (char_length(revision) <= 120), -- one promise for the whole order
  work_status text not null default 'waiting' check (work_status in ('waiting', 'in_progress', 'done', 'cancelled')),
  client_note text check (char_length(client_note) <= 1000),
  private_note text check (char_length(private_note) <= 2000), -- never printed
  share_token uuid not null unique default gen_random_uuid(), -- the client's link: /invoice/<share_token>
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invoices_due_after_date check (due_date >= invoice_date)
);

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  service_name text not null check (char_length(btrim(service_name)) between 1 and 160), -- kept if the service is renamed or deleted
  points text[] not null check (cardinality(points) between 1 and 40),
  sort_order integer not null default 0
);

create table if not exists public.invoice_bank_accounts (
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  bank_account_id uuid not null references public.bank_accounts(id) on delete restrict,
  sort_order integer not null default 0,
  primary key (invoice_id, bank_account_id)
);

create table if not exists public.invoice_adjustments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  description text not null check (char_length(btrim(description)) between 1 and 160),
  amount bigint not null check (amount <> 0 and abs(amount) <= 10000000000), -- above 0: extra cost, below 0: discount
  adjusted_on timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete restrict, -- income is never deleted along with an invoice
  number integer not null,              -- 1, 2, 3… set by the trigger; the receipt is INV-…/number
  amount bigint not null check (amount between 1 and 10000000000),
  paid_on timestamptz not null,
  invoice_total bigint not null,        -- the total when it was paid, so an old receipt never changes
  proof_path text check (char_length(proof_path) <= 300),
  created_at timestamptz not null default now(),
  unique (invoice_id, number)
);

create index if not exists invoices_client_idx on public.invoices (client_id);
create index if not exists invoices_date_idx on public.invoices (invoice_date desc);
create index if not exists invoice_items_invoice_idx on public.invoice_items (invoice_id, sort_order);
create index if not exists invoice_items_service_idx on public.invoice_items (service_id);
create index if not exists invoice_bank_accounts_bank_idx on public.invoice_bank_accounts (bank_account_id);
create index if not exists invoice_adjustments_invoice_idx on public.invoice_adjustments (invoice_id);
create index if not exists payments_paid_on_idx on public.payments (paid_on desc);

-- 2. Rules the form alone cannot guarantee -------------------

drop trigger if exists set_clients_updated_at on public.clients;
create trigger set_clients_updated_at before update on public.clients
for each row execute function public.set_updated_at();

drop trigger if exists set_invoices_updated_at on public.invoices;
create trigger set_invoices_updated_at before update on public.invoices
for each row execute function public.set_updated_at();

-- Numbers the payment and keeps the total of that moment. Locks the invoice, so two payments never get the same number.
create or replace function public.prepare_payment()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_price bigint;
begin
  select price into v_price from public.invoices where id = new.invoice_id for update;
  if v_price is null then raise exception 'INVOICE_NOT_FOUND'; end if;
  select coalesce(max(number), 0) + 1 into new.number from public.payments where invoice_id = new.invoice_id;
  select v_price + coalesce(sum(amount), 0) into new.invoice_total from public.invoice_adjustments where invoice_id = new.invoice_id;
  return new;
end;
$$;

drop trigger if exists prepare_payment on public.payments;
create trigger prepare_payment before insert on public.payments
for each row execute function public.prepare_payment();

-- Nobody can pay more than the total, and the total can never drop below what is already paid.
create or replace function public.check_invoice_total()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
  v_total bigint;
  v_paid bigint;
begin
  if tg_table_name = 'invoices' then v_id := new.id;
  elsif tg_op = 'DELETE' then v_id := old.invoice_id;
  else v_id := new.invoice_id;
  end if;
  select price into v_total from public.invoices where id = v_id for update;
  if v_total is null then return null; end if; -- the invoice itself was deleted
  select v_total + coalesce(sum(amount), 0) into v_total from public.invoice_adjustments where invoice_id = v_id;
  select coalesce(sum(amount), 0) into v_paid from public.payments where invoice_id = v_id;
  if v_total <= 0 or v_paid > v_total then raise exception 'PAID_OVER_TOTAL'; end if;
  return null;
end;
$$;

drop trigger if exists check_total_after_price on public.invoices;
create trigger check_total_after_price after update of price on public.invoices
for each row execute function public.check_invoice_total();

drop trigger if exists check_total_after_adjustment on public.invoice_adjustments;
create trigger check_total_after_adjustment after insert or delete on public.invoice_adjustments
for each row execute function public.check_invoice_total();

drop trigger if exists check_total_after_payment on public.payments;
create trigger check_total_after_payment after insert on public.payments
for each row execute function public.check_invoice_total();

-- 3. Create or edit an invoice in one go ----------------------
-- Everything is saved or nothing is. security invoker: the policies below apply, so only the admin can use it.
create or replace function public.save_invoice(
  p_id uuid,               -- null creates a new invoice
  p_client_id uuid,        -- null creates a client, or reuses the one with the same WhatsApp number
  p_client_name text,
  p_client_whatsapp text,
  p_price bigint,
  p_invoice_date timestamptz,
  p_target_date timestamptz,
  p_due_date timestamptz,
  p_revision text,
  p_client_note text,
  p_private_note text,
  p_items jsonb,           -- [{service_id, service_name, points: []}]
  p_bank_account_ids uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid := p_id;
  v_client uuid := p_client_id;
  v_name text := nullif(btrim(p_client_name), '');
  v_whatsapp text := nullif(btrim(p_client_whatsapp), '');
  v_month text := to_char(p_invoice_date at time zone 'Asia/Jakarta', 'YYYYMM');
  v_number integer;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then raise exception 'ITEMS_REQUIRED'; end if;
  if coalesce(cardinality(p_bank_account_ids), 0) = 0 then raise exception 'BANK_REQUIRED'; end if;

  if v_client is null and v_whatsapp is not null then
    select id into v_client from public.clients where whatsapp = v_whatsapp;
    -- a number that is already known keeps its name unless a new one was typed
    if v_client is not null then v_name := coalesce(v_name, (select name from public.clients where id = v_client)); end if;
  end if;
  if v_client is null then
    insert into public.clients (name, whatsapp) values (v_name, v_whatsapp) returning id into v_client;
  else
    update public.clients set name = v_name, whatsapp = v_whatsapp
    where id = v_client and (name is distinct from v_name or whatsapp is distinct from v_whatsapp);
  end if;

  if v_id is null then
    insert into public.invoice_counters as c (month, last_number) values (v_month, 1)
    on conflict (month) do update set last_number = c.last_number + 1
    returning last_number into v_number;
    insert into public.invoices (number, client_id, price, invoice_date, target_date, due_date, revision, client_note, private_note)
    values ('INV-' || v_month || '-' || case when v_number < 1000 then lpad(v_number::text, 3, '0') else v_number::text end,
      v_client, p_price, p_invoice_date, p_target_date, p_due_date, nullif(btrim(p_revision), ''), nullif(btrim(p_client_note), ''), nullif(btrim(p_private_note), ''))
    returning id into v_id;
  else
    update public.invoices set client_id = v_client, price = p_price, invoice_date = p_invoice_date, target_date = p_target_date,
      due_date = p_due_date, revision = nullif(btrim(p_revision), ''), client_note = nullif(btrim(p_client_note), ''), private_note = nullif(btrim(p_private_note), '')
    where id = v_id;
    if not found then raise exception 'INVOICE_NOT_FOUND'; end if;
    delete from public.invoice_items where invoice_id = v_id;
    delete from public.invoice_bank_accounts where invoice_id = v_id;
  end if;

  insert into public.invoice_items (invoice_id, service_id, service_name, points, sort_order)
  select v_id, nullif(item->>'service_id', '')::uuid, item->>'service_name',
    array(select jsonb_array_elements_text(item->'points')), position
  from jsonb_array_elements(p_items) with ordinality as list(item, position);

  insert into public.invoice_bank_accounts (invoice_id, bank_account_id, sort_order)
  select v_id, bank, position from unnest(p_bank_account_ids) with ordinality as list(bank, position);

  return v_id;
end;
$$;

-- 4. Access: the admin only ------------------------------------

alter table public.clients enable row level security;
alter table public.bank_accounts enable row level security;
alter table public.invoice_counters enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.invoice_bank_accounts enable row level security;
alter table public.invoice_adjustments enable row level security;
alter table public.payments enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['clients', 'bank_accounts', 'invoice_counters', 'invoices', 'invoice_items', 'invoice_bank_accounts', 'invoice_adjustments', 'payments'] loop
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('drop policy if exists "Only the admin" on public.%I', t);
    execute format('create policy "Only the admin" on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    -- A payment or price change is a record: it can be added or removed, not rewritten.
    execute format('grant select, insert, delete%s on public.%I to authenticated', case when t in ('payments', 'invoice_adjustments') then '' else ', update' end, t);
  end loop;
end;
$$;

revoke all on function public.save_invoice(uuid, uuid, text, text, bigint, timestamptz, timestamptz, timestamptz, text, text, text, jsonb, uuid[]) from public, anon;
grant execute on function public.save_invoice(uuid, uuid, text, text, bigint, timestamptz, timestamptz, timestamptz, text, text, text, jsonb, uuid[]) to authenticated;

-- 5. The client's link -----------------------------------------
-- The only thing a visitor can read: one invoice, with its secret token, until one day after it is paid in full. Not while the order is cancelled.
-- It never contains the private note, the transfer proofs or any id that opens something else.
create or replace function public.shared_invoice(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'number', i.number, 'price', i.price, 'invoice_date', i.invoice_date, 'target_date', i.target_date, 'due_date', i.due_date,
    'work_status', i.work_status, 'revision', i.revision, 'client_note', i.client_note, 'expires_at', state.expires_at,
    'clients', (select jsonb_build_object('name', c.name, 'whatsapp', c.whatsapp) from public.clients c where c.id = i.client_id),
    'invoice_items', (select jsonb_agg(jsonb_build_object('service_name', t.service_name, 'points', t.points, 'sort_order', t.sort_order)) from public.invoice_items t where t.invoice_id = i.id),
    'invoice_bank_accounts', coalesce((select jsonb_agg(jsonb_build_object('sort_order', l.sort_order, 'bank_accounts',
        jsonb_build_object('bank_name', b.bank_name, 'account_number', b.account_number, 'account_holder', b.account_holder, 'logo_path', b.logo_path)))
      from public.invoice_bank_accounts l join public.bank_accounts b on b.id = l.bank_account_id where l.invoice_id = i.id), '[]'),
    'invoice_adjustments', coalesce((select jsonb_agg(jsonb_build_object('description', a.description, 'amount', a.amount, 'adjusted_on', a.adjusted_on)) from public.invoice_adjustments a where a.invoice_id = i.id), '[]'),
    'payments', coalesce((select jsonb_agg(jsonb_build_object('number', p.number, 'amount', p.amount, 'paid_on', p.paid_on, 'invoice_total', p.invoice_total)) from public.payments p where p.invoice_id = i.id), '[]')
  )
  from public.invoices i
  cross join lateral (
    select coalesce(sum(a.amount), 0) as extra, max(a.created_at) as last_at from public.invoice_adjustments a where a.invoice_id = i.id
  ) adjusted
  cross join lateral (
    select coalesce(sum(p.amount), 0) as total, max(p.created_at) as last_at from public.payments p where p.invoice_id = i.id
  ) paid
  -- Counted from when the last payment was recorded, not from its date, which can lie in the past.
  cross join lateral (
    select case when paid.total >= i.price + adjusted.extra then greatest(paid.last_at, adjusted.last_at) + interval '1 day' end as expires_at
  ) state
  where i.share_token = p_token and i.work_status <> 'cancelled' and (state.expires_at is null or state.expires_at > now());
$$;

revoke all on function public.shared_invoice(uuid) from public;
grant execute on function public.shared_invoice(uuid) to anon, authenticated;

-- Why a link shows nothing: 'cancelled' or 'paid'. Null for an open link or an unknown token. Gives away nothing else.
create or replace function public.closed_invoice_reason(p_token uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case when i.work_status = 'cancelled' then 'cancelled' when public.shared_invoice(p_token) is null then 'paid' end
  from public.invoices i
  where i.share_token = p_token;
$$;

revoke all on function public.closed_invoice_reason(uuid) from public;
grant execute on function public.closed_invoice_reason(uuid) to anon, authenticated;

-- 6. Transfer proofs: a private bucket (site-media is public) ----

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 5242880, array['image/webp', 'image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Only the admin can use payment proofs" on storage.objects;
create policy "Only the admin can use payment proofs"
on storage.objects for all
to authenticated
using (bucket_id = 'payment-proofs' and (select public.is_admin()))
with check (bucket_id = 'payment-proofs' and (select public.is_admin()));

commit;

-- Make the API see the new tables right away.
notify pgrst, 'reload schema';
