export type Trip = {
    id: string;
    name: string;
    destination: string;
    /** Date ISO senza orario, es. "2026-12-22". */
    start_date: string;
    end_date: string;
    currency: string;
};

const formatter = new Intl.DateTimeFormat("it-IT", {
    day: "numeric",
    month: "short",
    year: "numeric",
});

export const formatTripDates = (trip: Trip) => {
    // L'orario locale evita lo slittamento di un giorno dovuto al fuso.
    const [start, end] = [trip.start_date, trip.end_date].map((date) =>
        formatter.format(new Date(`${date}T00:00:00`)),
    );
    return start === end ? start : `${start} – ${end}`;
};
