-- Più utenti per viaggio. trips.owner_id resta chi ha creato il viaggio; gli altri
-- partecipanti stanno in trip_members e possono modificare tutti i contenuti.
-- Solo il proprietario invita, toglie partecipanti ed elimina il viaggio.

create table public.trip_members (
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);
create index trip_members_user_id_idx on public.trip_members (user_id);

-- Un solo link d'invito attivo per viaggio, valido 7 giorni.
create table public.trip_invites (
  trip_id uuid primary key references public.trips (id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  expires_at timestamptz not null default now() + interval '7 days'
);

-- Viaggi accessibili a chi chiama. "security definer" evita che le policy di trips e
-- trip_members si richiamino a vicenda.
create function public.my_trip_ids() returns setof uuid
language sql stable security definer
set search_path = ''
as $$
  select id from public.trips where owner_id = (select auth.uid())
  union
  select trip_id from public.trip_members where user_id = (select auth.uid());
$$;

-- Partecipanti di un viaggio, proprietario compreso. Le email stanno in auth.users, non
-- leggibile dal client: si vedono solo quelle di chi condivide il viaggio.
create function public.trip_people(p_trip_id uuid)
returns table (user_id uuid, email text, is_owner boolean)
language sql stable security definer
set search_path = ''
as $$
  select u.id, u.email::text, p.is_owner
  from (
    select t.owner_id as id, true as is_owner, t.created_at
    from public.trips t where t.id = p_trip_id
    union all
    select m.user_id, false, m.created_at
    from public.trip_members m where m.trip_id = p_trip_id
  ) p
  join auth.users u on u.id = p.id
  where p_trip_id in (select public.my_trip_ids())
  order by p.is_owner desc, p.created_at;
$$;

-- Unico modo per entrare in un viaggio altrui: possedere un link valido.
create function public.join_trip(p_token uuid) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_trip_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Accesso richiesto' using errcode = 'insufficient_privilege';
  end if;

  select trip_id into v_trip_id
  from public.trip_invites
  where token = p_token and expires_at > now();

  if v_trip_id is null then
    raise exception 'Invito non valido o scaduto' using errcode = 'no_data_found';
  end if;

  insert into public.trip_members (trip_id, user_id)
  select t.id, (select auth.uid())
  from public.trips t
  where t.id = v_trip_id and t.owner_id <> (select auth.uid())
  on conflict do nothing;

  return v_trip_id;
end;
$$;

revoke execute on function public.my_trip_ids, public.trip_people, public.join_trip
  from public, anon;
grant execute on function public.my_trip_ids, public.trip_people, public.join_trip
  to authenticated;

-- Tabelle nuove --------------------------------------------------------------

alter table public.trip_members enable row level security;
alter table public.trip_invites enable row level security;

create policy "I partecipanti si vedono tra loro" on public.trip_members
  for select to authenticated
  using (trip_id in (select public.my_trip_ids()));

create policy "Il proprietario toglie, ognuno può uscire" on public.trip_members
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or trip_id in (select id from public.trips where owner_id = (select auth.uid()))
  );

create policy "Il proprietario gestisce gli inviti" on public.trip_invites
  for all to authenticated
  using (trip_id in (select id from public.trips where owner_id = (select auth.uid())))
  with check (trip_id in (select id from public.trips where owner_id = (select auth.uid())));

-- Nessun inserimento diretto in trip_members, e scadenza e token li decide il database.
revoke all on public.trip_members, public.trip_invites from anon, authenticated;
grant select, delete on public.trip_members, public.trip_invites to authenticated;
grant insert (trip_id) on public.trip_invites to authenticated;

-- Viaggi e contenuti ---------------------------------------------------------

drop policy "Il proprietario gestisce i propri viaggi" on public.trips;

-- Il confronto diretto con owner_id serve a rileggere un viaggio appena creato.
create policy "I partecipanti leggono il viaggio" on public.trips
  for select to authenticated
  using (owner_id = (select auth.uid()) or id in (select public.my_trip_ids()));

create policy "Ognuno crea i propri viaggi" on public.trips
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "I partecipanti modificano il viaggio" on public.trips
  for update to authenticated
  using (id in (select public.my_trip_ids()))
  with check (id in (select public.my_trip_ids()));

create policy "Solo il proprietario elimina il viaggio" on public.trips
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Il proprietario non si può cambiare.
revoke update on public.trips from authenticated;
grant update (name, destination, start_date, end_date, currency, color, cover_photo_id)
  on public.trips to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
    'bookings', 'photos', 'itinerary_items', 'expense_people',
    'expenses', 'expense_shares', 'journal_pages'
  ] loop
    execute format(
      'drop policy "Il proprietario del viaggio gestisce i contenuti" on public.%I', t
    );
    execute format(
      'create policy "I partecipanti gestiscono i contenuti" on public.%I
         for all to authenticated
         using (trip_id in (select public.my_trip_ids()))
         with check (trip_id in (select public.my_trip_ids()))',
      t
    );
  end loop;
end $$;

-- File -----------------------------------------------------------------------
-- Il percorso resta {owner_id}/{trip_id}/{uuid}.{estensione}, chiunque carichi il file.

drop policy "logbook: caricamento nei propri viaggi" on storage.objects;
create policy "logbook: caricamento nei propri viaggi" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('bookings', 'photos')
    and ((storage.foldername(name))[1], (storage.foldername(name))[2]) in (
      select t.owner_id::text, t.id::text from public.trips t
      where t.id in (select public.my_trip_ids())
    )
  );

-- La cartella del proprietario resta accessibile anche dopo l'eliminazione del viaggio.
drop policy "logbook: lettura dei propri file" on storage.objects;
create policy "logbook: lettura dei file dei propri viaggi" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('bookings', 'photos')
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or ((storage.foldername(name))[1], (storage.foldername(name))[2]) in (
        select t.owner_id::text, t.id::text from public.trips t
        where t.id in (select public.my_trip_ids())
      )
    )
  );

drop policy "logbook: eliminazione dei propri file" on storage.objects;
create policy "logbook: eliminazione dei file dei propri viaggi" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('bookings', 'photos')
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or ((storage.foldername(name))[1], (storage.foldername(name))[2]) in (
        select t.owner_id::text, t.id::text from public.trips t
        where t.id in (select public.my_trip_ids())
      )
    )
  );
