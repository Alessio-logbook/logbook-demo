import { useQuery } from "@tanstack/react-query";
import type { Trip } from "../pages/trips/types";
import { supabaseClient } from "../providers/supabase-client";

export type Bucket = "bookings" | "photos";

// I bucket accettano file fino a 20 MB (vedi la migrazione SQL).
const MAX_SIZE_MB: Record<Bucket, number> = {
    bookings: 20,
    // Le foto vengono ridotte prima del caricamento: l'originale può superare il limite.
    photos: 60,
};
const EXTENSIONS: Record<Bucket, Record<string, string>> = {
    bookings: {
        "application/pdf": "pdf",
        "image/jpeg": "jpg",
        "image/png": "png",
    },
    photos: {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
    },
};

export const acceptedTypes = (bucket: Bucket) =>
    Object.keys(EXTENSIONS[bucket]).join(",");

/** Restituisce il motivo per cui il file non è accettabile, se c'è. */
export const fileProblem = (bucket: Bucket, file: File) => {
    if (!EXTENSIONS[bucket][file.type]) {
        const names = Object.values(EXTENSIONS[bucket]).join(", ");
        return `Formato non supportato (ammessi: ${names})`;
    }
    if (file.size === 0) return "Il file è vuoto";
    if (file.size > MAX_SIZE_MB[bucket] * 1024 * 1024) {
        return `Il file supera ${MAX_SIZE_MB[bucket]} MB`;
    }
    return undefined;
};

export const removeFile = async (bucket: Bucket, ...paths: string[]) => {
    const { error } = await supabaseClient.storage.from(bucket).remove(paths);
    if (error) throw error;
};

/**
 * Carica il file e poi salva i metadati con `saveRow`.
 * Se il salvataggio fallisce, il file appena caricato viene rimosso.
 */
export const uploadFile = async (
    bucket: Bucket,
    trip: Trip,
    file: File,
    saveRow: (storagePath: string) => Promise<unknown>,
) => {
    const extension = EXTENSIONS[bucket][file.type];
    const path = `${trip.owner_id}/${trip.id}/${crypto.randomUUID()}.${extension}`;
    const { error } = await supabaseClient.storage
        .from(bucket)
        .upload(path, file, { contentType: file.type });
    if (error) throw error;

    try {
        await saveRow(path);
    } catch (saveError) {
        await removeFile(bucket, path).catch(console.error);
        throw saveError;
    }
};

/** Elimina tutti i file di un viaggio, da chiamare dopo averne eliminato la riga. */
export const removeTripFiles = async (trip: Trip) => {
    const folder = `${trip.owner_id}/${trip.id}`;
    for (const bucket of Object.keys(EXTENSIONS) as Bucket[]) {
        const storage = supabaseClient.storage.from(bucket);
        for (;;) {
            const { data: files, error } = await storage.list(folder, {
                limit: 1000,
            });
            if (error) throw error;
            if (files.length === 0) break;

            const { data: removed, error: removeError } = await storage.remove(
                files.map(({ name }) => `${folder}/${name}`),
            );
            if (removeError) throw removeError;
            if (removed.length === 0) throw new Error("File non eliminati");
        }
    }
};

const URL_LIFETIME_MS = 60 * 60 * 1000;
// Un URL viene rinnovato quando gli restano meno di 15 minuti.
const RENEW_BEFORE_MS = 15 * 60 * 1000;
const urlCache = new Map<string, { url: string; expiresAt: number }>();

const signUrls = async (bucket: Bucket, paths: string[]) => {
    const usable = (path: string) => {
        const cached = urlCache.get(`${bucket}/${path}`);
        return cached && cached.expiresAt - Date.now() > RENEW_BEFORE_MS;
    };
    const missing = paths.filter((path) => !usable(path));

    if (missing.length > 0) {
        const { data, error } = await supabaseClient.storage
            .from(bucket)
            .createSignedUrls(missing, URL_LIFETIME_MS / 1000);
        if (error) throw error;
        for (const { path, signedUrl } of data) {
            if (path && signedUrl) {
                urlCache.set(`${bucket}/${path}`, {
                    url: signedUrl,
                    expiresAt: Date.now() + URL_LIFETIME_MS,
                });
            }
        }
    }

    return Object.fromEntries(
        paths.map((path) => [path, urlCache.get(`${bucket}/${path}`)?.url]),
    );
};

/**
 * URL firmati temporanei per i percorsi indicati. La cache evita di firmare, e quindi
 * di riscaricare, tutti i file a ogni aggiunta o eliminazione.
 */
export const useSignedUrls = (bucket: Bucket, paths: string[]) =>
    useQuery({
        queryKey: ["signed-urls", bucket, paths],
        queryFn: () => signUrls(bucket, paths),
        enabled: paths.length > 0,
        placeholderData: (previous) => previous,
        staleTime: 5 * 60 * 1000,
        refetchInterval: 10 * 60 * 1000,
        refetchOnWindowFocus: true,
    });
