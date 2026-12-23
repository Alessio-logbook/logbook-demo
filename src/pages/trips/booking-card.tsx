import AttachFile from "@mui/icons-material/AttachFile";
import Download from "@mui/icons-material/Download";
import OpenInNew from "@mui/icons-material/OpenInNew";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { HotelKey } from "../../components/hotel-key";
import { MoreMenu } from "../../components/more-menu";
import { paperShadow, Ticket } from "../../components/ticket";
import { formatMoney } from "../../lib/money";
import { CARD, HEADING_FONT, STOCK } from "../../theme";
import { bookingKind } from "./transport";
import { type Booking, formatDay, tripDays } from "./types";

type Props = {
    booking: Booking;
    /** Per chi vale; assente se è solo di chi guarda. */
    holders?: string;
    /** Indirizzo temporaneo del file, appena disponibile. */
    url?: string;
    onEdit: () => void;
    onDelete: () => void;
};

const downloadUrl = (url: string, { storage_path, title }: Booking) => {
    const extension = storage_path?.split(".").pop();
    return `${url}&download=${encodeURIComponent(`${title}.${extension}`)}`;
};

/** Un momento del viaggio: etichetta, valore in grande e dettaglio. */
const Moment = ({
    label,
    value,
    detail,
}: {
    label: string;
    value: string;
    detail?: string | null;
}) => (
    <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" color="text.secondary">
            {label}
        </Typography>
        <Box
            sx={{
                fontFamily: HEADING_FONT,
                fontWeight: 800,
                fontSize: "1.6rem",
                lineHeight: 1.05,
                color: "primary.main",
            }}
        >
            {value}
        </Box>
        {detail && <Typography variant="body2">{detail}</Typography>}
    </Box>
);

const Moments = ({ booking }: { booking: Booking }) => {
    const { type, transport, date, end_date } = booking;
    const time = booking.time?.slice(0, 5);
    const until = booking.checkin_until?.slice(0, 5);
    const endTime = booking.end_time?.slice(0, 5);
    const day = date && formatDay(date);
    const endDay = end_date && formatDay(end_date);

    let from;
    let to;
    if (type === "accommodation") {
        // Per un alloggio conta prima il giorno, per un viaggio l'orario.
        const hours =
            time && until
                ? `${time}–${until}`
                : time
                  ? `dalle ${time}`
                  : until && `entro le ${until}`;
        const leave = endTime && `entro le ${endTime}`;
        from = { label: "Check-in", value: day ?? hours, detail: day && hours };
        to = {
            label: "Check-out",
            value: endDay ?? leave,
            detail: endDay && leave,
        };
    } else {
        from = {
            label: transport ? "Partenza" : "Inizio",
            value: time ?? day,
            detail: time && day,
        };
        to = {
            label: transport ? "Arrivo" : "Fine",
            value: endTime ?? endDay,
            detail: endTime && endDay,
        };
    }
    if (!from.value && !to.value) return null;
    return (
        <Box
            sx={{ display: "flex", flexWrap: "wrap", columnGap: 3, rowGap: 1, my: 1 }}
        >
            {from.value && <Moment {...from} value={from.value} />}
            {to.value && <Moment {...to} value={to.value} />}
        </Box>
    );
};

/** Titolo, intestatari e orari: uguali per biglietti e pernottamenti. */
const Heading = ({ booking, holders }: Pick<Props, "booking" | "holders">) => (
    <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
        <Typography variant="h6" component="h3">
            {booking.title}
        </Typography>
        {holders && (
            <Typography variant="body2" color="text.secondary">
                {holders}
            </Typography>
        )}
        <Moments booking={booking} />
    </Box>
);

/** Contatti, conferma, prezzo e note. */
const Info = ({ booking }: Pick<Props, "booking">) => (
    <Box sx={{ overflowWrap: "anywhere" }}>
        {booking.address && (
            <Typography variant="body2">{booking.address}</Typography>
        )}
        {booking.phone && (
            <Typography variant="body2">
                <Link href={`tel:${booking.phone.replace(/[^+\d]/g, "")}`}>
                    {booking.phone}
                </Link>
            </Typography>
        )}
        {booking.confirmation_code && (
            <Typography variant="body2">
                Conferma <strong>{booking.confirmation_code}</strong>
            </Typography>
        )}
        {booking.price_cents !== null && booking.price_currency && (
            <Typography variant="body2">
                Totale{" "}
                <strong>
                    {formatMoney(booking.price_cents, booking.price_currency)}
                </strong>
            </Typography>
        )}
        {booking.notes && (
            <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.75, whiteSpace: "pre-wrap" }}
            >
                {booking.notes}
            </Typography>
        )}
    </Box>
);

