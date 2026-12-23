-- Mezzo del biglietto. Nullo per gli altri biglietti (bus, musei…) e per i pernottamenti.
alter table public.bookings
  add column transport text,
  add constraint bookings_transport_check
    check (transport is null or (type = 'ticket' and transport in ('flight', 'train')));
