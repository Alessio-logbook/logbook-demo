-- Biglietti: "time" è l'orario di partenza. Pernottamenti: il check-in va da "time" a
-- "checkin_until", che può anche superare la mezzanotte.
alter table public.bookings
  add column time time,
  add column checkin_until time,
  add constraint bookings_checkin_until_check
    check (checkin_until is null or type = 'accommodation');
