import AddPhotoAlternate from "@mui/icons-material/AddPhotoAlternate";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import Stack from "@mui/material/Stack";
import { useCreate, useList } from "@refinedev/core";
import { useState } from "react";
import { ConfirmDialog } from "../../components/confirm-dialog";
import { ListStatus } from "../../components/list-status";
import {
    acceptedTypes,
    fileProblem,
    uploadFile,
    useSignedUrls,
} from "../../lib/storage";
import type { Photo, Trip } from "./types";
import { useDeleteWithFile } from "./use-delete-with-file";

export const PhotosSection = ({ trip }: { trip: Trip }) => {
    const [progress, setProgress] = useState<string | null>(null);
    const [problems, setProblems] = useState<string[]>([]);
    const [opened, setOpened] = useState<Photo | null>(null);
    const [confirming, setConfirming] = useState(false);
    const { mutateAsync: create } = useCreate();
    const { remove, isPending } = useDeleteWithFile("photos");
    const { result, query } = useList<Photo>({
        resource: "photos",
        pagination: { mode: "off" },
        filters: [{ field: "trip_id", operator: "eq", value: trip.id }],
        sorters: [{ field: "created_at", order: "asc" }],
        errorNotification: false,
    });
    const photos = result.data;
    const { data: urls, isError: urlsFailed } = useSignedUrls(
        "photos",
        photos.map((photo) => photo.storage_path),
    );

    const upload = async (files: File[]) => {
        const found: string[] = [];
        setProblems([]);
        for (const [index, file] of files.entries()) {
            setProgress(`Caricamento ${index + 1} di ${files.length}…`);
            const problem = fileProblem("photos", file);
            if (problem) {
                found.push(`${file.name}: ${problem}`);
                continue;
            }
            try {
                await uploadFile("photos", trip, file, (storage_path) =>
                    create({
                        resource: "photos",
                        values: { trip_id: trip.id, storage_path },
                        successNotification: false,
                        errorNotification: false,
                    }),
                );
            } catch (error) {
                console.error(error);
                found.push(`${file.name}: caricamento non riuscito`);
            }
        }
        setProblems(found);
        setProgress(null);
    };

    return (
        <Stack spacing={2}>
            <Button
                component="label"
                variant="contained"
                startIcon={<AddPhotoAlternate />}
                disabled={progress !== null}
                sx={{ alignSelf: "flex-start" }}
            >
                {progress ?? "Aggiungi foto"}
                <input
                    type="file"
                    hidden
                    multiple
                    accept={acceptedTypes("photos")}
                    onChange={(event) => {
                        // Copia necessaria: azzerare l'input svuota la FileList.
                        const files = Array.from(event.target.files ?? []);
                        event.target.value = "";
                        if (files.length > 0) void upload(files);
                    }}
                />
            </Button>

            {problems.length > 0 && (
                <Alert severity="warning" onClose={() => setProblems([])}>
                    {problems.map((problem, index) => (
                        <div key={index}>{problem}</div>
                    ))}
                </Alert>
            )}

            <ListStatus
                query={query}
                count={photos.length}
                empty="Nessuna foto caricata."
                error="Non è stato possibile caricare le foto."
            />
            {urlsFailed && (
                <Alert severity="error">
                    Le foto non sono raggiungibili in questo momento.
                </Alert>
            )}

            <Box
                sx={{
                    display: "grid",
                    gap: 1,
                    gridTemplateColumns:
                        "repeat(auto-fill, minmax(min(150px, 45%), 1fr))",
                }}
            >
                {photos.map((photo, index) => {
                    const url = urls?.[photo.storage_path];
                    return (
                        <ButtonBase
                            key={photo.id}
                            aria-label={`Apri foto ${index + 1}`}
                            onClick={() => setOpened(photo)}
                            sx={{
                                aspectRatio: "1",
                                borderRadius: 1,
                                overflow: "hidden",
                                bgcolor: "action.hover",
                            }}
                        >
                            {url && (
                                <Box
                                    component="img"
                                    src={url}
                                    alt=""
                                    loading="lazy"
                                    sx={{
                                        width: "100%",
                                        height: "100%",
                                        objectFit: "cover",
                                    }}
                                />
                            )}
                        </ButtonBase>
                    );
                })}
            </Box>

            {opened && (
                <Dialog
                    open
                    maxWidth="lg"
                    onClose={() => setOpened(null)}
                    aria-label="Foto"
                >
                    <Box
                        component="img"
                        src={urls?.[opened.storage_path]}
                        alt="Foto del viaggio"
                        sx={{
                            display: "block",
                            maxWidth: "100%",
                            minHeight: 0,
                            maxHeight: "calc(100vh - 140px)",
                            objectFit: "contain",
                        }}
                    />
                    <DialogActions>
                        <Button
                            color="error"
                            onClick={() => setConfirming(true)}
                        >
                            Elimina
                        </Button>
                        <Button onClick={() => setOpened(null)}>Chiudi</Button>
                    </DialogActions>
                </Dialog>
            )}
            {opened && confirming && (
                <ConfirmDialog
                    title="Eliminare la foto?"
                    busy={isPending}
                    onClose={() => setConfirming(false)}
                    onConfirm={() =>
                        remove(opened, () => {
                            setConfirming(false);
                            setOpened(null);
                        })
                    }
                >
                    La foto verrà eliminata definitivamente.
                </ConfirmDialog>
            )}
        </Stack>
    );
};
