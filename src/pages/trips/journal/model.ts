/** Dimensioni logiche di una pagina: le coordinate salvate non dipendono dallo schermo. */
export const PAGE_WIDTH = 720;
export const PAGE_HEIGHT = 600;

export const COLORS = [
    { name: "Inchiostro", value: "#2b2a33" },
    { name: "Blu", value: "#1f4e9e" },
    { name: "Rosso", value: "#b3261e" },
    { name: "Verde", value: "#2e6b3a" },
    { name: "Arancione", value: "#c25e00" },
    { name: "Viola", value: "#6b3fa0" },
];

export const FONT_FAMILY = "Georgia, serif";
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

export type JournalElement = TextElement | PhotoElement | StrokeElement;

export type JournalPage = {
    id: string;
    page_number: number;
    content: { elements: JournalElement[] };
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
