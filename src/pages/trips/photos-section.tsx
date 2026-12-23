import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useList, useUpdateMany } from "@refinedev/core";
import { useState } from "react";
import { ConfirmDialog } from "../../components/confirm-dialog";
import { ListStatus } from "../../components/list-status";
import { useSignedUrls } from "../../lib/storage";
import { AddPhotosButton } from "./add-photos-button";
import { AlbumPage } from "./album-page";
import { DaySelect, PhotoViewer } from "./photo-viewer";
import { DayLabel } from "./day-leaf";
import {
    formatDay,
    type Photo,
    type PhotoSection,
    smallPath,
    type Trip,
    tripDays,
} from "./types";
import { useDeleteWithFile } from "./use-delete-with-file";

/** In ordine di scatto; quelle senza data, o senza ora nel loro giorno, in fondo. */
const byShot = (a: Photo, b: Photo) => {
    const key = ({ day, time, created_at }: Photo) =>
        `${day ?? "9999"} ${time ?? "99"} ${created_at}`;
    return key(a) < key(b) ? -1 : 1;
};

export const PhotosSection = ({ trip }: { trip: Trip }) => {
    const [openedId, setOpenedId] = useState<string | null>(null);
    const [confirming, setConfirming] = useState(false);
    /** Foto selezionate; assente se non si sta selezionando. */
    const [selected, setSelected] = useState<Set<string>>();
    const { remove, isPending } = useDeleteWithFile("photos");
    const { mutate: updateMany, mutation: moving } = useUpdateMany();
    const list = {
        pagination: { mode: "off" as const },
        filters: [
            { field: "trip_id", operator: "eq" as const, value: trip.id },
        ],
        errorNotification: false as const,
    };
    const { result, query } = useList<Photo>({ ...list, resource: "photos" });
    const { result: sections, query: sectionsQuery } = useList<PhotoSection>({
        ...list,
        resource: "photo_sections",
    });
    const photos = [...result.data].sort(byShot);
    const { data: urls, isError: urlsFailed } = useSignedUrls(
        "photos",
        photos.map(smallPath),
    );

    const pages = [...new Set(photos.map(({ day }) => day))];
    // Una foto può essere stata scattata anche prima o dopo il viaggio.
    const days = [
        ...new Set([
            ...tripDays(trip.start_date, trip.end_date),
            ...pages.filter((day) => day !== null),
        ]),
    ].sort();
    const index = photos.findIndex(({ id }) => id === openedId);
    const opened = photos[index];

    const move = (ids: string[], day: string | null, onSuccess?: () => void) =>
        updateMany(
            {
                resource: "photos",
                ids,
                values: { day },
                successNotification: false,
            },
            { onSuccess },
        );

    const toggle = ({ id }: Photo) => {
        const next = new Set(selected);
        if (!next.delete(id)) next.add(id);
        setSelected(next);
    };

    return (
        <Stack spacing={3}>
            {selected ? (
                <Box
                    role="group"
                    aria-label="Foto selezionate"
                    sx={{
                        // Resta a portata mentre si scorre l'album.
                        position: "sticky",
                        top: 8,
                        zIndex: 4,
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: 1.5,
                        p: 1.5,
                        bgcolor: "background.paper",
                        borderRadius: 1,
                        boxShadow: "0 2px 10px rgba(50,40,20,.4)",
                    }}
                >
                    <Typography sx={{ fontWeight: 700 }} aria-live="polite">
                        {selected.size === 0
                            ? "Tocca le foto da spostare"
                            : selected.size === 1
                              ? "1 foto scelta"
                              : `${selected.size} foto scelte`}
                    </Typography>
                    <DaySelect
                        label="Sposta in"
                        days={days}
                        disabled={selected.size === 0 || moving.isPending}
                        onChange={(day) =>
                            move([...selected], day, () =>
                                setSelected(undefined),
                            )
                        }
                    />
                    <Button
                        onClick={() => setSelected(undefined)}
                        disabled={moving.isPending}
                    >
                        Annulla
                    </Button>
                </Box>
            ) : (
                <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
                    <AddPhotosButton
                        trip={trip}
                        sx={{ flexGrow: { xs: 1, sm: 0 } }}
                    />
                    {photos.length > 0 && (
                        <Button
                            size="large"
                            onClick={() => setSelected(new Set())}
                            sx={{ alignSelf: "flex-end" }}
                        >
                            Seleziona
                        </Button>
                    )}
                </Stack>
            )}

            {pages.length > 1 && (
                <Box
                    component="nav"
                    aria-label="Giorni dell'album"
                    sx={{
                        display: "flex",
                        gap: 0.5,
                        overflowX: "auto",
                        borderBottom: 2,
                        borderColor: "cloth.main",
                    }}
                >
                    {pages.map((day) => (
                        <ButtonBase
                            key={day ?? "none"}
                            aria-label={
                                day ? `Vai a ${formatDay(day)}` : "Vai a senza data"
                            }
                            onClick={() =>
                                document
                                    .getElementById(`album-${day ?? "none"}`)
                                    ?.scrollIntoView({ behavior: "smooth" })
                            }
                            sx={{
                                flexShrink: 0,
                                minWidth: 56,
                                px: 1,
                                py: 0.75,
                                borderRadius: "6px 6px 0 0",
                                "&:hover": { bgcolor: "action.hover" },
                                "&:focus-visible": { outlineOffset: -3 },
                            }}
                        >
                            {day ? (
                                <DayLabel day={day} />
                            ) : (
                                <Typography variant="subtitle1" component="span">
                                    Senza data
                                </Typography>
                            )}
                        </ButtonBase>
                    ))}
                </Box>
            )}

            <ListStatus
                query={query}
                count={photos.length}
                empty="L'album è vuoto: le foto che aggiungi si dispongono da sole, giorno per giorno."
                error="Non è stato possibile caricare le foto."
            />
            {urlsFailed && (
                <Alert severity="error">
                    Le foto non sono raggiungibili in questo momento.
                </Alert>
            )}
            {sectionsQuery.isError && (
                <Alert severity="error">
                    Non è stato possibile caricare i titoli dell'album.
                </Alert>
            )}

            {pages.map((day) => (
                <AlbumPage
                    key={day ?? "none"}
                    tripId={trip.id}
                    day={day}
                    section={sections.data.find((item) => item.day === day)}
                    photos={photos.filter((photo) => photo.day === day)}
                    urls={urls}
                    selected={selected}
                    onPhoto={
                        selected ? toggle : (photo) => setOpenedId(photo.id)
                    }
                />
            ))}

            {opened && (
                <PhotoViewer
                    photo={opened}
                    thumb={urls?.[smallPath(opened)]}
                    days={days}
                    busy={moving.isPending}
                    onPrevious={
                        index > 0
                            ? () => setOpenedId(photos[index - 1].id)
                            : undefined
                    }
                    onNext={
                        index < photos.length - 1
                            ? () => setOpenedId(photos[index + 1].id)
                            : undefined
                    }
                    onDay={(day) => move([opened.id], day)}
                    onDelete={() => setConfirming(true)}
                    onClose={() => setOpenedId(null)}
                />
            )}
            {opened && confirming && (
                <ConfirmDialog
                    title="Eliminare la foto?"
                    busy={isPending}
                    onClose={() => setConfirming(false)}
                    onConfirm={() =>
                        remove(opened, () => {
                            setConfirming(false);
                            setOpenedId(null);
                        })
                    }
                >
                    La foto verrà eliminata definitivamente.
                </ConfirmDialog>
            )}
        </Stack>
    );
};
