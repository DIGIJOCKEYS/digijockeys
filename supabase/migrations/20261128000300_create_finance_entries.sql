-- Combined income & expense ledger synced between Telegram bot, Google Sheets, and dashboard.

create table if not exists public.finance_entries (
  id uuid primary key default gen_random_uuid(),
  tx_date date not null default current_date,
  tx_type text not null check (tx_type in ('income', 'expense')),
  category text not null default 'Umum',
  description text not null,
  amount_idr bigint not null check (amount_idr > 0),
  source text not null default 'dashboard' check (source in ('telegram_bot', 'dashboard', 'google_sheets')),
  note text not null default '',
  sheet_synced boolean not null default false,
  sheet_row_ref text null,
  created_by uuid null references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists finance_entries_date_idx
  on public.finance_entries (tx_date desc, created_at desc);

create index if not exists finance_entries_type_category_idx
  on public.finance_entries (tx_type, category);

create or replace function public.touch_finance_entries_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists finance_entries_touch_updated_at on public.finance_entries;
create trigger finance_entries_touch_updated_at
  before update on public.finance_entries
  for each row
  execute function public.touch_finance_entries_updated_at();

alter table public.finance_entries enable row level security;
alter table public.finance_entries force row level security;

drop policy if exists "authenticated_manage_finance_entries" on public.finance_entries;
create policy "authenticated_manage_finance_entries"
  on public.finance_entries
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "service_role_all_finance_entries" on public.finance_entries;
create policy "service_role_all_finance_entries"
  on public.finance_entries
  for all
  to service_role
  using (true)
  with check (true);
