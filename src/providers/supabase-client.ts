import { createClient } from "@refinedev/supabase";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./constants";

if (!SUPABASE_URL || !SUPABASE_KEY) {
    throw new Error(
        "Configurazione mancante: imposta VITE_API_URL e VITE_SUPABASE_API_KEY nel file .env",
    );
}

export const supabaseClient: SupabaseClient = createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
        db: { schema: "public" },
        auth: { persistSession: true },
    },
);
