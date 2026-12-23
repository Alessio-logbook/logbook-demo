import Hotel from "@mui/icons-material/Hotel";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { CARD, HEADING_FONT, WEAVE } from "../../theme";
import { type Booking, type Trip, tripDays } from "./types";

const part = (day: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("it-IT", options).format(
        new Date(`${day}T00:00:00`),
    );

/** Etichetta di un giorno nella striscia in alto: giorno della settimana e numero. */
export const DayLabel = ({ day }: { day: string }) => (
    <Box sx={{ fontFamily: HEADING_FONT, lineHeight: 1, textAlign: "center" }}>
        <Box sx={{ fontSize: "1.05rem", fontWeight: 600 }}>
            {part(day, { weekday: "short" })}
        </Box>
        <Box sx={{ fontSize: "1.8rem", fontWeight: 800 }}>
            {part(day, { day: "numeric" })}
        </Box>
    </Box>
);

/** Foglietto di calendario del giorno, con a fianco (o sotto) dove si dorme. */
export const DayLeaf = ({
    trip,
    day,
    stays,
}: {
    trip: Trip;
    day: string;
    /** Alloggi in cui si passa la notte. */
    stays: Booking[];
}) => {
    const days = tripDays(trip.start_date, trip.end_date);
    const position = days.indexOf(day) + 1;

    return (
        <Box
            sx={{
                display: "flex",
                flexDirection: { xs: "row", lg: "column" },
                gap: { xs: 2, lg: 2.5 },
                alignItems: { xs: "center", lg: "stretch" },
            }}
        >
            <Box
                component="h2"
                sx={{
                    m: 0,
                    flexShrink: 0,
                    width: { xs: 104, lg: "100%" },
                    bgcolor: CARD,
                    textAlign: "center",
                    fontFamily: HEADING_FONT,
                    lineHeight: 1,
                    transform: "rotate(-1.2deg)",
                    boxShadow:
                        "0 1px 3px rgba(50,40,20,.3), 0 10px 18px -12px rgba(50,40,20,.5)",
                }}
            >
                <Box
                    sx={{
                        bgcolor: "cloth.main",
                        backgroundImage: WEAVE,
                        color: "cloth.contrastText",
                        fontSize: { xs: "1.15rem", lg: "1.5rem" },
                        fontWeight: 700,
                        py: { xs: 0.5, lg: 1 },
                    }}
                >
                    {part(day, { weekday: "long" })}
                </Box>
                <Box
                    sx={{
                        fontSize: { xs: "3.4rem", lg: "7.5rem" },
                        fontWeight: 850,
                        lineHeight: 0.9,
                        pt: { xs: 0.75, lg: 1.5 },
                    }}
                >
                    {part(day, { day: "numeric" })}
                </Box>
                <Box
                    sx={{
                        fontSize: { xs: "1.15rem", lg: "1.6rem" },
                        fontWeight: 650,
                        pb: { xs: 0.75, lg: 1.5 },
                    }}
                >
                    {part(day, { month: "long" })}
                </Box>
            </Box>

            <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
                {position > 0 && (
                    <Typography variant="subtitle1" component="p">
                        Giorno {position} di {days.length}
                    </Typography>
                )}
                {stays.map(({ id, title, address }) => (
                    <Box key={id} sx={{ display: "flex", gap: 1, mt: 0.75 }}>
                        <Hotel
                            fontSize="small"
                            color="primary"
                            titleAccess="Si dorme a"
                        />
                        <Box sx={{ minWidth: 0 }}>
                            <Typography
                                variant="body2"
                                sx={{ fontWeight: 700 }}
                            >
                                {title}
                            </Typography>
                            {address && (
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    {address}
                                </Typography>
                            )}
                        </Box>
                    </Box>
                ))}
            </Box>
        </Box>
    );
};
