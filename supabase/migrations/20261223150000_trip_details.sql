-- Dettagli di prenotazioni e itinerario, e cose da fare prima e durante il viaggio.

-- Prenotazioni ---------------------------------------------------------------
-- "end_date" e "end_time" sono l'arrivo per i biglietti e il check-out ("entro le") per i
-- pernottamenti. Gli orari sono sempre quelli locali del posto.
alter table public.bookings
  -- Una prenotazione si può inserire subito e completare più tardi con il suo file.
  alter column storage_path drop not null,
  add column end_date date,
  add column end_time time,
  add column confirmation_code text,
  add column address text,
  add column phone text,
  -- Prezzo in centesimi nella valuta della struttura, che può non essere quella del viaggio.
  add column price_cents bigint check (price_cents >= 0),
  add column price_currency text check (price_currency ~ '^[A-Z]{3}$'),
  add constraint bookings_price_check
    check ((price_cents is null) = (price_currency is null)),
  -- Solo per i pernottamenti: un volo verso est oltre la linea del cambio di data può
  -- arrivare il giorno prima della partenza.
  add constraint bookings_end_date_check
    check (type = 'ticket' or end_date >= date);

-- Itinerario -----------------------------------------------------------------
alter table public.itinerary_items
  -- Vero per le idee non ancora decise, distinte da ciò che è prenotato.
  add column is_suggestion boolean not null default false,
  add column url text check (url ~* '^https?://');

-- Cose da fare ---------------------------------------------------------------
create table public.trip_tasks (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  notes text,
  url text check (url ~* '^https?://'),
  -- Scadenza; senza data va fatta il prima possibile.
  due_date date,
  due_time time,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  constraint trip_tasks_due_check check (due_time is null or due_date is not null)
);
create index trip_tasks_trip_id_idx on public.trip_tasks (trip_id);

alter table public.trip_tasks enable row level security;

create policy "I partecipanti gestiscono i contenuti" on public.trip_tasks
  for all to authenticated
  using (trip_id in (select public.my_trip_ids()))
  with check (trip_id in (select public.my_trip_ids()));

revoke all on public.trip_tasks from anon, authenticated;
grant select, insert, update, delete on public.trip_tasks to authenticated;
