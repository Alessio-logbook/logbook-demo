import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { useSignedUrls } from "../../lib/storage";
import { formatDay, type Photo } from "./types";

/** Scelta del giorno di una o più foto. */
export const DaySelect = ({
    label,
    days,
    value,
    disabled,
    onChange,
}: {
    label: string;
    days: string[];
    /** Undefined finché non si sceglie, null per «Senza data». */
    value?: string | null;
    disabled?: boolean;
    onChange: (day: string | null) => void;
}) => (
    <TextField
        select
        size="small"
        label={label}
        value={value === null ? "none" : (value ?? "")}
        disabled={disabled}
        onChange={(event) =>
            onChange(event.target.value === "none" ? null : event.target.value)
        }
        sx={{ minWidth: 150 }}
    >
        {days.map((day) => (
            <MenuItem key={day} value={day}>
                {formatDay(day)}
            </MenuItem>
        ))}
        <MenuItem value="none">Senza data</MenuItem>
    </TextField>
);

/** Foto ingrandita, da sfogliare con le frecce. */
export const PhotoViewer = ({
    photo,
    thumb,
    days,
    busy,
    onPrevious,
    onNext,
    onDay,
    onDelete,
    onClose,
}: {
    photo: Photo;
    /** Miniatura, mostrata finché non arriva l'originale. */
    thumb?: string;
    days: string[];
    busy: boolean;
    /** Assenti alla prima e all'ultima foto. */
    onPrevious?: () => void;
    onNext?: () => void;
    onDay: (day: string | null) => void;
    onDelete: () => void;
    onClose: () => void;
}) => {
    // L'originale si scarica solo ora che serve.
    const { data: urls } = useSignedUrls("photos", [photo.storage_path]);
    const url = urls?.[photo.storage_path];
    const ratio =
        photo.width && photo.height ? photo.width / photo.height : undefined;
    return (
        <Dialog
            open
            maxWidth="lg"
            onClose={onClose}
            aria-label="Foto"
            onKeyDown={(event) => {
                // Nel menu dei giorni le frecce servono a scegliere.
                if ((event.target as HTMLElement).closest("[role=listbox], [role=combobox]")) {
                    return;
                }
                if (event.key === "ArrowLeft") onPrevious?.();
                if (event.key === "ArrowRight") onNext?.();
            }}
        >
            <Box
                // Una foto nuova parte dalla sua miniatura, non da quella precedente.
                key={photo.id}
                component="img"
                src={url ?? thumb}
                alt="Foto del viaggio"
                sx={{
                    display: "block",
                    // Le proporzioni note evitano salti quando arriva l'originale.
                    ...(ratio && {
                        aspectRatio: String(ratio),
                        width: `min(calc(100vw - 64px), calc((100dvh - 180px) * ${ratio}), ${photo.width}px)`,
                        backgroundImage: thumb && `url("${thumb}")`,
                        backgroundSize: "100% 100%",
                    }),
                    maxWidth: "100%",
                    minHeight: 0,
                    maxHeight: "calc(100dvh - 180px)",
                    objectFit: "contain",
                }}
            />
            <Box
                sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 1,
                    p: 1.5,
                }}
            >
                <IconButton
                    aria-label="Foto precedente"
                    disabled={!onPrevious}
                    onClick={onPrevious}
                >
                    <ChevronLeft />
                </IconButton>
                <IconButton
                    aria-label="Foto successiva"
                    disabled={!onNext}
                    onClick={onNext}
                >
                    <ChevronRight />
                </IconButton>
                <DaySelect
                    label="Giorno"
                    days={days}
                    value={photo.day}
                    disabled={busy}
                    onChange={onDay}
                />
                <Box sx={{ display: "flex", ml: "auto" }}>
                    <Button color="error" onClick={onDelete}>
                        Elimina
                    </Button>
                    <Button onClick={onClose}>Chiudi</Button>
                </Box>
            </Box>
        </Dialog>
    );
};
