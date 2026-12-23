import AddAPhotoOutlined from "@mui/icons-material/AddAPhotoOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import type { SxProps, Theme } from "@mui/material/styles";
import { useCreate, useInvalidate } from "@refinedev/core";
import { useEffect, useState } from "react";
import { uploadPhoto } from "../../lib/photo-file";
import { acceptedTypes, fileProblem } from "../../lib/storage";
import type { Trip } from "./types";

/** Carica una o più foto nel viaggio; sul telefono propone anche la fotocamera. */
export const AddPhotosButton = ({
    trip,
    sx,
}: {
    trip: Trip;
    sx?: SxProps<Theme>;
}) => {
    const [progress, setProgress] = useState<string | null>(null);
    const [problems, setProblems] = useState<string[]>([]);
    /** Foto valide non caricate, per esempio per la connessione: si possono ritentare. */
    const [failed, setFailed] = useState<File[]>([]);
    const { mutateAsync: create } = useCreate();
    const invalidate = useInvalidate();
    const uploading = progress !== null;

    // Chiudere la pagina interromperebbe il caricamento.
    useEffect(() => {
        if (!uploading) return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [uploading]);

    const upload = async (files: File[]) => {
        const found: string[] = [];
        const lost: File[] = [];
        setProblems([]);
        setFailed([]);
        let done = 0;
        const refresh = () =>
            invalidate({ resource: "photos", invalidates: ["list"] });
        const advance = () =>
            setProgress(`Caricate ${done} di ${files.length}…`);
        advance();

        const queue = [...files];
        const work = async () => {
            for (let file = queue.shift(); file; file = queue.shift()) {
                const problem = fileProblem("photos", file);
                if (problem) {
                    found.push(`${file.name}: ${problem}`);
                } else {
                    try {
                        await uploadPhoto(trip, file, (values) =>
                            create({
                                resource: "photos",
                                values,
                                successNotification: false,
                                errorNotification: false,
                                // Con centinaia di foto l'elenco si rilegge solo ogni tanto.
                                invalidates: [],
                            }),
                        );
                    } catch (error) {
                        console.error(error);
                        lost.push(file);
                    }
                }
                done++;
                advance();
                if (done % 20 === 0) void refresh();
            }
        };
        // Due alla volta: di più esaurirebbe la memoria dei telefoni.
        await Promise.all([work(), work()]);
        await refresh();
        setProblems(found);
        setFailed(lost);
        setProgress(null);
    };

    return (
        <Box sx={sx}>
            {problems.length > 0 && (
                <Alert
                    severity="warning"
                    onClose={() => setProblems([])}
                    sx={{ mb: 1 }}
                >
                    {problems.map((problem, index) => (
                        <div key={index}>{problem}</div>
                    ))}
                </Alert>
            )}
            {failed.length > 0 && (
                <Alert
                    severity="error"
                    action={
                        <Button
                            color="inherit"
                            size="small"
                            onClick={() => void upload(failed)}
                        >
                            Riprova
                        </Button>
                    }
                    sx={{ mb: 1 }}
                >
                    {failed.length === 1
                        ? "1 foto non caricata."
                        : `${failed.length} foto non caricate.`}
                </Alert>
            )}
            <Button
                component="label"
                variant="contained"
                size="large"
                fullWidth
                startIcon={<AddAPhotoOutlined />}
                disabled={uploading}
                sx={{
                    // Resta leggibile anche sopra i contenuti che scorrono.
                    "&.Mui-disabled": { bgcolor: "#d5ccb6", color: "#26241f" },
                    "&:focus-within": {
                        outline: "3px solid",
                        outlineColor: "primary.main",
                        outlineOffset: 2,
                    },
                }}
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
        </Box>
    );
};
