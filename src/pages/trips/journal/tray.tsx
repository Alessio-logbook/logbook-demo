import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import type { SxProps, Theme } from "@mui/material/styles";
import Tooltip from "@mui/material/Tooltip";
import type { MouseEvent, ReactNode } from "react";
import { HEADING_FONT } from "../../../theme";
import { COLORS } from "./model";

export const CREAM = "#fbf6e9";

/** Superficie dei comandi: un astuccio di cuoio scuro appoggiato sul tavolo. */
export const Tray = ({
    label,
    children,
    sx,
}: {
    label: string;
    children: ReactNode;
    sx?: SxProps<Theme>;
}) => (
    <Stack
        role="toolbar"
        aria-label={label}
        direction="row"
        // Premere un comando non toglie il cursore dal testo che si sta scrivendo.
        onMouseDown={(event) => event.preventDefault()}
        sx={[
            {
                alignItems: "center",
                justifyContent: "center",
                p: 0.5,
                borderRadius: "14px",
                bgcolor: "#2a1f18",
                color: CREAM,
                boxShadow:
                    "inset 0 0 0 1px rgba(251,246,233,.12), 0 6px 18px rgba(0,0,0,.4)",
                "& :focus-visible": { outlineColor: CREAM, outlineOffset: -3 },
            },
            ...(Array.isArray(sx) ? sx : [sx]),
        ]}
    >
        {children}
    </Stack>
);

/** Comando principale, con icona e nome. */
export const TrayButton = ({
    label,
    ariaLabel = label,
    icon,
    onClick,
    compact,
}: {
    label: string;
    ariaLabel?: string;
    icon: ReactNode;
    onClick: (event: MouseEvent<HTMLElement>) => void;
    /** Icona e nome sulla stessa riga; sugli schermi più stretti solo l'icona. */
    compact?: boolean;
}) => (
    <ButtonBase
        aria-label={ariaLabel}
        onClick={onClick}
        sx={{
            flexDirection: compact ? "row" : "column",
            gap: compact ? 0.5 : 0.25,
            minWidth: compact ? 48 : 68,
            height: compact ? 40 : 54,
            px: 1,
            borderRadius: "10px",
            fontFamily: HEADING_FONT,
            fontWeight: 650,
            fontSize: "1.05rem",
            lineHeight: 1,
            transition: "background-color .15s",
            "&:hover": { bgcolor: "rgba(251,246,233,.13)" },
        }}
    >
        {icon}
        <Box
            component="span"
            sx={
                compact
                    ? { "@media (max-width: 659.95px)": { display: "none" } }
                    : undefined
            }
        >
            {label}
        </Box>
    </ButtonBase>
);

export const TrayIcon = ({
    label,
    icon,
    onClick,
    disabled,
}: {
    label: string;
    icon: ReactNode;
    onClick: () => void;
    disabled?: boolean;
}) => (
    <Tooltip title={label}>
        {/* Lo span mantiene il tooltip anche con il pulsante disabilitato. */}
        <span>
            <IconButton
                aria-label={label}
                onClick={onClick}
                disabled={disabled}
                sx={{
                    minWidth: 40,
                    color: "inherit",
                    borderRadius: "10px",
                    "&:hover": { bgcolor: "rgba(251,246,233,.13)" },
                    "&.Mui-disabled": { color: "rgba(251,246,233,.35)" },
                }}
            >
                {icon}
            </IconButton>
        </span>
    </Tooltip>
);

export const ColorPicker = ({
    value,
    onChange,
}: {
    value: string;
    onChange: (color: string) => void;
}) => (
    <Stack direction="row" role="group" aria-label="Colore">
        {COLORS.map((color) => (
            <ButtonBase
                key={color.value}
                aria-label={color.name}
                aria-pressed={color.value === value}
                onClick={() => onChange(color.value)}
                sx={{ width: 27, height: 40 }}
            >
                <Box
                    sx={{
                        width: color.value === value ? 23 : 18,
                        height: color.value === value ? 23 : 18,
                        borderRadius: "50%",
                        bgcolor: color.value,
                        border: "2px solid",
                        borderColor:
                            color.value === value
                                ? CREAM
                                : "rgba(251,246,233,.45)",
                        transition: "width .12s, height .12s",
                    }}
                />
            </ButtonBase>
        ))}
    </Stack>
);
