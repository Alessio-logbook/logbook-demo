import { QueryClient } from "@tanstack/react-query";

/** Esplicito, con le stesse impostazioni predefinite di Refine, per poterlo svuotare. */
export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false,
            staleTime: 5 * 1000,
        },
    },
});

/**
 * Elimina i dati in memoria di chi ha usato la scheda in precedenza. Va chiamata nelle
 * pagine di accesso, dove nessuna query sui dati è attiva.
 */
export const forgetPreviousUser = () =>
    queryClient.removeQueries({ type: "inactive" });
