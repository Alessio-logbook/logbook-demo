import Add from "@mui/icons-material/Add";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useList } from "@refinedev/core";
import { useState } from "react";
import { Link } from "react-router";
import { TripFormDialog } from "./trip-form-dialog";
import { formatTripDates, type Trip } from "./types";

export const TripList = () => {
    const [creating, setCreating] = useState(false);
    const { result, query } = useList<Trip>({
        resource: "trips",
        pagination: { mode: "off" },
        sorters: [{ field: "start_date", order: "desc" }],
        errorNotification: false,
    });

    return (
        <>
            <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mb: 3 }}
            >
                <Typography variant="h5" component="h1">
                    I miei viaggi
                </Typography>
                <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => setCreating(true)}
                >
                    Nuovo viaggio
                </Button>
            </Stack>

            {query.isLoading && (
                <Box sx={{ textAlign: "center", py: 6 }}>
                    <CircularProgress />
                </Box>
            )}

            {query.isError && (
                <Alert
                    severity="error"
                    action={
                        <Button
                            color="inherit"
                            size="small"
                            onClick={() => query.refetch()}
                        >
                            Riprova
                        </Button>
                    }
                >
                    Non è stato possibile caricare i viaggi.
                </Alert>
            )}

            {query.isSuccess && result.data.length === 0 && (
                <Typography
                    color="text.secondary"
                    sx={{ textAlign: "center", py: 6 }}
                >
                    Non hai ancora viaggi. Crea il primo per iniziare.
                </Typography>
            )}

            <Box
                sx={{
                    display: "grid",
                    gap: 2,
                    gridTemplateColumns: {
                        xs: "minmax(0, 1fr)",
                        sm: "repeat(2, minmax(0, 1fr))",
                        md: "repeat(3, minmax(0, 1fr))",
                    },
                }}
            >
                {result.data.map((trip) => (
                    <Card key={trip.id}>
                        <CardActionArea
                            component={Link}
                            to={`/trips/${trip.id}`}
                            sx={{ height: "100%" }}
                        >
                            <CardContent>
                                <Typography variant="h6" component="h2" noWrap>
                                    {trip.name}
                                </Typography>
                                <Typography noWrap>
                                    {trip.destination}
                                </Typography>
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    {formatTripDates(trip)}
                                </Typography>
                            </CardContent>
                        </CardActionArea>
                    </Card>
                ))}
            </Box>

            {creating && <TripFormDialog onClose={() => setCreating(false)} />}
        </>
    );
};
