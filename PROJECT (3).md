# logbook — PROJECT.md

> Versione: 0.2 — Demo web
> Obiettivo: realizzare rapidamente una demo funzionante da utilizzare durante un viaggio, da rifinire successivamente.
> Questo documento sostituisce integralmente le specifiche precedenti.

## 1. Obiettivo e perimetro

logbook è una web app privata per organizzare un viaggio e conservarne i ricordi. La demo deve essere semplice, utilizzabile da desktop e smartphone tramite browser e sviluppabile rapidamente con claude.

Le sole funzionalità previste sono autenticazione, creazione viaggio, biglietti e pernottamenti caricati manualmente, fotografie, itinerario, spese condivise e diario di bordo personalizzabile.

## 2. Stack tecnologico

| Area | Tecnologia |
|---|---|
| Frontend | React + TypeScript + Vite |
| Framework | Refine (`@refinedev/core`) |
| UI | Material UI (`@mui/material`) + `@refinedev/mui` |
| Backend e database | Supabase / PostgreSQL |
| Autenticazione | Supabase Auth + Refine auth provider |
| Accesso ai dati | `@refinedev/supabase` |
| File e fotografie | Supabase Storage |
| Routing | React Router, tramite integrazione Refine |

Non serve un backend separato per questa demo. Utilizzare il data provider Refine per le risorse CRUD e il client Supabase per Storage e operazioni specifiche. Usare componenti React personalizzati per itinerario e diario.

## 3. Funzionalità

### 3.1 Autenticazione

- Registrazione, login e logout con email e password.
- Protezione delle pagine riservate e gestione della sessione tramite Supabase Auth.
- Ogni utente accede soltanto ai propri viaggi e relativi contenuti.

### 3.2 Creazione viaggio

- Dashboard con elenco dei propri viaggi.
- Creazione, modifica e cancellazione di un viaggio.
- Campi essenziali: nome, destinazione, data di inizio e fine.
- Apertura della pagina di dettaglio del viaggio, da cui accedere alle sue sezioni.

### 3.3 Biglietti e pernottamenti

- Due categorie: biglietti e pernottamenti.
- Caricamento esclusivamente manuale di PDF o immagini (JPEG, PNG).
- Titolo, eventuale data e note facoltative.
- Visualizzazione, download ed eliminazione dei file.
- Salvataggio dei file in Supabase Storage e dei metadati nel database.
- Nessuna importazione da email, calendario, OCR o estrazione automatica.

### 3.4 Fotografie

- Caricamento manuale di una o più immagini nel viaggio.
- Galleria a griglia con apertura della singola foto e possibilità di eliminarla.
- Le fotografie già caricate possono essere riutilizzate nel diario senza duplicare il file.
- Supabase Storage come unico servizio di archiviazione.

### 3.5 Itinerario

- Selezione di un giorno compreso nelle date del viaggio.
- Elenco delle attività di quel giorno, ordinate per orario oppure per posizione manuale.
- Ogni attività contiene titolo, luogo come testo, orario facoltativo e note.
- Creazione, modifica, eliminazione e riordinamento delle tappe.
- Interfaccia semplice e leggibile anche da smartphone.
- Nessuna integrazione con mappe, routing, suggerimenti automatici o API turistiche per la demo.

### 3.6 Spese condivise (stile Splitwise)

- Inserimento manuale dei nominativi delle persone coinvolte nelle spese del viaggio.
- Registrazione di descrizione, importo, data, persona che ha pagato e persone tra cui dividere la spesa.
- Divisione in parti uguali o per importi personalizzati.
- Riepilogo delle spese, saldo per persona e indicazione di chi deve rimborsare chi.
- Usare una sola valuta per viaggio e importi in centesimi interi; la somma delle quote deve coincidere con l'importo totale.
- Nessun pagamento reale o integrazione bancaria.

Per mantenere la demo semplice, i nominativi delle spese non sono account invitati: il proprietario del viaggio gestisce le spese per il gruppo. Non implementare condivisione multiutente o inviti in questa versione.

### 3.7 Diario di bordo

Il diario è la sezione più caratteristica della demo: deve ricordare un vero quaderno di viaggio, non un semplice elenco di note.

- Apertura del diario in un'interfaccia orizzontale, con due pagine affiancate quando lo spazio lo consente.
- Navigazione tra le pagine con pulsanti precedente/successiva e possibilità di aggiungere pagine.
- Su schermi stretti, mantenere il formato orizzontale del quaderno con una pagina alla volta o scorrimento orizzontale; non imporre la rotazione fisica del dispositivo.
- Aspetto cartaceo, margini, rilegatura centrale e numerazione delle pagine, senza compromettere la leggibilità.
- Possibilità di aggiungere scritte personalizzabili, fotografie dalla galleria o da file e disegni a mano libera con mouse o touch.
- Testi e fotografie riposizionabili, ridimensionabili ed eliminabili; personalizzazione essenziale di colore e dimensione del testo.
- Strumento disegno con colore, spessore e cancellazione dei tratti.
- Salvataggio delle modifiche e ripristino del diario alla riapertura.

