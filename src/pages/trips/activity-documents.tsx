import ArrowForward from "@mui/icons-material/ArrowForward";
import OpenInNew from "@mui/icons-material/OpenInNew";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Link } from "react-router";
import { useSignedUrls } from "../../lib/storage";
import type { Booking, ItineraryItem } from "./types";
import { isMine } from "./use-trip-people";

/**
 * Pulsanti che aprono i documenti collegati a un'attività: solo quelli di chi guarda,
 * compresi quelli per tutti o non assegnati.
 */
export const ActivityDocuments = ({
    item,
    bookings,
    me,
}: {
    item: ItineraryItem;
    bookings: Booking[];
    me: { id: string } | undefined;
}) => {
    const linked = bookings.filter(({ id }) => item.booking_ids.includes(id));
    const mine = linked.filter((booking) => isMine(booking, me));
    const { data: urls, isError } = useSignedUrls(
        "bookings",
        mine.flatMap(({ storage_path }) => storage_path ?? []),
    );

    if (linked.length === 0 || !me) return null;
    if (mine.length === 0) {
        return (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Nessun documento collegato a tuo nome.
            </Typography>
        );
    }

    return (
        <Stack
            direction="row"
            useFlexGap
            spacing={1}
            sx={{ flexWrap: "wrap", mt: 1 }}
        >
            {mine.map(({ id, title, storage_path }) => {
                const url = storage_path && urls?.[storage_path];
                return (
                    <Button
                        key={id}
                        size="small"
                        variant="outlined"
                        aria-label={`Portami lì: ${title}`}
                        endIcon={storage_path ? <OpenInNew /> : <ArrowForward />}
                        {...(!storage_path || isError
                            ? {
                                  // Senza file si va alla scheda del documento.
                                  component: Link,
                                  to: `?sezione=documenti&documento=${id}`,
                              }
                            : url
                              ? {
                                    href: url,
                                    target: "_blank",
                                    rel: "noopener noreferrer",
                                }
                              : { disabled: true })}
                    >
                        {mine.length === 1 ? "Portami lì" : title}
                    </Button>
                );
            })}
        </Stack>
    );
};
