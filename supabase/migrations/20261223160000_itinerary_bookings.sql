-- Documenti collegati a un'attività. Per chi vale ciascuno lo dice già bookings.user_ids:
-- un'attività può quindi avere un biglietto a testa, uno per tutti o una via di mezzo.
alter table public.itinerary_items
  add column booking_ids uuid[] not null default '{}',
  add constraint itinerary_items_booking_ids_check
    check (array_position(booking_ids, null) is null);

-- Un elenco non può avere chiavi esterne: eliminando un documento si tolgono i collegamenti.
create function public.unlink_deleted_booking() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.itinerary_items set booking_ids = array_remove(booking_ids, old.id)
  where trip_id = old.trip_id and old.id = any (booking_ids);
  return null;
end;
$$;

create trigger bookings_unlink_deleted
  after delete on public.bookings
  for each row execute function public.unlink_deleted_booking();
