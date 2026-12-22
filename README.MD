# logbook

Web app privata per organizzare un viaggio e conservarne i ricordi. Il perimetro è descritto in `PROJECT (3).md`.

## Configurazione

1. `npm install`
2. Copia `.env.example` in `.env` e inserisci URL e chiave anon/publishable del progetto Supabase (mai la `service_role`).
3. Applica le migrazioni in `supabase/migrations`, in ordine:

   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase db push
   ```

4. In Supabase, sotto Authentication → URL Configuration, imposta come Site URL l'indirizzo dell'app (`http://localhost:5173` in sviluppo): serve ai link di conferma email.

## Comandi

- `npm run dev`: server di sviluppo
- `npm run build`: typecheck e build di produzione
