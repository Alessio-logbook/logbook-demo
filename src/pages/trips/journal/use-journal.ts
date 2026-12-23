import { useNotification } from "@refinedev/core";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabaseClient } from "../../../providers/supabase-client";
import { type JournalElement, type JournalPage, mergeElements } from "./model";

const AUTOSAVE_DELAY_MS = 800;
const TIMEOUT_MS = 15_000;
const MAX_MERGES = 5;

/**
 * Coda dei salvataggi, condivisa anche tra aperture successive del diario: evita che
 * una scrittura più vecchia superi una più recente. Non viene mai rifiutata.
 */
let queue: Promise<unknown> = Promise.resolve();

const COLUMNS = "id, page_number, content, updated_at";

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

/** Alla prima apertura prepara le due pagine iniziali. */
const openJournal = async (tripId: string) => {
    const pages = await loadPages(tripId);
    if (pages.length > 0) return pages;
    try {
        return await createPages(tripId, [1, 2]);
    } catch (error) {
        // Un altro dispositivo potrebbe averle appena create.
        const existing = await loadPages(tripId);
        if (existing.length > 0) return existing;
        throw error;
    }
};

export const useJournalPages = (tripId: string) =>
    useQuery({
        queryKey: ["journal", tripId],
        queryFn: () => openJournal(tripId),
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

/** Aggiunge una pagina in fondo, o prende quella appena aggiunta da un altro partecipante. */
export const addPageAfter = async (tripId: string, last: number) => {
    try {
        return await createPages(tripId, [last + 1]);
    } catch (error) {
        const added = (await loadPages(tripId)).filter(
            ({ page_number }) => page_number > last,
        );
        if (added.length > 0) return added;
        throw error;
    }
};

export type SaveStatus = "saved" | "saving" | "error";

/** Pagine in modifica, con salvataggio automatico. */
export const useJournalEditor = (initialPages: JournalPage[]) => {
    const [pages, setPages] = useState(initialPages);
    const [status, setStatus] = useState<SaveStatus>("saved");
    const latest = useRef(initialPages);
    /** Ultima versione in comune con il database, per pagina. */
    const synced = useRef(new Map(initialPages.map((page) => [page.id, page])));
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

    const savePage = useCallback(async (id: string) => {
        const table = () => supabaseClient.from("journal_pages");
        for (let merges = 0; merges <= MAX_MERGES; merges++) {
            const page = latest.current.find((other) => other.id === id);
            const base = synced.current.get(id);
            if (!page || !base) return;
            // Si scrive solo sulla versione che conosciamo, mai sopra a quella di altri.
            const { data, error } = await table()
                .update({
                    content: page.content,
                    updated_at: new Date().toISOString(),
                })
                .eq("id", id)
                .eq("updated_at", base.updated_at)
                .select("updated_at")
                .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
                .maybeSingle();
            if (error) throw error;
            if (data) {
                synced.current.set(id, { ...page, ...data });
                return;
            }

            // Senza righe (es. viaggio non più accessibile) deve risultare un errore.
            const { data: remote, error: readError } = await table()
                .select(COLUMNS)
                .eq("id", id)
                .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
                .single<JournalPage>();
            if (readError) throw readError;
            synced.current.set(id, remote);
            commit(
                latest.current.map((other) =>
                    other.id === id
                        ? {
                              ...other,
                              content: {
                                  started: true,
                                  elements: mergeElements(
                                      base.content.elements,
                                      other.content.elements,
                                      remote.content.elements,
                                  ),
                              },
                          }
                        : other,
                ),
            );
        }
        throw new Error("Pagina modificata di continuo da altri");
    }, []);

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
                        try {
                            await savePage(id);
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
    }, [savePage]);

    const updateElements = (
        pageId: string,
        change: (elements: JournalElement[]) => JournalElement[],
    ) => {
        commit(
            latest.current.map((page) =>
                page.id === pageId
                    ? {
                          ...page,
                          content: {
                              elements: change(page.content.elements),
                              started: true,
                          },
                      }
                    : page,
            ),
        );
        dirty.current.add(pageId);
        setStatus("saving");
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(flush, AUTOSAVE_DELAY_MS);
    };

    const appendPages = (added: JournalPage[]) => {
        for (const page of added) synced.current.set(page.id, page);
        commit([...latest.current, ...added]);
    };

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
