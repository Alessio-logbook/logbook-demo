import AddPhotoAlternate from "@mui/icons-material/AddPhotoAlternate";
import AutoFixNormal from "@mui/icons-material/AutoFixNormal";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import Close from "@mui/icons-material/Close";
import CloudDoneOutlined from "@mui/icons-material/CloudDoneOutlined";
import CloudOffOutlined from "@mui/icons-material/CloudOffOutlined";
import CloudSyncOutlined from "@mui/icons-material/CloudSyncOutlined";
import Create from "@mui/icons-material/Create";
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import EditOutlined from "@mui/icons-material/EditOutlined";
import NoteAddOutlined from "@mui/icons-material/NoteAddOutlined";
import OpenWith from "@mui/icons-material/OpenWith";
import TextDecrease from "@mui/icons-material/TextDecrease";
import TextFields from "@mui/icons-material/TextFields";
import TextIncrease from "@mui/icons-material/TextIncrease";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import Slider from "@mui/material/Slider";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useList, useNotification } from "@refinedev/core";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { useSignedUrls } from "../../../lib/storage";
import type { Photo, Trip } from "../types";
import {
    clampFontSize,
    COLORS,
    type JournalElement,
    type JournalPage,
    PAGE_HEIGHT,
    PAGE_WIDTH,
    type TextElement,
    type Tool,
} from "./model";
import { PageView } from "./page-view";
import { PhotoPicker } from "./photo-picker";
import { TextDialog } from "./text-dialog";
import { createPages, type SaveStatus, useJournalEditor } from "./use-journal";

const TWO_PAGES_MIN_WIDTH = 900;
const PAPER = "#fbf6e9";

const STATUS: Record<SaveStatus, { label: string; icon: ReactNode }> = {
    saved: { label: "Salvato", icon: <CloudDoneOutlined /> },
    saving: { label: "Salvataggio in corso", icon: <CloudSyncOutlined /> },
    error: { label: "Modifiche non salvate", icon: <CloudOffOutlined /> },
};

