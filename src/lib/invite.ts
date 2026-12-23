import { supabaseClient } from "../providers/supabase-client";

const KEY = "logbook-invito";

/** Il codice sta dopo il #, così non arriva mai ai server che ospitano l'app. */
export const inviteUrl = (token: string) =>
    `${window.location.origin}/invito#${token}`;

/**
 * L'invito attende in questo browser che si acceda o ci si registri, anche passando
 * dal link di conferma ricevuto per email.
 */
export const storeInvite = (token: string) => localStorage.setItem(KEY, token);
export const pendingInvite = () => localStorage.getItem(KEY);

/** Entra nel viaggio dell'invito in attesa e ne restituisce l'id. */
export const acceptInvite = async (token: string): Promise<string> => {
    const { data, error } = await supabaseClient.rpc("join_trip", {
        p_token: token,
    });
    // Un invito non valido non si ritenta; dopo un errore di rete invece sì.
    const refused = error?.code === "P0002" || error?.code === "22P02";
    if (!error || refused) localStorage.removeItem(KEY);
    if (error) {
        throw new Error(
            refused
                ? "Il link d'invito non è valido o è scaduto: chiedine uno nuovo."
                : "Non è stato possibile entrare nel viaggio. Ricarica la pagina per riprovare.",
        );
    }
    return data;
};
