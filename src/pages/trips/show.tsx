import ArrowBack from "@mui/icons-material/ArrowBack";
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import EditOutlined from "@mui/icons-material/EditOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useDelete, useNotification, useOne } from "@refinedev/core";
import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { ConfirmDialog } from "../../components/confirm-dialog";
import { removeTripFiles } from "../../lib/storage";
import { BookingsSection } from "./bookings-section";
import { ExpensesSection } from "./expenses-section";
import { ItinerarySection } from "./itinerary-section";
import { PhotosSection } from "./photos-section";
import { TripFormDialog } from "./trip-form-dialog";
import { formatTripDates, type Trip } from "./types";

const SECTIONS = [
    { key: "biglietti", label: "Biglietti" },
    { key: "pernottamenti", label: "Pernottamenti" },
    { key: "foto", label: "Foto" },
    { key: "itinerario", label: "Itinerario" },
    { key: "spese", label: "Spese" },
    { key: "diario", label: "Diario" },
];

const SectionContent = ({ section, trip }: { section: string; trip: Trip }) => {
    switch (section) {
        case "biglietti":
            return <BookingsSection key={section} trip={trip} type="ticket" />;
        case "pernottamenti":
            return (
                <BookingsSection
                    key={section}
                    trip={trip}
                    type="accommodation"
                />
            );
        case "foto":
            return <PhotosSection trip={trip} />;
        case "itinerario":
            return <ItinerarySection trip={trip} />;
        case "spese":
            return <ExpensesSection trip={trip} />;
        default:
            return (
                <Typography
                    color="text.secondary"
                    sx={{ textAlign: "center", py: 3 }}
                >
                    Sezione in arrivo.
                </Typography>
            );
    }
};

export const TripShow = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
    const { result: trip, query } = useOne<Trip>({
        resource: "trips",
        id,
        errorNotification: false,
    });
    const { mutate: remove, mutation: removal } = useDelete<Trip>();
    const { open: notify } = useNotification();

    const removeTrip = (target: Trip) =>
        remove(
            { resource: "trips", id: target.id },
            {
                onSuccess: () => {
                    navigate("/trips", { replace: true });
                    removeTripFiles(target).catch((error) => {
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

    const section =
        SECTIONS.find(({ key }) => key === searchParams.get("sezione")) ??
        SECTIONS[0];

    const back = (
        <Button component={Link} to="/trips" startIcon={<ArrowBack />}>
            I miei viaggi
        </Button>
    );

    if (query.isLoading) {
        return (
            <Box sx={{ textAlign: "center", py: 6 }}>
                <CircularProgress />
            </Box>
        );
    }

    if (!trip) {
        return (
            <Stack spacing={2} alignItems="flex-start">
                {back}
                <Alert severity="error" sx={{ width: "100%" }}>
                    Viaggio non trovato o non raggiungibile.
                </Alert>
            </Stack>
        );
    }

    return (
        <>
            {back}
            <Stack
                direction={{ xs: "column", sm: "row" }}
                justifyContent="space-between"
                spacing={2}
                sx={{ mt: 1, mb: 2 }}
            >
                <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
                    <Typography variant="h5" component="h1">
                        {trip.name}
                    </Typography>
                    <Typography color="text.secondary">
                        {trip.destination} · {formatTripDates(trip)}
                    </Typography>
                </Box>
                <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                    <Button
                        startIcon={<EditOutlined />}
                        onClick={() => setDialog("edit")}
                    >
                        Modifica
                    </Button>
                    <Button
                        color="error"
                        startIcon={<DeleteOutline />}
                        onClick={() => setDialog("delete")}
                    >
                        Elimina
                    </Button>
                </Stack>
            </Stack>

            <Tabs
                value={section.key}
                onChange={(_, key) =>
                    setSearchParams({ sezione: key }, { replace: true })
                }
                variant="scrollable"
                allowScrollButtonsMobile
                aria-label="Sezioni del viaggio"
                sx={{ borderBottom: 1, borderColor: "divider" }}
            >
                {SECTIONS.map(({ key, label }) => (
                    <Tab
                        key={key}
                        value={key}
                        label={label}
                        id={`tab-${key}`}
                        aria-controls="sezione"
                    />
                ))}
            </Tabs>
            <Box
                role="tabpanel"
                id="sezione"
                aria-labelledby={`tab-${section.key}`}
                sx={{ py: 3 }}
            >
                <SectionContent section={section.key} trip={trip} />
            </Box>

            {dialog === "edit" && (
                <TripFormDialog trip={trip} onClose={() => setDialog(null)} />
            )}

            {dialog === "delete" && (
                <ConfirmDialog
                    title="Eliminare il viaggio?"
                    busy={removal.isPending}
                    onClose={() => setDialog(null)}
                    onConfirm={() => removeTrip(trip)}
                >
                    «{trip.name}» e tutti i suoi contenuti verranno eliminati
                    definitivamente.
                </ConfirmDialog>
            )}
        </>
    );
};
