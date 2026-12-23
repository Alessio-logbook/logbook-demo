import CheckCircle from "@mui/icons-material/CheckCircle";
import EditOutlined from "@mui/icons-material/EditOutlined";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { useCreate, useDelete, useUpdate } from "@refinedev/core";
import { useEffect, useRef, useState } from "react";
import { Tape } from "../../components/paper";
import { HEADING_FONT, paperSurface } from "../../theme";
import { type Photo, type PhotoSection, smallPath } from "./types";

/** Cartoncino scuro dell'album e matita bianca con cui ci si scrive. */
const BOARD = "#37332c";
const PENCIL = "#f3ecdb";

const dayFormatter = new Intl.DateTimeFormat("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
});

const titleFont = {
    fontFamily: HEADING_FONT,
    fontWeight: 750,
    fontSize: { xs: "2rem", sm: "2.6rem" },
    lineHeight: 1.05,
    color: PENCIL,
    textAlign: "center",
} as const;

/** Titolo del giorno: si tocca e si scrive direttamente sulla pagina. */
const PageTitle = ({
    tripId,
    day,
    section,
}: {
    tripId: string;
    day: string;
    section?: PhotoSection;
}) => {
    const { mutate: create } = useCreate();
    const { mutate: update } = useUpdate();
    const { mutate: remove } = useDelete();
    const [editing, setEditing] = useState(false);
    /** Titolo appena scritto, mostrato finché non arriva quello salvato. */
    const [written, setWritten] = useState<string>();
    const cancelled = useRef(false);
    const saved = section?.title ?? "";
    useEffect(() => setWritten(undefined), [saved]);
    const title = written ?? saved;

    const save = (value: string) => {
        setEditing(false);
        const next = value.trim();
        if (cancelled.current || next === title) return;
        setWritten(next);
        const target = {
            resource: "photo_sections",
            successNotification: false as const,
        };
        const options = { onError: () => setWritten(undefined) };
        if (!section) {
            create(
                { ...target, values: { trip_id: tripId, day, title: next } },
                options,
            );
        } else if (next) {
            update(
                { ...target, id: section.id, values: { title: next } },
                options,
            );
        } else {
            remove({ ...target, id: section.id }, options);
        }
    };

    if (editing) {
        return (
            <Box
                component="input"
                autoFocus
                defaultValue={title}
                maxLength={80}
                aria-label={`Titolo di ${dayFormatter.format(new Date(`${day}T00:00:00`))}`}
                placeholder="Titolo della giornata"
                onBlur={(event) => save(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === "Escape") cancelled.current = true;
                    if (event.key === "Escape" || event.key === "Enter") {
                        event.currentTarget.blur();
                    }
                }}
                sx={{
                    ...titleFont,
                    width: "100%",
                    p: 0,
                    bgcolor: "transparent",
                    border: 0,
                    borderBottom: `2px dashed ${PENCIL}`,
                    outline: "none",
                    "&::placeholder": { color: PENCIL, opacity: 0.55 },
                }}
            />
        );
    }
    return (
        <ButtonBase
            aria-label={
                title ? `Modifica il titolo «${title}»` : "Aggiungi un titolo"
            }
            onClick={() => {
                cancelled.current = false;
                setEditing(true);
            }}
            sx={{
                ...titleFont,
                minHeight: 44,
                px: 1,
                gap: 1,
                overflowWrap: "anywhere",
                ...(!title && {
                    fontSize: { xs: "1.4rem", sm: "1.4rem" },
                    fontWeight: 600,
                    opacity: 0.8,
                }),
                "&:focus-visible": { outlineColor: PENCIL },
            }}
        >
            {title || "Aggiungi un titolo"}
            <EditOutlined sx={{ fontSize: "1.2rem", opacity: 0.7 }} />
        </ButtonBase>
    );
};

const CORNER = 14;
/** Angolini di carta che tengono la foto. */
const corners = (
    [
        ["135deg", "0 0"],
        ["225deg", "100% 0"],
        ["45deg", "0 100%"],
        ["315deg", "100% 100%"],
    ] as const
)
    .map(
        ([angle, position]) =>
            `linear-gradient(${angle}, #d9cba8 ${CORNER * 0.7}px, transparent ${CORNER * 0.7 + 0.5}px) ${position} / ${CORNER}px ${CORNER}px no-repeat`,
    )
    .join(", ");

