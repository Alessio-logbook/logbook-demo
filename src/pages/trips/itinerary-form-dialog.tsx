import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useCreate, useUpdate } from "@refinedev/core";
import { useForm } from "react-hook-form";
import type { ItineraryItem, Trip } from "./types";

type FormValues = {
    title: string;
    day: string;
    time: string;
    location: string;
    notes: string;
};

type Props = {
    trip: Trip;
    /** Giorno proposto per una nuova attività. */
    day: string;
    /** Attività da modificare; se assente ne viene creata una nuova. */
    item?: ItineraryItem;
    /** Posizione in fondo al giorno indicato. */
    nextSortOrder: (day: string) => number;
    onSaved: (day: string) => void;
    onClose: () => void;
};

export const ItineraryFormDialog = ({
    trip,
    day,
    item,
    nextSortOrder,
    onSaved,
    onClose,
}: Props) => {
    const { mutate: create, mutation: creation } = useCreate();
    const { mutate: update, mutation: updating } = useUpdate();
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
            notes: item?.notes ?? "",
        },
    });

    const save = (form: FormValues) => {
        const values = {
            title: form.title.trim(),
            day: form.day,
            time: form.time || null,
            location: form.location.trim() || null,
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
                        <TextField
                            label="Note (facoltative)"
                            multiline
                            minRows={2}
                            {...register("notes")}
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
