import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useCreate, useUpdate } from "@refinedev/core";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ColorField, CoverPhotoField } from "./cover-fields";
import type { Trip } from "./types";

type TripFormValues = Pick<
    Trip,
    "name" | "destination" | "start_date" | "end_date" | "currency"
>;

const CURRENCIES = ["EUR", "USD", "GBP", "CHF", "JPY"];

type Props = {
    /** Viaggio da modificare; se assente ne viene creato uno nuovo. */
    trip?: Trip;
    onClose: () => void;
};

/** Va montato solo quando serve, così il form parte sempre dai valori correnti. */
export const TripFormDialog = ({ trip, onClose }: Props) => {
    const { mutate: create, mutation: creation } = useCreate<Trip>();
    const { mutate: update, mutation: updating } = useUpdate<Trip>();
    const saving = creation.isPending || updating.isPending;

    const [color, setColor] = useState(trip?.color ?? "terracotta");
    const [coverId, setCoverId] = useState(trip?.cover_photo_id ?? null);

    const {
        register,
        handleSubmit,
        getValues,
        formState: { errors },
    } = useForm<TripFormValues>({
        defaultValues: {
            name: trip?.name ?? "",
            destination: trip?.destination ?? "",
            start_date: trip?.start_date ?? "",
            end_date: trip?.end_date ?? "",
            currency: trip?.currency ?? "EUR",
        },
    });

    const onSubmit = (form: TripFormValues) => {
        const values = {
            ...form,
            name: form.name.trim(),
            destination: form.destination.trim(),
            color,
            cover_photo_id: coverId,
        };
        if (trip) {
            update(
                { resource: "trips", id: trip.id, values },
                { onSuccess: onClose },
            );
        } else {
            create({ resource: "trips", values }, { onSuccess: onClose });
        }
    };

    const required = (message: string) => ({
        validate: (value: string) => value.trim() !== "" || message,
    });

    return (
        <Dialog
            open
            onClose={saving ? undefined : onClose}
            fullWidth
            maxWidth="sm"
        >
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
                <DialogTitle>
                    {trip ? "Modifica viaggio" : "Nuovo viaggio"}
                </DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ pt: 1 }}>
                        <TextField
                            label="Nome"
                            autoFocus
                            {...register("name", required("Inserisci un nome"))}
                            error={!!errors.name}
                            helperText={errors.name?.message}
                        />
                        <TextField
                            label="Destinazione"
                            {...register(
                                "destination",
                                required("Inserisci la destinazione"),
                            )}
                            error={!!errors.destination}
                            helperText={errors.destination?.message}
                        />
                        <Stack
                            direction={{ xs: "column", sm: "row" }}
                            spacing={2}
                        >
                            <TextField
                                label="Data di inizio"
                                type="date"
                                fullWidth
                                slotProps={{ inputLabel: { shrink: true } }}
                                {...register("start_date", {
                                    required: "Inserisci la data di inizio",
                                })}
                                error={!!errors.start_date}
                                helperText={errors.start_date?.message}
                            />
                            <TextField
                                label="Data di fine"
                                type="date"
                                fullWidth
                                slotProps={{ inputLabel: { shrink: true } }}
                                {...register("end_date", {
                                    required: "Inserisci la data di fine",
                                    validate: (end) =>
                                        end >= getValues("start_date") ||
                                        "La fine non può precedere l'inizio",
                                })}
                                error={!!errors.end_date}
                                helperText={errors.end_date?.message}
                            />
                        </Stack>
                        <TextField
                            label="Valuta delle spese"
                            select
                            defaultValue={trip?.currency ?? "EUR"}
                            {...register("currency")}
                        >
                            {CURRENCIES.map((currency) => (
                                <MenuItem key={currency} value={currency}>
                                    {currency}
                                </MenuItem>
                            ))}
                        </TextField>
                        <ColorField value={color} onChange={setColor} />
                        {trip && (
                            <CoverPhotoField
                                tripId={trip.id}
                                value={coverId}
                                onChange={setCoverId}
                            />
                        )}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={onClose} disabled={saving}>
                        Annulla
                    </Button>
                    <Button type="submit" variant="contained" disabled={saving}>
                        {trip ? "Salva" : "Crea"}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
};
