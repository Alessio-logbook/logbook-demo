import { formatTripDates, type Trip, tripDays } from "../types";
import {
    COLORS,
    type JournalElement,
    type JournalPage,
    type SlotElement,
    type TextElement,
} from "./model";

const PROMPTS = [
    "Che cosa mi ha sorpreso oggi?",
    "Il sapore di questa giornata…",
    "Una frase sentita per strada…",
    "Il posto in cui vorrei tornare…",
    "Chi ho incontrato?",
    "Un dettaglio che non voglio dimenticare…",
];

const longDay = new Intl.DateTimeFormat("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
});

const INK = COLORS[0].value;
const RED = COLORS[2].value;
const id = () => crypto.randomUUID();

/** Giorno del viaggio raccontato dalla pagina: la prima è il frontespizio. */
const dayOf = (trip: Trip, pageNumber: number) =>
    tripDays(trip.start_date, trip.end_date)[pageNumber - 2] as
        | string
        | undefined;

const auto = (
    values: Pick<TextElement, "x" | "y" | "width" | "text" | "fontSize"> &
        Partial<TextElement>,
): TextElement => ({
    id: id(),
    type: "text",
    color: INK,
    origin: "auto",
    ...values,
});

export const createPrompt = (
    x: number,
    y: number,
    width: number,
    seed: number,
): TextElement => ({
    id: id(),
    type: "text",
    x,
    y,
    width,
    text: PROMPTS[seed % PROMPTS.length],
    color: INK,
    fontSize: 24,
    origin: "prompt",
});

export const createSlot = (
    x: number,
    y: number,
    width: number,
    height: number,
): SlotElement => ({ id: id(), type: "slot", x, y, width, height });

export const createTitle = (x: number, y: number): TextElement => ({
    ...auto({ x, y, width: 480, text: "Titolo", fontSize: 54, font: "title" }),
    text: "Un titolo per questa pagina",
    origin: "prompt",
});

export const pageDate = (trip: Trip, pageNumber: number) => {
    const day = dayOf(trip, pageNumber);
    return day
        ? longDay.format(new Date(`${day}T00:00:00`))
        : formatTripDates(trip);
};

/** Contenuto iniziale di una pagina, da completare, spostare o togliere. */
const suggestedElements = (
    trip: Trip,
    pageNumber: number,
): JournalElement[] => {
    // Le pagine dispari stanno a sinistra: la rilegatura è a destra.
    const x = pageNumber % 2 === 1 ? 72 : 88;

    if (pageNumber === 1) {
        return [
            auto({ x, y: 56, width: 560, text: trip.name, fontSize: 72, font: "title" }),
            auto({
                x,
                y: trip.name.length > 24 ? 208 : 134,
                width: 560,
                text: `${trip.destination}, ${formatTripDates(trip)}`,
                fontSize: 26,
                color: RED,
            }),
            createSlot(x, 256, 340, 255),
            createPrompt(x + 364, 262, 196, 5),
        ];
    }

    const day = dayOf(trip, pageNumber);
    const heading = [
        auto({
            x,
            y: 44,
            width: 560,
            text: day ? `Giorno ${pageNumber - 1}` : "Da ricordare",
            fontSize: 54,
            font: "title",
        }),
        ...(day
            ? [
                  auto({
                      x,
                      y: 102,
                      width: 560,
                      text: pageDate(trip, pageNumber),
                      fontSize: 24,
                      color: RED,
                  }),
              ]
            : []),
    ];
    // Tre impaginazioni che si alternano, così le pagine non sono tutte uguali.
    switch (pageNumber % 3) {
        case 2:
            return [
                ...heading,
                createPrompt(x, 162, 200, pageNumber),
                createSlot(x + 260, 162, 300, 360),
            ];
        case 0:
            return [
                ...heading,
                createSlot(x, 162, 270, 202),
                createSlot(x + 290, 162, 270, 202),
                createPrompt(x, 396, 560, pageNumber),
            ];
        default:
            return [
                ...heading,
                createSlot(x, 162, 560, 270),
                createPrompt(x, 462, 560, pageNumber),
            ];
    }
};

/**
 * Riempie solo le pagine mai modificate. I suggerimenti si salvano alla prima modifica
 * della pagina: da quel momento, se tolti, non tornano.
 */
export const withSuggestions = (
    page: JournalPage,
    trip: Trip,
): JournalPage => {
    const { elements, started } = page.content;
    return started || elements.length > 0
        ? {
              ...page,
              content: {
                  ...page.content,
                  // Testi lasciati vuoti chiudendo il diario mentre si scriveva.
                  elements: elements.filter(
                      (element) =>
                          element.type !== "text" || element.text.trim(),
                  ),
              },
          }
        : {
              ...page,
              content: {
                  elements: suggestedElements(trip, page.page_number).map(
                      // Id uguali per tutti: due persone che iniziano la stessa pagina
                      // non si ritrovano i suggerimenti doppi.
                      (element, index) => ({
                          ...element,
                          id: `${page.id}-${index}`,
                      }),
                  ),
              },
          };
};

export const isSuggestion = (element: JournalElement) =>
    element.type === "slot" || (element.type === "text" && !!element.origin);
