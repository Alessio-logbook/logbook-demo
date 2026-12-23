import type { SvgIconComponent } from "@mui/icons-material";
import Box from "@mui/material/Box";
import type { ReactNode } from "react";
import { CARD, WEAVE } from "../theme";

/** Larghezza della matrice del biglietto, quando sta a lato. */
const STUB = 136;
// Contano le misure del biglietto e non dello schermo: sta sia in una colonna sia in due.
const WIDE = "@container (min-width: 440px)";
const NARROW = "@container (max-width: 339px)";

/** Tacche rotonde dove la matrice si stacca. */
const NOTCHES = ["0", "100%"]
    .map(
        (y) =>
            `radial-gradient(circle 9px at calc(100% - ${STUB}px) ${y}, transparent 96%, #000)`,
    )
    .join(", ");

/** L'ombra segue i contorni della carta, tacche comprese. */
export const paperShadow =
    "drop-shadow(0 1px 1.5px rgba(50,40,20,.35)) drop-shadow(0 6px 8px rgba(50,40,20,.12))";

/** Biglietto di carta: fascia colorata con il simbolo, contenuto e matrice da staccare. */
export const Ticket = ({
    Icon,
    label,
    stub,
    children,
}: {
    Icon: SvgIconComponent;
    label: string;
    stub: ReactNode;
    children: ReactNode;
}) => (
    <Box sx={{ containerType: "inline-size", filter: paperShadow }}>
        <Box
            sx={{
                display: "grid",
                gridTemplateColumns: "48px minmax(0, 1fr)",
                bgcolor: CARD,
                borderRadius: 1,
                overflow: "hidden",
                [NARROW]: { gridTemplateColumns: "34px minmax(0, 1fr)" },
                [WIDE]: {
                    gridTemplateColumns: `48px minmax(0, 1fr) ${STUB}px`,
                    maskImage: NOTCHES,
                    maskComposite: "intersect",
                },
            }}
        >
            <Box
                sx={{
                    gridRow: "1 / 3",
                    display: "flex",
                    justifyContent: "center",
                    pt: 1.5,
                    bgcolor: "cloth.main",
                    backgroundImage: WEAVE,
                    color: "cloth.contrastText",
                    [WIDE]: { gridRow: "auto" },
                }}
            >
                <Icon titleAccess={label} />
            </Box>
            <Box
                sx={{
                    display: "flex",
                    gap: 1,
                    p: 1.5,
                    pl: 2,
                    [NARROW]: { pl: 1.25 },
                }}
            >
                {children}
            </Box>
            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    minWidth: 0,
                    px: 2,
                    py: 1,
                    borderStyle: "dashed",
                    borderColor: "divider",
                    borderWidth: "2px 0 0",
                    [NARROW]: { px: 1.25 },
                    [WIDE]: {
                        justifyContent: "center",
                        p: 1.5,
                        borderWidth: "0 0 0 2px",
                    },
                }}
            >
                {stub}
            </Box>
        </Box>
    </Box>
);
