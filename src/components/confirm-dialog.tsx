import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import type { ReactNode } from "react";

type Props = {
    title: string;
    children: ReactNode;
    busy: boolean;
    onConfirm: () => void;
    onClose: () => void;
};

/** Conferma di eliminazione. */
export const ConfirmDialog = ({
    title,
    children,
    busy,
    onConfirm,
    onClose,
}: Props) => (
    <Dialog open onClose={busy ? undefined : onClose}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
            <DialogContentText sx={{ overflowWrap: "anywhere" }}>
                {children}
            </DialogContentText>
        </DialogContent>
        <DialogActions>
            <Button onClick={onClose} disabled={busy}>
                Annulla
            </Button>
            <Button color="error" onClick={onConfirm} disabled={busy}>
                Elimina
            </Button>
        </DialogActions>
    </Dialog>
);