/** Dimensioni, sempre aggiornate, dell'area disponibile per il quaderno. */
const useSize = () => {
    const [element, setElement] = useState<HTMLElement | null>(null);
    const [size, setSize] = useState({ width: 0, height: 0 });
    useEffect(() => {
        if (!element) return;
        const observer = new ResizeObserver(([entry]) =>
            setSize({
                width: entry.contentRect.width,
                height: entry.contentRect.height,
            }),
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, [element]);
    return [setElement, size] as const;
};

const Action = ({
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
            <IconButton aria-label={label} onClick={onClick} disabled={disabled}>
                {icon}
            </IconButton>
        </span>
    </Tooltip>
);

const ColorPicker = ({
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
                sx={{ p: 0.25, borderRadius: "50%" }}
            >
                <Box
                    sx={{
                        width: 22,
                        height: 22,
                        borderRadius: "50%",
                        bgcolor: color.value,
                        border: "2px solid",
                        borderColor: "background.paper",
                        outline: "2px solid",
                        outlineColor:
                            color.value === value
                                ? (theme) => theme.palette.primary.main
                                : "transparent",
                    }}
                />
            </ButtonBase>
        ))}
    </Stack>
);

type Props = {
    trip: Trip;
    initialPages: JournalPage[];
    onClose: () => void;
};

export const JournalEditor = ({ trip, initialPages, onClose }: Props) => {
    const { pages, status, updateElements, appendPages, flush, discard } =
        useJournalEditor(initialPages);
    const { open: notify } = useNotification();
    const [area, size] = useSize();
    /** Pagina attiva: riceve i nuovi elementi e determina quali pagine si vedono. */
    const [index, setIndex] = useState(0);
    const [tool, setTool] = useState<Tool>("move");
    const [pen, setPen] = useState({ color: COLORS[0].value, width: 4 });
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [textDialog, setTextDialog] = useState<TextElement | "new" | null>(
        null,
    );
    const [picking, setPicking] = useState(false);
    const [adding, setAdding] = useState(false);
    const [closing, setClosing] = useState(false);

    const { result: photosResult, query: photosQuery } = useList<Photo>({
        resource: "photos",
        pagination: { mode: "off" },
        filters: [{ field: "trip_id", operator: "eq", value: trip.id }],
        sorters: [{ field: "created_at", order: "asc" }],
        errorNotification: false,
    });
    const photos = photosResult.data;
    const { data: signed } = useSignedUrls(
        "photos",
        photos.map((photo) => photo.storage_path),
    );
    const photosLoaded = photosQuery.isSuccess;
    const photoUrls = useMemo(
        () =>
            photosLoaded
                ? new Map(
                      photos.map((photo) => [
                          photo.id,
                          signed?.[photo.storage_path],
                      ]),
                  )
                : undefined,
        [photosLoaded, photos, signed],
    );

    const perView = size.width >= TWO_PAGES_MIN_WIDTH ? 2 : 1;
    const first = Math.floor(index / perView) * perView;
    const visible = pages.slice(first, first + perView);
    const scale = Math.min(
        size.width / (PAGE_WIDTH * perView),
        size.height / PAGE_HEIGHT,
    );
    const page = pages[index];
    const selected = page.content.elements.find(({ id }) => id === selectedId);

    const goTo = (target: number) => {
        setIndex(target);
        setSelectedId(null);
    };
    const chooseTool = (next: Tool) => {
        setTool(next);
        setSelectedId(null);
    };

    const add = (element: JournalElement) => {
        updateElements(page.id, (elements) => [...elements, element]);
        setTool("move");
        setSelectedId(element.id);
    };
    const changeSelected = (changes: Partial<TextElement>) =>
        updateElements(page.id, (elements) =>
            elements.map((element) =>
                element.id === selectedId
                    ? ({ ...element, ...changes } as JournalElement)
                    : element,
            ),
        );
    const removeSelected = () => {
        updateElements(page.id, (elements) =>
            elements.filter(({ id }) => id !== selectedId),
        );
        setSelectedId(null);
    };

    // I nuovi elementi sono leggermente sfalsati, così non si coprono del tutto.
    const offset = 60 + (page.content.elements.length % 6) * 24;

    const saveText = (text: string) => {
        if (textDialog === "new") {
            add({
                id: crypto.randomUUID(),
                type: "text",
                x: offset,
                y: offset,
                width: 420,
                text,
                color: pen.color,
                fontSize: 28,
            });
        } else {
            changeSelected({ text });
        }
        setTextDialog(null);
    };

    const addPhoto = (
        photo_id: string,
        natural: { width: number; height: number },
    ) => {
        const ratio = Math.min(320 / natural.width, 320 / natural.height);
        add({
            id: crypto.randomUUID(),
            type: "photo",
            x: offset,
            y: offset,
            width: natural.width * ratio,
            height: natural.height * ratio,
            photo_id,
        });
        setPicking(false);
    };

    const addPage = async () => {
        setAdding(true);
        try {
            const last = pages[pages.length - 1].page_number;
            appendPages(await createPages(trip.id, [last + 1]));
            goTo(pages.length);
        } catch (error) {
            console.error(error);
            notify?.({
                type: "error",
                message: "Non è stato possibile aggiungere la pagina",
            });
        }
        setAdding(false);
    };

    const close = async () => {
        setClosing(true);
        if (await flush()) onClose();
        else setClosing(false);
    };

    return (
        <Dialog
            open
            fullScreen
            onClose={close}
            aria-label="Diario di bordo"
            slotProps={{
                paper: { sx: { overflow: "hidden", bgcolor: "#5b4636" } },
            }}
        >
            <Box sx={{ bgcolor: "background.paper", px: 1 }}>
                <Stack direction="row" sx={{ alignItems: "center", gap: 0.5 }}>
                    <Action
                        label="Chiudi il diario"
                        icon={<Close />}
                        onClick={close}
                        disabled={closing}
                    />
                    <Typography
                        component="h2"
                        variant="subtitle1"
                        noWrap
                        sx={{
                            display: { xs: "none", sm: "block" },
                            minWidth: 0,
                            mr: "auto",
                        }}
                    >
                        {trip.name}
                    </Typography>
                    <ToggleButtonGroup
                        exclusive
                        size="small"
                        value={tool}
                        onChange={(_, next: Tool | null) =>
                            next && chooseTool(next)
                        }
                        aria-label="Strumento"
                    >
                        <ToggleButton value="move" aria-label="Sposta">
                            <OpenWith fontSize="small" />
                        </ToggleButton>
                        <ToggleButton value="draw" aria-label="Disegna">
                            <Create fontSize="small" />
                        </ToggleButton>
                        <ToggleButton value="erase" aria-label="Gomma">
                            <AutoFixNormal fontSize="small" />
                        </ToggleButton>
                    </ToggleButtonGroup>
                    <Action
                        label="Aggiungi testo"
                        icon={<TextFields />}
                        onClick={() => setTextDialog("new")}
                    />
                    <Action
                        label="Aggiungi foto"
                        icon={<AddPhotoAlternate />}
                        onClick={() => setPicking(true)}
                    />
                    <Tooltip title={STATUS[status].label}>
                        <Box
                            role="status"
                            aria-label={STATUS[status].label}
                            sx={{
                                display: "flex",
                                ml: { xs: "auto", sm: 0 },
                                color:
                                    status === "error"
                                        ? "error.main"
                                        : "text.secondary",
                            }}
                        >
                            {STATUS[status].icon}
                        </Box>
                    </Tooltip>
                </Stack>

                {/* Altezza fissa: il quaderno non si sposta quando cambiano le opzioni. */}
                <Stack
                    direction="row"
                    sx={{ height: 44, alignItems: "center" }}
                >
                    {tool === "move" && !selected && (
                        <Typography variant="body2" color="text.secondary">
                            Tocca un elemento per modificarlo.
                        </Typography>
                    )}
                    {tool === "erase" && (
                        <Typography variant="body2" color="text.secondary">
                            Passa sui tratti disegnati per cancellarli.
                        </Typography>
                    )}
                    {tool === "draw" && (
                        <>
                            <ColorPicker
                                value={pen.color}
                                onChange={(color) => setPen({ ...pen, color })}
                            />
                            <Slider
                                aria-label="Spessore"
                                size="small"
                                min={1}
                                max={24}
                                value={pen.width}
                                onChange={(_, width) =>
                                    setPen({ ...pen, width: width as number })
                                }
                                sx={{ width: 100, mx: 1.5 }}
                            />
                        </>
                    )}
                    {selected?.type === "text" && (
                        <>
                            <ColorPicker
                                value={selected.color}
                                onChange={(color) => changeSelected({ color })}
                            />
                            <Action
                                label="Riduci testo"
                                icon={<TextDecrease />}
                                onClick={() =>
                                    changeSelected({
                                        fontSize: clampFontSize(
                                            selected.fontSize / 1.2,
                                        ),
                                    })
                                }
                            />
                            <Action
                                label="Ingrandisci testo"
                                icon={<TextIncrease />}
                                onClick={() =>
                                    changeSelected({
                                        fontSize: clampFontSize(
                                            selected.fontSize * 1.2,
                                        ),
                                    })
                                }
                            />
                            <Action
                                label="Modifica testo"
                                icon={<EditOutlined />}
                                onClick={() => setTextDialog(selected)}
                            />
                        </>
                    )}
                    {selected && (
                        <Action
                            label="Elimina elemento"
                            icon={<DeleteOutline color="error" />}
                            onClick={removeSelected}
                        />
                    )}
                </Stack>
            </Box>

            {status === "error" && (
                <Alert
                    severity="error"
                    sx={{ borderRadius: 0 }}
                    action={
                        <>
                            <Button
                                color="inherit"
                                size="small"
                                onClick={() => void flush()}
                            >
                                Riprova
                            </Button>
                            <Button
                                color="inherit"
                                size="small"
                                onClick={() => {
                                    discard();
                                    onClose();
                                }}
                            >
                                Esci senza salvare
                            </Button>
                        </>
                    }
                >
                    Modifiche non salvate.
                </Alert>
            )}

            <Box sx={{ flexGrow: 1, minHeight: 0, p: { xs: 1, sm: 2 } }}>
                <Box
                    ref={area}
                    sx={{
                        width: "100%",
                        height: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                    }}
                >
                    {scale > 0 && (
                        <Box
                            sx={{
                                display: "flex",
                                flexShrink: 0,
                                borderRadius: 1,
                                overflow: "hidden",
                                boxShadow: 12,
                            }}
                        >
                            {Array.from({ length: perView }, (_, slot) => {
                                const item = visible[slot];
                                // Le pagine dispari stanno a sinistra, con la rilegatura a destra.
                                const left = (first + slot) % 2 === 0;
                                const inner = left ? "right" : "left";
                                return (
                                    <Box
                                        key={item?.id ?? "blank"}
                                        sx={{
                                            position: "relative",
                                            width: PAGE_WIDTH * scale,
                                            height: PAGE_HEIGHT * scale,
                                            bgcolor: item ? PAPER : "#e6dcc6",
                                            backgroundImage: [
                                                `linear-gradient(to ${inner}, transparent 90%, rgba(70, 45, 20, 0.28))`,
                                                ...(item
                                                    ? [
                                                          `repeating-linear-gradient(transparent 0 ${40 * scale - 1}px, rgba(90, 120, 160, 0.16) ${40 * scale - 1}px ${40 * scale}px)`,
                                                      ]
                                                    : []),
                                            ].join(", "),
                                        }}
                                    >
                                        {item && (
                                            <>
                                                {/* Margine esterno */}
                                                <Box
                                                    sx={{
                                                        position: "absolute",
                                                        top: 0,
                                                        bottom: 0,
                                                        [left
                                                            ? "left"
                                                            : "right"]:
                                                            44 * scale,
                                                        borderLeft:
                                                            "1px solid rgba(179, 38, 30, 0.3)",
                                                    }}
                                                />
                                                <PageView
                                                    page={item}
                                                    scale={scale}
                                                    active={item === page}
                                                    tool={tool}
                                                    pen={pen}
                                                    selectedId={
                                                        item === page
                                                            ? selectedId
                                                            : null
                                                    }
                                                    photoUrls={photoUrls}
                                                    onActivate={() =>
                                                        setIndex(first + slot)
                                                    }
                                                    onSelect={setSelectedId}
                                                    onEditText={(element) => {
                                                        setSelectedId(
                                                            element.id,
                                                        );
                                                        setTextDialog(element);
                                                    }}
                                                    onChange={(change) =>
                                                        updateElements(
                                                            item.id,
                                                            change,
                                                        )
                                                    }
                                                />
                                                <Box
                                                    aria-hidden
                                                    sx={{
                                                        position: "absolute",
                                                        bottom: 6 * scale,
                                                        [left
                                                            ? "left"
                                                            : "right"]:
                                                            14 * scale,
                                                        color: "#6b5b45",
                                                        fontFamily:
                                                            "Georgia, serif",
                                                        fontSize: Math.max(
                                                            10,
                                                            18 * scale,
                                                        ),
                                                        fontWeight:
                                                            perView === 2 &&
                                                            item === page
                                                                ? 700
                                                                : 400,
                                                        textDecoration:
                                                            perView === 2 &&
                                                            item === page
                                                                ? "underline"
                                                                : "none",
                                                        pointerEvents: "none",
                                                    }}
                                                >
                                                    {item.page_number}
                                                </Box>
                                            </>
                                        )}
                                    </Box>
                                );
                            })}
                        </Box>
                    )}
                </Box>
            </Box>

            <Stack
                direction="row"
                sx={{
                    bgcolor: "background.paper",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 1,
                }}
            >
                <Action
                    label="Pagina precedente"
                    icon={<ChevronLeft />}
                    disabled={first === 0}
                    onClick={() => goTo(first - perView)}
                />
                <Typography variant="body2" aria-live="polite">
                    {visible.map((item) => item.page_number).join("–")} di{" "}
                    {pages.length}
                </Typography>
                <Action
                    label="Pagina successiva"
                    icon={<ChevronRight />}
                    disabled={first + perView >= pages.length}
                    onClick={() => goTo(first + perView)}
                />
                <Button
                    startIcon={<NoteAddOutlined />}
                    disabled={adding}
                    onClick={addPage}
                >
                    Aggiungi pagina
                </Button>
            </Stack>

            {textDialog && (
                <TextDialog
                    initial={textDialog === "new" ? "" : textDialog.text}
                    onSave={saveText}
                    onClose={() => setTextDialog(null)}
                />
            )}
            {picking && (
                <PhotoPicker
                    trip={trip}
                    photos={photos}
                    urls={photoUrls}
                    onPick={addPhoto}
                    onClose={() => setPicking(false)}
                />
            )}
        </Dialog>
    );
};
