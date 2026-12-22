import MenuBook from "@mui/icons-material/MenuBook";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import Typography from "@mui/material/Typography";
import { lazy, Suspense } from "react";
import { useSearchParams } from "react-router";
import type { Trip } from "../types";

// Konva si scarica solo quando si apre il diario.
const JournalDialog = lazy(() => import("./journal-dialog"));

export const JournalSection = ({ trip }: { trip: Trip }) => {
    // L'apertura è nell'indirizzo, così il tasto indietro chiude il diario.
    const [searchParams, setSearchParams] = useSearchParams();
    const opened = searchParams.has("aperto");
    const close = () =>
        setSearchParams({ sezione: "diario" }, { replace: true });

    return (
        <Box sx={{ textAlign: "center", py: 3 }}>
            <Box
                sx={{
                    mx: "auto",
                    mb: 3,
                    maxWidth: 360,
                    aspectRatio: "6 / 5",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    p: 3,
                    borderRadius: "4px 14px 14px 4px",
                    borderLeft: "18px solid #46301f",
                    bgcolor: "#7a5638",
                    color: "#fbf6e9",
                    boxShadow: 6,
                    overflowWrap: "anywhere",
                }}
            >
                <Typography
                    variant="h5"
                    component="h2"
                    sx={{ fontFamily: "Georgia, serif", maxWidth: "100%" }}
                >
                    {trip.name}
                </Typography>
                <Typography sx={{ fontFamily: "Georgia, serif", mt: 1 }}>
                    Diario di bordo
                </Typography>
            </Box>
            <Button
                variant="contained"
                startIcon={<MenuBook />}
                onClick={() =>
                    setSearchParams({ sezione: "diario", aperto: "1" })
                }
            >
                Apri il diario
            </Button>
            {opened && (
                <Suspense
                    fallback={
                        <Dialog open fullScreen aria-label="Diario di bordo">
                            <CircularProgress sx={{ m: "auto" }} />
                        </Dialog>
                    }
                >
                    <JournalDialog trip={trip} onClose={close} />
                </Suspense>
            )}
        </Box>
    );
};
