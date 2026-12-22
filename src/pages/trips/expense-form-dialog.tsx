import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { useInvalidate, useNotification } from "@refinedev/core";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
    formatMoney,
    moneyInput,
    parseMoney,
    smallestUnit,
    splitEqually,
} from "../../lib/money";
import { supabaseClient } from "../../providers/supabase-client";
import {
    type Expense,
    type ExpensePerson,
    type ExpenseShare,
    todayIso,
    type Trip,
} from "./types";

type FormValues = {
    title: string;
    amount: string;
    date: string;
    paid_by: string;
};

type Props = {
    trip: Trip;
    people: ExpensePerson[];
    /** Spesa da modificare; se assente ne viene creata una nuova. */
    expense?: Expense;
    onClose: () => void;
};

const equalShares = (
    cents: number,
    people: ExpensePerson[],
    unit: number,
): ExpenseShare[] => {
    const amounts = splitEqually(cents, people.length, unit);
    return people.map((person, index) => ({
        person_id: person.id,
        amount_cents: amounts[index],
    }));
};

export const ExpenseFormDialog = ({
    trip,
    people,
    expense,
    onClose,
}: Props) => {
    const { currency } = trip;
    const unit = smallestUnit(currency);
    const invalidate = useInvalidate();
    const { open: notify } = useNotification();
    const [failed, setFailed] = useState(false);
    const [splitError, setSplitError] = useState<string>();

    const saved = new Map(
        expense?.expense_shares.map((share) => [
            share.person_id,
            share.amount_cents,
        ]),
    );
    const [included, setIncluded] = useState(
        () =>
            new Set(
                expense ? saved.keys() : people.map((person) => person.id),
            ),
    );
    // Il tipo di divisione non è salvato: si ricava confrontando le quote.
    const [mode, setMode] = useState<"equal" | "custom">(() =>
        !expense ||
        equalShares(
            expense.amount_cents,
            people.filter((person) => saved.has(person.id)),
            unit,
        ).every((share) => saved.get(share.person_id) === share.amount_cents)
            ? "equal"
            : "custom",
    );
    const [custom, setCustom] = useState<Record<string, string>>(() =>
        mode === "custom"
            ? Object.fromEntries(
                  [...saved].map(([id, cents]) => [id, moneyInput(cents)]),
              )
            : {},
    );

    const {
        register,
        handleSubmit,
        watch,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        defaultValues: {
            title: expense?.title ?? "",
            amount: expense ? moneyInput(expense.amount_cents) : "",
            date: expense?.date ?? todayIso(),
            paid_by: expense?.paid_by ?? "",
        },
    });

    const amount = parseMoney(watch("amount"), currency);
    const equal = equalShares(
        amount ?? 0,
        people.filter((person) => included.has(person.id)),
        unit,
    );
    const customCents = (id: string) =>
        custom[id]?.trim() ? parseMoney(custom[id], currency) : 0;
    const assigned = people.reduce(
        (sum, person) => sum + (customCents(person.id) ?? 0),
        0,
    );

    const changeMode = (next: "equal" | "custom") => {
        setMode(next);
        setSplitError(undefined);
        // Le parti uguali sono un buon punto di partenza da ritoccare.
        if (next === "custom" && amount && assigned === 0) {
            setCustom(
                Object.fromEntries(
                    equal.map((share) => [
                        share.person_id,
                        moneyInput(share.amount_cents),
                    ]),
                ),
            );
        }
    };

    const save = async (form: FormValues) => {
        const total = parseMoney(form.amount, currency);
        if (!total) return;

        let shares = equal;
        if (mode === "custom") {
            if (people.some((person) => customCents(person.id) === null)) {
                setSplitError("Una o più quote non sono importi validi");
                return;
            }
            if (assigned !== total) {
                setSplitError(
                    "La somma delle quote deve coincidere con l'importo",
                );
                return;
            }
            shares = people.map((person) => ({
                person_id: person.id,
                amount_cents: customCents(person.id) ?? 0,
            }));
        }
        shares = shares.filter((share) => share.amount_cents > 0);
        if (shares.length === 0) {
            setSplitError("Scegli almeno una persona");
            return;
        }

        setSplitError(undefined);
        setFailed(false);
        try {
            const { error } = await supabaseClient.rpc("save_expense", {
                p_expense_id: expense?.id ?? null,
                p_trip_id: trip.id,
                p_title: form.title.trim(),
                p_amount_cents: total,
                p_date: form.date,
                p_paid_by: form.paid_by,
                p_shares: shares,
            });
            if (error) throw error;
        } catch (error) {
            console.error(error);
            setFailed(true);
            return;
        }
        invalidate({ resource: "expenses", invalidates: ["list"] });
        notify?.({ type: "success", message: "Spesa salvata" });
        onClose();
    };

    return (
        <Dialog
            open
            onClose={isSubmitting ? undefined : onClose}
            fullWidth
            maxWidth="sm"
        >
            <form onSubmit={handleSubmit(save)} noValidate>
                <DialogTitle>
                    {expense ? "Modifica spesa" : "Nuova spesa"}
                </DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ pt: 1 }}>
                        <TextField
                            label="Descrizione"
                            autoFocus
                            {...register("title", {
                                validate: (value) =>
                                    value.trim() !== "" ||
                                    "Inserisci una descrizione",
                            })}
                            error={!!errors.title}
                            helperText={errors.title?.message}
                        />
                        <Stack
                            direction={{ xs: "column", sm: "row" }}
                            spacing={2}
                        >
                            <TextField
                                label={`Importo (${currency})`}
                                fullWidth
                                autoComplete="off"
                                slotProps={{
                                    htmlInput: { inputMode: "decimal" },
                                }}
                                {...register("amount", {
                                    validate: (value) =>
                                        !!parseMoney(value, currency) ||
                                        `Inserisci un importo valido, ad esempio ${unit === 1 ? "12,50" : "1200"}`,
                                })}
                                error={!!errors.amount}
                                helperText={errors.amount?.message}
                            />
                            <TextField
                                label="Data"
                                type="date"
                                fullWidth
                                slotProps={{ inputLabel: { shrink: true } }}
                                {...register("date", {
                                    required: "Inserisci la data",
                                })}
                                error={!!errors.date}
                                helperText={errors.date?.message}
                            />
                        </Stack>
                        <TextField
                            label="Pagato da"
                            select
                            defaultValue={expense?.paid_by ?? ""}
                            {...register("paid_by", {
                                required: "Scegli chi ha pagato",
                            })}
                            error={!!errors.paid_by}
                            helperText={errors.paid_by?.message}
                        >
                            {people.map((person) => (
                                <MenuItem key={person.id} value={person.id}>
                                    {person.name}
                                </MenuItem>
                            ))}
                        </TextField>

                        <Stack spacing={1}>
                            <Typography component="h3" variant="subtitle1">
                                Dividi tra
                            </Typography>
                            <ToggleButtonGroup
                                exclusive
                                size="small"
                                value={mode}
                                onChange={(_, value) =>
                                    value && changeMode(value)
                                }
                                aria-label="Tipo di divisione"
                            >
                                <ToggleButton value="equal">
                                    Parti uguali
                                </ToggleButton>
                                <ToggleButton value="custom">
                                    Importi personalizzati
                                </ToggleButton>
                            </ToggleButtonGroup>

                            {people.map((person) => {
                                if (mode === "custom") {
                                    return (
                                        <TextField
                                            key={person.id}
                                            label={person.name}
                                            size="small"
                                            autoComplete="off"
                                            sx={{ pt: 0.5 }}
                                            slotProps={{
                                                htmlInput: {
                                                    inputMode: "decimal",
                                                },
                                            }}
                                            value={custom[person.id] ?? ""}
                                            error={
                                                customCents(person.id) === null
                                            }
                                            onChange={(event) =>
                                                setCustom({
                                                    ...custom,
                                                    [person.id]:
                                                        event.target.value,
                                                })
                                            }
                                        />
                                    );
                                }
                                const share = equal.find(
                                    ({ person_id }) => person_id === person.id,
                                );
                                return (
                                    <Stack
                                        key={person.id}
                                        direction="row"
                                        sx={{
                                            justifyContent: "space-between",
                                            alignItems: "center",
                                        }}
                                    >
                                        <FormControlLabel
                                            sx={{
                                                minWidth: 0,
                                                overflowWrap: "anywhere",
                                            }}
                                            label={person.name}
                                            control={
                                                <Checkbox
                                                    checked={!!share}
                                                    onChange={() => {
                                                        const next = new Set(
                                                            included,
                                                        );
                                                        if (
                                                            !next.delete(
                                                                person.id,
                                                            )
                                                        )
                                                            next.add(person.id);
                                                        setIncluded(next);
                                                    }}
                                                />
                                            }
                                        />
                                        {!!amount && share && (
                                            <Typography
                                                color="text.secondary"
                                                sx={{ flexShrink: 0 }}
                                            >
                                                {formatMoney(
                                                    share.amount_cents,
                                                    currency,
                                                )}
                                            </Typography>
                                        )}
                                    </Stack>
                                );
                            })}

                            {mode === "custom" && !!amount && (
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    role="status"
                                >
                                    {assigned === amount
                                        ? "Importo interamente assegnato."
                                        : assigned < amount
                                          ? `Restano da assegnare ${formatMoney(amount - assigned, currency)}.`
                                          : `Le quote superano l'importo di ${formatMoney(assigned - amount, currency)}.`}
                                </Typography>
                            )}
                            {splitError && (
                                <FormHelperText error role="alert">
                                    {splitError}
                                </FormHelperText>
                            )}
                        </Stack>

                        {failed && (
                            <Alert severity="error">
                                Salvataggio non riuscito. Controlla la
                                connessione e riprova.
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
                        {expense ? "Salva" : "Aggiungi"}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
};
