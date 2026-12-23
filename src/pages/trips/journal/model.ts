import { HEADING_FONT } from "../../../theme";

/** Dimensioni logiche di una pagina: le coordinate salvate non dipendono dallo schermo. */
export const PAGE_WIDTH = 720;
export const PAGE_HEIGHT = 600;
export const TWO_PAGES_MIN_WIDTH = 540;
export const DESK = "#5b4636";

/** Telefono in orizzontale: i comandi stanno tutti in una barra in alto. */
export const COMPACT = "(max-height: 480px) and (min-width: 540px)";

/** Spazio occupato dai comandi sopra e sotto al quaderno. */
export const editorInsets = (width: number, compact: boolean) =>
    compact
        ? { top: 48, bottom: 8 }
        : { top: 56, bottom: width < 600 ? 124 : 84 };

export const COLORS = [
    { name: "Inchiostro", value: "#2b2a33" },
    { name: "Blu", value: "#1f4e9e" },
    { name: "Rosso", value: "#b3261e" },
    { name: "Verde", value: "#2e6b3a" },
    { name: "Arancione", value: "#c25e00" },
    { name: "Viola", value: "#6b3fa0" },
];

export const FONTS = { body: "Georgia, serif", title: HEADING_FONT };
export const clampFontSize = (size: number) =>
    Math.round(Math.min(120, Math.max(12, size)));

export type TextElement = {
    id: string;
    type: "text";
    x: number;
    y: number;
    width: number;
    text: string;
    color: string;
    fontSize: number;
    /** Assente per il carattere normale. */
    font?: "title";
    /**
     * Testo suggerito e non ancora toccato: "prompt" è uno spunto da completare,
     * "auto" un testo già pronto, come il nome del viaggio.
     */
    origin?: "prompt" | "auto";
};

/** Cornice vuota, da riempire con una foto. */
export type SlotElement = {
    id: string;
    type: "slot";
    x: number;
    y: number;
    width: number;
    height: number;
};

export type PhotoElement = {
    id: string;
    type: "photo";
    x: number;
    y: number;
    width: number;
    height: number;
    /** Riferimento alla tabella photos: mai un URL firmato, che scadrebbe. */
    photo_id: string;
};

export type StrokeElement = {
    id: string;
    type: "stroke";
    /** Coordinate in sequenza: x1, y1, x2, y2, … */
    points: number[];
    color: string;
    width: number;
};

export type JournalElement =
    | TextElement
    | PhotoElement
    | StrokeElement
    | SlotElement;

export type JournalPage = {
    id: string;
    page_number: number;
    /** Versione letta dal database: serve ad accorgersi delle modifiche altrui. */
    updated_at: string;
    content: {
        elements: JournalElement[];
        /** Pagina già modificata: non riceve più i suggerimenti iniziali. */
        started?: boolean;
    };
};

/**
 * Unisce le mie modifiche a quelle salvate nel frattempo da altri, elemento per elemento.
 * Se abbiamo cambiato lo stesso elemento vale la mia versione. Un elemento è cambiato
 * quando non è più lo stesso oggetto di `base`, l'ultima versione in comune.
 */
export const mergeElements = (
    base: JournalElement[],
    mine: JournalElement[],
    theirs: JournalElement[],
): JournalElement[] => {
    const byId = (elements: JournalElement[]) =>
        new Map(elements.map((element) => [element.id, element]));
    const [inBase, inMine, inTheirs] = [base, mine, theirs].map(byId);
    const changed = (element: JournalElement) =>
        inBase.get(element.id) !== element;
    return [
        ...theirs.flatMap((element) => {
            const own = inMine.get(element.id);
            if (own) return [changed(own) ? own : element];
            // Se era in comune e io non l'ho più, l'ho tolto.
            return inBase.has(element.id) ? [] : [element];
        }),
        ...mine.filter(
            (element) => !inTheirs.has(element.id) && changed(element),
        ),
    ];
};

export type Tool = "move" | "draw" | "erase";

/** Tiene sempre raggiungibile una parte dell'elemento, su ogni lato della pagina. */
export const keepOnPage = (
    x: number,
    y: number,
    width: number,
    height: number,
) => {
    const visibleX = Math.min(40, width);
    const visibleY = Math.min(40, height);
    return {
        x: Math.min(PAGE_WIDTH - visibleX, Math.max(visibleX - width, x)),
        y: Math.min(PAGE_HEIGHT - visibleY, Math.max(visibleY - height, y)),
    };
};

/** Vero se il punto dista dal tratto meno di `radius` (oltre al suo spessore). */
export const touchesStroke = (
    { points, width }: StrokeElement,
    x: number,
    y: number,
    radius: number,
) => {
    const limit = radius + width / 2;
    for (let i = 0; i + 3 < points.length; i += 2) {
        const [ax, ay, bx, by] = points.slice(i, i + 4);
        const dx = bx - ax;
        const dy = by - ay;
        const length = dx * dx + dy * dy;
        const t = length
            ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / length))
            : 0;
        if (Math.hypot(x - ax - t * dx, y - ay - t * dy) <= limit) return true;
    }
    return false;
};
