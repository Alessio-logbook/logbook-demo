/** Telefono tenuto in verticale: due pagine non ci starebbero. */
export const PORTRAIT_PHONE =
    "(orientation: portrait) and (max-width: 599.95px) and (pointer: coarse)";

type LockableOrientation = ScreenOrientation & {
    lock?: (orientation: "landscape") => Promise<void>;
};

/** Vero dove il sito può ruotare lo schermo: Android sì, iPhone no. */
export const canRotate = () =>
    document.fullscreenEnabled &&
    !!(screen.orientation as LockableOrientation | undefined)?.lock;

/**
 * Sui telefoni passa a schermo intero e in orizzontale. Va chiamata da un tocco: il
 * browser non lo permette altrimenti.
 */
export const enterLandscape = async () => {
    const phone =
        matchMedia("(pointer: coarse)").matches &&
        Math.min(screen.width, screen.height) < 600;
    if (!phone || !canRotate()) return;
    try {
        await document.documentElement.requestFullscreen();
        await (screen.orientation as LockableOrientation).lock?.("landscape");
    } catch (error) {
        // Resta l'invito a girare il telefono.
        console.warn(error);
    }
};

/** Uscendo da schermo intero il browser sblocca anche l'orientamento. */
export const leaveLandscape = () => {
    if (document.fullscreenElement) {
        document.exitFullscreen().catch(console.warn);
    }
};
