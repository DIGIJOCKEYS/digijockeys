-- =========================================================
-- SERVICE CARDS: the short answers on /services (who it is for, what it solves, what you receive, how long).
-- Run in the Supabase SQL Editor after migration.sql, BEFORE deploying the code that reads this column.
-- Safe to run again.
-- =========================================================
alter table public.services add column if not exists details jsonb not null default '{}'::jsonb;
