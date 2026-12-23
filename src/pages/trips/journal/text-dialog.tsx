import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";
import { useState } from "react";

/**
 * Con il telefono in orizzontale la tastiera copre metà schermo: i pulsanti salgono
 * accanto al titolo, sopra al testo.
 */
const KEYBOARD_ROOM = {
    "@media (max-height: 480px)": {
        "& .MuiDialog-container": { alignItems: "flex-start" },
        "& .MuiDialog-paper": {
            my: 1,
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) auto",
            gridTemplateRows: "auto 1fr",
        },
        "& .MuiDialogTitle-root": { py: 1, fontSize: "1.4rem" },
        "& .MuiDialogActions-root": {
            position: "static",
            py: 0.5,
            borderTop: 0,
        },
        "& .MuiDialogContent-root": { order: 1, gridColumn: "1 / -1", pb: 1 },
    },
};

type Props = {
    /** Testo da modificare; vuoto per una nuova scritta. */
    initial: string;
    /** Spunto mostrato finché non si scrive. */
    hint?: string;
    onSave: (text: string) => void;
    onClose: () => void;
};

export const TextDialog = ({ initial, hint, onSave, onClose }: Props) => {
    const [text, setText] = useState(initial);
    return (
        <Dialog open onClose={onClose} fullWidth maxWidth="sm" sx={KEYBOARD_ROOM}>
            <DialogTitle>
                {initial ? "Modifica testo" : "Nuovo testo"}
            </DialogTitle>
            <DialogContent>
                <TextField
                    label="Testo"
                    placeholder={hint}
                    multiline
                    minRows={3}
                    maxRows={10}
                    fullWidth
                    autoFocus
                    sx={{ mt: 1 }}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                />
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>Annulla</Button>
                <Button
                    variant="contained"
                    disabled={!text.trim()}
                    onClick={() => onSave(text.trim())}
                >
                    {initial ? "Salva" : "Aggiungi"}
                </Button>
            </DialogActions>
        </Dialog>
    );
};
