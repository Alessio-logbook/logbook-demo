import type { Trip } from "../pages/trips/types";
import { supabaseClient } from "../providers/supabase-client";
import { removeFile, uploadFile } from "./storage";

/** Lato lungo delle foto conservate: nitide a schermo intero, senza riempire l'archivio. */
const PHOTO_SIDE = 2560;
/** Lato lungo delle miniature: nitide nell'album anche sugli schermi ad alta densità. */
const THUMB_SIDE = 640;

export const imageSize = async (url: string) => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return { width: image.naturalWidth, height: image.naturalHeight };
};

const EXIF_POINTER = 0x8769;
const DATE_TAKEN = 0x9003;

/** Posizione del blocco TIFF con i dati EXIF in un JPEG, se c'è. */
const findExif = (view: DataView) => {
    if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return undefined;
    let offset = 2;
    while (offset + 10 <= view.byteLength) {
        const marker = view.getUint16(offset);
        // Da qui iniziano i dati dell'immagine: non ci sono altri blocchi.
        if (marker >> 8 !== 0xff || marker === 0xffda) return undefined;
        // "Exif" in ASCII.
        if (marker === 0xffe1 && view.getUint32(offset + 4) === 0x45786966) {
            return offset + 10;
        }
        offset += 2 + view.getUint16(offset + 2);
    }
    return undefined;
};

/** Giorno e ora dello scatto scritti dalla fotocamera in un JPEG. */
export const readDateTaken = (buffer: ArrayBuffer) => {
    const view = new DataView(buffer);
    try {
        const start = findExif(view);
        if (start === undefined) return undefined;
        const little = view.getUint16(start) === 0x4949;
        /** Posizione del valore di un campo in una tabella TIFF. */
        const find = (table: number, tag: number) => {
            const count = view.getUint16(start + table, little);
            for (let index = 0; index < count; index++) {
                const entry = start + table + 2 + index * 12;
                if (view.getUint16(entry, little) === tag) {
                    return view.getUint32(entry + 8, little);
                }
            }
            return undefined;
        };
        const exif = find(view.getUint32(start + 4, little), EXIF_POINTER);
        const position = exif === undefined ? undefined : find(exif, DATE_TAKEN);
        if (position === undefined) return undefined;
        const text = String.fromCharCode(
            ...new Uint8Array(buffer, start + position, 19),
        );
        const match = /^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d:\d\d)$/.exec(text);
        if (!match) return undefined;
        const [, year, month, date, time] = match;
        const day = `${year}-${month}-${date}`;
        // Una fotocamera senza orologio impostato scrive date come 0000:00:00.
        const valid = new Date(`${day}T${time}Z`);
        return !Number.isNaN(valid.getTime()) &&
            valid.toISOString().startsWith(day)
            ? { day, time }
            : undefined;
    } catch {
        // Dati EXIF troncati o malformati: la foto resta senza data.
        return undefined;
    }
};

/** Copia JPEG dell'immagine con il lato lungo indicato, se è più grande. */
const resize = (image: HTMLImageElement, side: number, quality: number) => {
    const { naturalWidth, naturalHeight } = image;
    const scale = Math.min(1, side / Math.max(naturalWidth, naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(naturalHeight * scale));
    const { width, height } = canvas;
    const context = canvas.getContext("2d");
    if (!context) return Promise.resolve(null);
    context.imageSmoothingQuality = "high";
    // Il JPEG non ha trasparenza: senza fondo diventerebbe nera.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    return new Promise<{ blob: Blob; width: number; height: number } | null>(
        (resolve) =>
            canvas.toBlob(
                (blob) => resolve(blob && { blob, width, height }),
                "image/jpeg",
                quality,
            ),
    );
};

/** Foto da conservare, dimensioni e miniatura, decodificando l'immagine una volta sola. */
const readImage = async (original: File) => {
    const url = URL.createObjectURL(original);
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        let file = original;
        let { naturalWidth: width, naturalHeight: height } = image;
        if (Math.max(width, height) > PHOTO_SIDE) {
            const reduced = await resize(image, PHOTO_SIDE, 0.85);
            if (reduced && reduced.blob.size < original.size) {
                ({ width, height } = reduced);
                file = new File([reduced.blob], original.name, {
                    type: "image/jpeg",
                });
            }
        }
        const thumb = (await resize(image, THUMB_SIDE, 0.78))?.blob;
        return { file, width, height, thumb };
    } finally {
        URL.revokeObjectURL(url);
    }
};

/**
 * Riduce una foto, la carica con la sua miniatura e la salva con `saveRow`. Ciò che il
 * file non riporta resta nullo; una foto che non si riesce a ridurre si carica com'è.
 */
export const uploadPhoto = async (
    trip: Trip,
    file: File,
    saveRow: (values: Record<string, unknown>) => Promise<unknown>,
) => {
    const [image, taken] = await Promise.all([
        readImage(file).catch(() => undefined),
        // I dati EXIF stanno all'inizio del file e si perdono riducendo la foto.
        file
            .slice(0, 256 * 1024)
            .arrayBuffer()
            .then(readDateTaken)
            .catch(() => undefined),
    ]);
    await uploadFile("photos", trip, image?.file ?? file, async (storage_path) => {
        let thumb_path: string | null = null;
        if (image?.thumb) {
            const path = storage_path.replace(/\.\w+$/, "-thumb.jpg");
            const { error } = await supabaseClient.storage
                .from("photos")
                .upload(path, image.thumb, { contentType: "image/jpeg" });
            if (error) console.error(error);
            else thumb_path = path;
        }
        try {
            await saveRow({
                trip_id: trip.id,
                storage_path,
                thumb_path,
                day: taken?.day ?? null,
                time: taken?.time ?? null,
                width: image?.width ?? null,
                height: image?.height ?? null,
            });
        } catch (error) {
            if (thumb_path) {
                await removeFile("photos", thumb_path).catch(console.error);
            }
            throw error;
        }
    });
};
