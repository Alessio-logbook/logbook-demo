import type { ComponentType } from "react";
import type { BookImages } from "./book-scene";

export type Opening = {
    BookOpening: ComponentType<{ images: BookImages; onDone: () => void }>;
    images: BookImages;
};

const MAX_WAIT_MS = 4000;

let loading: Promise<Opening | null> | undefined;

const load = async (): Promise<Opening | null> => {
    try {
        const { default: BookOpening, loadBookImages } = await import(
            "./book-opening"
        );
        return { BookOpening, images: await loadBookImages() };
    } catch (error) {
        // L'animazione è un di più: senza, il diario si apre subito.
        console.warn(error);
        loading = undefined;
        return null;
    }
};

/**
 * Scarica three.js e texture una volta sola. Restituisce null se l'animazione non va
 * mostrata: movimento ridotto, errore o rete troppo lenta.
 */
export const loadOpening = (): Promise<Opening | null> => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return Promise.resolve(null);
    }
    loading ??= load();
    return Promise.race([
        loading,
        new Promise<null>((resolve) =>
            setTimeout(() => resolve(null), MAX_WAIT_MS),
        ),
    ]);
};
