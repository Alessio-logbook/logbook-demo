-- Miniatura della foto, creata dal browser al caricamento: l'album usa questa e scarica
-- l'originale solo quando si apre una foto. Nulla per le foto caricate prima.
alter table public.photos add column thumb_path text unique;
