import AutoStoriesOutlined from "@mui/icons-material/AutoStoriesOutlined";
import ConfirmationNumberOutlined from "@mui/icons-material/ConfirmationNumberOutlined";
import ExploreOutlined from "@mui/icons-material/ExploreOutlined";
import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined";
import PhotoLibraryOutlined from "@mui/icons-material/PhotoLibraryOutlined";
import TodayOutlined from "@mui/icons-material/TodayOutlined";
import Box from "@mui/material/Box";
import { Link } from "react-router";
import { HEADING_FONT, STOCK } from "../../theme";
import { enterLandscape } from "./journal/landscape";
import { loadOpening } from "./journal/load-opening";

export const SECTIONS = [
    { key: "panoramica", label: "Panoramica", Icon: ExploreOutlined },
    { key: "itinerario", label: "Itinerario", Icon: TodayOutlined },
    { key: "documenti", label: "Documenti", Icon: ConfirmationNumberOutlined },
    { key: "foto", label: "Foto", Icon: PhotoLibraryOutlined },
    { key: "spese", label: "Spese", Icon: PaymentsOutlined },
    { key: "diario", label: "Diario", Icon: AutoStoriesOutlined },
] as const;

export type SectionKey = (typeof SECTIONS)[number]["key"];

const SHORT = "@media (max-height: 460px)";

export const TABS_WIDTH = { xs: 44, sm: 136, md: 152 };

/** Linguette sul bordo destro del taccuino. */
export const SectionTabs = ({
    current,
}: {
    /** Assente nelle impostazioni, che non hanno una linguetta. */
    current?: SectionKey;
}) => (
    <Box
        component="nav"
        aria-label="Sezioni del viaggio"
        sx={{ width: TABS_WIDTH, flexShrink: 0 }}
    >
        <Box
            sx={{
                width: TABS_WIDTH,
                display: "flex",
                flexDirection: "column",
                gap: { xs: 0.5, sm: 0.75 },
                // Sul telefono restano ferme, all'altezza del pollice.
                position: { xs: "fixed", sm: "sticky" },
                right: { xs: 0, sm: "auto" },
                bottom: { xs: "max(12px, env(safe-area-inset-bottom))", sm: "auto" },
                top: { sm: 32 },
                mt: { sm: 4 },
                maxHeight: { xs: "calc(100dvh - 72px)", sm: "none" },
                overflowY: { xs: "auto", sm: "visible" },
                zIndex: 5,
                // Telefono in orizzontale: le sei linguette devono starci tutte.
                [SHORT]: { gap: "3px", top: 8, mt: { sm: 0.5 } },
            }}
        >
            {SECTIONS.map(({ key, label, Icon }) => {
                const active = key === current;
                return (
                    <Box
                        key={key}
                        component={Link}
                        to={`?sezione=${key}`}
                        // Il diario è a schermo intero: il tasto indietro deve chiuderlo.
                        {...(key === "diario"
                            ? {
                                  state: { fromTrip: true },
                                  onClick: enterLandscape,
                                  onPointerEnter: loadOpening,
                                  onFocus: loadOpening,
                              }
                            : { replace: true })}
                        aria-label={label}
                        aria-current={active ? "page" : undefined}
                        sx={{
                            display: "flex",
                            flexDirection: { xs: "column", sm: "row" },
                            alignItems: "center",
                            justifyContent: { xs: "center", sm: "flex-start" },
                            flexShrink: 0,
                            gap: 1,
                            width: { xs: active ? 44 : 40, sm: active ? "100%" : "92%" },
                            minHeight: 46,
                            ml: { xs: active ? 0 : "4px", sm: 0 },
                            px: { xs: 0, sm: 1.5 },
                            py: 1.25,
                            borderRadius: { xs: "8px 0 0 8px", sm: "0 8px 8px 0" },
                            bgcolor: active ? "cloth.main" : STOCK,
                            color: active ? "cloth.contrastText" : "text.primary",
                            fontFamily: HEADING_FONT,
                            fontWeight: 700,
                            fontSize: "1.2rem",
                            lineHeight: 1,
                            textDecoration: "none",
                            boxShadow: "0 1px 3px rgba(50,40,20,.35)",
                            transition: "width .15s, background-color .15s",
                            [SHORT]: { minHeight: 44, py: 0.5 },
                            "&:hover": {
                                bgcolor: active ? "cloth.main" : "#ddd3ba",
                            },
                            "&:focus-visible": { outlineOffset: -4 },
                        }}
                    >
                        <Icon fontSize="small" />
                        <Box
                            component="span"
                            sx={{
                                display: { xs: active ? "block" : "none", sm: "block" },
                                writingMode: { xs: "vertical-rl", sm: "horizontal-tb" },
                                // In orizzontale lo schermo è basso: basta l'icona.
                                [`${SHORT} and (max-width: 599px)`]: {
                                    display: "none",
                                },
                            }}
                        >
                            {label}
                        </Box>
                    </Box>
                );
            })}
        </Box>
    </Box>
);
