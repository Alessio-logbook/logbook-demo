import AttachFile from "@mui/icons-material/AttachFile";
import CheckBox from "@mui/icons-material/CheckBox";
import CheckBoxOutlineBlank from "@mui/icons-material/CheckBoxOutlineBlank";
import Flight from "@mui/icons-material/Flight";
import IndeterminateCheckBox from "@mui/icons-material/IndeterminateCheckBox";
import Train from "@mui/icons-material/Train";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormHelperText from "@mui/material/FormHelperText";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { useCreate, useUpdate } from "@refinedev/core";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { moneyInput, parseMoney } from "../../lib/money";
import { acceptedTypes, fileProblem, uploadFile } from "../../lib/storage";
import type { Booking, BookingType, Transport, Trip } from "./types";
import { isForEveryone, useTripPeople } from "./use-trip-people";

/** Voce del menu che seleziona o deseleziona tutti. */
const ALL = "all";

type FormValues = {
    title: string;
    date: string;
    time: string;
    checkin_until: string;
    end_date: string;
    end_time: string;
    confirmation_code: string;
    address: string;
    phone: string;
    price: string;
    price_currency: string;
    notes: string;
};

type Props = {
    trip: Trip;
    type: BookingType;
    title: string;
    /** Documento da modificare; il file si può solo aggiungere, se manca. */
    booking?: Booking;
    onClose: () => void;
    onSaved: (userIds: string[]) => void;
};