const FileButtons = ({
    booking,
    url,
    onEdit,
}: Pick<Props, "booking" | "url" | "onEdit">) =>
    booking.storage_path ? (
        <Box
            sx={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 0.5,
            }}
        >
            <Button
                size="small"
                variant="outlined"
                endIcon={<OpenInNew />}
                aria-label={`Apri «${booking.title}»`}
                {...(url
                    ? { href: url, target: "_blank", rel: "noopener noreferrer" }
                    : { disabled: true })}
            >
                Apri
            </Button>
            <Button
                size="small"
                endIcon={<Download />}
                aria-label={`Scarica «${booking.title}»`}
                {...(url
                    ? { href: downloadUrl(url, booking) }
                    : { disabled: true })}
            >
                Scarica
            </Button>
        </Box>
    ) : (
        <Button
            size="small"
            variant="outlined"
            startIcon={<AttachFile />}
            aria-label={`Aggiungi il file di «${booking.title}»`}
            onClick={onEdit}
        >
            Aggiungi file
        </Button>
    );

const menuPosition = { flexShrink: 0, alignSelf: "flex-start", mt: -1, mr: -1 };

export const TicketCard = (props: Props) => {
    const { booking, onEdit, onDelete } = props;
    const { Icon, label } = bookingKind(booking);
    return (
        <Ticket Icon={Icon} label={label} stub={<FileButtons {...props} />}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
                <Heading {...props} />
                <Info booking={booking} />
            </Box>
            <MoreMenu
                title={booking.title}
                onEdit={onEdit}
                onDelete={onDelete}
                sx={menuPosition}
            />
        </Ticket>
    );
};

/** Casella della bacheca delle chiavi di un albergo, con la chiave appesa. */
export const HotelCard = (props: Props) => {
    const { booking, onEdit, onDelete } = props;
    const { date, end_date } = booking;
    const nights =
        date && end_date ? tripDays(date, end_date).length - 1 : undefined;
    // Dove lo spazio è poco i dettagli passano sotto alla chiave, a tutta larghezza.
    const NARROW = "@container (max-width: 339px)";
    return (
        <Box sx={{ containerType: "inline-size", filter: paperShadow }}>
            <Box
                className="hotel-card"
                sx={{
                    display: "grid",
                    gridTemplateColumns: "116px minmax(0, 1fr)",
                    // L'altezza in più, se la chiave è più lunga del testo, va in fondo.
                    gridTemplateRows: "auto 1fr",
                    bgcolor: CARD,
                    borderRadius: 1,
                    overflow: "hidden",
                    [NARROW]: {
                        gridTemplateColumns: "84px minmax(0, 1fr)",
                        "& svg[role=img]": { width: 84, height: 160 },
                    },
                }}
            >
                <Box
                    sx={{
                        gridRow: "1 / 3",
                        [NARROW]: { gridRow: "auto" },
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "flex-start",
                        pt: 1,
                        pb: 1.5,
                        bgcolor: STOCK,
                        // Incavo della casella e, sul fondo, le assi di legno.
                        backgroundImage:
                            "repeating-linear-gradient(90deg, transparent 0 37px, rgba(90,70,35,.2) 37px 38px)",
                        boxShadow:
                            "inset 0 7px 9px -4px rgba(50,40,20,.45), inset 5px 0 7px -4px rgba(50,40,20,.3), inset -5px 0 7px -4px rgba(50,40,20,.3)",
                    }}
                >
                    <HotelKey nights={nights} />
                </Box>
                <Box
                    sx={{
                        display: "flex",
                        gap: 1,
                        minWidth: 0,
                        p: 1.5,
                        pb: 0,
                        pl: 2,
                    }}
                >
                    <Heading {...props} />
                    <MoreMenu
                        title={booking.title}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        sx={menuPosition}
                    />
                </Box>
                <Box
                    sx={{
                        minWidth: 0,
                        p: 1.5,
                        pt: 0,
                        pl: 2,
                        [NARROW]: { gridColumn: "1 / 3", p: 1.5 },
                    }}
                >
                    <Info booking={booking} />
                    <Box sx={{ display: "flex", mt: 1.5 }}>
                        <FileButtons {...props} />
                    </Box>
                </Box>
            </Box>
        </Box>
    );
};
