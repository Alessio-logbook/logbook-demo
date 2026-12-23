import { useGetIdentity } from "@refinedev/core";
import { useQuery } from "@tanstack/react-query";
import { supabaseClient } from "../../providers/supabase-client";

export type Person = { user_id: string; email: string; is_owner: boolean };

/** Partecipanti del viaggio, a partire da chi l'ha creato, e l'utente collegato. */
export const useTripPeople = (tripId: string) => {
    const { data: me } = useGetIdentity<{ id: string; name: string }>();
    const query = useQuery({
        queryKey: ["trip-people", tripId],
        // Chi entra da un invito deve comparire appena si riapre la sezione.
        staleTime: 0,
        queryFn: async (): Promise<Person[]> => {
            const { data, error } = await supabaseClient.rpc("trip_people", {
                p_trip_id: tripId,
            });
            if (error) throw error;
            return data;
        },
    });
    return { me, people: query.data ?? [], query };
};

/** I propri documenti, compresi quelli rimasti senza intestatario. */
export const isMine = (
    { user_ids }: { user_ids: string[] },
    me: { id: string } | undefined,
) => user_ids.length === 0 || (!!me && user_ids.includes(me.id));

/** Vero se un documento vale per tutti i partecipanti, quando sono più di uno. */
export const isForEveryone = (userIds: string[], people: { user_id: string }[]) =>
    people.length > 1 &&
    people.every(({ user_id }) => userIds.includes(user_id));

/** Per chi vale un documento, es. "Per tutti" o "Tu, anna@example.com". */
export const holderNames = (
    { user_ids }: { user_ids: string[] },
    people: Person[],
    me: { id: string } | undefined,
) => {
    if (user_ids.length === 0) return "Non assegnato";
    if (isForEveryone(user_ids, people)) return "Per tutti";
    return people
        .filter(({ user_id }) => user_ids.includes(user_id))
        .map(({ user_id, email }) => (user_id === me?.id ? "Tu" : email))
        .join(", ");
};
