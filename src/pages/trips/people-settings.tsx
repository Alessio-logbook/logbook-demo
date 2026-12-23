import ContentCopy from "@mui/icons-material/ContentCopy";
import IosShare from "@mui/icons-material/IosShare";
import PersonAddAltOutlined from "@mui/icons-material/PersonAddAltOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useInvalidate, useNotification } from "@refinedev/core";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import { ConfirmDialog } from "../../components/confirm-dialog";
import { ListStatus } from "../../components/list-status";
import { inviteUrl } from "../../lib/invite";
import { supabaseClient } from "../../providers/supabase-client";
import type { Trip } from "./types";
import { type Person, useTripPeople } from "./use-trip-people";

type Invite = { token: string; expires_at: string };

const expiry = new Intl.DateTimeFormat("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
});

/** Link d'invito, gestito solo dal proprietario. */
const InviteLink = ({ trip }: { trip: Trip }) => {
    const { open: notify } = useNotification();
    const invites = () => supabaseClient.from("trip_invites");

    const query = useQuery({
        queryKey: ["trip-invite", trip.id],
        queryFn: async (): Promise<Invite | null> => {
            const { data, error } = await invites()
                .select("token, expires_at")
                .eq("trip_id", trip.id)
                .gt("expires_at", new Date().toISOString())
                .maybeSingle();
            if (error) throw error;
            return data;
        },
    });
    /** Il link precedente, anche scaduto, smette di funzionare. */
    const change = useMutation({
        mutationFn: async (action: "create" | "revoke") => {
            const { error } = await invites().delete().eq("trip_id", trip.id);
            if (error) throw error;
            if (action === "revoke") return;
            const { error: failure } = await invites().insert({
                trip_id: trip.id,
            });
            if (failure) throw failure;
        },
        onError: (error) => {
            console.error(error);
            notify?.({
                type: "error",
                message: "Non è stato possibile aggiornare l'invito",
            });
        },
        onSettled: () => query.refetch(),
    });

    if (!query.isSuccess) {
        return (
            <ListStatus
                query={query}
                count={1}
                empty=""
                error="Non è stato possibile caricare l'invito."
            />
        );
    }
    if (!query.data) {
        return (
            <Button
                variant="contained"
                startIcon={<PersonAddAltOutlined />}
                disabled={change.isPending}
                onClick={() => change.mutate("create")}
                sx={{ alignSelf: "flex-start" }}
            >
                Invita qualcuno
            </Button>
        );
    }

    const url = inviteUrl(query.data.token);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(url);
            notify?.({ type: "success", message: "Link copiato" });
        } catch {
            notify?.({
                type: "error",
                message: "Copia non riuscita: seleziona il link e copialo a mano",
            });
        }
    };
    const share = () =>
        navigator
            .share({ title: trip.name, text: `Unisciti a «${trip.name}»`, url })
            // Chiudere il pannello di condivisione non è un errore.
            .catch(() => undefined);

    return (
        <Stack spacing={1.5}>
            <TextField
                label="Link d'invito"
                value={url}
                fullWidth
                slotProps={{ htmlInput: { readOnly: true } }}
                onFocus={(event) => event.target.select()}
                helperText={`Chi lo apre entra nel viaggio e può modificarlo. Vale fino a ${expiry.format(new Date(query.data.expires_at))}.`}
            />
            <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", gap: 1 }}>
                {"share" in navigator && (
                    <Button
                        variant="contained"
                        startIcon={<IosShare />}
                        onClick={share}
                    >
                        Condividi
                    </Button>
                )}
                <Button
                    variant="outlined"
                    startIcon={<ContentCopy />}
                    onClick={copy}
                >
                    Copia
                </Button>
                <Button
                    disabled={change.isPending}
                    onClick={() => change.mutate("revoke")}
                >
                    Disattiva link
                </Button>
            </Stack>
        </Stack>
    );
};

export const PeopleSettings = ({ trip }: { trip: Trip }) => {
    const navigate = useNavigate();
    const invalidate = useInvalidate();
    const { open: notify } = useNotification();
    const { me, people, query } = useTripPeople(trip.id);
    const isOwner = me?.id === trip.owner_id;
    const [removing, setRemoving] = useState<Person | null>(null);
    const leaving = !!removing && removing.user_id === me?.id;

    const removal = useMutation({
        mutationFn: async (person: Person) => {
            const { error } = await supabaseClient
                .from("trip_members")
                .delete()
                .eq("trip_id", trip.id)
                .eq("user_id", person.user_id);
            if (error) throw error;
        },
        onSuccess: () => {
            setRemoving(null);
            if (leaving) {
                navigate("/trips", { replace: true });
                void invalidate({ resource: "trips", invalidates: ["all"] });
            } else {
                void query.refetch();
                // I suoi documenti sono rimasti senza intestatario.
                void invalidate({
                    resource: "bookings",
                    invalidates: ["list"],
                });
            }
        },
        onError: (error) => {
            console.error(error);
            notify?.({
                type: "error",
                message: leaving
                    ? "Non è stato possibile uscire dal viaggio"
                    : "Non è stato possibile togliere la persona",
            });
        },
    });

    return (
        <Stack spacing={2}>
            <ListStatus
                query={query}
                count={1}
                empty=""
                error="Non è stato possibile caricare i partecipanti."
            />
            {people.length > 0 && (
                <Box
                    component="ul"
                    aria-label="Partecipanti"
                    sx={{ listStyle: "none", m: 0, p: 0 }}
                >
                    {people.map((person) => {
                        const isMe = person.user_id === me?.id;
                        return (
                            <Box
                                key={person.user_id}
                                component="li"
                                sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 1,
                                    minHeight: 52,
                                    borderBottom: 1,
                                    borderColor: "divider",
                                }}
                            >
                                <Box sx={{ minWidth: 0, mr: "auto", py: 0.5 }}>
                                    <Typography
                                        sx={{ overflowWrap: "anywhere" }}
                                    >
                                        {person.email}
                                        {isMe && " (tu)"}
                                    </Typography>
                                    {person.is_owner && (
                                        <Typography
                                            variant="body2"
                                            color="text.secondary"
                                        >
                                            Ha creato il viaggio
                                        </Typography>
                                    )}
                                </Box>
                                {!person.is_owner && (isOwner || isMe) && (
                                    <Button
                                        size="small"
                                        aria-label={
                                            isMe
                                                ? "Esci dal viaggio"
                                                : `Togli ${person.email}`
                                        }
                                        onClick={() => setRemoving(person)}
                                        sx={{ flexShrink: 0 }}
                                    >
                                        {isMe ? "Esci" : "Togli"}
                                    </Button>
                                )}
                            </Box>
                        );
                    })}
                </Box>
            )}
            {isOwner && <InviteLink trip={trip} />}

            {removing && (
                <ConfirmDialog
                    title={
                        leaving ? "Uscire dal viaggio?" : "Togliere la persona?"
                    }
                    confirmLabel={leaving ? "Esci" : "Togli"}
                    busy={removal.isPending}
                    onClose={() => setRemoving(null)}
                    onConfirm={() => removal.mutate(removing)}
                >
                    {leaving
                        ? "Non vedrai più i suoi contenuti. Quello che hai aggiunto resta agli altri."
                        : `${removing.email} non vedrà più il viaggio. Quello che ha aggiunto resta. Se il link d'invito è ancora attivo potrebbe rientrare: in quel caso disattivalo.`}
                </ConfirmDialog>
            )}
        </Stack>
    );
};
