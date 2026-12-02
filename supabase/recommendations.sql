-- Community book and film recommendations for Off the Clock.
-- Run this file in the Supabase SQL Editor for your project.
--
-- Public visitors can read approved rows and submit pending rows only.
-- They cannot update, approve, reject, or delete recommendations.

create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('book', 'movie')),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  creator text check (creator is null or char_length(creator) <= 120),
  submitted_by text not null check (char_length(btrim(submitted_by)) between 1 and 60),
  note text check (note is null or char_length(note) <= 500),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

alter table public.recommendations enable row level security;

drop policy if exists "Public can read approved recommendations" on public.recommendations;
drop policy if exists "Public can submit pending recommendations" on public.recommendations;

create policy "Public can read approved recommendations"
  on public.recommendations
  for select
  to anon
  using (status = 'approved');

create policy "Public can submit pending recommendations"
  on public.recommendations
  for insert
  to anon
  with check (status = 'pending');

grant usage on schema public to anon;
grant select (id, kind, title, creator, submitted_by, note, created_at)
  on public.recommendations to anon;
grant insert (kind, title, creator, submitted_by, note)
  on public.recommendations to anon;

-- No UPDATE or DELETE grants are given to anon.
