-- logbook: schema iniziale e Row Level Security.
-- Ogni riga appartiene, direttamente o tramite trip_id, al proprietario del viaggio.

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  destination text not null check (length(trim(destination)) > 0),
  start_date date not null,
  end_date date not null,
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  created_at timestamptz not null default now(),
  constraint trips_dates_check check (end_date >= start_date)
);
create index trips_owner_id_idx on public.trips (owner_id);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  type text not null check (type in ('ticket', 'accommodation')),
  title text not null check (length(trim(title)) > 0),
  date date,
  notes text,
  storage_path text not null unique,
  created_at timestamptz not null default now()
);
create index bookings_trip_id_idx on public.bookings (trip_id);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  storage_path text not null unique,
  created_at timestamptz not null default now()
);
create index photos_trip_id_idx on public.photos (trip_id);

create table public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  day date not null,
  title text not null check (length(trim(title)) > 0),
  location text,
  time time,
  notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index itinerary_items_trip_day_idx on public.itinerary_items (trip_id, day, sort_order);

-- Le chiavi (id, trip_id) permettono di imporre, con chiavi esterne composte,
-- che pagatore, spesa e quote appartengano allo stesso viaggio.
create table public.expense_people (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now(),
  unique (id, trip_id),
  unique (trip_id, name)
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  paid_by uuid not null,
  title text not null check (length(trim(title)) > 0),
  amount_cents bigint not null check (amount_cents > 0),
  date date not null,
  created_at timestamptz not null default now(),
  unique (id, trip_id),
  -- Nessun cascade: una persona usata in una spesa non si può eliminare.
  foreign key (paid_by, trip_id) references public.expense_people (id, trip_id)
);
create index expenses_trip_id_idx on public.expenses (trip_id);
create index expenses_paid_by_idx on public.expenses (paid_by);

create table public.expense_shares (
  id uuid primary key default gen_random_uuid(),
  -- Il cascade diretto dal viaggio è necessario: senza, eliminando un viaggio il vincolo
  -- su person_id scatterebbe prima della rimozione delle quote.
  trip_id uuid not null references public.trips (id) on delete cascade,
  expense_id uuid not null,
  person_id uuid not null,
  amount_cents bigint not null check (amount_cents >= 0),
  unique (expense_id, person_id),
  foreign key (expense_id, trip_id) references public.expenses (id, trip_id) on delete cascade,
  foreign key (person_id, trip_id) references public.expense_people (id, trip_id)
);
create index expense_shares_trip_id_idx on public.expense_shares (trip_id);
create index expense_shares_person_id_idx on public.expense_shares (person_id);

create table public.journal_pages (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  page_number integer not null check (page_number > 0),
  content jsonb not null default '{"elements": []}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (trip_id, page_number)
);

-- Row Level Security -------------------------------------------------------

alter table public.trips enable row level security;

create policy "Il proprietario gestisce i propri viaggi" on public.trips
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

do $$
declare
  t text;
begin
  foreach t in array array[
    'bookings', 'photos', 'itinerary_items', 'expense_people',
    'expenses', 'expense_shares', 'journal_pages'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "Il proprietario del viaggio gestisce i contenuti" on public.%I
         for all to authenticated
         using (trip_id in (select id from public.trips where owner_id = (select auth.uid())))
         with check (trip_id in (select id from public.trips where owner_id = (select auth.uid())))',
      t
    );
  end loop;
end $$;

-- Permessi espliciti: solo utenti autenticati, nessun accesso anonimo.
revoke all on public.trips, public.bookings, public.photos, public.itinerary_items,
  public.expense_people, public.expenses, public.expense_shares, public.journal_pages
  from anon, authenticated;
grant select, insert, update, delete on public.trips, public.bookings, public.photos,
  public.itinerary_items, public.expense_people, public.expenses, public.expense_shares,
  public.journal_pages
  to authenticated;
