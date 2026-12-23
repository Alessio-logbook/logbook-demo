import CheckBox from "@mui/icons-material/CheckBox";
import CheckBoxOutlineBlank from "@mui/icons-material/CheckBoxOutlineBlank";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useCreate, useUpdate } from "@refinedev/core";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
    type Booking,
    formatBookingWhen,
    type ItineraryItem,
    type Trip,
} from "./types";

type FormValues = {
    title: string;
    day: string;
    time: string;
    location: string;
    url: string;
    is_suggestion: boolean;
    notes: string;
};

type Props = {
    trip: Trip;
    /** Giorno proposto per una nuova attività. */
    day: string;
    /** Attività da modificare; se assente ne viene creata una nuova. */
    item?: ItineraryItem;
    /** Documenti del viaggio; assenti finché non sono stati caricati. */
    bookings?: Booking[];
    /** Per chi vale un documento. */
    holders: (booking: Booking) => string;
    /** Posizione in fondo al giorno indicato. */
    nextSortOrder: (day: string) => number;
    onSaved: (day: string) => void;
    onClose: () => void;
};

export const ItineraryFormDialog = ({
    trip,
    day,
    item,
    bookings,
    holders,
    nextSortOrder,
    onSaved,
    onClose,
}: Props) => {
    const { mutate: create, mutation: creation } = useCreate();
    const { mutate: update, mutation: updating } = useUpdate();
    const [bookingIds, setBookingIds] = useState(item?.booking_ids ?? []);
    // Un documento eliminato nel frattempo non va ricollegato.
    const linked = bookings?.filter(({ id }) => bookingIds.includes(id));
    const saving = creation.isPending || updating.isPending;
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<FormValues>({
        defaultValues: {
            title: item?.title ?? "",
            day: item?.day ?? day,
            time: item?.time?.slice(0, 5) ?? "",
            location: item?.location ?? "",
            url: item?.url ?? "",
            is_suggestion: item?.is_suggestion ?? false,
            notes: item?.notes ?? "",
        },
    });

    const save = (form: FormValues) => {
        const values = {
            title: form.title.trim(),
            day: form.day,
            time: form.time || null,
            location: form.location.trim() || null,
            url: form.url.trim() || null,
            is_suggestion: form.is_suggestion,
            ...(linked && { booking_ids: linked.map(({ id }) => id) }),
            notes: form.notes.trim() || null,
            // Cambiando giorno, l'attività va in fondo a quello nuovo.
            ...(form.day !== item?.day && {
                sort_order: nextSortOrder(form.day),
            }),
        };
        const onSuccess = () => onSaved(form.day);
        if (item) {
            update(
                { resource: "itinerary_items", id: item.id, values },
                { onSuccess },
            );
        } else {
            create(
                {
                    resource: "itinerary_items",
                    values: { ...values, trip_id: trip.id },
                },
                { onSuccess },
            );
        }
    };

    return (
        <Dialog
            open
            onClose={saving ? undefined : onClose}
            fullWidth
            maxWidth="sm"
        >
            <form onSubmit={handleSubmit(save)} noValidate>
                <DialogTitle>
                    {item ? "Modifica attività" : "Nuova attività"}
                </DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ pt: 1 }}>
                        <TextField
                            label="Titolo"
                            autoFocus
                            {...register("title", {
                                validate: (value) =>
                                    value.trim() !== "" ||
                                    "Inserisci un titolo",
                            })}
                            error={!!errors.title}
                            helperText={errors.title?.message}
                        />
                        <Stack
                            direction={{ xs: "column", sm: "row" }}
                            spacing={2}
                        >
                            <TextField
                                label="Giorno"
                                type="date"
                                fullWidth
                                slotProps={{
                                    inputLabel: { shrink: true },
                                    htmlInput: {
                                        min: trip.start_date,
                                        max: trip.end_date,
                                    },
                                }}
                                {...register("day", {
                                    required: "Inserisci il giorno",
                                    // Un'attività rimasta fuori dalle date si può
                                    // correggere anche senza spostarla.
                                    validate: (value) =>
                                        value === item?.day ||
                                        (value >= trip.start_date &&
                                            value <= trip.end_date) ||
                                        "Scegli un giorno compreso nel viaggio",
                                })}
                                error={!!errors.day}
                                helperText={errors.day?.message}
                            />
                            <TextField
                                label="Orario (facoltativo)"
                                type="time"
                                fullWidth
                                slotProps={{ inputLabel: { shrink: true } }}
                                {...register("time")}
                            />
                        </Stack>
                        <TextField
                            label="Luogo (facoltativo)"
                            {...register("location")}
                        />
                        {bookings && bookings.length > 0 && (
                            <TextField
                                label="Documenti collegati (facoltativi)"
                                select
                                value={linked?.map(({ id }) => id) ?? []}
                                onChange={(event) =>
                                    // Con la scelta multipla il valore è un elenco.
                                    setBookingIds(
                                        event.target
                                            .value as unknown as string[],
                                    )
                                }
                                helperText="Puoi sceglierne più di uno: ognuno vede solo i propri e quelli per tutti."
                                slotProps={{
                                    select: {
                                        multiple: true,
                                        renderValue: () =>
                                            linked
                                                ?.map(({ title }) => title)
                                                .join(", "),
                                    },
                                }}
                            >
                                {bookings.map((booking) => (
                                    <MenuItem
                                        key={booking.id}
                                        value={booking.id}
                                        sx={{
                                            gap: 1,
                                            whiteSpace: "normal",
                                            overflowWrap: "anywhere",
                                        }}
                                    >
                                        {bookingIds.includes(booking.id) ? (
                                            <CheckBox color="primary" />
                                        ) : (
                                            <CheckBoxOutlineBlank />
                                        )}
                                        <Box sx={{ minWidth: 0 }}>
                                            {booking.title}
                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                            >
                                                {[
                                                    holders(booking),
                                                    formatBookingWhen(booking),
                                                ]
                                                    .filter(Boolean)
                                                    .join(" · ")}
                                            </Typography>
                                        </Box>
                                    </MenuItem>
                                ))}
                            </TextField>
                        )}
                        <TextField
                            label="Link (facoltativo)"
                            type="url"
                            {...register("url", {
                                validate: (value) =>
                                    !value.trim() ||
                                    /^https?:\/\//i.test(value.trim()) ||
                                    "Il link deve iniziare con http:// o https://",
                            })}
                            error={!!errors.url}
                            helperText={errors.url?.message}
                        />
                        <TextField
                            label="Note (facoltative)"
                            multiline
                            minRows={2}
                            {...register("notes")}
                        />
                        <FormControlLabel
                            label="Ancora da decidere"
                            control={
                                <Checkbox
                                    defaultChecked={item?.is_suggestion}
                                    {...register("is_suggestion")}
                                />
                            }
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={onClose} disabled={saving}>
                        Annulla
                    </Button>
                    <Button type="submit" variant="contained" disabled={saving}>
                        {item ? "Salva" : "Aggiungi"}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
};
