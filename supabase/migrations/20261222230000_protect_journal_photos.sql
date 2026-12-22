-- Impedisce di eliminare una foto ancora usata in una pagina del diario.
-- Se la foto viene eliminata insieme al viaggio, la riga del viaggio non esiste già più
-- e il controllo non si applica.
create function public.prevent_used_photo_delete() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.trips where id = old.trip_id)
    and exists (
      select 1 from public.journal_pages
      where trip_id = old.trip_id
        and content @> jsonb_build_object(
          'elements', jsonb_build_array(jsonb_build_object('photo_id', old.id))
        )
    )
  then
    raise exception 'La foto è usata nel diario: toglila prima dalle sue pagine.'
      using errcode = 'foreign_key_violation';
  end if;
  return old;
end;
$$;

create trigger photos_prevent_used_delete
  before delete on public.photos
  for each row execute function public.prevent_used_photo_delete();
