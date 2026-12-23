import Add from "@mui/icons-material/Add";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { useList } from "@refinedev/core";
import { useState } from "react";
import { Link } from "react-router";
import { ListStatus } from "../../components/list-status";
import { NotebookCover } from "../../components/paper";
import { useSignedUrls } from "../../lib/storage";
import { HEADING_FONT, TRIP_COLORS } from "../../theme";
import { TripFormDialog } from "./trip-form-dialog";
import { formatTripDates, type Trip, TRIP_SELECT } from "./types";

export const TripList = () => {
    const [creating, setCreating] = useState(false);
    const { result, query } = useList<Trip>({
        resource: "trips",
        pagination: { mode: "off" },
        sorters: [{ field: "start_date", order: "desc" }],
        meta: { select: TRIP_SELECT },
        errorNotification: false,
    });
    const { data: urls } = useSignedUrls(
        "photos",
        result.data.flatMap(({ cover }) => (cover ? [cover.storage_path] : [])),
    );

    return (
        <Box component="main" sx={{ px: { xs: 2, sm: 3 }, pt: 2, pb: 6 }}>
            <Box
                sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 1.5,
                    mb: 3,
                }}
            >
                <Typography variant="h4" component="h1">
                    I miei viaggi
                </Typography>
                <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => setCreating(true)}
                >
                    Nuovo viaggio
                </Button>
            </Box>

            <ListStatus
                query={query}
                count={result.data.length}
                empty="Non hai ancora viaggi. Crea il primo per iniziare."
                error="Non è stato possibile caricare i viaggi."
            />

            <Box
                sx={{
                    display: "grid",
                    gap: { xs: 2, sm: 4 },
                    gridTemplateColumns: {
                        xs: "repeat(2, minmax(0, 1fr))",
                        sm: "repeat(auto-fill, minmax(210px, 1fr))",
                    },
                }}
            >
                {result.data.map((trip) => {
                    const { cloth, text } = TRIP_COLORS[trip.color];
                    return (
                        <Box
                            key={trip.id}
                            component={Link}
                            to={`/trips/${trip.id}`}
                            sx={{
                                color: "inherit",
                                textDecoration: "none",
                                borderRadius: 1,
                                transition: "transform .18s",
                                "&:hover": {
                                    transform: "translateY(-4px) rotate(-.6deg)",
                                },
                            }}
                        >
                            <NotebookCover
                                color={{ main: cloth, contrastText: text }}
                                photoUrl={
                                    trip.cover
                                        ? urls?.[trip.cover.storage_path]
                                        : undefined
                                }
                                sx={{
                                    aspectRatio: { xs: "5 / 8", sm: "3 / 4" },
                                    height: "100%",
                                    width: "100%",
                                }}
                            >
                                <Typography
                                    variant="h6"
                                    component="h2"
                                    sx={{
                                        display: "-webkit-box",
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: "vertical",
                                        overflow: "hidden",
                                    }}
                                >
                                    {trip.name}
                                </Typography>
                                <Typography variant="body2" noWrap>
                                    {trip.destination}
                                </Typography>
                                <Typography
                                    sx={{
                                        mt: 0.5,
                                        fontFamily: HEADING_FONT,
                                        fontWeight: 700,
                                        fontSize: "1.05rem",
                                        lineHeight: 1.1,
                                        color: TRIP_COLORS[trip.color].accent,
                                    }}
                                >
                                    {formatTripDates(trip)}
                                </Typography>
                            </NotebookCover>
                        </Box>
                    );
                })}
            </Box>

            {creating && <TripFormDialog onClose={() => setCreating(false)} />}
        </Box>
    );
};
