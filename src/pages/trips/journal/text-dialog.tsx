import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";
import { useState } from "react";

type Props = {
    /** Testo da modificare; vuoto per una nuova scritta. */
    initial: string;
    onSave: (text: string) => void;
    onClose: () => void;
};

export const TextDialog = ({ initial, onSave, onClose }: Props) => {
    const [text, setText] = useState(initial);
    return (
        <Dialog open onClose={onClose} fullWidth maxWidth="sm">
            <DialogTitle>
                {initial ? "Modifica testo" : "Nuovo testo"}
            </DialogTitle>
            <DialogContent>
                <TextField
                    label="Testo"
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
