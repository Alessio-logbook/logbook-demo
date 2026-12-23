import ScreenRotationOutlined from "@mui/icons-material/ScreenRotationOutlined";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import Typography from "@mui/material/Typography";
import { canRotate, enterLandscape } from "./landscape";
import { DESK } from "./model";
import { CREAM } from "./tray";

/** Copre il diario finché il telefono è in verticale; le modifiche restano al loro posto. */
export const RotatePrompt = ({ onClose }: { onClose: () => void }) => (
    <Dialog
        open
        fullScreen
        onClose={onClose}
        aria-labelledby="rotate-title"
        sx={{ zIndex: ({ zIndex }) => zIndex.modal + 20 }}
        slotProps={{
            paper: {
                sx: {
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 2,
                    p: 3,
                    textAlign: "center",
                    bgcolor: DESK,
                    color: CREAM,
                    backgroundImage: "none",
                    "& :focus-visible": { outlineColor: CREAM },
                },
            },
        }}
    >
        <ScreenRotationOutlined sx={{ fontSize: 72 }} />
        <Typography id="rotate-title" variant="h5" component="h2">
            Gira il telefono
        </Typography>
        <Typography sx={{ maxWidth: 300 }}>
            Il diario si apre in orizzontale, con le due pagine affiancate.
            {!canRotate() &&
                " Se lo schermo non ruota, disattiva il blocco della rotazione."}
        </Typography>
        {canRotate() && (
            <Button
                variant="contained"
                onClick={enterLandscape}
                sx={{
                    bgcolor: CREAM,
                    color: "#2a1f18",
                    "&:hover": { bgcolor: "#fff" },
                }}
            >
                Ruota lo schermo
            </Button>
        )}
        <Button color="inherit" onClick={onClose}>
            Torna al viaggio
        </Button>
    </Dialog>
);
