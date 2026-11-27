begin;

select plan(18);

select has_table(
    'public',
    'monitoring_snapshots',
    'monitoring snapshots table exists'
);

select ok(
    (
        select relrowsecurity and relforcerowsecurity
        from pg_class
        where oid = 'public.monitoring_snapshots'::regclass
    ),
    'RLS is enabled and forced'
);

select ok(
    not has_table_privilege('anon', 'public.monitoring_snapshots', 'select'),
    'anon has no read grant'
);

select ok(
    has_table_privilege('authenticated', 'public.monitoring_snapshots', 'select'),
    'authenticated has a read grant'
);

select ok(
    not has_table_privilege(
        'authenticated',
        'public.monitoring_snapshots',
        'insert,update,delete,truncate'
    ),
    'authenticated has no write or truncate grants'
);

select ok(
    has_table_privilege('service_role', 'public.monitoring_snapshots', 'select')
        and has_table_privilege('service_role', 'public.monitoring_snapshots', 'insert'),
    'service_role can read and append'
);

select ok(
    not has_table_privilege(
        'service_role',
        'public.monitoring_snapshots',
        'update,delete,truncate'
    ),
    'service_role cannot update, delete, or truncate'
);

set local role anon;
select throws_ok(
    $$select id from public.monitoring_snapshots$$,
    '42501',
    null,
    'anon cannot read snapshots'
);
reset role;

set local role authenticated;
select lives_ok(
    $$select id from public.monitoring_snapshots$$,
    'authenticated can run read queries'
);
select throws_ok(
    $$insert into public.monitoring_snapshots
      (source_id, source_name, source_type, status, freshness, payload)
      values ('test-source', 'Test source', 'vps_infrastructure', 'unknown', 'unknown', '{}')$$,
    '42501',
    null,
    'authenticated cannot insert snapshots'
);
select throws_ok(
    $$update public.monitoring_snapshots set source_name = 'Changed'$$,
    '42501',
    null,
    'authenticated cannot update snapshots'
);
select throws_ok(
    $$delete from public.monitoring_snapshots$$,
    '42501',
    null,
    'authenticated cannot delete snapshots'
);
reset role;

set local role service_role;
select lives_ok(
    $$insert into public.monitoring_snapshots
      (source_id, source_name, source_type, status, freshness, payload)
      values ('test-source', 'Test source', 'vps_infrastructure', 'unknown', 'unknown', '{}')$$,
    'service_role can append snapshots'
);
select throws_ok(
    $$update public.monitoring_snapshots set source_name = 'Changed'$$,
    '42501',
    null,
    'service_role cannot update snapshots'
);
select throws_ok(
    $$delete from public.monitoring_snapshots$$,
    '42501',
    null,
    'service_role cannot delete snapshots'
);
reset role;

select throws_ok(
    $$update public.monitoring_snapshots set source_name = 'Changed'$$,
    '55000',
    'monitoring snapshots are append-only',
    'the append-only trigger rejects owner updates'
);
select throws_ok(
    $$delete from public.monitoring_snapshots$$,
    '55000',
    'monitoring snapshots are append-only',
    'the append-only trigger rejects owner deletes'
);
select throws_ok(
    $$truncate table public.monitoring_snapshots$$,
    '55000',
    'monitoring snapshots are append-only',
    'the append-only trigger rejects truncation'
);

select * from finish();
rollback;
