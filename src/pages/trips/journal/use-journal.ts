import { useNotification } from "@refinedev/core";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabaseClient } from "../../../providers/supabase-client";
import type { JournalElement, JournalPage } from "./model";

const AUTOSAVE_DELAY_MS = 800;
const TIMEOUT_MS = 15_000;

/**
 * Coda dei salvataggi, condivisa anche tra aperture successive del diario: evita che
 * una scrittura più vecchia superi una più recente. Non viene mai rifiutata.
 */
let queue: Promise<unknown> = Promise.resolve();

const COLUMNS = "id, page_number, content";

const loadPages = async (tripId: string): Promise<JournalPage[]> => {
    // Riaprendo subito dopo la chiusura, attende le ultime modifiche.
    await queue;
    const { data, error } = await supabaseClient
        .from("journal_pages")
        .select(COLUMNS)
        .eq("trip_id", tripId)
        .order("page_number");
    if (error) throw error;
    return data;
};

export const useJournalPages = (tripId: string) =>
    useQuery({
        queryKey: ["journal", tripId],
        queryFn: () => loadPages(tripId),
        // Si rilegge a ogni apertura, mai mentre si sta modificando.
        gcTime: 0,
        staleTime: Infinity,
    });

export const createPages = async (tripId: string, numbers: number[]) => {
    const { data, error } = await supabaseClient
        .from("journal_pages")
        .insert(
            numbers.map((page_number) => ({ trip_id: tripId, page_number })),
        )
        .select(COLUMNS)
        .order("page_number");
    if (error) throw error;
    return data as JournalPage[];
};

const savePage = async ({ id, content }: JournalPage) => {
    const { error } = await supabaseClient
        .from("journal_pages")
        .update({ content, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("id")
        .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
        // Senza righe aggiornate (es. sessione scaduta) deve risultare un errore.
        .single();
    if (error) throw error;
};

export type SaveStatus = "saved" | "saving" | "error";

/** Pagine in modifica, con salvataggio automatico. */
export const useJournalEditor = (initialPages: JournalPage[]) => {
    const [pages, setPages] = useState(initialPages);
    const [status, setStatus] = useState<SaveStatus>("saved");
    const latest = useRef(initialPages);
    const dirty = useRef(new Set<string>());
    const saving = useRef(false);
    const timer = useRef<number>(undefined);
    const { open: notify } = useNotification();
    const notifyRef = useRef(notify);
    useEffect(() => {
        notifyRef.current = notify;
    });

    const commit = (next: JournalPage[]) => {
        latest.current = next;
        setPages(next);
    };

    /** Salva subito le pagine modificate; restituisce false se qualcosa non è salvato. */
    const flush = useCallback((): Promise<boolean> => {
        window.clearTimeout(timer.current);
        const run = queue.then(async () => {
            saving.current = true;
            let ok = true;
            while (ok && dirty.current.size > 0) {
                const ids = [...dirty.current];
                dirty.current.clear();
                await Promise.all(
                    ids.map(async (id) => {
                        const page = latest.current.find((p) => p.id === id);
                        try {
                            if (page) await savePage(page);
                        } catch (error) {
                            console.error(error);
                            dirty.current.add(id);
                            ok = false;
                        }
                    }),
                );
            }
            saving.current = false;
            setStatus(ok ? "saved" : "error");
            return ok;
        });
        queue = run;
        return run;
    }, []);

    const updateElements = (
        pageId: string,
        change: (elements: JournalElement[]) => JournalElement[],
    ) => {
        commit(
            latest.current.map((page) =>
                page.id === pageId
                    ? {
                          ...page,
                          content: { elements: change(page.content.elements) },
                      }
                    : page,
            ),
        );
        dirty.current.add(pageId);
        setStatus("saving");
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(flush, AUTOSAVE_DELAY_MS);
    };

    const appendPages = (added: JournalPage[]) =>
        commit([...latest.current, ...added]);

    useEffect(() => {
        const flushIfDirty = () => {
            if (dirty.current.size > 0) return flush();
        };
        const onHide = () => {
            if (document.visibilityState === "hidden") void flushIfDirty();
        };
        const onBeforeUnload = (event: BeforeUnloadEvent) => {
            if (dirty.current.size > 0 || saving.current) {
                event.preventDefault();
            }
        };
        document.addEventListener("visibilitychange", onHide);
        window.addEventListener("beforeunload", onBeforeUnload);
        return () => {
            document.removeEventListener("visibilitychange", onHide);
            window.removeEventListener("beforeunload", onBeforeUnload);
            // Uscita con il tasto indietro: si salva comunque in sottofondo.
            void flushIfDirty()?.then((ok) => {
                if (!ok) {
                    notifyRef.current?.({
                        type: "error",
                        message:
                            "Le ultime modifiche al diario non sono state salvate",
                    });
                }
            });
        };
    }, [flush]);

    const discard = () => {
        window.clearTimeout(timer.current);
        dirty.current.clear();
    };

    return { pages, status, updateElements, appendPages, flush, discard };
};
