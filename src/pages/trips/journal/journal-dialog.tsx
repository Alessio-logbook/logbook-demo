import Close from "@mui/icons-material/Close";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import { ListStatus } from "../../../components/list-status";
import type { Trip } from "../types";
import { JournalEditor } from "./journal-editor";
import { DESK } from "./model";
import { useJournalPages } from "./use-journal";

type Props = { trip: Trip; onClose: () => void };

/** Diario a schermo intero: caricamento e poi editor. */
const JournalDialog = ({ trip, onClose }: Props) => {
    const query = useJournalPages(trip.id);

    if (query.data) {
        return (
            <JournalEditor
                trip={trip}
                initialPages={query.data}
                onClose={onClose}
            />
        );
    }

    return (
        <Dialog
            open
            fullScreen
            onClose={onClose}
            aria-label="Diario di bordo"
            slotProps={{
                paper: {
                    sx: {
                        bgcolor: DESK,
                        color: "#fff",
                        backgroundImage: "none",
                        "& .MuiCircularProgress-root": { color: "inherit" },
                    },
                },
            }}
        >
            <Box sx={{ p: 2 }}>
                <Button color="inherit" startIcon={<Close />} onClick={onClose}>
                    Chiudi
                </Button>
                <ListStatus
                    query={query}
                    count={1}
                    empty=""
                    error="Non è stato possibile aprire il diario."
                />
            </Box>
        </Dialog>
    );
};

export default JournalDialog;
