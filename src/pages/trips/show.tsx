import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import { ThemeProvider } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { useOne } from "@refinedev/core";
import { useMemo } from "react";
import { useParams, useSearchParams } from "react-router";
import { openNotebook } from "../../components/paper";
import { CARD, createAppTheme, paperSurface } from "../../theme";
import { BookingsSection } from "./bookings-section";
import { ExpensesSection } from "./expenses-section";
import { ItinerarySection } from "./itinerary-section";
import { JournalSection } from "./journal/journal-section";
import { OverviewSection } from "./overview-section";
import { PhotosSection } from "./photos-section";
import { SECTIONS, type SectionKey, SectionTabs } from "./section-tabs";
import { SettingsSection } from "./settings-section";
import { type Trip, TRIP_SELECT } from "./types";

const VISUALLY_HIDDEN = {
    position: "absolute",
    width: "1px",
    height: "1px",
    overflow: "hidden",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
} as const;

const SETTINGS = { key: "impostazioni", label: "Impostazioni" } as const;

const SectionContent = ({
    section,
    trip,
}: {
    section: Exclude<SectionKey, "panoramica"> | typeof SETTINGS.key;
    trip: Trip;
}) => {
    switch (section) {
        case "documenti":
            return (
                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: {
                            xs: "minmax(0, 1fr)",
                            md: "repeat(2, minmax(0, 1fr))",
                        },
                        rowGap: 5,
                        columnGap: 10,
                    }}
                >
                    <BookingsSection trip={trip} type="ticket" />
                    <BookingsSection trip={trip} type="accommodation" />
                </Box>
            );
        case "foto":
            return <PhotosSection trip={trip} />;
        case "itinerario":
            return <ItinerarySection trip={trip} />;
        case "spese":
            return <ExpensesSection trip={trip} />;
        case "diario":
            return <JournalSection trip={trip} />;
        case "impostazioni":
            return <SettingsSection trip={trip} />;
    }
};

export const TripShow = () => {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const { result: trip, query } = useOne<Trip>({
        resource: "trips",
        id,
        meta: { select: TRIP_SELECT },
        errorNotification: false,
    });
    const theme = useMemo(() => createAppTheme(trip?.color), [trip?.color]);

    const requested = searchParams.get("sezione");
    const { key: section, label } =
        requested === "impostazioni"
            ? SETTINGS
            : (SECTIONS.find(({ key }) => key === requested) ?? SECTIONS[0]);

    if (query.isLoading) {
        return (
            <Box sx={{ textAlign: "center", py: 6 }}>
                <CircularProgress />
            </Box>
        );
    }

    if (!trip) {
        return (
            <Alert severity="error" sx={{ m: 2 }}>
                Viaggio non trovato o non raggiungibile.
            </Alert>
        );
    }

    return (
        <ThemeProvider theme={theme}>
            <Box
                sx={{
                    display: "flex",
                    alignItems: "flex-start",
                    px: { sm: 2 },
                    pb: { sm: 5 },
                }}
            >
                <Box
                    component="main"
                    sx={{
                        flex: 1,
                        minWidth: 0,
                        minHeight: {
                            xs: "calc(100dvh - 56px)",
                            sm: "calc(100dvh - 110px)",
                        },
                        p: { xs: 1.5, sm: 3, md: 5 },
                        pr: { xs: 1.25 },
                        // Da tablet in su la pagina è un foglio appoggiato sul tavolo.
                        backgroundColor: { xs: "transparent", sm: CARD },
                        backgroundImage: {
                            xs: "none",
                            sm: paperSurface.backgroundImage,
                        },
                        boxShadow: {
                            sm: "0 1px 3px rgba(50,40,20,.3), 0 14px 30px -18px rgba(50,40,20,.5)",
                        },
                        borderRadius: { sm: "4px 0 0 4px" },
                        ...((section === "panoramica" ||
                            section === "documenti") &&
                            openNotebook),
                    }}
                >
                    {section === "panoramica" ? (
                        <OverviewSection trip={trip} />
                    ) : (
                        <>
                            {/* La sezione è già indicata dalla linguetta: il titolo serve solo
                                agli screen reader. Le impostazioni non hanno linguetta. */}
                            <Typography
                                variant="h4"
                                component="h1"
                                sx={
                                    section === "impostazioni"
                                        ? { mb: 3 }
                                        : VISUALLY_HIDDEN
                                }
                            >
                                {label}
                            </Typography>
                            <SectionContent section={section} trip={trip} />
                        </>
                    )}
                </Box>
                <SectionTabs
                    current={section === "impostazioni" ? undefined : section}
                />
            </Box>
        </ThemeProvider>
    );
};
