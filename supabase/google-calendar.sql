-- =========================================================
-- GOOGLE CALENDAR: the address of the admin's own calendar script (see lib/calendar.ts)
-- Run in the Supabase SQL Editor after migration.sql (needs is_admin()).
-- Only adds things, and is safe to run again.
--
-- Whoever has the address can change that calendar, so it is not in site_settings, which visitors can read.
-- =========================================================
begin;

create table if not exists public.admin_settings (
  id int primary key default 1 check (id = 1), -- one row
  calendar_url text check (calendar_url ~ '^https://script\.google\.com/macros/s/[A-Za-z0-9_-]{20,200}/exec$')
);

alter table public.admin_settings enable row level security;
revoke all on public.admin_settings from anon, authenticated;
drop policy if exists "Only the admin" on public.admin_settings;
create policy "Only the admin" on public.admin_settings for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));
grant select, insert, update on public.admin_settings to authenticated;

commit;

-- Make the API see the new table right away.
notify pgrst, 'reload schema';
