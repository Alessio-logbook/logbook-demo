import Close from "@mui/icons-material/Close";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import Typography from "@mui/material/Typography";
import { useNotification } from "@refinedev/core";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ListStatus } from "../../../components/list-status";
import type { Trip } from "../types";
import { JournalEditor } from "./journal-editor";
import { createPages, useJournalPages } from "./use-journal";

type Props = { trip: Trip; onClose: () => void };

/** Diario a schermo intero: caricamento, prima apertura e poi editor. */
const JournalDialog = ({ trip, onClose }: Props) => {
    const query = useJournalPages(trip.id);
    const queryClient = useQueryClient();
    const { open: notify } = useNotification();
    const [creating, setCreating] = useState(false);

    if (query.data?.length) {
        return (
            <JournalEditor
                trip={trip}
                initialPages={query.data}
                onClose={onClose}
            />
        );
    }

    const begin = async () => {
        setCreating(true);
        try {
            const pages = await createPages(trip.id, [1, 2]);
            queryClient.setQueryData(["journal", trip.id], pages);
        } catch (error) {
            console.error(error);
            notify?.({
                type: "error",
                message: "Non è stato possibile creare il diario",
            });
            // Le pagine potrebbero esistere già, create da un altro dispositivo.
            void query.refetch();
        }
        setCreating(false);
    };

    return (
        <Dialog open fullScreen onClose={onClose} aria-label="Diario di bordo">
            <Box sx={{ p: 2 }}>
                <Button startIcon={<Close />} onClick={onClose}>
                    Chiudi
                </Button>
                <ListStatus
                    query={query}
                    count={1}
                    empty=""
                    error="Non è stato possibile aprire il diario."
                />
                {query.isSuccess && (
                    <Box sx={{ textAlign: "center", py: 6 }}>
                        <Typography variant="h5" component="h2" gutterBottom>
                            Il diario è ancora vuoto
                        </Typography>
                        <Typography color="text.secondary" sx={{ mb: 3 }}>
                            Riempilo con scritte, fotografie e disegni.
                        </Typography>
                        <Button
                            variant="contained"
                            disabled={creating}
                            onClick={begin}
                        >
                            Inizia il diario
                        </Button>
                    </Box>
                )}
            </Box>
        </Dialog>
    );
};

export default JournalDialog;
