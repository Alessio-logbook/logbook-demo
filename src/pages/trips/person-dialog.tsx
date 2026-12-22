import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";
import { useCreate, useDelete, useUpdate } from "@refinedev/core";
import { useForm } from "react-hook-form";
import type { ExpensePerson, Trip } from "./types";

type Props = {
    trip: Trip;
    people: ExpensePerson[];
    /** Persona da modificare; se assente ne viene aggiunta una nuova. */
    person?: ExpensePerson;
    /** La persona compare in almeno una spesa, quindi non si può eliminare. */
    used: boolean;
    onClose: () => void;
};

export const PersonDialog = ({
    trip,
    people,
    person,
    used,
    onClose,
}: Props) => {
    const { mutate: create, mutation: creation } = useCreate();
    const { mutate: update, mutation: updating } = useUpdate();
    const { mutate: remove, mutation: removal } = useDelete();
    const busy =
        creation.isPending || updating.isPending || removal.isPending;
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({ defaultValues: { name: person?.name ?? "" } });

    const save = (form: { name: string }) => {
        const name = form.name.trim();
        const options = { onSuccess: onClose };
        if (person) {
            update(
                {
                    resource: "expense_people",
                    id: person.id,
                    values: { name },
                },
                options,
            );
        } else {
            create(
                {
                    resource: "expense_people",
                    values: { trip_id: trip.id, name },
                },
                options,
            );
        }
    };

    const validate = (value: string) => {
        const name = value.trim().toLowerCase();
        if (!name) return "Inserisci un nome";
        return (
            !people.some(
                (other) =>
                    other.id !== person?.id &&
                    other.name.toLowerCase() === name,
            ) || "C'è già una persona con questo nome"
        );
    };

    return (
        <Dialog
            open
            onClose={busy ? undefined : onClose}
            fullWidth
            maxWidth="xs"
        >
            <form onSubmit={handleSubmit(save)} noValidate>
                <DialogTitle>
                    {person ? "Modifica persona" : "Nuova persona"}
                </DialogTitle>
                <DialogContent>
                    <TextField
                        label="Nome"
                        autoFocus
                        fullWidth
                        sx={{ mt: 1 }}
                        {...register("name", { validate })}
                        error={!!errors.name}
                        helperText={errors.name?.message}
                    />
                    {person && used && (
                        <DialogContentText variant="body2" sx={{ mt: 2 }}>
                            Questa persona compare in una o più spese: per
                            eliminarla, toglila prima da quelle spese.
                        </DialogContentText>
                    )}
                </DialogContent>
                <DialogActions>
                    {person && (
                        <Button
                            color="error"
                            disabled={busy || used}
                            sx={{ mr: "auto" }}
                            onClick={() =>
                                remove(
                                    {
                                        resource: "expense_people",
                                        id: person.id,
                                    },
                                    { onSuccess: onClose },
                                )
                            }
                        >
                            Elimina
                        </Button>
                    )}
                    <Button onClick={onClose} disabled={busy}>
                        Annulla
                    </Button>
                    <Button type="submit" variant="contained" disabled={busy}>
                        {person ? "Salva" : "Aggiungi"}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
};
