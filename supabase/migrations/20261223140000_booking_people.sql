-- Un biglietto o pernottamento può valere per più partecipanti: da un solo intestatario
-- (user_id) a un elenco (user_ids). Vuoto se nessuno di loro partecipa più al viaggio.
alter table public.bookings add column user_ids uuid[] not null default '{}';

update public.bookings set user_ids = array[user_id] where user_id is not null;

alter table public.bookings
  alter column user_ids set default array[auth.uid()],
  add constraint bookings_user_ids_check check (array_position(user_ids, null) is null);

drop policy "I partecipanti gestiscono i contenuti" on public.bookings;
alter table public.bookings drop column user_id;

create policy "I partecipanti gestiscono i contenuti" on public.bookings
  for all to authenticated
  using (trip_id in (select public.my_trip_ids()))
  with check (
    trip_id in (select public.my_trip_ids())
    and user_ids <@ array(select p.user_id from public.trip_people(trip_id) p)
  );

-- Scatta anche quando viene eliminato l'account: un elenco non può avere chiavi esterne.
create or replace function public.release_member_bookings() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.bookings set user_ids = array_remove(user_ids, old.user_id)
  where trip_id = old.trip_id and old.user_id = any (user_ids);
  return null;
end;
$$;
