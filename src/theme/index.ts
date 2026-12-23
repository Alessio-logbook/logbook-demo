import "@fontsource-variable/sofia-sans";
import "@fontsource-variable/sofia-sans-extra-condensed";
import { createTheme } from "@mui/material/styles";

declare module "@mui/material/styles" {
    interface Palette {
        /** Tela della copertina: sfondo e colore leggibile sopra di essa. */
        cloth: { main: string; contrastText: string };
    }
    interface PaletteOptions {
        cloth: { main: string; contrastText: string };
    }
}

export const INK = "#26241f";
export const PAPER = "#f6f3ea";
export const CARD = "#fffdf7";
export const STOCK = "#e9e2d0";
const RULE = "#d5ccb6";

export const HEADING_FONT =
    '"Sofia Sans Extra Condensed Variable", "Arial Narrow", sans-serif';
const BODY_FONT = '"Sofia Sans Variable", system-ui, sans-serif';

/**
 * Tele da rilegatura. `cloth` è lo sfondo delle superfici, `text` il colore leggibile
 * sopra la tela, `accent` la variante per testi e pulsanti sulla carta (contrasto ≥ 4,5).
 * Le chiavi sono le stesse ammesse dal database.
 */
export const TRIP_COLORS = {
    terracotta: { name: "Terracotta", cloth: "#b0533a", text: CARD, accent: "#98432b" },
    salvia: { name: "Salvia", cloth: "#8aa085", text: INK, accent: "#4b6549" },
    senape: { name: "Senape", cloth: "#d1a440", text: INK, accent: "#7a570b" },
    zucchero: { name: "Carta da zucchero", cloth: "#8aa6ba", text: INK, accent: "#3b5f7a" },
    malva: { name: "Malva", cloth: "#a98aa5", text: INK, accent: "#74506f" },
    petrolio: { name: "Petrolio", cloth: "#2f6068", text: CARD, accent: "#275259" },
    ruggine: { name: "Ruggine", cloth: "#7c3520", text: CARD, accent: "#7c3520" },
    oliva: { name: "Oliva", cloth: "#6a692f", text: CARD, accent: "#5c5b26" },
};

export type TripColor = keyof typeof TRIP_COLORS;

// Grana della carta: una piccola tessera ripetuta, senza immagini da scaricare.
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .3 0 0 0 0 .25 0 0 0 0 .15 0 0 0 .55 -.2"/></filter><rect width="180" height="180" filter="url(#g)" opacity=".3"/></svg>',
)}")`;

/** Trama della tela, da sovrapporre al colore della copertina. */
export const WEAVE =
    "repeating-linear-gradient(0deg, rgba(255,255,255,.07) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(0,0,0,.07) 0 1px, transparent 1px 3px)";

export const paperSurface = { backgroundColor: PAPER, backgroundImage: GRAIN };

const heading = {
    fontFamily: HEADING_FONT,
    fontWeight: 750,
    lineHeight: 1.05,
    textWrap: "balance" as const,
};

/** Senza colore si ottiene il tema neutro, usato fuori dai viaggi. */
export const createAppTheme = (color?: TripColor) => {
    const trip = color && TRIP_COLORS[color];
    const accent = trip?.accent ?? INK;
    return createTheme({
        palette: {
            mode: "light",
            primary: { main: accent, contrastText: CARD },
            cloth: {
                main: trip?.cloth ?? INK,
                contrastText: trip?.text ?? CARD,
            },
            error: { main: "#a3261b" },
            success: { main: "#3f6236" },
            text: { primary: INK, secondary: "#625c50" },
            background: { default: PAPER, paper: CARD },
            divider: RULE,
        },
        shape: { borderRadius: 3 },
        typography: {
            fontFamily: BODY_FONT,
            fontSize: 15,
            h4: { ...heading, fontSize: "2.5rem" },
            h5: { ...heading, fontSize: "2.1rem" },
            h6: { ...heading, fontSize: "1.55rem" },
            subtitle1: { ...heading, fontSize: "1.35rem" },
            button: {
                fontFamily: HEADING_FONT,
                fontWeight: 700,
                fontSize: "1.2rem",
                lineHeight: 1.3,
                textTransform: "none",
            },
        },
        components: {
            MuiCssBaseline: {
                styleOverrides: {
                    body: {
                        ...paperSurface,
                        fontVariantNumeric: "tabular-nums",
                    },
                    ":focus-visible": {
                        outline: `3px solid ${accent}`,
                        outlineOffset: 2,
                    },
                    "@media (prefers-reduced-motion: reduce)": {
                        "*, *::before, *::after": {
                            animationDuration: "0.01ms !important",
                            transitionDuration: "0.01ms !important",
                            scrollBehavior: "auto !important",
                        },
                    },
                },
            },
            MuiButton: {
                defaultProps: { disableElevation: true },
                styleOverrides: {
                    root: { minHeight: 44, paddingInline: 16 },
                    sizeSmall: { fontSize: "1.15rem", paddingInline: 8 },
                    sizeLarge: { fontSize: "1.35rem" },
                },
            },
            MuiIconButton: {
                styleOverrides: { root: { minWidth: 44, minHeight: 44 } },
            },
            MuiToggleButton: {
                styleOverrides: { root: { minHeight: 44 } },
            },
            MuiPaper: { styleOverrides: { outlined: { borderColor: RULE } } },
            MuiDialogTitle: {
                styleOverrides: { root: { ...heading, fontSize: "1.9rem" } },
            },
            MuiDialog: {
                styleOverrides: {
                    // Sul telefono i moduli occupano tutto lo schermo; le conferme no.
                    paperFullWidth: ({ theme }) => ({
                        [theme.breakpoints.down("sm")]: {
                            margin: 0,
                            width: "100%",
                            maxWidth: "none",
                            height: "100%",
                            maxHeight: "none",
                            borderRadius: 0,
                            "& > form": {
                                display: "flex",
                                flexDirection: "column",
                                minHeight: "100%",
                            },
                            "& .MuiDialogContent-root": {
                                flex: "1 0 auto",
                            },
                            "& .MuiDialogActions-root": {
                                position: "sticky",
                                bottom: 0,
                                zIndex: 1,
                                backgroundColor: CARD,
                                borderTop: `1px solid ${RULE}`,
                            },
                        },
                    }),
                },
            },
        },
    });
};
