-- Colore della copertina e foto di copertina facoltativa, scelta tra quelle del viaggio.
alter table public.photos add constraint photos_id_trip_id_key unique (id, trip_id);

alter table public.trips
  add column color text not null default 'terracotta' check (color in (
    'terracotta', 'salvia', 'senape', 'zucchero', 'malva', 'petrolio', 'ruggine', 'oliva'
  )),
  add column cover_photo_id uuid,
  -- Eliminando la foto, il viaggio torna alla copertina in tela.
  add constraint trips_cover_photo_fkey foreign key (cover_photo_id, id)
    references public.photos (id, trip_id) on delete set null (cover_photo_id);
