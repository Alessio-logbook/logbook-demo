import Box from "@mui/material/Box";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type BookImages, createBookScene, OPENING_MS } from "./book-scene";
import {
    COMPACT,
    DESK,
    editorInsets,
    PAGE_HEIGHT,
    PAGE_WIDTH,
    TWO_PAGES_MIN_WIDTH,
} from "./model";

export { loadBookImages } from "./book-scene";

const FADE_MS = 350;

/** Dove l'editor mostrerà la prima pagina, per far combaciare l'ultima inquadratura. */
const firstPageRect = (width: number, height: number) => {
    const margin = width < 600 ? 8 : 16;
    const areaWidth = width - margin * 2;
    const { top, bottom } = editorInsets(
        areaWidth,
        matchMedia(COMPACT).matches,
    );
    const areaHeight = height - top - bottom;
    const perView = areaWidth >= TWO_PAGES_MIN_WIDTH ? 2 : 1;
    const scale = Math.max(
        0.1,
        Math.min(areaWidth / (PAGE_WIDTH * perView), areaHeight / PAGE_HEIGHT),
    );
    return {
        height: PAGE_HEIGHT * scale,
        centerX: width / 2 - (perView === 2 ? (PAGE_WIDTH * scale) / 2 : 0),
        centerY: top + areaHeight / 2,
    };
};

type Props = { images: BookImages; onDone: () => void };

/** Apertura del libro, sopra l'editor che intanto si carica. Un tocco la salta. */
const BookOpening = ({ images, onDone }: Props) => {
    const canvas = useRef<HTMLCanvasElement>(null);
    const [leaving, setLeaving] = useState(false);
    const done = useRef(onDone);
    useEffect(() => {
        done.current = onDone;
    });

    useEffect(() => {
        let scene: ReturnType<typeof createBookScene>;
        try {
            scene = createBookScene(canvas.current!, images);
        } catch (error) {
            // Senza WebGL si passa direttamente al diario.
            console.warn(error);
            done.current();
            return;
        }
        const resize = () =>
            scene.resize(
                window.innerWidth,
                window.innerHeight,
                firstPageRect(window.innerWidth, window.innerHeight),
            );
        resize();
        window.addEventListener("resize", resize);

        // Compila materiali e texture prima di far partire il tempo.
        scene.render(0);
        let frame = 0;
        let start: number | undefined;
        const draw = (now: number) => {
            start ??= now;
            const progress = Math.min(1, (now - start) / OPENING_MS);
            scene.render(progress);
            if (progress < 1) frame = requestAnimationFrame(draw);
            else setLeaving(true);
        };
        frame = requestAnimationFrame(draw);

        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("resize", resize);
            scene.dispose();
        };
    }, [images]);

    useEffect(() => {
        if (!leaving) return;
        const timer = window.setTimeout(() => done.current(), FADE_MS);
        return () => window.clearTimeout(timer);
    }, [leaving]);

    // createPortal e non Portal di MUI, che monterebbe il canvas dopo gli effetti.
    return createPortal(
            <Box
                aria-hidden
                data-testid="book-opening"
                onPointerDown={() => setLeaving(true)}
                sx={{
                    position: "fixed",
                    inset: 0,
                    zIndex: (theme) => theme.zIndex.modal + 10,
                    overflow: "hidden",
                    bgcolor: DESK,
                    opacity: leaving ? 0 : 1,
                    transition: `opacity ${FADE_MS}ms`,
                    pointerEvents: leaving ? "none" : "auto",
                }}
            >
                <Box
                    component="canvas"
                    ref={canvas}
                    sx={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                    }}
                />
            </Box>,
        document.body,
    );
};

export default BookOpening;
