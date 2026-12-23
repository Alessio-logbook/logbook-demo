import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useCreate, useDelete, useUpdate } from "@refinedev/core";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { TripTask } from "./types";

type FormValues = {
    title: string;
    due_date: string;
    due_time: string;
    url: string;
    notes: string;
};

/** Modulo che si apre dentro l'elenco, per aggiungere o modificare una cosa da fare. */
export const TaskForm = ({
    tripId,
    task,
    onClose,
}: {
    tripId: string;
    /** Voce da modificare; se assente ne viene creata una nuova. */
    task?: TripTask;
    onClose: () => void;
}) => {
    const { mutate: create, mutation: creation } = useCreate();
    const { mutate: update, mutation: updating } = useUpdate();
    const { mutate: remove, mutation: removal } = useDelete();
    const [confirming, setConfirming] = useState(false);
    const busy =
        creation.isPending || updating.isPending || removal.isPending;
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<FormValues>({
        defaultValues: {
            title: task?.title ?? "",
            due_date: task?.due_date ?? "",
            due_time: task?.due_time?.slice(0, 5) ?? "",
            url: task?.url ?? "",
            notes: task?.notes ?? "",
        },
    });

    const save = (form: FormValues) => {
        const values = {
            title: form.title.trim(),
            due_date: form.due_date || null,
            due_time: form.due_time || null,
            url: form.url.trim() || null,
            notes: form.notes.trim() || null,
        };
        const target = {
            resource: "trip_tasks",
            // Il risultato si vede già nell'elenco.
            successNotification: false as const,
        };
        if (task) {
            update({ ...target, id: task.id, values }, { onSuccess: onClose });
        } else {
            create(
                { ...target, values: { ...values, trip_id: tripId } },
                { onSuccess: onClose },
            );
        }
    };

    return (
        <Box
            component="form"
            noValidate
            aria-label={task ? `Modifica «${task.title}»` : "Nuova cosa da fare"}
            onSubmit={handleSubmit(save)}
            onKeyDown={(event) => {
                if (event.key === "Escape" && !busy) onClose();
            }}
            sx={{
                p: 1.5,
                border: 1,
                borderColor: "divider",
                borderRadius: 1,
                bgcolor: "background.paper",
            }}
        >
            <Stack spacing={1.5}>
                <TextField
                    label="Cosa c'è da fare"
                    size="small"
                    autoFocus
                    {...register("title", {
                        validate: (value) =>
                            value.trim() !== "" || "Scrivi cosa c'è da fare",
                    })}
                    error={!!errors.title}
                    helperText={errors.title?.message}
                />
                <Stack direction="row" useFlexGap spacing={1.5} sx={{ flexWrap: "wrap" }}>
                    <TextField
                        label="Entro il"
                        type="date"
                        size="small"
                        slotProps={{ inputLabel: { shrink: true } }}
                        {...register("due_date", {
                            validate: (value, form) =>
                                !!value ||
                                !form.due_time ||
                                "Con l'orario serve la data",
                        })}
                        error={!!errors.due_date}
                        helperText={errors.due_date?.message}
                        sx={{ flex: "1 1 150px" }}
                    />
                    <TextField
                        label="Alle"
                        type="time"
                        size="small"
                        slotProps={{ inputLabel: { shrink: true } }}
                        {...register("due_time")}
                        sx={{ flex: "1 1 110px" }}
                    />
                </Stack>
                <TextField
                    label="Link (facoltativo)"
                    type="url"
                    size="small"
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
                    size="small"
                    multiline
                    maxRows={8}
                    {...register("notes")}
                />
                <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
                    <Button
                        type="submit"
                        variant="contained"
                        size="small"
                        disabled={busy}
                    >
                        {task ? "Salva" : "Aggiungi"}
                    </Button>
                    <Button size="small" onClick={onClose} disabled={busy}>
                        Annulla
                    </Button>
                    {task && (
                        // Il primo tocco chiede conferma, il secondo elimina.
                        <Button
                            size="small"
                            color="error"
                            variant={confirming ? "contained" : "text"}
                            disabled={busy}
                            onClick={() =>
                                confirming
                                    ? remove(
                                          {
                                              resource: "trip_tasks",
                                              id: task.id,
                                              successNotification: false,
                                          },
                                          { onSuccess: onClose },
                                      )
                                    : setConfirming(true)
                            }
                            onBlur={() => setConfirming(false)}
                            sx={{ ml: "auto" }}
                        >
                            {confirming ? "Elimina davvero" : "Elimina"}
                        </Button>
                    )}
                </Stack>
            </Stack>
        </Box>
    );
};
