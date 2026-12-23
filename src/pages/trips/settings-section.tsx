import DeleteOutline from "@mui/icons-material/DeleteOutline";
import EditOutlined from "@mui/icons-material/EditOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useDelete, useGetIdentity, useNotification } from "@refinedev/core";
import { type ReactNode, useState } from "react";
import { useNavigate } from "react-router";
import { ConfirmDialog } from "../../components/confirm-dialog";
import { removeTripFiles } from "../../lib/storage";
import { PeopleSettings } from "./people-settings";
import { TripFormDialog } from "./trip-form-dialog";
import { formatTripDates, type Trip } from "./types";

const Block = ({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) => (
    <Box component="section" sx={{ borderTop: 1, borderColor: "divider", pt: 2 }}>
        <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
            {title}
        </Typography>
        {children}
    </Box>
);

export const SettingsSection = ({ trip }: { trip: Trip }) => {
    const navigate = useNavigate();
    const { data: me } = useGetIdentity<{ id: string }>();
    const { open: notify } = useNotification();
    const { mutate: remove, mutation: removal } = useDelete<Trip>();
    const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);

    const removeTrip = () =>
        remove(
            { resource: "trips", id: trip.id },
            {
                onSuccess: () => {
                    navigate("/trips", { replace: true });
                    removeTripFiles(trip).catch((error) => {
                        console.error(error);
                        notify?.({
                            type: "error",
                            message:
                                "Viaggio eliminato, ma alcuni file sono rimasti nell'archivio",
                        });
                    });
                },
            },
        );

    return (
        <Stack spacing={4} sx={{ maxWidth: 640 }}>
            <Block title="Dettagli">
                <Typography sx={{ overflowWrap: "anywhere" }}>
                    {trip.destination}, {formatTripDates(trip)}
                </Typography>
                <Typography color="text.secondary" sx={{ mb: 1.5 }}>
                    Spese in {trip.currency}
                </Typography>
                <Button
                    variant="outlined"
                    startIcon={<EditOutlined />}
                    onClick={() => setDialog("edit")}
                >
                    Modifica
                </Button>
            </Block>

            <Block title="Partecipanti">
                <PeopleSettings trip={trip} />
            </Block>

            {me?.id === trip.owner_id && (
                <Block title="Elimina viaggio">
                    <Typography sx={{ mb: 1.5 }}>
                        Cancella per tutti i partecipanti documenti, foto,
                        itinerario, spese e diario. Non si può annullare.
                    </Typography>
                    <Button
                        variant="outlined"
                        color="error"
                        startIcon={<DeleteOutline />}
                        onClick={() => setDialog("delete")}
                    >
                        Elimina viaggio
                    </Button>
                </Block>
            )}

            {dialog === "edit" && (
                <TripFormDialog trip={trip} onClose={() => setDialog(null)} />
            )}
            {dialog === "delete" && (
                <ConfirmDialog
                    title="Eliminare il viaggio?"
                    busy={removal.isPending}
                    onClose={() => setDialog(null)}
                    onConfirm={removeTrip}
                >
                    «{trip.name}» e tutti i suoi contenuti verranno eliminati
                    definitivamente, per tutti i partecipanti.
                </ConfirmDialog>
            )}
        </Stack>
    );
};
