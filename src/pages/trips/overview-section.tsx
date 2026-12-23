import ArrowForward from "@mui/icons-material/ArrowForward";
import OpenInNew from "@mui/icons-material/OpenInNew";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import SettingsOutlined from "@mui/icons-material/SettingsOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import { useTheme } from "@mui/material/styles";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useGetIdentity, useList } from "@refinedev/core";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { NotebookCover, Stamp, Tape } from "../../components/paper";
import { formatMoney } from "../../lib/money";
import { useSignedUrls } from "../../lib/storage";
import { CARD, PAPER } from "../../theme";
import { ActivityDocuments } from "./activity-documents";
import { AddPhotosButton } from "./add-photos-button";
import type { SectionKey } from "./section-tabs";
import { TaskList } from "./task-list";
import { bookingKind } from "./transport";
import {
    type Booking,
    formatBookingWhen,
    formatDay,
    formatTripDates,
    type ItineraryItem,
    type Photo,
    smallPath,
    todayIso,
    type Trip,
    type TripTask,
    tripDays,
} from "./types";
import { useExpenses } from "./use-expenses";
import { isMine } from "./use-trip-people";

const tripPhase = ({ start_date, end_date }: Trip, today: string) => {
    if (today > end_date) return "Viaggio concluso";
    if (today < start_date) {
        const days = tripDays(today, start_date).length - 1;
        return days === 1 ? "Si parte domani" : `Si parte tra ${days} giorni`;
    }
    return `Giorno ${tripDays(start_date, today).length} di ${tripDays(start_date, end_date).length}`;
};

/** Prima attività non ancora iniziata; quelle senza orario valgono tutto il giorno. */
const nextActivity = (items: ItineraryItem[], today: string) => {
    const now = new Date().toTimeString().slice(0, 5);
    const key = (item: ItineraryItem) => `${item.day} ${item.time ?? "99"}`;
    return items
        .filter(
            ({ day, time }) =>
                day > today || (day === today && (!time || time >= now)),
        )
        .sort((a, b) => key(a).localeCompare(key(b)))[0];
};

type Status = { isLoading: boolean; isError: boolean };

const Block = ({
    title,
    section,
    link,
    order,
    status,
    children,
}: {
    title: string;
    /** Sezione a cui porta il pulsante, se il blocco ne ha una. */
    section?: SectionKey;
    link?: string;
    order: number;
    status: Status;
    children: ReactNode;
}) => (
    <Box
        component="section"
        sx={{ order, borderTop: 1, borderColor: "divider", pt: 1.5 }}
    >
        <Stack
            direction="row"
            sx={{ justifyContent: "space-between", alignItems: "center" }}
        >
            <Typography variant="h6" component="h2">
                {title}
            </Typography>
            {section && (
                <Button
                    component={Link}
                    to={`?sezione=${section}`}
                    size="small"
                    endIcon={<ArrowForward />}
                    sx={{ mr: -1, flexShrink: 0, fontSize: "1.1rem" }}
                >
                    {link}
                </Button>
            )}
        </Stack>
        {status.isLoading ? (
            <Skeleton height={56} />
        ) : status.isError ? (
            <Alert severity="error">Contenuto non raggiungibile.</Alert>
        ) : (
            children
        )}
    </Box>
);

const Empty = ({ children }: { children: ReactNode }) => (
    <Typography color="text.secondary">{children}</Typography>
);

