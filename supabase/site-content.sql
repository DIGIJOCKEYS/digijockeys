-- =========================================================
-- PROJECT STORIES + EDITABLE FAQ, PRIVACY AND TERMS
-- Run in the Supabase SQL Editor after migration.sql (needs is_admin() and set_updated_at()).
-- Only adds things, and is safe to run again: stories and pages edited in the admin are kept.
-- =========================================================
begin;

-- 1. Project stories. slug is the address /portfolio/<slug>; it is set once, so a renamed project keeps its link.
alter table public.portfolio_projects add column if not exists slug text;
-- details: title_en, description_en, type, type_en, users, users_en, technologies[], features[{title,title_en,text,text_en}]
alter table public.portfolio_projects add column if not exists details jsonb not null default '{}'::jsonb;

update public.portfolio_projects p
set slug = s.base || case when s.n > 1 then '-' || s.n else '' end
from (
  select id, base, row_number() over (partition by base order by created_at) as n
  from (
    select id, created_at, coalesce(nullif(trim(both '-' from regexp_replace(lower(project_name), '[^a-z0-9]+', '-', 'g')), ''), 'proyek') as base
    from public.portfolio_projects
  ) x
) s
where p.id = s.id and p.slug is null;

create unique index if not exists portfolio_projects_slug_idx on public.portfolio_projects (slug);
alter table public.portfolio_projects drop constraint if exists portfolio_projects_slug_format;
alter table public.portfolio_projects add constraint portfolio_projects_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80);
alter table public.portfolio_projects drop constraint if exists portfolio_projects_details_object;
alter table public.portfolio_projects add constraint portfolio_projects_details_object check (jsonb_typeof(details) = 'object');

-- 2. The top of the home page, the FAQ, privacy and terms pages, and the price packages of each service page.
-- Without a row the website shows its built-in version (lib/home-hero.ts, lib/site-content.ts, lib/service-packages.ts).
create table if not exists public.site_content (
  key text primary key,
  items jsonb not null, -- texts: [{title,title_en,text,text_en}], packages: {packages,notes}, see ServicePrices, home: see HomeHero
  updated_at timestamptz not null default now()
);

alter table public.site_content drop constraint if exists site_content_key_check;
alter table public.site_content add constraint site_content_key_check check (key in ('home', 'faq', 'privacy', 'terms', 'packages-website', 'packages-thesis', 'packages-cv', 'packages-ppt', 'packages-design'));

alter table public.site_content drop constraint if exists site_content_items_check;
alter table public.site_content add constraint site_content_items_check check (jsonb_typeof(items) in ('array', 'object'));

drop trigger if exists set_site_content_updated_at on public.site_content;
create trigger set_site_content_updated_at
before update on public.site_content
for each row execute function public.set_updated_at();

alter table public.site_content enable row level security;

drop policy if exists "Public can view site content" on public.site_content;
create policy "Public can view site content"
on public.site_content for select
to anon, authenticated
using (true);

drop policy if exists "Admin can insert site content" on public.site_content;
create policy "Admin can insert site content"
on public.site_content for insert
to authenticated
with check ((select public.is_admin()));

drop policy if exists "Admin can update site content" on public.site_content;
create policy "Admin can update site content"
on public.site_content for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

-- 3. First stories, taken from the apps themselves. Skipped once a story exists.
update public.portfolio_projects set details = $json${
  "title_en": "Queue system",
  "description_en": "A web-based customer queue app built with React and Supabase. It helps staff manage the queue and follow the service at a branch office, with separate access for security staff, customer service and admins, and queue status that updates in real time.",
  "type": "Aplikasi web internal", "type_en": "Internal web app",
  "users": "Petugas keamanan, customer service, admin", "users_en": "Security staff, customer service, admin",
  "technologies": ["React", "Supabase"],
  "features": [
    {"title": "Ambil nomor antrean", "title_en": "Taking a queue number", "text": "Petugas mengetik nama nasabah, lalu nomor antrean langsung dibuat.", "text_en": "Staff type the customer’s name and the queue number is created right away."},
    {"title": "Status realtime", "title_en": "Realtime status", "text": "Antrean yang menunggu, sedang dilayani, dan selesai diperbarui secara realtime.", "text_en": "Waiting, in-service and finished queues update in real time."},
    {"title": "Akses sesuai tugas", "title_en": "Access by role", "text": "Petugas keamanan, customer service, dan admin masing-masing punya hak akses sendiri.", "text_en": "Security staff, customer service and admins each have their own access."},
    {"title": "Dashboard dan riwayat", "title_en": "Dashboard and history", "text": "Admin melihat jumlah antrean per hari, minggu, atau bulan, dan mencari riwayatnya.", "text_en": "Admins see the number of queues per day, week or month, and can search the history."}
  ]
}$json$::jsonb
where slug = 'sistem-antrian' and details = '{}'::jsonb;

update public.portfolio_projects set details = $json${
  "title_en": "Stock management system",
  "description_en": "A website for stock management and auditing.",
  "type": "Aplikasi web internal", "type_en": "Internal web app",
  "users": "Pemilik dan tim outlet", "users_en": "The owner and outlet team",
  "technologies": ["Next.js", "Supabase", "Tailwind CSS"],
  "features": [
    {"title": "Stok dan stock opname", "title_en": "Stock and stock counts", "text": "Mencatat stok, perpindahan barang, dan hasil hitung fisik.", "text_en": "Records stock, item movements and physical counts."},
    {"title": "Penjualan dan pengeluaran", "title_en": "Sales and expenses", "text": "Penjualan dirinci per shift, dan pengeluaran dikelompokkan per kategori.", "text_en": "Sales are broken down by shift and expenses grouped by category."},
    {"title": "Dashboard dan laporan", "title_en": "Dashboard and reports", "text": "Omzet, modal pokok, kerugian stok, dan estimasi laba terlihat dalam satu layar. Laporan bisa dicetak atau diekspor ke Excel.", "text_en": "Revenue, cost of goods, stock losses and estimated profit on one screen. Reports can be printed or exported to Excel."},
    {"title": "Audit log", "title_en": "Audit log", "text": "Setiap pengambilan barang, penjualan, pengeluaran, dan perubahan stok tercatat dan bisa dilihat per tanggal.", "text_en": "Every withdrawal, sale, expense and stock change is logged and can be viewed by date."}
  ]
}$json$::jsonb
where slug = 'sistem-stok-barang' and details = '{}'::jsonb;

commit;

-- Make the API see the new column and table right away.
notify pgrst, 'reload schema';
select slug, jsonb_array_length(details->'features') as features from public.portfolio_projects;
