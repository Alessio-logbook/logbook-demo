# logbook

Web app privata per organizzare un viaggio e conservarne i ricordi. Il perimetro è descritto in `PROJECT (3).md`.

## Configurazione

1. `npm install`
2. Copia `.env.example` in `.env` e inserisci URL e chiave anon/publishable del progetto Supabase (mai la `service_role`).
3. Applica le migrazioni in `supabase/migrations`, in ordine:

   ```bash
   npx supabase login
   npx supabase db push --remote=<project-ref>
   ```

4. In Supabase, sotto Authentication → URL Configuration, imposta come Site URL l'indirizzo dell'app (`http://localhost:5173` in sviluppo): serve ai link di conferma email.

## Comandi

- `npm run dev`: server di sviluppo
- `npm run build`: typecheck e build di produzione

## Deploy

L'app è un sito statico: su Vercel basta importare il repository (la build è rilevata da sola e `vercel.json` gestisce gli indirizzi interni).

1. Imposta le variabili d'ambiente `VITE_API_URL` e `VITE_SUPABASE_API_KEY` (chiave anon/publishable) **prima** della build.
2. Applica le migrazioni al progetto Supabase remoto.
3. In Supabase, sotto Authentication → URL Configuration, imposta l'indirizzo pubblico come Site URL e aggiungi `http://localhost:5173` ai Redirect URLs per lo sviluppo.
