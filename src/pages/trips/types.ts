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
