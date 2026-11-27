create table public.monitoring_snapshots (
    id uuid primary key default gen_random_uuid(),
    source_id text not null,
    source_name text not null,
    source_type text not null,
    status text not null,
    collected_at timestamptz,
    last_success_at timestamptz,
    freshness text not null,
    error_code text,
    error_message text,
    provenance_source_id text,
    provenance_collector_id text,
    provenance_record_id text,
    provenance_observed_at timestamptz,
    payload jsonb,
    created_at timestamptz not null default now(),

    constraint monitoring_snapshots_source_id_check
        check (source_id ~ '^[a-z0-9_-]{1,64}$'),
    constraint monitoring_snapshots_source_name_check
        check (length(btrim(source_name)) between 1 and 120),
    constraint monitoring_snapshots_source_type_check
        check (source_type in (
            'vps_infrastructure',
            'agent_runtime',
            'routing_service',
            'storage_service',
            'collector'
        )),
    constraint monitoring_snapshots_status_check
        check (status in (
            'connected',
            'disconnected',
            'unknown',
            'stale',
            'error',
            'not_configured'
        )),
    constraint monitoring_snapshots_freshness_check
        check (freshness in ('fresh', 'stale', 'unknown', 'not_available')),
    constraint monitoring_snapshots_error_pair_check
        check ((error_code is null) = (error_message is null)),
    constraint monitoring_snapshots_error_code_check
        check (error_code is null or error_code ~ '^[a-z0-9_]{1,64}$'),
    constraint monitoring_snapshots_error_message_check
        check (error_message is null or length(error_message) between 1 and 240),
    constraint monitoring_snapshots_last_success_check
        check (
            last_success_at is null
            or collected_at is null
            or last_success_at <= collected_at
        ),
    constraint monitoring_snapshots_provenance_source_check
        check (
            provenance_source_id is null
            or provenance_source_id ~ '^[a-z0-9_-]{1,64}$'
        ),
    constraint monitoring_snapshots_provenance_collector_check
        check (
            provenance_collector_id is null
            or provenance_collector_id ~ '^[A-Za-z0-9._:-]{1,100}$'
        ),
    constraint monitoring_snapshots_provenance_record_check
        check (
            provenance_record_id is null
            or provenance_record_id ~ '^[A-Za-z0-9._:-]{1,200}$'
        ),
    constraint monitoring_snapshots_provenance_pair_check
        check (
            provenance_source_id is not null
            or (
                provenance_collector_id is null
                and provenance_record_id is null
                and provenance_observed_at is null
            )
        ),
    constraint monitoring_snapshots_payload_object_check
        check (payload is null or jsonb_typeof(payload) = 'object')
);

comment on table public.monitoring_snapshots is
    'Append-only normalized monitoring history. payload stores source-specific data only.';

create index monitoring_snapshots_source_collected_idx
    on public.monitoring_snapshots (source_id, collected_at desc nulls last, created_at desc);

create index monitoring_snapshots_collected_idx
    on public.monitoring_snapshots (collected_at desc nulls last);

create index monitoring_snapshots_type_collected_idx
    on public.monitoring_snapshots (source_type, collected_at desc nulls last);

alter table public.monitoring_snapshots enable row level security;
alter table public.monitoring_snapshots force row level security;

revoke all on table public.monitoring_snapshots
    from public, anon, authenticated, service_role;
grant select on table public.monitoring_snapshots to authenticated;
grant select, insert on table public.monitoring_snapshots to service_role;

create policy monitoring_snapshots_authenticated_read
    on public.monitoring_snapshots
    for select
    to authenticated
    using (true);

create policy monitoring_snapshots_service_append
    on public.monitoring_snapshots
    for insert
    to service_role
    with check (true);

create or replace function public.prevent_monitoring_snapshot_mutation()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
    raise exception using
        errcode = '55000',
        message = 'monitoring snapshots are append-only';
end;
$$;

revoke all on function public.prevent_monitoring_snapshot_mutation()
    from public, anon, authenticated, service_role;

create trigger monitoring_snapshots_append_only
    before update or delete on public.monitoring_snapshots
    for each row
    execute function public.prevent_monitoring_snapshot_mutation();

create trigger monitoring_snapshots_no_truncate
    before truncate on public.monitoring_snapshots
    for each statement
    execute function public.prevent_monitoring_snapshot_mutation();
