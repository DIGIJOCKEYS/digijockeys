-- Publish visitors' reviews right away, for a database made before this change.
-- A new database gets the same from migration.sql. Safe to run again. Existing drafts stay drafts.
begin;

alter table public.testimonials alter column status set default 'published';

drop policy if exists "Visitors can submit testimonials" on public.testimonials;
-- Visitors' reviews are published right away. 'draft' stays allowed so an older deployed form keeps working.
-- Nobody checks a review before it is public, so the lengths are enforced here and not only in the form.
create policy "Visitors can submit testimonials"
on public.testimonials
for insert
to anon, authenticated
with check (
  status in ('draft', 'published')
  and char_length(btrim(customer_name)) between 1 and 120
  and char_length(btrim(description)) between 5 and 2000
);

commit;
