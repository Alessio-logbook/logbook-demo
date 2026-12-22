-- Bucket privati per documenti e fotografie.
-- Percorso dei file: {owner_id}/{trip_id}/{uuid}.{estensione}

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('bookings', 'bookings', false, 20971520, array['application/pdf', 'image/jpeg', 'image/png']),
  ('photos', 'photos', false, 20971520, array['image/jpeg', 'image/png', 'image/webp']);

create policy "logbook: caricamento nei propri viaggi" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('bookings', 'photos')
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (storage.foldername(name))[2] in (
      select t.id::text from public.trips t where t.owner_id = (select auth.uid())
    )
  );

-- Lettura ed eliminazione dipendono solo dalla cartella del proprietario: così i file
-- si possono ripulire anche dopo l'eliminazione del viaggio.
create policy "logbook: lettura dei propri file" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('bookings', 'photos')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "logbook: eliminazione dei propri file" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('bookings', 'photos')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