/** Foto stampata, con le sue proporzioni, leggermente storta come se incollata a mano. */
const Print = ({
    photo,
    url,
    label,
    selected,
    onClick,
}: {
    photo: Photo;
    url?: string;
    label: string;
    /** Assente fuori dalla selezione. */
    selected?: boolean;
    onClick: () => void;
}) => {
    // Le foto caricate prima dell'album non hanno le dimensioni: si leggono dal file.
    const [measured, setMeasured] = useState<number>();
    const ratio =
        photo.width && photo.height
            ? photo.width / photo.height
            : (measured ?? 1);
    // Sempre uguale per la stessa foto.
    const seed = parseInt(photo.id.slice(0, 6), 16) || 0;
    const tilt = ((seed % 9) - 4) * 0.4;
    // Stessa superficie per tutte: né le verticali né le panoramiche prevalgono.
    const side = Math.sqrt(ratio);
    const width = `calc(var(--print) * ${side.toFixed(4)})`;

    return (
        <ButtonBase
            aria-label={label}
            aria-pressed={selected}
            onClick={onClick}
            sx={{
                // Cresce un poco per riempire la riga, ma non la occupa mai da sola.
                flex: `${side} 1 ${width}`,
                maxWidth: `min(62%, ${width} * 1.15)`,
                minWidth: 0,
                position: "relative",
                display: "block",
                p: { xs: "4px", sm: "6px" },
                bgcolor: "#fdfbf5",
                boxShadow: "0 2px 4px rgba(0,0,0,.45), 0 10px 18px -8px rgba(0,0,0,.6)",
                transform: `rotate(${tilt}deg)`,
                transition: "transform .2s",
                "&:hover": { transform: "rotate(0) scale(1.02)", zIndex: 1 },
                "&:focus-visible": { outlineColor: PENCIL, zIndex: 1 },
                ...(selected && {
                    outline: "4px solid",
                    outlineColor: PENCIL,
                    outlineOffset: 3,
                }),
            }}
        >
            <Box
                sx={{
                    aspectRatio: String(ratio),
                    bgcolor: "#d9d2c2",
                    overflow: "hidden",
                }}
            >
                {url && (
                    <Box
                        component="img"
                        src={url}
                        alt=""
                        loading="lazy"
                        onLoad={(event) => {
                            const { naturalWidth, naturalHeight } =
                                event.currentTarget;
                            if (!photo.width && naturalHeight) {
                                setMeasured(naturalWidth / naturalHeight);
                            }
                        }}
                        sx={{
                            display: "block",
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                        }}
                    />
                )}
            </Box>
            {seed % 3 === 0 ? (
                <Tape sx={{ width: 48, height: 16, top: -8 }} />
            ) : (
                <Box
                    aria-hidden
                    sx={{
                        position: "absolute",
                        inset: -3,
                        background: corners,
                        filter: "drop-shadow(0 1px 1px rgba(0,0,0,.4))",
                    }}
                />
            )}
            {selected && (
                <CheckCircle
                    color="primary"
                    sx={{
                        position: "absolute",
                        top: 8,
                        right: 8,
                        fontSize: 28,
                        bgcolor: "#fdfbf5",
                        borderRadius: "50%",
                        zIndex: 2,
                    }}
                />
            )}
        </ButtonBase>
    );
};

/** Pagina dell'album con le foto di un giorno, o quelle ancora senza data. */
export const AlbumPage = ({
    tripId,
    day,
    section,
    photos,
    urls,
    selected,
    onPhoto,
}: {
    tripId: string;
    day: string | null;
    section?: PhotoSection;
    photos: Photo[];
    urls?: Record<string, string | undefined>;
    /** Foto selezionate; assente se non si sta selezionando. */
    selected?: Set<string>;
    onPhoto: (photo: Photo) => void;
}) => {
    const name = day
        ? dayFormatter.format(new Date(`${day}T00:00:00`))
        : "Senza data";
    return (
        <Box
            component="section"
            id={`album-${day ?? "none"}`}
            aria-label={name}
            sx={{
                "--print": { xs: "92px", sm: "140px", lg: "170px" },
                scrollMarginTop: 88,
                backgroundColor: BOARD,
                backgroundImage: paperSurface.backgroundImage,
                color: PENCIL,
                borderRadius: 1,
                px: { xs: 1.5, sm: 3 },
                pt: { xs: 2, sm: 2.5 },
                pb: { xs: 2.5, sm: 3.5 },
                boxShadow:
                    "0 1px 3px rgba(50,40,20,.5), 0 14px 24px -14px rgba(50,40,20,.7)",
            }}
        >
            <Box
                component="header"
                sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    mb: { xs: 2.5, sm: 3.5 },
                }}
            >
                <Box
                    component="h2"
                    sx={
                        day
                            ? {
                                  m: 0,
                                  fontFamily: HEADING_FONT,
                                  fontSize: "1.3rem",
                                  fontWeight: 600,
                                  lineHeight: 1.2,
                              }
                            : { ...titleFont, m: 0 }
                    }
                >
                    {name}
                </Box>
                {day ? (
                    <PageTitle tripId={tripId} day={day} section={section} />
                ) : (
                    <Box sx={{ mt: 0.5, textAlign: "center" }}>
                        Usa «Seleziona» per metterle nel giorno giusto.
                    </Box>
                )}
            </Box>
            <Box
                sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "center",
                    alignItems: "center",
                    columnGap: { xs: 1.5, sm: 2.25 },
                    rowGap: { xs: 2, sm: 2.5 },
                }}
            >
                {photos.map((photo, index) => (
                    <Print
                        key={photo.id}
                        photo={photo}
                        url={urls?.[smallPath(photo)]}
                        label={`${selected ? "Seleziona" : "Apri"} foto ${index + 1} di ${photos.length}, ${name}`}
                        selected={selected?.has(photo.id)}
                        onClick={() => onPhoto(photo)}
                    />
                ))}
            </Box>
        </Box>
    );
};
