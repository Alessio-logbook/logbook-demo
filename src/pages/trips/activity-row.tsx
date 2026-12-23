import ArrowDownward from "@mui/icons-material/ArrowDownward";
import ArrowUpward from "@mui/icons-material/ArrowUpward";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { MoreMenu } from "../../components/more-menu";
import { Ticket } from "../../components/ticket";
import { HEADING_FONT } from "../../theme";
import { ActivityDocuments } from "./activity-documents";
import { bookingKind } from "./transport";
import { type Booking, formatDay, type ItineraryItem } from "./types";
import { isMine } from "./use-trip-people";

const hostname = (url: string) => {
    try {
        return new URL(url).hostname.replace(/^www\./, "");
    } catch {
        return url;
    }
};

/** Arrivo di un volo o treno, se l'attività è proprio quella partenza. */
const arrival = (item: ItineraryItem, booking: Booking | undefined) => {
    if (
        !booking?.transport ||
        !booking.end_time ||
        booking.date !== item.day ||
        booking.time !== item.time
    ) {
        return undefined;
    }
    const time = booking.end_time.slice(0, 5);
    return booking.end_date && booking.end_date !== item.day
        ? `${time}, ${formatDay(booking.end_date)}`
        : time;
};

type Props = {
    item: ItineraryItem;
    bookings: Booking[];
    me: { id: string } | undefined;
    /** Spostamenti possibili; assente se l'ordine non è manuale. */
    onMove?: { up?: () => void; down?: () => void };
    onEdit: () => void;
    onDelete: () => void;
};

/**
 * Un'attività sulla linea del tempo. Con un documento collegato è un biglietto, altrimenti
 * è scritta direttamente sulla pagina; quelle da decidere hanno il segno tratteggiato.
 */
export const ActivityRow = ({
    item,
    bookings,
    me,
    onMove,
    onEdit,
    onDelete,
}: Props) => {
    const linked = bookings.filter(({ id }) => item.booking_ids.includes(id));
    const booking = linked.find((candidate) => isMine(candidate, me)) ?? linked[0];
    const { Icon, label } = booking
        ? bookingKind(booking)
        : { Icon: undefined, label: undefined };
    const arrives = arrival(item, booking);
    const time = item.time?.slice(0, 5);

    const text = (
        <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
            <Typography
                sx={{
                    // Sul telefono l'orario sta sopra al titolo, non in una colonna.
                    display: { sm: "none" },
                    fontFamily: HEADING_FONT,
                    fontWeight: 800,
                    fontSize: "1.35rem",
                    lineHeight: 1.1,
                    color: "primary.main",
                }}
            >
                {time ?? "In giornata"}
            </Typography>
            <Typography variant="h6" component="h3">
                {item.title}
            </Typography>
            {arrives && (
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    Arrivo {arrives}
                </Typography>
            )}
            {(item.location || item.is_suggestion) && (
                <Typography variant="body2" color="text.secondary">
                    {item.is_suggestion && (
                        <Box
                            component="span"
                            sx={{ color: "primary.main", fontWeight: 700 }}
                        >
                            Da decidere{item.location && " · "}
                        </Box>
                    )}
                    {item.location}
                </Typography>
            )}
            {item.notes && (
                <Typography
                    variant="body2"
                    sx={{ mt: 0.5, maxWidth: "62ch", whiteSpace: "pre-wrap" }}
                >
                    {item.notes}
                </Typography>
            )}
            {item.url && (
                <Link
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="body2"
                    sx={{ display: "inline-block", py: 0.25 }}
                >
                    {hostname(item.url)}
                </Link>
            )}
        </Box>
    );

    const actions = (
        <Box
            sx={{
                display: "flex",
                // In colonna finché la pagina è stretta, per lasciare spazio al testo.
                flexDirection: { xs: "column", lg: "row" },
                justifyContent: "flex-end",
                alignSelf: "flex-start",
                flexShrink: 0,
                mt: -1,
                mr: -1,
            }}
        >
            {onMove && (
                <>
                    <IconButton
                        aria-label={`Sposta su «${item.title}»`}
                        disabled={!onMove.up}
                        onClick={onMove.up}
                    >
                        <ArrowUpward fontSize="small" />
                    </IconButton>
                    <IconButton
                        aria-label={`Sposta giù «${item.title}»`}
                        disabled={!onMove.down}
                        onClick={onMove.down}
                    >
                        <ArrowDownward fontSize="small" />
                    </IconButton>
                </>
            )}
            <MoreMenu
                title={item.title}
                onEdit={onEdit}
                onDelete={onDelete}
                sx={{ order: { xs: -1, lg: 0 } }}
            />
        </Box>
    );

    return (
        <Box
            component="li"
            sx={{
                position: "relative",
                display: "grid",
                gridTemplateColumns: {
                    xs: "14px minmax(0, 1fr)",
                    sm: "76px 14px minmax(0, 1fr)",
                },
                columnGap: { xs: 1.25, sm: 2 },
                pb: 2.5,
                "&:last-of-type": { pb: 0 },
                // Il tratto arriva fino al segno dell'attività successiva.
                "&:not(:last-of-type) .rail::after": {
                    content: '""',
                    position: "absolute",
                    top: 24,
                    bottom: -8,
                    left: 6,
                    borderLeft: "2px dotted",
                    borderColor: "text.secondary",
                    opacity: 0.55,
                },
            }}
        >
            <Box
                sx={{
                    display: { xs: "none", sm: "block" },
                    textAlign: "right",
                    fontFamily: HEADING_FONT,
                    fontWeight: 800,
                    fontSize: time ? "1.9rem" : "1.15rem",
                    lineHeight: 1,
                    pt: time ? (booking ? 1.25 : 0) : booking ? 1.75 : 0.5,
                    color: time ? "primary.main" : "text.secondary",
                }}
            >
                {time ?? "In giornata"}
            </Box>
            <Box
                className="rail"
                aria-hidden
                sx={{
                    position: "relative",
                    // Il segno sta all'altezza dell'orario.
                    mt: booking ? "13px" : "3px",
                    mb: -2.5,
                }}
            >
                <Box
                    sx={{
                        width: 14,
                        height: 14,
                        mt: "4px",
                        borderRadius: "50%",
                        border: "2px",
                        borderStyle: item.is_suggestion ? "dashed" : "solid",
                        borderColor: "primary.main",
                        bgcolor: item.is_suggestion
                            ? "transparent"
                            : "primary.main",
                    }}
                />
            </Box>

            {booking && Icon ? (
                <Ticket
                    Icon={Icon}
                    label={label}
                    stub={
                        <Box sx={{ "&& > *": { mt: 0 } }}>
                            <ActivityDocuments
                                item={item}
                                bookings={bookings}
                                me={me}
                            />
                        </Box>
                    }
                >
                    {text}
                    {actions}
                </Ticket>
            ) : (
                <Box sx={{ display: "flex", gap: 1, minWidth: 0 }}>
                    {text}
                    {actions}
                </Box>
            )}
        </Box>
    );
};
