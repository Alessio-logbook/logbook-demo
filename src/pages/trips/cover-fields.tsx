import Check from "@mui/icons-material/Check";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useList } from "@refinedev/core";
import { useSignedUrls } from "../../lib/storage";
import { TRIP_COLORS, type TripColor } from "../../theme";
import { type Photo, smallPath } from "./types";

export const ColorField = ({
    value,
    onChange,
}: {
    value: TripColor;
    onChange: (color: TripColor) => void;
}) => (
    <Box role="group" aria-label="Colore del taccuino">
        <Typography variant="subtitle1" component="h3" sx={{ mb: 1 }}>
            Colore: {TRIP_COLORS[value].name}
        </Typography>
        <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
            {Object.entries(TRIP_COLORS).map(([key, { name, cloth, text }]) => (
                <ButtonBase
                    key={key}
                    aria-label={name}
                    aria-pressed={key === value}
                    onClick={() => onChange(key as TripColor)}
                    sx={{
                        width: 44,
                        height: 52,
                        borderRadius: "2px 6px 6px 2px",
                        bgcolor: cloth,
                        color: text,
                        boxShadow: "inset 6px 0 rgba(0,0,0,.25)",
                    }}
                >
                    {key === value && <Check />}
                </ButtonBase>
            ))}
        </Stack>
    </Box>
);

export const CoverPhotoField = ({
    tripId,
    value,
    onChange,
}: {
    tripId: string;
    value: string | null;
    onChange: (photoId: string | null) => void;
}) => {
    const { result, query } = useList<Photo>({
        resource: "photos",
        pagination: { mode: "off" },
        filters: [{ field: "trip_id", operator: "eq", value: tripId }],
        sorters: [{ field: "created_at", order: "asc" }],
        errorNotification: false,
    });
    const photos = result.data;
    const { data: urls } = useSignedUrls(
        "photos",
        photos.map(smallPath),
    );

    return (
        <Box role="group" aria-label="Foto di copertina">
            <Typography variant="subtitle1" component="h3" sx={{ mb: 1 }}>
                Foto di copertina
            </Typography>
            {query.isSuccess && photos.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                    Aggiungi una foto al viaggio per usarla come copertina.
                </Typography>
            )}
            {query.isError && (
                <Typography variant="body2" color="error">
                    Le foto non sono raggiungibili in questo momento.
                </Typography>
            )}
            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(76px, 1fr))",
                    gap: 1,
                    maxHeight: 250,
                    overflowY: "auto",
                    p: 0.5,
                }}
            >
                {photos.map((photo, index) => {
                    const selected = photo.id === value;
                    return (
                        <ButtonBase
                            key={photo.id}
                            aria-label={`Foto ${index + 1}`}
                            aria-pressed={selected}
                            onClick={() => onChange(selected ? null : photo.id)}
                            sx={{
                                aspectRatio: "1",
                                bgcolor: "action.hover",
                                outline: selected ? "4px solid" : "none",
                                outlineColor: "primary.main",
                                outlineOffset: -4,
                            }}
                        >
                            {urls?.[smallPath(photo)] && (
                                <Box
                                    component="img"
                                    src={urls[smallPath(photo)]}
                                    alt=""
                                    loading="lazy"
                                    sx={{
                                        width: "100%",
                                        height: "100%",
                                        objectFit: "cover",
                                        // Lascia visibile il contorno della scelta.
                                        p: selected ? "4px" : 0,
                                    }}
                                />
                            )}
                        </ButtonBase>
                    );
                })}
            </Box>
            {value && (
                <Typography variant="body2" color="text.secondary">
                    Tocca di nuovo la foto scelta per tornare alla tela.
                </Typography>
            )}
        </Box>
    );
};
