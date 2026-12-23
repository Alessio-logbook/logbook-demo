import { useDelete, useInvalidate, useNotification } from "@refinedev/core";
import { type Bucket, removeFile } from "../../lib/storage";

/**
 * Elimina prima la riga e poi il file: se il secondo passo fallisce resta al più
 * un file inutilizzato, mai un riferimento a un file inesistente.
 */
export const useDeleteWithFile = (bucket: Bucket) => {
    const { mutate, mutation } = useDelete();
    const { open } = useNotification();
    const invalidate = useInvalidate();

    const remove = (
        row: {
            id: string;
            storage_path: string | null;
            thumb_path?: string | null;
        },
        onSuccess: () => void,
    ) =>
        mutate(
            // Le tabelle dei metadati hanno lo stesso nome dei bucket.
            { resource: bucket, id: row.id },
            {
                onSuccess: () => {
                    onSuccess();
                    // La foto eliminata poteva essere la copertina del viaggio.
                    if (bucket === "photos") {
                        invalidate({ resource: "trips", invalidates: ["all"] });
                    }
                    if (!row.storage_path) return;
                    removeFile(
                        bucket,
                        row.storage_path,
                        ...(row.thumb_path ? [row.thumb_path] : []),
                    ).catch((error) => {
                        console.error(error);
                        open?.({
                            type: "error",
                            message:
                                "Elemento eliminato, ma il file è rimasto nell'archivio",
                        });
                    });
                },
            },
        );

    return { remove, isPending: mutation.isPending };
};