export const OverviewSection = ({ trip }: { trip: Trip }) => {
    const { palette } = useTheme();
    const { data: me } = useGetIdentity<{ id: string }>();
    const today = todayIso();
    const list = {
        pagination: { mode: "off" as const },
        filters: [
            { field: "trip_id", operator: "eq" as const, value: trip.id },
        ],
        errorNotification: false as const,
    };
    const items = useList<ItineraryItem>({
        ...list,
        resource: "itinerary_items",
        sorters: [
            { field: "sort_order", order: "asc" },
            { field: "created_at", order: "asc" },
        ],
    });
    const bookings = useList<Booking>({
        ...list,
        resource: "bookings",
        sorters: [
            { field: "date", order: "asc" },
            { field: "time", order: "asc" },
        ],
    });
    const photos = useList<Photo>({
        ...list,
        resource: "photos",
        sorters: [{ field: "created_at", order: "asc" }],
    });
    const tasks = useList<TripTask>({ ...list, resource: "trip_tasks" });
    const { expenses, total, transfers, nameOf, status } = useExpenses(trip);

    const next = nextActivity(items.result.data, today);
    // I propri documenti di oggi; se non ce ne sono, quelli della prossima data utile.
    const upcoming = bookings.result.data.filter(
        (booking) =>
            booking.date && booking.date >= today && isMine(booking, me),
    );
    const documents = upcoming.filter(({ date }) => date === upcoming[0].date);
    const recent = photos.result.data.slice(-4).reverse();

    const { data: documentUrls } = useSignedUrls(
        "bookings",
        documents.flatMap(({ storage_path }) => storage_path ?? []),
    );
    const { data: photoUrls } = useSignedUrls("photos", [
        ...recent.map(smallPath),
        ...(trip.cover ? [trip.cover.storage_path] : []),
    ]);

    // Da tablet in su sono due pagine; sul telefono una colonna, con `order` a
    // stabilire la sequenza.
    const page = {
        display: { xs: "contents", md: "flex" },
        flexDirection: "column",
        gap: 3,
        minWidth: 0,
    };

    return (
        <Box
            sx={{
                display: { xs: "flex", md: "grid" },
                flexDirection: "column",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 3,
                columnGap: 10,
            }}
        >
            <Box sx={page}>
                <NotebookCover
                    color={palette.cloth}
                    photoUrl={
                        trip.cover
                            ? photoUrls?.[trip.cover.storage_path]
                            : undefined
                    }
                    sx={{
                        order: 0,
                        minHeight: trip.cover ? undefined : 200,
                        aspectRatio: trip.cover ? "1" : undefined,
                        maxHeight: "min(460px, 85dvh)",
                    }}
                >
                    <Typography variant="h5" component="h1">
                        {trip.name}
                    </Typography>
                    <Typography sx={{ mb: 1 }}>{trip.destination}</Typography>
                    <Stamp>{formatTripDates(trip)}</Stamp>
                </NotebookCover>

                <Stack
                    direction="row"
                    sx={{
                        order: 1,
                        alignItems: "center",
                        mt: -1.5,
                    }}
                >
                    <Typography
                        variant="subtitle1"
                        component="p"
                        sx={{ mr: "auto" }}
                    >
                        {tripPhase(trip, today)}
                    </Typography>
                    <Tooltip title="Impostazioni del viaggio">
                        <IconButton
                            component={Link}
                            to="?sezione=impostazioni"
                            aria-label="Impostazioni del viaggio"
                            color="inherit"
                        >
                            <SettingsOutlined />
                        </IconButton>
                    </Tooltip>
                </Stack>

                <AddPhotosButton
                    trip={trip}
                    sx={{
                        order: { xs: 9, sm: 2 },
                        // Sul telefono è sempre a portata di pollice.
                        position: { xs: "sticky", sm: "static" },
                        bottom: 0,
                        mt: { xs: "auto", sm: 0 },
                        pt: { xs: 3, sm: 0 },
                        pb: {
                            xs: "max(12px, env(safe-area-inset-bottom))",
                            sm: 0,
                        },
                        // La carta sfuma i contenuti che passano sotto al pulsante.
                        background: {
                            xs: `linear-gradient(transparent, ${PAPER} 24px)`,
                            sm: "none",
                        },
                        zIndex: 2,
                    }}
                />

                <Block
                    title="Ultime foto"
                    section="foto"
                    link="Tutte"
                    order={6}
                    status={photos.query}
                >
                    {recent.length === 0 ? (
                        <Empty>Le foto che aggiungi compaiono qui.</Empty>
                    ) : (
                        <Box
                            sx={{
                                display: "grid",
                                gridTemplateColumns:
                                    "repeat(2, minmax(0, 1fr))",
                                gap: 2.5,
                                pt: 1.5,
                            }}
                        >
                            {recent.map((photo, index) => (
                                <Box
                                    key={photo.id}
                                    sx={{
                                        position: "relative",
                                        p: 0.75,
                                        bgcolor: CARD,
                                        boxShadow:
                                            "0 1px 4px rgba(50,40,20,.3)",
                                        transform: `rotate(${[-1.4, 1, 0.8, -1][index]}deg)`,
                                    }}
                                >
                                    <Tape sx={{ width: 56, height: 20 }} />
                                    <Box
                                        component="img"
                                        src={photoUrls?.[smallPath(photo)]}
                                        alt=""
                                        sx={{
                                            display: "block",
                                            width: "100%",
                                            aspectRatio: "4 / 3",
                                            objectFit: "cover",
                                            bgcolor: "action.hover",
                                        }}
                                    />
                                </Box>
                            ))}
                        </Box>
                    )}
                </Block>
            </Box>

            <Box sx={page}>
                <Block
                    title="Prossima attività"
                    section="itinerario"
                    link="Itinerario"
                    order={3}
                    status={items.query}
                >
                    {next ? (
                        <Stack
                            direction="row"
                            spacing={2}
                            sx={{ alignItems: "flex-start", pt: 0.5 }}
                        >
                            <Stamp sx={{ flexShrink: 0, textAlign: "center" }}>
                                {next.day === today
                                    ? "Oggi"
                                    : formatDay(next.day)}
                                {next.time && (
                                    <Box sx={{ fontSize: "1.6rem" }}>
                                        {next.time.slice(0, 5)}
                                    </Box>
                                )}
                            </Stamp>
                            <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
                                <Typography sx={{ fontWeight: 700 }}>
                                    {next.title}
                                </Typography>
                                {next.location && (
                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                    >
                                        <PlaceOutlined
                                            sx={{
                                                fontSize: "1.1em",
                                                verticalAlign: "text-bottom",
                                                mr: 0.5,
                                            }}
                                        />
                                        {next.location}
                                    </Typography>
                                )}
                                <ActivityDocuments
                                    item={next}
                                    bookings={bookings.result.data}
                                    me={me}
                                />
                            </Box>
                        </Stack>
                    ) : (
                        <Empty>Nessuna attività in programma.</Empty>
                    )}
                </Block>

                <Block
                    title={
                        documents[0]?.date === today
                            ? "Documenti di oggi"
                            : "Prossimi documenti"
                    }
                    section="documenti"
                    link="Tutti"
                    order={4}
                    status={bookings.query}
                >
                    {documents.length === 0 ? (
                        <Empty>Nessun documento con una data in arrivo.</Empty>
                    ) : (
                        <Stack spacing={1}>
                            {documents.map((booking) => {
                                const { storage_path } = booking;
                                const url =
                                    storage_path && documentUrls?.[storage_path];
                                const { Icon, label } = bookingKind(booking);
                                return (
                                    <Button
                                        key={booking.id}
                                        variant="outlined"
                                        startIcon={<Icon />}
                                        endIcon={
                                            storage_path ? (
                                                <OpenInNew />
                                            ) : (
                                                <ArrowForward />
                                            )
                                        }
                                        {...(!storage_path
                                            ? {
                                                  // Senza file si aprono i dettagli.
                                                  component: Link,
                                                  to: "?sezione=documenti",
                                              }
                                            : url
                                              ? {
                                                    href: url,
                                                    target: "_blank",
                                                    rel: "noopener noreferrer",
                                                }
                                              : { disabled: true })}
                                        sx={{
                                            justifyContent: "space-between",
                                            textAlign: "left",
                                            bgcolor: "background.paper",
                                        }}
                                    >
                                        <Box
                                            sx={{
                                                minWidth: 0,
                                                mr: "auto",
                                                overflowWrap: "anywhere",
                                            }}
                                        >
                                            {booking.title}
                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                            >
                                                {label}
                                                {" · "}
                                                {formatBookingWhen(booking)}
                                            </Typography>
                                        </Box>
                                    </Button>
                                );
                            })}
                        </Stack>
                    )}
                </Block>

                <Block title="Da fare" order={4} status={tasks.query}>
                    <TaskList tripId={trip.id} tasks={tasks.result.data} />
                </Block>

                <Block
                    title="Spese"
                    section="spese"
                    link="Dettagli"
                    order={5}
                    status={status}
                >
                    {expenses.length === 0 ? (
                        <Empty>Nessuna spesa registrata.</Empty>
                    ) : (
                        <>
                            <Typography variant="h5" component="p">
                                {formatMoney(total, trip.currency)}
                            </Typography>
                            {transfers.length === 0 ? (
                                <Empty>Siete tutti in pari.</Empty>
                            ) : (
                                transfers.slice(0, 3).map((transfer) => (
                                    <Typography
                                        key={`${transfer.from}-${transfer.to}`}
                                        sx={{ overflowWrap: "anywhere" }}
                                    >
                                        {nameOf(transfer.from)} deve{" "}
                                        <strong>
                                            {formatMoney(
                                                transfer.cents,
                                                trip.currency,
                                            )}
                                        </strong>{" "}
                                        a {nameOf(transfer.to)}
                                    </Typography>
                                ))
                            )}
                            {transfers.length > 3 && (
                                <Empty>
                                    e altri {transfers.length - 3} rimborsi
                                </Empty>
                            )}
                        </>
                    )}
                </Block>
            </Box>
        </Box>
    );
};
