export type Trip = {
    id: string;
    owner_id: string;
    name: string;
    destination: string;
    /** Date ISO senza orario, es. "2026-12-22". */
    start_date: string;
    end_date: string;
    currency: string;
};

export type BookingType = "ticket" | "accommodation";

export type Booking = {
    id: string;
    trip_id: string;
    type: BookingType;
    title: string;
    date: string | null;
    notes: string | null;
    storage_path: string;
};

export type Photo = {
    id: string;
    trip_id: string;
    storage_path: string;
    created_at: string;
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
    sort_order: number;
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

export const formatTripDates = (trip: Trip) => {
    const start = formatDate(trip.start_date);
    const end = formatDate(trip.end_date);
    return start === end ? start : `${start} – ${end}`;
};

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
