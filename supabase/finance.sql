-- =========================================================
-- FINANCE: money in and out that does not come from an invoice
-- Run in the Supabase SQL Editor after invoices.sql (needs is_admin() and the payment-proofs bucket).
-- Only adds things, and is safe to run again.
--
-- Money in = payments (invoices.sql) + cash_entries 'income'. Money out = cash_entries 'expense'.
-- Nothing is copied between the two, so a payment is never counted twice.
-- =========================================================
begin;

create table if not exists public.cash_entries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('income', 'expense')),
  amount bigint not null check (amount between 1 and 10000000000), -- whole rupiah
  description text not null check (char_length(btrim(description)) between 1 and 200),
  category text check (char_length(btrim(category)) between 1 and 60),
  occurred_on timestamptz not null,
  proof_path text check (char_length(proof_path) <= 300), -- in the private payment-proofs bucket
  created_at timestamptz not null default now(),
  constraint cash_entries_category check ((kind = 'expense') = (category is not null))
);

alter table public.cash_entries enable row level security;
revoke all on public.cash_entries from anon, authenticated;
drop policy if exists "Only the admin" on public.cash_entries;
create policy "Only the admin" on public.cash_entries for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));
grant select, insert, update, delete on public.cash_entries to authenticated;

commit;

-- Make the API see the new table right away.
notify pgrst, 'reload schema';
