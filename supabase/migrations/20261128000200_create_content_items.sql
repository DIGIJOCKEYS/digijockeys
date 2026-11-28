-- Marketing content pipeline items: brief -> draft -> review -> approved -> scheduled -> published.
--
-- Authenticated operators (the dashboard user) can read, create briefs,
-- edit/approve/request revision on drafts, and link Repliz schedule IDs.
-- service_role (marketing-manager agent / VPS workers) has full access.

create table if not exists public.content_items (
    id uuid primary key default gen_random_uuid(),
    title text not null check (char_length(trim(title)) between 1 and 200),
    brief text not null default '',
    draft_caption text not null default '',
    review_note text not null default '',
    platform text not null check (platform in ('instagram', 'tiktok', 'x', 'threads', 'facebook')),
    pillar text not null check (pillar in ('tech_edu', 'academic', 'promo')),
    post_type text not null default 'text' check (post_type in ('text', 'image', 'video', 'reel', 'album', 'story')),
    media_urls jsonb not null default '[]'::jsonb check (jsonb_typeof(media_urls) = 'array'),
    status text not null default 'brief' check (status in ('brief', 'draft', 'review', 'approved', 'scheduled', 'published', 'failed')),
    assigned_to text not null default 'marketing-manager',
    scheduled_at timestamptz null,
    repliz_account_id text null,
    repliz_schedule_id text null,
    repliz_status text null,
    created_by uuid null references auth.users(id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists content_items_status_updated_idx
    on public.content_items (status, updated_at desc);

create index if not exists content_items_platform_scheduled_idx
    on public.content_items (platform, scheduled_at);

create or replace function public.set_content_items_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists trg_content_items_updated_at on public.content_items;
create trigger trg_content_items_updated_at
    before update on public.content_items
    for each row
    execute function public.set_content_items_updated_at();

alter table public.content_items enable row level security;
alter table public.content_items force row level security;

revoke all on table public.content_items
    from public, anon, authenticated, service_role;

grant select, insert, update, delete on table public.content_items to authenticated;
grant all on table public.content_items to service_role;

create policy content_items_authenticated_all
    on public.content_items
    for all
    to authenticated
    using (true)
    with check (true);

create policy content_items_service_all
    on public.content_items
    for all
    to service_role
    using (true)
    with check (true);
