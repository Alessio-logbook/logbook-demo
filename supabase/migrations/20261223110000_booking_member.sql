-- Ogni biglietto o pernottamento è intestato a un partecipante. Nullo se l'intestatario
-- non partecipa più: in quel caso il documento resta visibile a tutti.
alter table public.bookings
  add column user_id uuid default auth.uid() references auth.users (id) on delete set null;
create index bookings_user_id_idx on public.bookings (user_id);

update public.bookings b set user_id = t.owner_id
from public.trips t where t.id = b.trip_id;

drop policy "I partecipanti gestiscono i contenuti" on public.bookings;
create policy "I partecipanti gestiscono i contenuti" on public.bookings
  for all to authenticated
  using (trip_id in (select public.my_trip_ids()))
  with check (
    trip_id in (select public.my_trip_ids())
    and (
      user_id is null
      or user_id in (select p.user_id from public.trip_people(trip_id) p)
    )
  );

-- "security definer": chi esce dal viaggio non può più modificarne i documenti.
create function public.release_member_bookings() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.bookings set user_id = null
  where trip_id = old.trip_id and user_id = old.user_id;
  return null;
end;
$$;
revoke execute on function public.release_member_bookings from public, anon, authenticated;

create trigger trip_members_release_bookings
  after delete on public.trip_members
  for each row execute function public.release_member_bookings();
