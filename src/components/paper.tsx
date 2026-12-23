import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";
import type { ReactNode } from "react";
import { CARD, HEADING_FONT, WEAVE } from "../theme";

/** Piega centrale di un foglio con due colonne, su computer: alta quanto il foglio. */
export const openNotebook = {
    position: "relative",
    "&::before": {
        content: '""',
        display: { xs: "none", md: "block" },
        position: "absolute",
        top: 0,
        bottom: 0,
        left: "calc(50% - 32px)",
        width: 64,
        background:
            "linear-gradient(90deg, transparent, rgba(80,60,30,.13) 49%, rgba(80,60,30,.24) 50%, rgba(80,60,30,.1) 51%, transparent)",
        pointerEvents: "none",
    },
} as const;

/** Striscia di nastro adesivo; il contenitore deve avere position: relative. */
export const Tape = ({ sx }: { sx?: SxProps<Theme> }) => (
    <Box
        aria-hidden
        sx={[
            {
                position: "absolute",
                top: -11,
                left: "50%",
                width: 84,
                height: 24,
                transform: "translateX(-50%) rotate(-2deg)",
                bgcolor: "rgba(222, 203, 150, 0.82)",
                backgroundImage:
                    "linear-gradient(90deg, rgba(255,255,255,.35), transparent 20% 80%, rgba(120,95,40,.14))",
                clipPath:
                    "polygon(0 0, 3% 20%, 0 40%, 3% 60%, 0 80%, 3% 100%, 97% 100%, 100% 80%, 97% 60%, 100% 40%, 97% 20%, 100% 0)",
                zIndex: 1,
            },
            ...(Array.isArray(sx) ? sx : [sx]),
        ]}
    />
);

export const Stamp = ({
    children,
    sx,
}: {
    children: ReactNode;
    sx?: SxProps<Theme>;
}) => (
    <Box
        sx={[
            {
                display: "inline-block",
                px: 1,
                py: 0.25,
                border: "2px solid",
                outline: "1px solid",
                outlineOffset: 2,
                borderRadius: 0.5,
                color: "primary.main",
                fontFamily: HEADING_FONT,
                fontWeight: 700,
                fontSize: "1.1rem",
                lineHeight: 1.2,
                textTransform: "uppercase",
                transform: "rotate(-2deg)",
            },
            ...(Array.isArray(sx) ? sx : [sx]),
        ]}
    >
        {children}
    </Box>
);

type CoverProps = {
    color: { main: string; contrastText: string };
    photoUrl: string | undefined;
    /** Contenuto dell'etichetta. */
    children: ReactNode;
    sx?: SxProps<Theme>;
};

/** Copertina di un taccuino: tela, dorso, elastico, foto facoltativa ed etichetta. */
export const NotebookCover = ({
    color,
    photoUrl,
    children,
    sx,
}: CoverProps) => (
    <Box
        sx={[
            {
                position: "relative",
                display: "flex",
                flexDirection: "column",
                justifyContent: photoUrl ? "flex-end" : "center",
                gap: 1.5,
                p: { xs: 1, sm: 1.5 },
                pl: { xs: 2.25, sm: 3 },
                pr: { xs: 3, sm: 3.5 },
                overflow: "hidden",
                borderRadius: "3px 10px 10px 3px",
                bgcolor: color.main,
                backgroundImage: `linear-gradient(90deg, rgba(0,0,0,.28) 0 10px, rgba(255,255,255,.14) 10px 12px, transparent 12px), ${WEAVE}`,
                boxShadow:
                    "0 1px 2px rgba(50,40,20,.3), 0 8px 18px -8px rgba(50,40,20,.45)",
                // Elastico di chiusura
                "&::after": {
                    content: '""',
                    position: "absolute",
                    top: 0,
                    bottom: 0,
                    right: 12,
                    width: 7,
                    bgcolor: "rgba(30, 25, 15, 0.5)",
                },
            },
            ...(Array.isArray(sx) ? sx : [sx]),
        ]}
    >
        {photoUrl && (
            <Box
                sx={{
                    position: "relative",
                    flex: 1,
                    minHeight: 72,
                    mt: 1,
                    p: 0.75,
                    bgcolor: CARD,
                    transform: "rotate(-1deg)",
                    boxShadow: "0 1px 4px rgba(0,0,0,.35)",
                }}
            >
                <Tape />
                <Box
                    component="img"
                    src={photoUrl}
                    alt=""
                    sx={{
                        display: "block",
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                    }}
                />
            </Box>
        )}
        <Box
            sx={{
                bgcolor: CARD,
                color: "text.primary",
                px: 1.25,
                py: 1,
                transform: "rotate(0.6deg)",
                boxShadow: "0 1px 2px rgba(0,0,0,.3)",
                overflowWrap: "anywhere",
            }}
        >
            {children}
        </Box>
    </Box>
);