Implementazione proposta: componente React dedicato con `react-konva` / Konva, da verificare con un piccolo prototipo. Memorizzare gli elementi delle pagine come JSON strutturato, usando coordinate in uno spazio logico fisso e ridimensionando la vista in base allo schermo. Salvare riferimenti ai file privati, non URL firmati temporanei. Non è necessario implementare un editor grafico professionale o animazioni realistiche di sfogliamento.

## 4. Navigazione e UI

- `/login` e `/register`: autenticazione.
- `/trips`: elenco e creazione viaggi.
- `/trips/:id`: dettaglio viaggio con accesso alle sezioni Biglietti, Pernottamenti, Foto, Itinerario, Spese e Diario.

Usare Material UI per layout, form, dialog, navigazione e feedback. Il diario usa un layout dedicato, preferibilmente a schermo intero. Tutte le sezioni devono essere responsive. Evitare design system complessi e personalizzazioni premature.

## 5. Modello dati minimo

Schema indicativo da tradurre in migrazioni SQL Supabase.

| Tabella | Campi principali |
|---|---|
| `trips` | id, owner_id, name, destination, start_date, end_date, currency |
| `bookings` | id, trip_id, type (ticket/accommodation), title, date, notes, storage_path |
| `photos` | id, trip_id, storage_path, created_at |
| `itinerary_items` | id, trip_id, day, title, location, time, notes, sort_order |
| `expense_people` | id, trip_id, name |
| `expenses` | id, trip_id, paid_by, title, amount_cents, date |
| `expense_shares` | id, expense_id, person_id, amount_cents |
| `journal_pages` | id, trip_id, page_number, content (jsonb), updated_at |

Utilizzare UUID, chiavi esterne e vincoli di integrità. Verificare che pagatore e quote appartengano allo stesso viaggio. Salvare spesa e quote in modo atomico tramite funzione SQL/RPC. Impedire la rimozione di nominativi già utilizzati nelle spese senza una gestione coerente dei riferimenti.

### Storage e sicurezza minima

- Bucket privati `bookings` e `photos`, con percorsi basati su proprietario e viaggio.
- RLS su tutte le tabelle applicative: il proprietario può accedere ai propri viaggi e alle risorse collegate, mai a quelle di altri utenti.
- Policy Storage coerenti con le autorizzazioni del database; URL firmati temporanei per la visualizzazione.
- Validazione di tipo e dimensione dei file; nessuna chiave `service_role` nel frontend.
- Gestire l'eliminazione dei file e dei metadati senza lasciare riferimenti rotti; impedire l'eliminazione di foto utilizzate nel diario oppure rimuoverne esplicitamente i riferimenti.
- Testare almeno con due account distinti che i dati e i file privati non siano accessibili reciprocamente.

## 6. Ordine di implementazione

1. Setup Refine + Material UI + Supabase, autenticazione e layout.
2. Migrazioni, RLS, CRUD viaggi e pagina di dettaglio.
3. Biglietti, pernottamenti e galleria fotografica.
4. Itinerario giornaliero.
5. Spese condivise e calcolo dei saldi.
6. Diario di bordo: prototipo dell'editor, poi salvataggio e integrazione fotografie.
7. Verifica dei flussi su desktop e smartphone, correzioni essenziali e deploy web.

## 7. Fuori perimetro

Non implementare social, chat, notifiche, inviti, collaborazione in tempo reale, app native, importazioni automatiche, mappe, suggerimenti intelligenti, modalità offline, abbonamenti o pubblicità. Non riprendere funzionalità presenti nelle vecchie specifiche.

## 8. Indicazioni per claude

- Questo documento è la fonte di riferimento per il perimetro della demo.
- Privilegiare implementazioni semplici e funzionanti rispetto ad architetture elaborate.
- Procedere una funzionalità alla volta, riutilizzando i componenti Refine e Material UI.
- Non introdurre funzionalità aggiuntive o dipendenze non necessarie.
- Mantenere TypeScript, migrazioni SQL versionate e segreti fuori dal repository.
- Dopo ogni attività verificare typecheck, build e flussi principali interessati.
- Non aggirare RLS per velocizzare lo sviluppo.

La demo è pronta quando un utente può autenticarsi, creare un viaggio, caricare e riaprire documenti e foto, pianificare le giornate, calcolare le spese e creare un diario personalizzato che conserva le modifiche dopo la riapertura.
