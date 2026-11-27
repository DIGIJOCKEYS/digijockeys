-- Current-state dashboard sources, one row per source.
--
-- monitoring_snapshots is append-only history and is the right shape for
-- telemetry you want to chart. The mission-control pages (tasks, cron, sessions,
-- memory, folders, logs, usage) are different: they are a *view of now*, and only
-- the newest reading is ever meaningful. Storing them as history would mean
-- re-reading and re-parsing a growing table on every page load for no benefit.
--
-- So this table keeps exactly one row per source_id, replaced in place. The
-- collector upserts; the dashboard only ever reads.

create table public.dashboard_state (
    source_id text primary key,
    collected_at timestamptz not null,
    payload jsonb not null,
    updated_at timestamptz not null default now(),

    constraint dashboard_state_source_id_check
        check (source_id ~ '^[a-z0-9_-]{1,64}$'),
    constraint dashboard_state_payload_object_check
        check (jsonb_typeof(payload) = 'object'),
    -- A runaway collector must not be able to fill the database with one row.
    constraint dashboard_state_payload_size_check
        check (pg_column_size(payload) <= 1048576)
);

comment on table public.dashboard_state is
    'Latest-only dashboard source state, one row per source. Replaced on each collection.';

create index dashboard_state_collected_idx
    on public.dashboard_state (collected_at desc);

alter table public.dashboard_state enable row level security;
alter table public.dashboard_state force row level security;

revoke all on table public.dashboard_state
    from public, anon, authenticated, service_role;

-- Signed-in operators read; only the collector's service role writes.
grant select on table public.dashboard_state to authenticated;
grant select, insert, update on table public.dashboard_state to service_role;

create policy dashboard_state_authenticated_read
    on public.dashboard_state
    for select
    to authenticated
    using (true);

create policy dashboard_state_service_write
    on public.dashboard_state
    for insert
    to service_role
    with check (true);

-- Needed for the collector's upsert: ON CONFLICT DO UPDATE has to read the
-- conflicting row first, so an INSERT+UPDATE-only grant fails with an RLS
-- violation even though both policies exist.
create policy dashboard_state_service_read
    on public.dashboard_state
    for select
    to service_role
    using (true);

create policy dashboard_state_service_update
    on public.dashboard_state
    for update
    to service_role
    using (true)
    with check (true);
