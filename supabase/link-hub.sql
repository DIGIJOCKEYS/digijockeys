-- =========================================================
-- LINK HUB (/links): editable links + visit/click analytics
-- Run in the Supabase SQL Editor after migration.sql (needs is_admin() and set_updated_at()).
-- Safe to run again on a database that already has it.
-- =========================================================

-- 1. Anonymous visit/click events. Visitors may only INSERT; only admins can read or delete.
create table if not exists public.link_events (
  id bigint generated always as identity primary key,
  event_type text not null check (event_type in ('visit', 'click')),
  link_key text,
  device text check (device in ('mobile', 'tablet', 'desktop')),
  referrer text check (char_length(referrer) <= 200),
  session_id uuid, -- random per browser tab, for unique visitors; says nothing about who the visitor is
  created_at timestamptz not null default now(),
  -- a click always names its link, a visit never does
  constraint link_events_click_has_key check ((event_type = 'click') = (link_key is not null))
);

-- Older installs: allow any link key (links are editable) and add the session column.
alter table public.link_events drop constraint if exists link_events_link_key_check;
alter table public.link_events drop constraint if exists link_events_link_key_format;
alter table public.link_events add constraint link_events_link_key_format check (link_key ~ '^[a-z0-9-]{1,40}$');
alter table public.link_events add column if not exists session_id uuid;

create index if not exists link_events_created_at_idx on public.link_events (created_at desc);
create index if not exists link_events_session_idx on public.link_events (session_id);

alter table public.link_events enable row level security;

drop policy if exists "Visitors can record link events" on public.link_events;
create policy "Visitors can record link events"
on public.link_events for insert
to anon, authenticated
with check (true);

drop policy if exists "Admin can read link events" on public.link_events;
create policy "Admin can read link events"
on public.link_events for select
to authenticated
using ((select public.is_admin()));

drop policy if exists "Admin can delete link events" on public.link_events;
create policy "Admin can delete link events"
on public.link_events for delete
to authenticated
using ((select public.is_admin()));

-- Supabase grants every table to anon by default; narrow it so visitors cannot set id or created_at.
revoke all on public.link_events from anon, authenticated;
grant insert (event_type, link_key, device, referrer, session_id) on public.link_events to anon, authenticated;
grant select, delete on public.link_events to authenticated;

