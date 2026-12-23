import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import useMediaQuery from "@mui/material/useMediaQuery";
import { lazy, Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router";
import type { Trip } from "../types";
import { leaveLandscape, PORTRAIT_PHONE } from "./landscape";
import { loadOpening, type Opening } from "./load-opening";
import { DESK } from "./model";
import { RotatePrompt } from "./rotate-prompt";

// Konva si scarica solo quando si apre il diario.
const JournalDialog = lazy(() => import("./journal-dialog"));

/** Entrare nella sezione apre il diario: prima l'animazione, sotto l'editor che si carica. */
export const JournalSection = ({ trip }: { trip: Trip }) => {
    const navigate = useNavigate();
    const { state } = useLocation();
    const [opening, setOpening] = useState<Opening | "loading" | null>(
        "loading",
    );
    const portrait = useMediaQuery(PORTRAIT_PHONE, { noSsr: true });
    // Il libro si apre la prima volta che lo schermo è in orizzontale; poi resta aperto.
    const [entered, setEntered] = useState(!portrait);
    if (!portrait && !entered) setEntered(true);

    useEffect(() => {
        let current = true;
        loadOpening().then((loaded) => current && setOpening(loaded));
        return () => {
            current = false;
        };
    }, []);

    useEffect(
        () => () => {
            // In sviluppo React rimonta il componente: conta solo l'uscita dalla sezione.
            const { searchParams } = new URL(window.location.href);
            if (searchParams.get("sezione") !== "diario") leaveLandscape();
        },
        [],
    );

    // Chiudendo si torna alla sezione da cui si è arrivati, come con il tasto indietro.
    const close = () => {
        if (state?.fromTrip) navigate(-1);
        else navigate("?sezione=panoramica", { replace: true });
    };

    return (
        <>
            {createPortal(
                <Box
                    sx={{
                        position: "fixed",
                        inset: 0,
                        // Copre l'editor finché l'animazione non è pronta, poi gli fa da sfondo.
                        zIndex: ({ zIndex }) =>
                            zIndex.modal + (opening === "loading" ? 9 : -1),
                        display: "grid",
                        placeItems: "center",
                        bgcolor: DESK,
                        color: "#fff",
                    }}
                >
                    <CircularProgress
                        color="inherit"
                        aria-label="Apertura del diario"
                    />
                </Box>,
                document.body,
            )}
            {entered && (
                <Suspense fallback={null}>
                    <JournalDialog trip={trip} onClose={close} />
                </Suspense>
            )}
            {portrait && <RotatePrompt onClose={close} />}
            {entered && opening && opening !== "loading" && (
                <opening.BookOpening
                    images={opening.images}
                    onDone={() => setOpening(null)}
                />
            )}
        </>
    );
};
