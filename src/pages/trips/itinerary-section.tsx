import Add from "@mui/icons-material/Add";
import ArrowDownward from "@mui/icons-material/ArrowDownward";
import ArrowUpward from "@mui/icons-material/ArrowUpward";
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import EditOutlined from "@mui/icons-material/EditOutlined";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { useDelete, useInvalidate, useList, useUpdate } from "@refinedev/core";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { ConfirmDialog } from "../../components/confirm-dialog";
import { ListStatus } from "../../components/list-status";
import { ItineraryFormDialog } from "./itinerary-form-dialog";
import {
    formatDay,
    type ItineraryItem,
    todayIso,
    type Trip,
    tripDays,
} from "./types";

type Order = "time" | "manual";

/** Prima le attività con orario, poi le altre nella loro posizione manuale. */
const byTime = (a: ItineraryItem, b: ItineraryItem) => {
    if (a.time === b.time) return 0;
    if (!a.time) return 1;
    if (!b.time) return -1;
    return a.time < b.time ? -1 : 1;
};

export const ItinerarySection = ({ trip }: { trip: Trip }) => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [editing, setEditing] = useState<ItineraryItem | "new" | null>(null);
    const [deleting, setDeleting] = useState<ItineraryItem | null>(null);
    const [moving, setMoving] = useState(false);

    // La scelta dell'ordinamento è una preferenza di questo browser.
    const orderKey = `logbook:itinerary-order:${trip.id}`;
    const [order, setOrder] = useState<Order>(() =>
        localStorage.getItem(orderKey) === "manual" ? "manual" : "time",
    );

    const { result, query } = useList<ItineraryItem>({
        resource: "itinerary_items",
        pagination: { mode: "off" },
        filters: [{ field: "trip_id", operator: "eq", value: trip.id }],
        sorters: [
            { field: "sort_order", order: "asc" },
            { field: "created_at", order: "asc" },
        ],
        errorNotification: false,
    });
    const { mutate: remove, mutation: removal } = useDelete();
    const { mutateAsync: update } = useUpdate();
    const invalidate = useInvalidate();

    const items = result.data;
    const inTrip = (day: string) =>
        day >= trip.start_date && day <= trip.end_date;

    // Se le date del viaggio cambiano, i giorni esclusi che contengono attività
    // restano visibili, così nulla sparisce senza avviso.
    const days = useMemo(
        () =>
            [
                ...new Set([
                    ...tripDays(trip.start_date, trip.end_date),
                    ...items.map((item) => item.day),
                ]),
            ].sort(),
        [trip.start_date, trip.end_date, items],
    );

    const requested = searchParams.get("giorno");
    const today = todayIso();
    const day =
        requested && days.includes(requested)
            ? requested
            : inTrip(today)
              ? today
              : trip.start_date;
    const selectDay = (value: string) =>
        setSearchParams(
            { sezione: "itinerario", giorno: value },
            { replace: true },
        );

    const manualItems = items.filter((item) => item.day === day);
    const dayItems =
        order === "time" ? [...manualItems].sort(byTime) : manualItems;

    const nextSortOrder = (target: string) =>
        Math.max(
            -1,
            ...items
                .filter((item) => item.day === target)
                .map((item) => item.sort_order),
        ) + 1;

    const move = async (from: number, to: number) => {
        if (moving) return;
        setMoving(true);
        const reordered = [...manualItems];
        reordered.splice(to, 0, ...reordered.splice(from, 1));
        try {
            // Rinumera il giorno, scrivendo solo le posizioni cambiate.
            await Promise.all(
                reordered.flatMap((item, index) =>
                    item.sort_order === index
                        ? []
                        : update({
                              resource: "itinerary_items",
                              id: item.id,
                              values: { sort_order: index },
                              successNotification: false,
                              invalidates: [],
                          }),
                ),
            );
        } catch (error) {
            // Refine ha già mostrato la notifica di errore.
            console.error(error);
        } finally {
            await invalidate({
                resource: "itinerary_items",
                invalidates: ["list"],
            });
            setMoving(false);
        }
    };

    return (
        <Stack spacing={2}>
            <Tabs
                value={day}
                onChange={(_, value) => selectDay(value)}
                variant="scrollable"
                scrollButtons="auto"
                allowScrollButtonsMobile
                aria-label="Giorni del viaggio"
            >
                {days.map((value) => (
                    <Tab
                        key={value}
                        value={value}
                        label={formatDay(value)}
                        id={`day-${value}`}
                        aria-controls="giorno"
                        sx={{ textTransform: "none" }}
                    />
                ))}
            </Tabs>

            <Stack
                role="tabpanel"
                id="giorno"
                aria-labelledby={`day-${day}`}
                spacing={2}
            >
                {!inTrip(day) && (
                    <Alert severity="warning">
                        Questo giorno non rientra più nelle date del viaggio.
                        Modifica le attività per spostarle in un altro giorno.
                    </Alert>
                )}

                <Stack
                    direction="row"
                    useFlexGap
                    spacing={2}
                    sx={{
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                    }}
                >
                    <Button
                        variant="contained"
                        startIcon={<Add />}
                        disabled={!query.isSuccess || !inTrip(day)}
                        onClick={() => setEditing("new")}
                    >
                        Aggiungi attività
                    </Button>
                    <ToggleButtonGroup
                        exclusive
                        size="small"
                        value={order}
                        onChange={(_, value: Order | null) => {
                            if (!value) return;
                            setOrder(value);
                            localStorage.setItem(orderKey, value);
                        }}
                        aria-label="Ordinamento delle attività"
                    >
                        <ToggleButton value="time">Per orario</ToggleButton>
                        <ToggleButton value="manual">Manuale</ToggleButton>
                    </ToggleButtonGroup>
                </Stack>

                <ListStatus
                    query={query}
                    count={dayItems.length}
                    empty="Nessuna attività per questo giorno."
                    error="Non è stato possibile caricare l'itinerario."
                />

                {dayItems.map((item, index) => (
                    <Card key={item.id} variant="outlined" sx={{ p: 2 }}>
                        <Stack
                            direction={{ xs: "column", sm: "row" }}
                            spacing={{ xs: 1, sm: 2 }}
                        >
                            {item.time && (
                                <Typography
                                    color="primary"
                                    sx={{
                                        fontWeight: 700,
                                        lineHeight: 1.6,
                                        fontSize: "1.25rem",
                                    }}
                                >
                                    {item.time.slice(0, 5)}
                                </Typography>
                            )}
                            <Box
                                sx={{
                                    flexGrow: 1,
                                    minWidth: 0,
                                    overflowWrap: "anywhere",
                                }}
                            >
                                <Typography variant="h6" component="h2">
                                    {item.title}
                                </Typography>
                                {item.location && (
                                    <Stack
                                        direction="row"
                                        spacing={0.5}
                                        sx={{ color: "text.secondary" }}
                                    >
                                        <PlaceOutlined fontSize="small" />
                                        <Typography
                                            variant="body2"
                                            sx={{ minWidth: 0 }}
                                        >
                                            {item.location}
                                        </Typography>
                                    </Stack>
                                )}
                                {item.notes && (
                                    <Typography
                                        sx={{ mt: 1, whiteSpace: "pre-wrap" }}
                                    >
                                        {item.notes}
                                    </Typography>
                                )}
                            </Box>
                            <Stack
                                direction="row"
                                sx={{
                                    flexShrink: 0,
                                    alignSelf: {
                                        xs: "flex-end",
                                        sm: "flex-start",
                                    },
                                }}
                            >
                                {order === "manual" && dayItems.length > 1 && (
                                    <>
                                        <IconButton
                                            aria-label={`Sposta su «${item.title}»`}
                                            disabled={index === 0}
                                            onClick={() =>
                                                move(index, index - 1)
                                            }
                                        >
                                            <ArrowUpward />
                                        </IconButton>
                                        <IconButton
                                            aria-label={`Sposta giù «${item.title}»`}
                                            disabled={
                                                index === dayItems.length - 1
                                            }
                                            onClick={() =>
                                                move(index, index + 1)
                                            }
                                        >
                                            <ArrowDownward />
                                        </IconButton>
                                    </>
                                )}
                                <IconButton
                                    aria-label={`Modifica «${item.title}»`}
                                    onClick={() => setEditing(item)}
                                >
                                    <EditOutlined />
                                </IconButton>
                                <IconButton
                                    color="error"
                                    aria-label={`Elimina «${item.title}»`}
                                    onClick={() => setDeleting(item)}
                                >
                                    <DeleteOutline />
                                </IconButton>
                            </Stack>
                        </Stack>
                    </Card>
                ))}
            </Stack>

            {editing && (
                <ItineraryFormDialog
                    trip={trip}
                    day={day}
                    item={editing === "new" ? undefined : editing}
                    nextSortOrder={nextSortOrder}
                    onSaved={(savedDay) => {
                        setEditing(null);
                        selectDay(savedDay);
                    }}
                    onClose={() => setEditing(null)}
                />
            )}
            {deleting && (
                <ConfirmDialog
                    title="Eliminare l'attività?"
                    busy={removal.isPending}
                    onClose={() => setDeleting(null)}
                    onConfirm={() =>
                        remove(
                            { resource: "itinerary_items", id: deleting.id },
                            { onSuccess: () => setDeleting(null) },
                        )
                    }
                >
                    «{deleting.title}» verrà eliminata definitivamente.
                </ConfirmDialog>
            )}
        </Stack>
    );
};
