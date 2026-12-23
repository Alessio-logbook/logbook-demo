import AddPhotoAlternate from "@mui/icons-material/AddPhotoAlternate";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Typography from "@mui/material/Typography";
import { useCreate } from "@refinedev/core";
import { useState } from "react";
import { imageSize, uploadPhoto } from "../../../lib/photo-file";
import { acceptedTypes, fileProblem, useSignedUrls } from "../../../lib/storage";
import { type Photo, smallPath, type Trip } from "../types";

type Props = {
    trip: Trip;
    photos: Photo[];
    urls: Map<string, string | undefined> | undefined;
    onPick: (
        photoId: string,
        size: { width: number; height: number },
    ) => void;
    onClose: () => void;
};

export const PhotoPicker = ({ trip, photos, urls, onPick, onClose }: Props) => {
    const { mutateAsync: create } = useCreate<Photo>();
    const { data: thumbs } = useSignedUrls("photos", photos.map(smallPath));
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState<string>();

    const attempt = async (action: () => Promise<void>, failure: string) => {
        setBusy(true);
        setProblem(undefined);
        try {
            await action();
        } catch (error) {
            console.error(error);
            setProblem(failure);
        }
        setBusy(false);
    };

    const pick = (photoId: string, url: string) =>
        attempt(
            async () => onPick(photoId, await imageSize(url)),
            "Non è stato possibile aprire la foto. Riprova.",
        );

    const upload = (file: File) => {
        const reason = fileProblem("photos", file);
        if (reason) {
            setProblem(reason);
            return;
        }
        void attempt(async () => {
            const localUrl = URL.createObjectURL(file);
            try {
                // Prima del caricamento: scarta i file che non sono vere immagini.
                const size = await imageSize(localUrl);
                let id = "";
                await uploadPhoto(trip, file, async (values) => {
                    const { data } = await create({
                        resource: "photos",
                        values,
                        successNotification: false,
                        errorNotification: false,
                    });
                    id = String(data.id);
                });
                onPick(id, size);
            } finally {
                URL.revokeObjectURL(localUrl);
            }
        }, "Caricamento non riuscito. Controlla il file e la connessione.");
    };

    return (
        <Dialog
            open
            onClose={busy ? undefined : onClose}
            fullWidth
            maxWidth="sm"
        >
            <DialogTitle>Aggiungi una foto</DialogTitle>
            <DialogContent>
                <Button
                    component="label"
                    variant="outlined"
                    startIcon={<AddPhotoAlternate />}
                    disabled={busy}
                >
                    {busy ? "Attendi…" : "Carica dal dispositivo"}
                    <input
                        type="file"
                        hidden
                        accept={acceptedTypes("photos")}
                        onChange={(event) => {
                            const file = event.target.files?.[0];
                            event.target.value = "";
                            if (file) upload(file);
                        }}
                    />
                </Button>
                {problem && (
                    <Alert severity="error" sx={{ mt: 2 }}>
                        {problem}
                    </Alert>
                )}
                <Typography variant="subtitle1" component="h3" sx={{ my: 1 }}>
                    Dalla galleria del viaggio
                </Typography>
                {photos.length === 0 && (
                    <Typography color="text.secondary">
                        Nessuna foto in galleria.
                    </Typography>
                )}
                <Box
                    sx={{
                        display: "grid",
                        gap: 1,
                        gridTemplateColumns:
                            "repeat(auto-fill, minmax(90px, 1fr))",
                    }}
                >
                    {photos.map((photo, index) => {
                        const url = urls?.get(photo.id);
                        const thumb = thumbs?.[smallPath(photo)];
                        return (
                            <ButtonBase
                                key={photo.id}
                                aria-label={`Usa foto ${index + 1}`}
                                disabled={busy || !url}
                                onClick={() => url && pick(photo.id, url)}
                                sx={{
                                    aspectRatio: "1",
                                    borderRadius: 1,
                                    overflow: "hidden",
                                    bgcolor: "action.hover",
                                }}
                            >
                                {thumb && (
                                    <Box
                                        component="img"
                                        src={thumb}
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
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} disabled={busy}>
                    Annulla
                </Button>
            </DialogActions>
        </Dialog>
    );
};
