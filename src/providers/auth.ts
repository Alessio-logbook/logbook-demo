import type { AuthProvider } from "@refinedev/core";
import { forgetPreviousUser } from "./query-client";
import { supabaseClient } from "./supabase-client";

const MESSAGES: Record<string, string> = {
    invalid_credentials: "Email o password non corretti.",
    email_not_confirmed:
        "Devi prima confermare l'indirizzo email dal link che ti abbiamo inviato.",
    user_already_exists: "Esiste già un account con questa email.",
    weak_password: "La password è troppo debole: usane una più lunga.",
    email_address_invalid: "Indirizzo email non valido.",
    over_email_send_rate_limit:
        "Troppe email inviate: riprova tra qualche minuto.",
    over_request_rate_limit: "Troppi tentativi: riprova tra qualche minuto.",
};

const fail = (title: string, error: { code?: string; message: string }) => ({
    success: false,
    error: {
        name: title,
        message: MESSAGES[error.code ?? ""] ?? error.message,
    },
});

const authProvider: AuthProvider = {
    login: async ({ email, password }) => {
        const { error } = await supabaseClient.auth.signInWithPassword({
            email,
            password,
        });
        if (error) return fail("Accesso non riuscito", error);
        forgetPreviousUser();
        return { success: true, redirectTo: "/trips" };
    },
    register: async ({ email, password }) => {
        const { data, error } = await supabaseClient.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: window.location.origin },
        });
        if (error) return fail("Registrazione non riuscita", error);

        // Senza sessione, Supabase attende la conferma dell'indirizzo email.
        if (!data.session) {
            return {
                success: true,
                redirectTo: "/login",
                successNotification: {
                    message: "Controlla la tua email",
                    description:
                        "Apri il link di conferma che ti abbiamo inviato, poi accedi.",
                },
            };
        }
        forgetPreviousUser();
        return { success: true, redirectTo: "/trips" };
    },
    logout: async () => {
        // "local": esce solo da questo dispositivo.
        const { error } = await supabaseClient.auth.signOut({ scope: "local" });
        if (error) return fail("Uscita non riuscita", error);
        return { success: true, redirectTo: "/login" };
    },
    onError: async (error) => {
        if (error?.statusCode === 401 || error?.code === "PGRST301") {
            return { logout: true, redirectTo: "/login", error };
        }
        return { error };
    },
    check: async () => {
        const { data } = await supabaseClient.auth.getSession();
        return data.session
            ? { authenticated: true }
            : { authenticated: false, redirectTo: "/login" };
    },
    getIdentity: async () => {
        const { data } = await supabaseClient.auth.getSession();
        const user = data.session?.user;
        return user ? { id: user.id, name: user.email } : null;
    },
};

export default authProvider;