export const BookingFormDialog = ({
    trip,
    type,
    title,
    booking,
    onClose,
    onSaved,
}: Props) => {
    const { me, people } = useTripPeople(trip.id);
    /** Persone scelte; finché non si cambia è solo chi sta caricando. */
    const [chosenUsers, setChosenUsers] = useState<string[]>();
    const userIds =
        chosenUsers ?? booking?.user_ids ?? (me ? [me.id] : []);
    // Un documento rimasto senza persone si può modificare lasciandolo così.
    const missingUsers =
        userIds.length === 0 && !(booking && booking.user_ids.length === 0);
    // Se l'elenco non è disponibile si può comunque caricare a proprio nome.
    const choices =
        people.length > 0
            ? people
            : me
              ? [{ user_id: me.id, email: me.name }]
              : [];
    const personName = ({ user_id, email }: (typeof choices)[number]) =>
        user_id === me?.id ? `${email} (tu)` : email;
    const everyone = isForEveryone(userIds, choices);
    const { mutateAsync: create } = useCreate();
    const { mutateAsync: update } = useUpdate();
    const [transport, setTransport] = useState<Transport | null>(
        booking ? booking.transport : type === "ticket" ? "flight" : null,
    );
    const [file, setFile] = useState<File | null>(null);
    const [fileError, setFileError] = useState<string>();
    const [failed, setFailed] = useState(false);
    const {
        register,
        handleSubmit,
        getValues,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        defaultValues: {
            title: booking?.title ?? "",
            date: booking?.date ?? "",
            time: booking?.time?.slice(0, 5) ?? "",
            checkin_until: booking?.checkin_until?.slice(0, 5) ?? "",
            end_date: booking?.end_date ?? "",
            end_time: booking?.end_time?.slice(0, 5) ?? "",
            confirmation_code: booking?.confirmation_code ?? "",
            address: booking?.address ?? "",
            phone: booking?.phone ?? "",
            price:
                booking?.price_cents != null
                    ? moneyInput(booking.price_cents)
                    : "",
            price_currency: booking?.price_currency ?? trip.currency,
            notes: booking?.notes ?? "",
        },
    });

    const save = async (form: FormValues) => {
        if (missingUsers || (!booking && !file)) return;
        setFailed(false);
        const currency = form.price_currency.trim().toUpperCase();
        const price = form.price.trim()
            ? parseMoney(form.price, currency)
            : null;
        const values = {
            user_ids: userIds,
            transport,
            title: form.title.trim(),
            date: form.date || null,
            time: form.time || null,
            checkin_until: form.checkin_until || null,
            end_date: form.end_date || null,
            end_time: form.end_time || null,
            confirmation_code: form.confirmation_code.trim() || null,
            address: form.address.trim() || null,
            phone: form.phone.trim() || null,
            price_cents: price,
            price_currency: price === null ? null : currency,
            notes: form.notes.trim() || null,
        };
        try {
            if (booking) {
                const saveRow = (storage_path?: string) =>
                    update({
                        resource: "bookings",
                        id: booking.id,
                        values: storage_path
                            ? { ...values, storage_path }
                            : values,
                        errorNotification: false,
                    });
                if (file) await uploadFile("bookings", trip, file, saveRow);
                else await saveRow();
            } else if (file) {
                await uploadFile("bookings", trip, file, (storage_path) =>
                    create({
                        resource: "bookings",
                        values: {
                            ...values,
                            trip_id: trip.id,
                            type,
                            storage_path,
                        },
                        errorNotification: false,
                    }),
                );
            }
            onSaved(userIds);
        } catch (error) {
            console.error(error);
            setFailed(true);
        }
    };

    const requireFile = () => {
        if (!booking && !file && !fileError) setFileError("Scegli un file");
    };

    return (
        <Dialog
            open
            onClose={isSubmitting ? undefined : onClose}
            fullWidth
            maxWidth="sm"
        >
            <form
                noValidate
                onSubmit={(event) => {
                    requireFile();
                    return handleSubmit(save)(event);
                }}
            >
                <DialogTitle>{title}</DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ pt: 1 }}>
                        {type === "ticket" && (
                            <ToggleButtonGroup
                                exclusive
                                fullWidth
                                aria-label="Tipo di biglietto"
                                value={transport ?? "other"}
                                onChange={(_, value: Transport | "other" | null) => {
                                    // Nullo se si tocca quello già scelto.
                                    if (value) {
                                        setTransport(
                                            value === "other" ? null : value,
                                        );
                                    }
                                }}
                            >
                                <ToggleButton value="flight" sx={{ gap: 0.75 }}>
                                    <Flight fontSize="small" />
                                    Volo
                                </ToggleButton>
                                <ToggleButton value="train" sx={{ gap: 0.75 }}>
                                    <Train fontSize="small" />
                                    Treno
                                </ToggleButton>
                                <ToggleButton value="other">Altro</ToggleButton>
                            </ToggleButtonGroup>
                        )}
                        {!booking?.storage_path && (
                            <div>
                                <Button
                                    component="label"
                                    variant="outlined"
                                    fullWidth
                                    startIcon={<AttachFile />}
                                    disabled={isSubmitting}
                                    sx={{
                                        textTransform: "none",
                                        overflowWrap: "anywhere",
                                    }}
                                >
                                    {file?.name ?? "Scegli un PDF o un'immagine"}
                                    <input
                                        type="file"
                                        hidden
                                        accept={acceptedTypes("bookings")}
                                        onChange={(event) => {
                                            const chosen = event.target.files?.[0];
                                            event.target.value = "";
                                            if (!chosen) return;
                                            const problem = fileProblem(
                                                "bookings",
                                                chosen,
                                            );
                                            setFileError(problem);
                                            setFile(problem ? null : chosen);
                                        }}
                                    />
                                </Button>
                                {fileError && (
                                    <FormHelperText error>
                                        {fileError}
                                    </FormHelperText>
                                )}
                            </div>
                        )}
                        <TextField
                            label="Titolo"
                            {...register("title", {
                                validate: (value) =>
                                    value.trim() !== "" ||
                                    "Inserisci un titolo",
                            })}
                            error={!!errors.title}
                            helperText={errors.title?.message}
                        />
                        <TextField
                            label="Per chi è"
                            select
                            value={everyone ? [ALL, ...userIds] : userIds}
                            error={missingUsers}
                            helperText={
                                missingUsers && "Scegli almeno una persona"
                            }
                            onChange={(event) => {
                                // Con la scelta multipla il valore è un elenco.
                                const value = event.target
                                    .value as unknown as string[];
                                const all = value.includes(ALL);
                                setChosenUsers(
                                    all === everyone
                                        ? value.filter((id) => id !== ALL)
                                        : all
                                          ? choices.map(
                                                ({ user_id }) => user_id,
                                            )
                                          : [],
                                );
                            }}
                            slotProps={{
                                select: {
                                    multiple: true,
                                    renderValue: () =>
                                        everyone
                                            ? "Tutti"
                                            : choices
                                                  .filter(({ user_id }) =>
                                                      userIds.includes(user_id),
                                                  )
                                                  .map(personName)
                                                  .join(", "),
                                },
                            }}
                        >
                            {choices.length > 1 && (
                                <MenuItem value={ALL} divider sx={{ gap: 1 }}>
                                    {everyone ? (
                                        <CheckBox color="primary" />
                                    ) : userIds.length > 0 ? (
                                        <IndeterminateCheckBox color="primary" />
                                    ) : (
                                        <CheckBoxOutlineBlank />
                                    )}
                                    Seleziona tutti
                                </MenuItem>
                            )}
                            {choices.map((person) => (
                                <MenuItem
                                    key={person.user_id}
                                    value={person.user_id}
                                    sx={{
                                        gap: 1,
                                        whiteSpace: "normal",
                                        overflowWrap: "anywhere",
                                    }}
                                >
                                    {userIds.includes(person.user_id) ? (
                                        <CheckBox color="primary" />
                                    ) : (
                                        <CheckBoxOutlineBlank />
                                    )}
                                    {personName(person)}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            label={
                                type === "ticket"
                                    ? "Data (facoltativa)"
                                    : "Data del check-in (facoltativa)"
                            }
                            type="date"
                            slotProps={{ inputLabel: { shrink: true } }}
                            {...register("date")}
                        />
                        <Stack direction="row" spacing={2}>
                            <TextField
                                label={
                                    type === "ticket"
                                        ? "Orario di partenza (facoltativo)"
                                        : "Check-in dalle"
                                }
                                type="time"
                                fullWidth
                                slotProps={{ inputLabel: { shrink: true } }}
                                {...register("time")}
                            />
                            {type === "accommodation" && (
                                <TextField
                                    label="Check-in entro"
                                    type="time"
                                    fullWidth
                                    slotProps={{ inputLabel: { shrink: true } }}
                                    {...register("checkin_until")}
                                />
                            )}
                        </Stack>
                        <Stack direction="row" spacing={2}>
                            <TextField
                                label={
                                    type === "ticket"
                                        ? "Data di arrivo"
                                        : "Data del check-out"
                                }
                                type="date"
                                fullWidth
                                slotProps={{ inputLabel: { shrink: true } }}
                                {...register("end_date", {
                                    validate: (value) =>
                                        type === "ticket" ||
                                        !value ||
                                        !getValues("date") ||
                                        value >= getValues("date") ||
                                        "Precede il check-in",
                                })}
                                error={!!errors.end_date}
                                helperText={errors.end_date?.message}
                            />
                            <TextField
                                label={
                                    type === "ticket"
                                        ? "Orario di arrivo"
                                        : "Check-out entro"
                                }
                                type="time"
                                fullWidth
                                slotProps={{ inputLabel: { shrink: true } }}
                                {...register("end_time")}
                            />
                        </Stack>
                        <TextField
                            label="Codice di conferma (facoltativo)"
                            {...register("confirmation_code")}
                        />
                        {type === "accommodation" && (
                            <>
                                <TextField
                                    label="Indirizzo (facoltativo)"
                                    {...register("address")}
                                />
                                <TextField
                                    label="Telefono (facoltativo)"
                                    type="tel"
                                    {...register("phone")}
                                />
                            </>
                        )}
                        <Stack direction="row" spacing={2}>
                            <TextField
                                label="Prezzo (facoltativo)"
                                fullWidth
                                slotProps={{
                                    htmlInput: { inputMode: "decimal" },
                                }}
                                {...register("price", {
                                    validate: (value, form) => {
                                        const currency = form.price_currency
                                            .trim()
                                            .toUpperCase();
                                        return (
                                            !value.trim() ||
                                            // La valuta ha già il suo messaggio.
                                            !/^[A-Z]{3}$/.test(currency) ||
                                            parseMoney(value, currency) !==
                                                null ||
                                            "Importo non valido"
                                        );
                                    },
                                })}
                                error={!!errors.price}
                                helperText={errors.price?.message}
                            />
                            <TextField
                                label="Valuta"
                                slotProps={{ htmlInput: { maxLength: 3 } }}
                                {...register("price_currency", {
                                    validate: (value, form) =>
                                        !form.price.trim() ||
                                        /^[A-Z]{3}$/i.test(value.trim()) ||
                                        "Es. EUR",
                                })}
                                error={!!errors.price_currency}
                                helperText={errors.price_currency?.message}
                                sx={{ width: 120, flexShrink: 0 }}
                            />
                        </Stack>
                        <TextField
                            label="Note (facoltative)"
                            multiline
                            minRows={2}
                            {...register("notes")}
                        />
                        {failed && (
                            <Alert severity="error">
                                {booking ? "Salvataggio" : "Caricamento"} non
                                riuscito. Controlla la connessione e riprova.
                            </Alert>
                        )}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={onClose} disabled={isSubmitting}>
                        Annulla
                    </Button>
                    <Button
                        type="submit"
                        variant="contained"
                        disabled={isSubmitting}
                    >
                        {booking
                            ? "Salva"
                            : isSubmitting
                              ? "Caricamento…"
                              : "Carica"}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
};
