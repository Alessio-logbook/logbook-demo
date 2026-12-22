import Add from "@mui/icons-material/Add";
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import Download from "@mui/icons-material/Download";
import OpenInNew from "@mui/icons-material/OpenInNew";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActions from "@mui/material/CardActions";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useList } from "@refinedev/core";
import { useState } from "react";
import { ConfirmDialog } from "../../components/confirm-dialog";
import { ListStatus } from "../../components/list-status";
import { useSignedUrls } from "../../lib/storage";
import { BookingFormDialog } from "./booking-form-dialog";
import { type Booking, type BookingType, formatDate, type Trip } from "./types";
import { useDeleteWithFile } from "./use-delete-with-file";

const TEXTS: Record<BookingType, { add: string; empty: string }> = {
    ticket: {
        add: "Aggiungi biglietto",
        empty: "Nessun biglietto caricato.",
    },
    accommodation: {
        add: "Aggiungi pernottamento",
        empty: "Nessun pernottamento caricato.",
    },
};

const downloadUrl = (url: string, booking: Booking) => {
    const extension = booking.storage_path.split(".").pop();
    const name = encodeURIComponent(`${booking.title}.${extension}`);
    return `${url}&download=${name}`;
};

export const BookingsSection = ({
    trip,
    type,
}: {
    trip: Trip;
    type: BookingType;
}) => {
    const [adding, setAdding] = useState(false);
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
            { field: "created_at", order: "asc" },
        ],
        errorNotification: false,
    });
    const bookings = result.data;
    const { data: urls, isError: urlsFailed } = useSignedUrls(
        "bookings",
        bookings.map((booking) => booking.storage_path),
    );
    const { remove, isPending } = useDeleteWithFile("bookings");

    return (
        <Stack spacing={2}>
            <Button
                variant="contained"
                startIcon={<Add />}
                onClick={() => setAdding(true)}
                sx={{ alignSelf: "flex-start" }}
            >
                {TEXTS[type].add}
            </Button>

            <ListStatus
                query={query}
                count={bookings.length}
                empty={TEXTS[type].empty}
                error="Non è stato possibile caricare i documenti."
            />
            {urlsFailed && (
                <Alert severity="error">
                    I file non sono raggiungibili in questo momento.
                </Alert>
            )}

            {bookings.map((booking) => {
                const url = urls?.[booking.storage_path];
                return (
                    <Card key={booking.id} variant="outlined">
                        <CardContent sx={{ pb: 0, overflowWrap: "anywhere" }}>
                            <Typography variant="h6" component="h2">
                                {booking.title}
                            </Typography>
                            {booking.date && (
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    {formatDate(booking.date)}
                                </Typography>
                            )}
                            {booking.notes && (
                                <Typography
                                    sx={{ mt: 1, whiteSpace: "pre-wrap" }}
                                >
                                    {booking.notes}
                                </Typography>
                            )}
                        </CardContent>
                        <CardActions sx={{ flexWrap: "wrap" }}>
                            <Button
                                startIcon={<OpenInNew />}
                                {...(url
                                    ? {
                                          href: url,
                                          target: "_blank",
                                          rel: "noopener noreferrer",
                                      }
                                    : { disabled: true })}
                            >
                                Apri
                            </Button>
                            <Button
                                startIcon={<Download />}
                                {...(url
                                    ? { href: downloadUrl(url, booking) }
                                    : { disabled: true })}
                            >
                                Scarica
                            </Button>
                            <Button
                                color="error"
                                startIcon={<DeleteOutline />}
                                onClick={() => setDeleting(booking)}
                            >
                                Elimina
                            </Button>
                        </CardActions>
                    </Card>
                );
            })}

            {adding && (
                <BookingFormDialog
                    trip={trip}
                    type={type}
                    title={TEXTS[type].add}
                    onClose={() => setAdding(false)}
                />
            )}
            {deleting && (
                <ConfirmDialog
                    title="Eliminare il documento?"
                    busy={isPending}
                    onClose={() => setDeleting(null)}
                    onConfirm={() => remove(deleting, () => setDeleting(null))}
                >
                    «{deleting.title}» e il relativo file verranno eliminati
                    definitivamente.
                </ConfirmDialog>
            )}
        </Stack>
    );
};
