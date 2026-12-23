import type { TripColor } from "../../theme";

export type Trip = {
    id: string;
    owner_id: string;
    name: string;
    destination: string;
    /** Date ISO senza orario, es. "2026-12-22". */
    start_date: string;
    end_date: string;
    currency: string;
    color: TripColor;
    cover_photo_id: string | null;
    /** Foto di copertina, letta insieme al viaggio con TRIP_SELECT. */
    cover: { storage_path: string } | null;
};

export const TRIP_SELECT =
    "*, cover:photos!trips_cover_photo_fkey(storage_path)";

export type BookingType = "ticket" | "accommodation";

export type Transport = "flight" | "train";

export type Booking = {
    id: string;
    trip_id: string;
    type: BookingType;
    /** Solo per i biglietti; nullo se non è né un volo né un treno. */
    transport: Transport | null;
    /** Partecipanti per cui vale; vuoto se nessuno di loro è più nel viaggio. */
    user_ids: string[];
    title: string;
    date: string | null;
    /** "HH:MM:SS": partenza per i biglietti, inizio del check-in per i pernottamenti. */
    time: string | null;
    /** Fine del check-in, solo per i pernottamenti. */
    checkin_until: string | null;
    /** Arrivo per i biglietti, check-out per i pernottamenti. */
    end_date: string | null;
    end_time: string | null;
    confirmation_code: string | null;
    address: string | null;
    phone: string | null;
    /** Prezzo nella valuta della struttura; entrambi nulli se non indicato. */
    price_cents: number | null;
    price_currency: string | null;
    notes: string | null;
    /** Nullo finché non viene caricato il file. */
    storage_path: string | null;
};

export type Photo = {
    id: string;
    trip_id: string;
    storage_path: string;
    created_at: string;
    /** Giorno e ora dello scatto; nulli se il file non li riporta. */
    day: string | null;
    time: string | null;
    /** Nulle per le foto caricate prima dell'album. */
    width: number | null;
    height: number | null;
    /** Miniatura; nulla per le foto caricate prima che esistesse. */
    thumb_path: string | null;
};

/** File da mostrare in piccolo: la miniatura o, se manca, l'originale. */
export const smallPath = ({ thumb_path, storage_path }: Photo) =>
    thumb_path ?? storage_path;

/** Titolo di un giorno nell'album. */
export type PhotoSection = {
    id: string;
    trip_id: string;
    day: string;
    title: string;
};

export type ItineraryItem = {
    id: string;
    trip_id: string;
    day: string;
    title: string;
    location: string | null;
    /** Orario "HH:MM:SS". */
    time: string | null;
    notes: string | null;
    url: string | null;
    /** Idea non ancora decisa. */
    is_suggestion: boolean;
    /** Documenti collegati, di qualunque partecipante. */
    booking_ids: string[];
    sort_order: number;
};

export type TripTask = {
    id: string;
    trip_id: string;
    title: string;
    notes: string | null;
    url: string | null;
    /** Senza scadenza va fatta appena possibile. */
    due_date: string | null;
    due_time: string | null;
    done: boolean;
};

export type ExpensePerson = {
    id: string;
    trip_id: string;
    name: string;
};

export type ExpenseShare = {
    person_id: string;
    amount_cents: number;
};

export type Expense = {
    id: string;
    trip_id: string;
    paid_by: string;
    title: string;
    amount_cents: number;
    date: string;
    expense_shares: ExpenseShare[];
};

const formatter = new Intl.DateTimeFormat("it-IT", {
    day: "numeric",
    month: "short",
    year: "numeric",
});

export const formatDate = (date: string) =>
    // L'orario locale evita lo slittamento di un giorno dovuto al fuso.
    formatter.format(new Date(`${date}T00:00:00`));

/** Es. "27 mar 2027 · Partenza 10:45" o "27 mar 2027 · Check-in 15:00–22:00". */
export const formatBookingWhen = ({
    type,
    date,
    time,
    checkin_until,
}: Booking) => {
    const from = time?.slice(0, 5);
    const until = checkin_until?.slice(0, 5);
    const hours =
        type === "ticket"
            ? from && `Partenza ${from}`
            : from && until
              ? `Check-in ${from}–${until}`
              : from
                ? `Check-in dalle ${from}`
                : until && `Check-in entro le ${until}`;
    return [date && formatDate(date), hours].filter(Boolean).join(" · ");
};

/** Es. "20–30 dic 2026": le parti in comune compaiono una volta sola. */
export const formatTripDates = ({ start_date, end_date }: Trip) =>
    formatter.formatRange(
        new Date(`${start_date}T00:00:00`),
        new Date(`${end_date}T00:00:00`),
    );

const dayFormatter = new Intl.DateTimeFormat("it-IT", {
    weekday: "short",
    day: "numeric",
    month: "short",
});

export const formatDay = (date: string) =>
    dayFormatter.format(new Date(`${date}T00:00:00`));

/** Giorno corrente nel fuso del dispositivo. */
export const todayIso = () => {
    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/** Tutti i giorni tra due date, estremi inclusi. */
export const tripDays = (start: string, end: string) => {
    const days: string[] = [];
    // In UTC ogni giorno dura 24 ore: nessun salto con l'ora legale.
    const date = new Date(`${start}T00:00:00Z`);
    for (let day = start; day <= end; ) {
        days.push(day);
        date.setUTCDate(date.getUTCDate() + 1);
        day = date.toISOString().slice(0, 10);
    }
    return days;
};
