import Add from "@mui/icons-material/Add";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useList } from "@refinedev/core";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { ConfirmDialog } from "../../components/confirm-dialog";
import { ListStatus } from "../../components/list-status";
import { useSignedUrls } from "../../lib/storage";
import { HotelCard, TicketCard } from "./booking-card";
import { BookingFormDialog } from "./booking-form-dialog";
import {
    type Booking,
    type BookingType,
    type Trip,
} from "./types";
import { useDeleteWithFile } from "./use-delete-with-file";
import { holderNames, isMine, useTripPeople } from "./use-trip-people";

const TEXTS: Record<BookingType, { title: string; add: string; edit: string; empty: string; emptyMine: string }> = {
    ticket: {
        title: "Biglietti",
        add: "Aggiungi biglietto",
        edit: "Modifica biglietto",
        empty: "Nessun biglietto caricato.",
        emptyMine: "Nessun biglietto a tuo nome.",
    },
    accommodation: {
        title: "Pernottamenti",
        add: "Aggiungi pernottamento",
        edit: "Modifica pernottamento",
        empty: "Nessun pernottamento caricato.",
        emptyMine: "Nessun pernottamento a tuo nome.",
    },
};

export const BookingsSection = ({
    trip,
    type,
}: {
    trip: Trip;
    type: BookingType;
}) => {
    const { me, people } = useTripPeople(trip.id);
    const [showAll, setShowAll] = useState(false);
    const [form, setForm] = useState<Booking | "new" | null>(null);
    const [deleting, setDeleting] = useState<Booking | null>(null);
    const { result, query } = useList<Booking>({
        resource: "bookings",
        pagination: { mode: "off" },
        filters: [
            { field: "trip_id", operator: "eq", value: trip.id },
            { field: "type", operator: "eq", value: type },
        ],
        sorters: [
            { field: "date", order: "asc" },
            { field: "time", order: "asc" },
            { field: "created_at", order: "asc" },
        ],
        errorNotification: false,
    });
    const mine = result.data.filter((booking) => isMine(booking, me));
    const others = result.data.filter((booking) => !isMine(booking, me));
    // I propri restano sempre in cima.
    const bookings = showAll ? [...mine, ...others] : mine;
    /** Per chi vale il documento; niente se è solo di chi guarda. */
    const holders = (booking: Booking) =>
        booking.user_ids.length === 1 && booking.user_ids[0] === me?.id
            ? undefined
            : holderNames(booking, people, me);

    // Arrivando da un'attività si va direttamente alla scheda del documento.
    const [searchParams] = useSearchParams();
    const requested = searchParams.get("documento");
    const requestedShown = bookings.some(({ id }) => id === requested);
    useEffect(() => {
        if (requestedShown) {
            document
                .getElementById(`documento-${requested}`)
                ?.scrollIntoView({ block: "center" });
        }
    }, [requested, requestedShown]);
    const { data: urls, isError: urlsFailed } = useSignedUrls(
        "bookings",
        bookings.flatMap(({ storage_path }) => storage_path ?? []),
    );
    const { remove, isPending } = useDeleteWithFile("bookings");

    return (
        <Stack component="section" spacing={2} aria-label={TEXTS[type].title}>
            <Stack
                direction="row"
                useFlexGap
                spacing={1}
                sx={{
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                }}
            >
                <Typography variant="h5" component="h2">
                    {TEXTS[type].title}
                </Typography>
                <Button
                    variant="contained"
                    startIcon={<Add />}
                    aria-label={TEXTS[type].add}
                    onClick={() => setForm("new")}
                >
                    Aggiungi
                </Button>
            </Stack>

            <ListStatus
                query={query}
                count={bookings.length}
                empty={
                    others.length > 0
                        ? TEXTS[type].emptyMine
                        : TEXTS[type].empty
                }
                error="Non è stato possibile caricare i documenti."
            />
            {urlsFailed && (
                <Alert severity="error">
                    I file non sono raggiungibili in questo momento.
                </Alert>
            )}

            {bookings.map((booking) => {
                const BookingCard = type === "ticket" ? TicketCard : HotelCard;
                return (
                    <Box
                        key={booking.id}
                        id={`documento-${booking.id}`}
                        sx={
                            booking.id === requested
                                ? {
                                      outline: "2px solid",
                                      outlineColor: "primary.main",
                                      outlineOffset: 4,
                                      borderRadius: 1,
                                  }
                                : undefined
                        }
                    >
                        <BookingCard
                            booking={booking}
                            holders={holders(booking)}
                            url={
                                booking.storage_path
                                    ? urls?.[booking.storage_path]
                                    : undefined
                            }
                            onEdit={() => setForm(booking)}
                            onDelete={() => setDeleting(booking)}
                        />
                    </Box>
                );
            })}

            {others.length > 0 && (
                <Button
                    onClick={() => setShowAll(!showAll)}
                    sx={{ alignSelf: "flex-start" }}
                >
                    {showAll ? "Vedi solo i miei" : `Vedi tutti (${result.data.length})`}
                </Button>
            )}

            {form && (
                <BookingFormDialog
                    trip={trip}
                    type={type}
                    title={TEXTS[type][form === "new" ? "add" : "edit"]}
                    booking={form === "new" ? undefined : form}
                    onClose={() => setForm(null)}
                    onSaved={(userIds) => {
                        setForm(null);
                        // Un documento intestato a un altro deve vedersi subito.
                        if (!isMine({ user_ids: userIds }, me)) setShowAll(true);
                    }}
                />
            )}
            {deleting && (
                <ConfirmDialog
                    title="Eliminare il documento?"
                    busy={isPending}
                    onClose={() => setDeleting(null)}
                    onConfirm={() => remove(deleting, () => setDeleting(null))}
                >
                    {deleting.storage_path
                        ? `«${deleting.title}» e il relativo file verranno eliminati definitivamente.`
                        : `«${deleting.title}» verrà eliminato definitivamente.`}
                </ConfirmDialog>
            )}
        </Stack>
    );
};