-- 2. The links shown on /links, managed from /admin/links/manage
create table if not exists public.hub_links (
  id uuid primary key default gen_random_uuid(),
  -- analytics are stored under this key, so it never changes after the link is created
  key text not null unique check (key ~ '^[a-z0-9-]{1,40}$'),
  label text not null check (char_length(label) between 1 and 60),
  detail_id text check (char_length(detail_id) <= 120),
  detail_en text check (char_length(detail_en) <= 120),
  -- only web, mail and phone links: no javascript: or data: URLs can reach the public page
  url text not null check (url ~* '^(https?://|mailto:|tel:)' and char_length(url) <= 500),
  icon text not null default 'globe' check (char_length(icon) <= 30),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists hub_links_sort_idx on public.hub_links (sort_order, created_at);

drop trigger if exists set_hub_links_updated_at on public.hub_links;
create trigger set_hub_links_updated_at
before update on public.hub_links
for each row execute function public.set_updated_at();

alter table public.hub_links enable row level security;

drop policy if exists "Anyone can read active hub links" on public.hub_links;
create policy "Anyone can read active hub links"
on public.hub_links for select
to anon, authenticated
using (is_active or (select public.is_admin()));

drop policy if exists "Admin can insert hub links" on public.hub_links;
create policy "Admin can insert hub links"
on public.hub_links for insert
to authenticated
with check ((select public.is_admin()));

drop policy if exists "Admin can update hub links" on public.hub_links;
create policy "Admin can update hub links"
on public.hub_links for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

drop policy if exists "Admin can delete hub links" on public.hub_links;
create policy "Admin can delete hub links"
on public.hub_links for delete
to authenticated
using ((select public.is_admin()));

insert into public.hub_links (key, label, detail_id, detail_en, url, icon, sort_order) values
  ('whatsapp', 'WhatsApp', 'Chat langsung dengan admin', 'Chat with our admin', 'https://wa.me/6282241826598?text=Halo%20Admin%20Digijockeys%F0%9F%91%8B', 'whatsapp', 10),
  ('instagram', 'Instagram', '@digijockeys', '@digijockeys', 'https://www.instagram.com/digijockeys/', 'instagram', 20),
  ('youtube', 'YouTube', '@digijockeys', '@digijockeys', 'https://www.youtube.com/@digijockeys', 'youtube', 30),
  ('email', 'Email', 'digijockeys@gmail.com', 'digijockeys@gmail.com', 'mailto:digijockeys@gmail.com', 'email', 40),
  ('website', 'Website', 'digijockeys.vercel.app', 'digijockeys.vercel.app', 'https://digijockeys.vercel.app/', 'globe', 50)
on conflict (key) do nothing;

-- 3. Everything the dashboard shows, in one call. security invoker: RLS applies, so only admins get data.
drop function if exists public.link_stats(integer); -- replaced by link_analytics

create or replace function public.link_analytics(p_days integer default 30)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
with
bounds as (
  select now() - make_interval(days => d) as since, now() - make_interval(days => d * 2) as prev_since
  from (select least(greatest(coalesce(p_days, 30), 1), 365) as d) x
),
cur as (
  select e.*, e.created_at at time zone 'Asia/Jakarta' as local_at
  from public.link_events e, bounds b
  where e.created_at >= b.since
),
prev as (
  select e.* from public.link_events e, bounds b
  where e.created_at >= b.prev_since and e.created_at < b.since
)
select jsonb_build_object(
  'totals', (
    select jsonb_build_object(
      'visits', count(*) filter (where event_type = 'visit'),
      'clicks', count(*) filter (where event_type = 'click'),
      'visitors', count(distinct session_id),
      'converted', count(distinct session_id) filter (where event_type = 'click')
    ) from cur
  ),
  'previous', (
    select jsonb_build_object(
      'visits', count(*) filter (where event_type = 'visit'),
      'clicks', count(*) filter (where event_type = 'click'),
      'visitors', count(distinct session_id),
      'converted', count(distinct session_id) filter (where event_type = 'click')
    ) from prev
  ),
  'daily', (
    select coalesce(jsonb_agg(jsonb_build_object('day', day, 'visits', visits, 'clicks', clicks) order by day), '[]'::jsonb)
    from (
      select local_at::date as day,
        count(*) filter (where event_type = 'visit') as visits,
        count(*) filter (where event_type = 'click') as clicks
      from cur group by 1
    ) t
  ),
  'links', (
    select coalesce(jsonb_agg(jsonb_build_object('key', key, 'clicks', clicks, 'previous', previous)), '[]'::jsonb)
    from (
      select coalesce(a.link_key, b.link_key) as key, coalesce(a.total, 0) as clicks, coalesce(b.total, 0) as previous
      from (select link_key, count(*) as total from cur where event_type = 'click' group by 1) a
      full join (select link_key, count(*) as total from prev where event_type = 'click' group by 1) b
        on a.link_key = b.link_key
    ) t
  ),
  'link_daily', (
    select coalesce(jsonb_agg(jsonb_build_object('day', day, 'key', link_key, 'clicks', clicks) order by day), '[]'::jsonb)
    from (
      select local_at::date as day, link_key, count(*) as clicks
      from cur where event_type = 'click'
      group by 1, 2
    ) t
  ),
  'link_devices', (
    select coalesce(jsonb_agg(jsonb_build_object('key', link_key, 'device', device, 'clicks', clicks)), '[]'::jsonb)
    from (
      select link_key, coalesce(device, 'unknown') as device, count(*) as clicks
      from cur where event_type = 'click'
      group by 1, 2
    ) t
  ),
  'devices', (
    select coalesce(jsonb_agg(jsonb_build_object('device', device, 'visits', visits, 'clicks', clicks)), '[]'::jsonb)
    from (
      select coalesce(device, 'unknown') as device,
        count(*) filter (where event_type = 'visit') as visits,
        count(*) filter (where event_type = 'click') as clicks
      from cur group by 1
    ) t
  ),
  'referrers', (
    select coalesce(jsonb_agg(jsonb_build_object('source', source, 'visits', visits) order by visits desc), '[]'::jsonb)
    from (
      select coalesce(referrer, 'direct') as source, count(*) as visits
      from cur where event_type = 'visit'
      group by 1 order by 2 desc limit 10
    ) t
  ),
  'hours', (
    select coalesce(jsonb_agg(jsonb_build_object('hour', hour, 'visits', visits, 'clicks', clicks) order by hour), '[]'::jsonb)
    from (
      select extract(hour from local_at)::int as hour,
        count(*) filter (where event_type = 'visit') as visits,
        count(*) filter (where event_type = 'click') as clicks
      from cur group by 1
    ) t
  ),
  'recent', (
    select coalesce(jsonb_agg(jsonb_build_object('at', created_at, 'type', event_type, 'key', link_key, 'device', device, 'referrer', referrer) order by created_at desc), '[]'::jsonb)
    from (select * from cur order by created_at desc limit 25) t
  )
);
$$;

revoke all on function public.link_analytics(integer) from public, anon;
grant execute on function public.link_analytics(integer) to authenticated;
