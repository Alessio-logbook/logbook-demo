-- Album: ogni foto appartiene a un giorno e ogni giorno può avere un titolo.
alter table public.photos
  -- Giorno e ora dello scatto secondo la fotocamera; nulli se il file non li riporta.
  add column day date,
  add column time time,
  -- Dimensioni in pixel, per riservare lo spazio giusto prima che la foto sia scaricata.
  add column width integer check (width > 0),
  add column height integer check (height > 0);

create table public.photo_sections (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  day date not null,
  title text not null check (length(trim(title)) > 0),
  created_at timestamptz not null default now(),
  unique (trip_id, day)
);

alter table public.photo_sections enable row level security;

create policy "I partecipanti gestiscono i contenuti" on public.photo_sections
  for all to authenticated
  using (trip_id in (select public.my_trip_ids()))
  with check (trip_id in (select public.my_trip_ids()));

revoke all on public.photo_sections from anon, authenticated;
grant select, insert, update, delete on public.photo_sections to authenticated;
