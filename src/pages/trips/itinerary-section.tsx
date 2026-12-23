import Add from "@mui/icons-material/Add";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { useDelete, useInvalidate, useList, useUpdate } from "@refinedev/core";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { ConfirmDialog } from "../../components/confirm-dialog";
import { ListStatus } from "../../components/list-status";
import { ActivityRow } from "./activity-row";
import { DayLabel, DayLeaf } from "./day-leaf";
import { ItineraryFormDialog } from "./itinerary-form-dialog";
import {
    type Booking,
    formatDay,
    type ItineraryItem,
    todayIso,
    type Trip,
    tripDays,
} from "./types";
import { holderNames, isMine, useTripPeople } from "./use-trip-people";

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
    const { me, people } = useTripPeople(trip.id);
    const { result: bookings, query: bookingsQuery } = useList<Booking>({
        resource: "bookings",
        pagination: { mode: "off" },
        filters: [{ field: "trip_id", operator: "eq", value: trip.id }],
        sorters: [
            { field: "date", order: "asc" },
            { field: "time", order: "asc" },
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

    // Alloggi della notte: la partenza è il giorno del check-out.
    const stays = bookings.data.filter(
        (booking) =>
            booking.type === "accommodation" &&
            isMine(booking, me) &&
            booking.date &&
            booking.date <= day &&
            (booking.end_date ? day < booking.end_date : day === booking.date),
    );

    return (
        <Stack spacing={{ xs: 2, lg: 4 }}>
            <Tabs
                value={day}
                onChange={(_, value) => selectDay(value)}
                variant="scrollable"
                scrollButtons="auto"
                aria-label="Giorni del viaggio"
                // Il giorno scelto è già tutto colorato.
                slotProps={{ indicator: { sx: { display: "none" } } }}
                sx={{ borderBottom: 2, borderColor: "cloth.main" }}
            >
                {days.map((value) => (
                    <Tab
                        key={value}
                        value={value}
                        label={<DayLabel day={value} />}
                        id={`day-${value}`}
                        aria-label={formatDay(value)}
                        aria-controls="giorno"
                        sx={{
                            minWidth: 56,
                            px: 1,
                            py: 0.75,
                            borderRadius: "6px 6px 0 0",
                            color: "text.primary",
                            "&.Mui-selected": {
                                bgcolor: "cloth.main",
                                color: "cloth.contrastText",
                            },
                        }}
                    />
                ))}
            </Tabs>

            <Box
                role="tabpanel"
                id="giorno"
                aria-labelledby={`day-${day}`}
                sx={{
                    display: "grid",
                    gridTemplateColumns: {
                        xs: "minmax(0, 1fr)",
                        lg: "210px minmax(0, 1fr)",
                    },
                    columnGap: 5,
                    rowGap: 3,
                    alignItems: "start",
                }}
            >
                <Stack
                    spacing={2.5}
                    sx={{ position: { lg: "sticky" }, top: { lg: 24 } }}
                >
                    <DayLeaf trip={trip} day={day} stays={stays} />
                    <Stack
                        direction={{ xs: "row", lg: "column" }}
                        useFlexGap
                        spacing={1}
                        sx={{ flexWrap: "wrap" }}
                    >
                        <Button
                            variant="contained"
                            startIcon={<Add />}
                            disabled={!query.isSuccess || !inTrip(day)}
                            onClick={() => setEditing("new")}
                            sx={{ flexGrow: 1 }}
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
                            sx={{ flexGrow: 1, "& > *": { flex: 1 } }}
                        >
                            <ToggleButton
                                value="time"
                                sx={{ whiteSpace: "nowrap" }}
                            >
                                Per orario
                            </ToggleButton>
                            <ToggleButton value="manual">Manuale</ToggleButton>
                        </ToggleButtonGroup>
                    </Stack>
                </Stack>

                <Stack spacing={2} sx={{ minWidth: 0 }}>
                    {!inTrip(day) && (
                        <Alert severity="warning">
                            Questo giorno non rientra più nelle date del
                            viaggio. Modifica le attività per spostarle in un
                            altro giorno.
                        </Alert>
                    )}
                    <ListStatus
                        query={query}
                        count={dayItems.length}
                        empty="Nessuna attività per questo giorno."
                        error="Non è stato possibile caricare l'itinerario."
                    />
                    {bookingsQuery.isError && (
                        <Alert severity="error">
                            Non è stato possibile caricare i documenti
                            collegati.
                        </Alert>
                    )}
                    {dayItems.length > 0 && (
                        <Box
                            component="ol"
                            sx={{ listStyle: "none", m: 0, p: 0 }}
                        >
                            {dayItems.map((item, index) => (
                                <ActivityRow
                                    key={item.id}
                                    item={item}
                                    bookings={bookings.data}
                                    me={me}
                                    onMove={
                                        order === "manual" &&
                                        dayItems.length > 1
                                            ? {
                                                  up:
                                                      index > 0
                                                          ? () =>
                                                                move(
                                                                    index,
                                                                    index - 1,
                                                                )
                                                          : undefined,
                                                  down:
                                                      index <
                                                      dayItems.length - 1
                                                          ? () =>
                                                                move(
                                                                    index,
                                                                    index + 1,
                                                                )
                                                          : undefined,
                                              }
                                            : undefined
                                    }
                                    onEdit={() => setEditing(item)}
                                    onDelete={() => setDeleting(item)}
                                />
                            ))}
                        </Box>
                    )}
                </Stack>
            </Box>

            {editing && (
                <ItineraryFormDialog
                    trip={trip}
                    day={day}
                    item={editing === "new" ? undefined : editing}
                    bookings={bookingsQuery.isSuccess ? bookings.data : undefined}
                    holders={(booking) => holderNames(booking, people, me)}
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
