import AttachFile from "@mui/icons-material/AttachFile";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormHelperText from "@mui/material/FormHelperText";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useCreate } from "@refinedev/core";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { acceptedTypes, fileProblem, uploadFile } from "../../lib/storage";
import type { BookingType, Trip } from "./types";

type FormValues = { title: string; date: string; notes: string };

type Props = {
    trip: Trip;
    type: BookingType;
    title: string;
    onClose: () => void;
};

export const BookingFormDialog = ({ trip, type, title, onClose }: Props) => {
    const { mutateAsync: create } = useCreate();
    const [file, setFile] = useState<File | null>(null);
    const [fileError, setFileError] = useState<string>();
    const [failed, setFailed] = useState(false);
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        defaultValues: { title: "", date: "", notes: "" },
    });

    const save = async (form: FormValues) => {
        if (!file) return;
        setFailed(false);
        try {
            await uploadFile("bookings", trip, file, (storage_path) =>
                create({
                    resource: "bookings",
                    values: {
                        trip_id: trip.id,
                        type,
                        title: form.title.trim(),
                        date: form.date || null,
                        notes: form.notes.trim() || null,
                        storage_path,
                    },
                    errorNotification: false,
                }),
            );
            onClose();
        } catch (error) {
            console.error(error);
            setFailed(true);
        }
    };

    const requireFile = () => {
        if (!file && !fileError) setFileError("Scegli un file");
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
                            label="Data (facoltativa)"
                            type="date"
                            slotProps={{ inputLabel: { shrink: true } }}
                            {...register("date")}
                        />
                        <TextField
                            label="Note (facoltative)"
                            multiline
                            minRows={2}
                            {...register("notes")}
                        />
                        {failed && (
                            <Alert severity="error">
                                Caricamento non riuscito. Controlla la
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
                        {isSubmitting ? "Caricamento…" : "Carica"}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
};
