-- New reviews wait as a draft until an admin shows them, for a database made before this change.
-- A new database gets the same from migration.sql. Safe to run again. Reviews that are already public stay public.
-- Run it AFTER the website with the /ulasan form is live: the older form sends 'published', which this refuses.
begin;

alter table public.testimonials alter column status set default 'draft';

drop policy if exists "Visitors can submit testimonials" on public.testimonials;
create policy "Visitors can submit testimonials"
on public.testimonials
for insert
to anon, authenticated
with check (
  status = 'draft'
  and char_length(btrim(customer_name)) between 1 and 120
  and char_length(btrim(description)) between 5 and 2000
);

commit;
