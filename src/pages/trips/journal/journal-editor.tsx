import AddPhotoAlternateOutlined from "@mui/icons-material/AddPhotoAlternateOutlined";
import AutoFixNormal from "@mui/icons-material/AutoFixNormal";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import Close from "@mui/icons-material/Close";
import CloudDoneOutlined from "@mui/icons-material/CloudDoneOutlined";
import CloudOffOutlined from "@mui/icons-material/CloudOffOutlined";
import CloudSyncOutlined from "@mui/icons-material/CloudSyncOutlined";
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import Edit from "@mui/icons-material/Edit";
import FontDownloadOutlined from "@mui/icons-material/FontDownloadOutlined";
import Gesture from "@mui/icons-material/Gesture";
import NoteAddOutlined from "@mui/icons-material/NoteAddOutlined";
import TextDecrease from "@mui/icons-material/TextDecrease";
import TextFields from "@mui/icons-material/TextFields";
import TextIncrease from "@mui/icons-material/TextIncrease";
import TipsAndUpdatesOutlined from "@mui/icons-material/TipsAndUpdatesOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Dialog from "@mui/material/Dialog";
import Divider from "@mui/material/Divider";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useList, useNotification } from "@refinedev/core";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { useSignedUrls } from "../../../lib/storage";
import type { Photo, Trip } from "../types";
import {
    clampFontSize,
    COLORS,
    COMPACT,
    DESK,
    editorInsets,
    type JournalElement,
    type JournalPage,
    type SlotElement,
    PAGE_HEIGHT,
    PAGE_WIDTH,
    type TextElement,
    type Tool,
    TWO_PAGES_MIN_WIDTH,
} from "./model";
import { PageView } from "./page-view";
import { PhotoPicker } from "./photo-picker";
import {
    createPrompt,
    createSlot,
    createTitle,
    isSuggestion,
    pageDate,
    withSuggestions,
} from "./suggestions";
import { TextDialog } from "./text-dialog";
import { ColorPicker, CREAM, Tray, TrayButton, TrayIcon } from "./tray";
import { addPageAfter, type SaveStatus, useJournalEditor } from "./use-journal";

const PAPER = "#fbf6e9";
const PEN_WIDTHS = [
    { name: "Tratto sottile", value: 2 },
    { name: "Tratto medio", value: 5 },
    { name: "Tratto spesso", value: 12 },
];
// Sotto questa misura i telefoni ingrandiscono la pagina quando si scrive: meglio
// un riquadro a parte.
const MIN_INLINE_FONT = 16;

const STATUS: Record<SaveStatus, { label: string; icon: ReactNode }> = {
    saved: { label: "Salvato", icon: <CloudDoneOutlined fontSize="small" /> },
    saving: {
        label: "Salvataggio in corso",
        icon: <CloudSyncOutlined fontSize="small" />,
    },
    error: {
        label: "Modifiche non salvate",
        icon: <CloudOffOutlined fontSize="small" />,
    },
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

type Props = {
    trip: Trip;
    initialPages: JournalPage[];
    onClose: () => void;
};

export const JournalEditor = ({ trip, initialPages, onClose }: Props) => {
    const [suggested] = useState(() =>
        initialPages.map((page) => withSuggestions(page, trip)),
    );
    const { pages, status, updateElements, appendPages, flush, discard } =
        useJournalEditor(suggested);
    const { open: notify } = useNotification();
    const [area, size] = useSize();
    const compact = useMediaQuery(COMPACT, { noSsr: true });
    const insets = editorInsets(size.width, compact);
    /** Pagina attiva: riceve i nuovi elementi e determina quali pagine si vedono. */
    const [index, setIndex] = useState(0);
    const [tool, setTool] = useState<Tool>("move");
    const [pen, setPen] = useState({
        color: COLORS[0].value,
        width: PEN_WIDTHS[1].value,
    });
    const [selectedId, setSelectedId] = useState<string | null>(null);
    /** Testo in scrittura direttamente sulla pagina. */
    const [writingId, setWritingId] = useState<string | null>(null);
    /** Testo in scrittura nel riquadro, sugli schermi piccoli. */
    const [textDialog, setTextDialog] = useState<TextElement | null>(null);
    const [picking, setPicking] = useState<SlotElement | "new" | null>(null);
    const [ideas, setIdeas] = useState<HTMLElement | null>(null);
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

    // Foto aggiunte da altri mentre il diario è aperto: l'elenco va riletto.
    const unknownPhotos = pages
        .flatMap(({ content }) => content.elements)
        .flatMap((element) =>
            element.type === "photo" &&
            photoUrls &&
            !photoUrls.has(element.photo_id)
                ? [element.photo_id]
                : [],
        )
        .join();
    const { refetch: refetchPhotos } = photosQuery;
    useEffect(() => {
        if (unknownPhotos) void refetchPhotos();
    }, [unknownPhotos, refetchPhotos]);

    const perView = size.width >= TWO_PAGES_MIN_WIDTH ? 2 : 1;
    const first = Math.floor(index / perView) * perView;
    const visible = pages.slice(first, first + perView);
    const isLast = first + perView >= pages.length;
    const scale = Math.min(
        size.width / (PAGE_WIDTH * perView),
        size.height / PAGE_HEIGHT,
    );
    const page = pages[index];
    const { elements } = page.content;
    const selected = elements.find(({ id }) => id === selectedId);

    const goTo = (target: number) => {
        setIndex(target);
        setSelectedId(null);
    };
    const chooseTool = (next: Tool) => {
        setTool(next);
        setSelectedId(null);
    };

    /** Aggiunge l'elemento, o sostituisce quello con lo stesso id. */
    const put = (element: JournalElement) =>
        updateElements(page.id, (current) =>
            current.some(({ id }) => id === element.id)
                ? current.map((other) =>
                      other.id === element.id ? element : other,
                  )
                : [...current, element],
        );
    const remove = (elementId: string) => {
        updateElements(page.id, (current) =>
            current.filter(({ id }) => id !== elementId),
        );
        setSelectedId(null);
    };
    const changeSelected = (changes: Partial<TextElement>) => {
        if (selected?.type === "text") {
            put({ ...selected, ...changes, origin: undefined });
        }
    };

    // I nuovi elementi sono leggermente sfalsati, così non si coprono del tutto.
    const offset = 72 + (elements.length % 6) * 24;

    const write = (element: TextElement) => {
        setTool("move");
        if (element.fontSize * scale < MIN_INLINE_FONT) {
            setTextDialog(element);
            return;
        }
        if (!elements.some(({ id }) => id === element.id)) put(element);
        setSelectedId(element.id);
        setWritingId(element.id);
    };
    const writeNew = (x = offset, y = offset) =>
        write({
            id: crypto.randomUUID(),
            type: "text",
            x,
            y,
            width: Math.max(160, Math.min(420, PAGE_WIDTH - 40 - x)),
            text: "",
            color: pen.color,
            fontSize: 28,
        });
    const stopWriting = () => {
        const element = elements.find(({ id }) => id === writingId);
        setWritingId(null);
        if (element?.type !== "text") return;
        if (!element.text.trim()) remove(element.id);
        else if (element.origin === "prompt") setSelectedId(null);
    };

    const placePhoto = (
        photo_id: string,
        natural: { width: number; height: number },
    ) => {
        // Nella cornice la foto entra intera e centrata.
        const frame =
            picking && picking !== "new"
                ? picking
                : { x: offset, y: offset, width: 320, height: 320 };
        const ratio = Math.min(
            frame.width / natural.width,
            frame.height / natural.height,
        );
        const width = natural.width * ratio;
        const height = natural.height * ratio;
        const inSlot = frame === picking;
        const id = inSlot ? picking.id : crypto.randomUUID();
        put({
            id,
            type: "photo",
            x: frame.x + (inSlot ? (frame.width - width) / 2 : 0),
            y: frame.y + (inSlot ? (frame.height - height) / 2 : 0),
            width,
            height,
            photo_id,
        });
        setSelectedId(id);
        setPicking(null);
    };

    const addIdea = (element: JournalElement) => {
        put(element);
        setIdeas(null);
    };

    const addPage = async () => {
        setAdding(true);
        try {
            const last = pages[pages.length - 1].page_number;
            const added = await addPageAfter(trip.id, last);
            appendPages(added.map((page) => withSuggestions(page, trip)));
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

    const elementTray = selected && !isHint(selected) && (
        <Tray label="Opzioni dell'elemento">
            {selected.type === "text" && (
                <>
                    <ColorPicker
                        value={selected.color}
                        onChange={(color) => changeSelected({ color })}
                    />
                    <TrayIcon
                        label="Riduci testo"
                        icon={<TextDecrease />}
                        onClick={() =>
                            changeSelected({
                                fontSize: clampFontSize(selected.fontSize / 1.2),
                            })
                        }
                    />
                    <TrayIcon
                        label="Ingrandisci testo"
                        icon={<TextIncrease />}
                        onClick={() =>
                            changeSelected({
                                fontSize: clampFontSize(selected.fontSize * 1.2),
                            })
                        }
                    />
                    {scale * PAGE_WIDTH > 420 && (
                        <TrayIcon
                            label="Cambia carattere"
                            icon={<FontDownloadOutlined />}
                            onClick={() =>
                                changeSelected({
                                    font:
                                        selected.font === "title"
                                            ? undefined
                                            : "title",
                                })
                            }
                        />
                    )}
                    <TrayIcon
                        label="Modifica testo"
                        icon={<Edit />}
                        onClick={() => write(selected)}
                    />
                </>
            )}
            <TrayIcon
                label="Elimina elemento"
                icon={<DeleteOutline />}
                onClick={() => remove(selected.id)}
            />
        </Tray>
    );


    return (
        <Dialog
            open
            fullScreen
            onClose={close}
            aria-label="Diario di bordo"
            slotProps={{
                paper: {
                    sx: {
                        overflow: "hidden",
                        bgcolor: DESK,
                        color: CREAM,
                        backgroundImage: "none",
                    },
                },
            }}
        >
            <Stack
                direction="row"
                sx={{
                    height: insets.top,
                    flexShrink: 0,
                    alignItems: "center",
                    gap: 1,
                    px: { xs: 0.5, sm: 1.5 },
                    "& :focus-visible": { outlineColor: CREAM },
                }}
            >
                <TrayIcon
                    label="Chiudi il diario"
                    icon={<Close />}
                    onClick={close}
                    disabled={closing}
                />
                <Typography
                    component="h2"
                    variant="h6"
                    noWrap
                    sx={{ minWidth: 0, mr: "auto" }}
                >
                    {!compact && trip.name}
                </Typography>
                <Stack
                    direction="row"
                    role="status"
                    aria-label={STATUS[status].label}
                    sx={{ alignItems: "center", gap: 0.75, pr: 1, flexShrink: 0 }}
                >
                    {STATUS[status].icon}
                    <Typography
                        variant="body2"
                        sx={{
                            display: compact
                                ? "none"
                                : { xs: "none", sm: "block" },
                        }}
                    >
                        {STATUS[status].label}
                    </Typography>
                </Stack>
            </Stack>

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

            <Box
                sx={{ flexGrow: 1, minHeight: 0, px: { xs: 1, sm: 2 } }}
                onPointerDown={(event) => {
                    // Un tocco sul tavolo, fuori dalle pagine, toglie la selezione.
                    if (event.target === event.currentTarget.firstChild) {
                        setSelectedId(null);
                    }
                }}
            >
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
                                boxShadow: 12,
                            }}
                        >
                            {Array.from({ length: perView }, (_, slot) => {
                                const item = visible[slot];
                                const active = !!item && item === page;
                                // Le pagine dispari stanno a sinistra, con la rilegatura a destra.
                                const left = (first + slot) % 2 === 0;
                                const inner = left ? "right" : "left";
                                return (
                                    <Box
                                        key={item?.id ?? "blank"}
                                        sx={{
                                            position: "relative",
                                            zIndex: active ? 1 : 0,
                                            width: PAGE_WIDTH * scale,
                                            height: PAGE_HEIGHT * scale,
                                            borderRadius:
                                                perView === 1
                                                    ? 1
                                                    : left
                                                      ? "4px 0 0 4px"
                                                      : "0 4px 4px 0",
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
                                                    active={active}
                                                    side={
                                                        perView === 1
                                                            ? undefined
                                                            : left
                                                              ? "left"
                                                              : "right"
                                                    }
                                                    tool={tool}
                                                    pen={pen}
                                                    selectedId={
                                                        active
                                                            ? selectedId
                                                            : null
                                                    }
                                                    writingId={
                                                        active
                                                            ? writingId
                                                            : null
                                                    }
                                                    photoUrls={photoUrls}
                                                    options={
                                                        active && elementTray
                                                    }
                                                    onActivate={() =>
                                                        setIndex(first + slot)
                                                    }
                                                    onSelect={setSelectedId}
                                                    onWrite={write}
                                                    onWriteNew={writeNew}
                                                    onWritten={stopWriting}
                                                    onFillSlot={setPicking}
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

            {compact && (
                <Box sx={{ height: insets.bottom, flexShrink: 0 }} />
            )}
            <Box
                sx={[
                    {
                        display: "flex",
                        alignItems: "center",
                        gap: 0.5,
                        zIndex: 2,
                    },
                    compact
                        ? {
                              // Nella barra in alto, tra la chiusura e lo stato.
                              position: "absolute",
                              top: 0,
                              left: 52,
                              right: 44,
                              height: insets.top,
                              flexDirection: "row-reverse",
                          }
                        : {
                              position: "relative",
                              height: insets.bottom,
                              flexShrink: 0,
                              flexDirection: { xs: "column", sm: "row" },
                              justifyContent: { xs: "flex-end", sm: "center" },
                              px: 1,
                              pb: { xs: 1, sm: 0 },
                          },
                ]}
            >
                <Stack
                    direction="row"
                    sx={{
                        alignItems: "center",
                        flexShrink: 0,
                        ...(!compact && {
                            position: { sm: "absolute" },
                            right: { sm: 16 },
                        }),
                        "& :focus-visible": { outlineColor: CREAM },
                    }}
                >
                    <TrayIcon
                        label="Pagina precedente"
                        icon={<ChevronLeft />}
                        disabled={first === 0}
                        onClick={() => goTo(first - perView)}
                    />
                    <Typography
                        variant="body2"
                        aria-live="polite"
                        sx={{ minWidth: 56, textAlign: "center" }}
                    >
                        {visible.map((item) => item.page_number).join("–")} di{" "}
                        {pages.length}
                    </Typography>
                    {isLast ? (
                        <TrayIcon
                            label="Aggiungi pagina"
                            icon={<NoteAddOutlined />}
                            disabled={adding}
                            onClick={addPage}
                        />
                    ) : (
                        <TrayIcon
                            label="Pagina successiva"
                            icon={<ChevronRight />}
                            onClick={() => goTo(first + perView)}
                        />
                    )}
                </Stack>

                {tool === "move" ? (
                    <Tray
                        label="Aggiungi alla pagina"
                        sx={compact ? { p: 0.25, mx: "auto" } : undefined}
                    >
                        <TrayButton
                            compact={compact}
                            label="Testo"
                            ariaLabel="Aggiungi testo"
                            icon={<TextFields />}
                            onClick={() => writeNew()}
                        />
                        <TrayButton
                            compact={compact}
                            label="Foto"
                            ariaLabel="Aggiungi foto"
                            icon={<AddPhotoAlternateOutlined />}
                            onClick={() => setPicking("new")}
                        />
                        <TrayButton
                            compact={compact}
                            label="Disegna"
                            icon={<Gesture />}
                            onClick={() => chooseTool("draw")}
                        />
                        <TrayButton
                            compact={compact}
                            label="Idee"
                            icon={<TipsAndUpdatesOutlined />}
                            onClick={(event) => setIdeas(event.currentTarget)}
                        />
                    </Tray>
                ) : (
                    <Tray
                        label="Disegno"
                        sx={
                            compact
                                ? { p: 0.25, mx: "auto" }
                                : { minHeight: 62, px: 1 }
                        }
                    >
                        <ColorPicker
                            value={tool === "draw" ? pen.color : ""}
                            onChange={(color) => {
                                setPen({ ...pen, color });
                                setTool("draw");
                            }}
                        />
                        {PEN_WIDTHS.map(({ name, value }) => (
                            <ButtonBase
                                key={value}
                                aria-label={name}
                                aria-pressed={
                                    tool === "draw" && pen.width === value
                                }
                                onClick={() => {
                                    setPen({ ...pen, width: value });
                                    setTool("draw");
                                }}
                                sx={{
                                    width: 26,
                                    height: 40,
                                    borderRadius: "8px",
                                    bgcolor:
                                        tool === "draw" && pen.width === value
                                            ? "rgba(251,246,233,.2)"
                                            : "transparent",
                                }}
                            >
                                <Box
                                    sx={{
                                        width: value + 3,
                                        height: value + 3,
                                        borderRadius: "50%",
                                        bgcolor: CREAM,
                                    }}
                                />
                            </ButtonBase>
                        ))}
                        <ButtonBase
                            aria-label="Gomma"
                            aria-pressed={tool === "erase"}
                            onClick={() =>
                                setTool(tool === "erase" ? "draw" : "erase")
                            }
                            sx={{
                                width: 38,
                                height: 40,
                                mx: 0.25,
                                borderRadius: "8px",
                                bgcolor:
                                    tool === "erase"
                                        ? "rgba(251,246,233,.25)"
                                        : "transparent",
                            }}
                        >
                            <AutoFixNormal fontSize="small" />
                        </ButtonBase>
                        <Button
                            size="small"
                            onClick={() => chooseTool("move")}
                            sx={{
                                minWidth: 44,
                                bgcolor: CREAM,
                                color: "#2a1f18",
                                borderRadius: "8px",
                                "&:hover": { bgcolor: "#fff" },
                            }}
                        >
                            Fine
                        </Button>
                    </Tray>
                )}
            </Box>

            <Menu
                anchorEl={ideas}
                open={!!ideas}
                onClose={() => setIdeas(null)}
                anchorOrigin={{
                    vertical: compact ? "bottom" : "top",
                    horizontal: "center",
                }}
                transformOrigin={{
                    vertical: compact ? "top" : "bottom",
                    horizontal: "center",
                }}
            >
                <MenuItem onClick={() => addIdea(createTitle(offset, offset))}>
                    Titolo
                </MenuItem>
                <MenuItem
                    onClick={() =>
                        addIdea({
                            id: crypto.randomUUID(),
                            type: "text",
                            x: offset,
                            y: offset,
                            width: 420,
                            text: pageDate(trip, page.page_number),
                            color: COLORS[2].value,
                            fontSize: 24,
                        })
                    }
                >
                    Data
                </MenuItem>
                <MenuItem
                    onClick={() =>
                        addIdea(
                            createPrompt(offset, offset, 420, elements.length),
                        )
                    }
                >
                    Spunto da scrivere
                </MenuItem>
                <MenuItem
                    onClick={() =>
                        addIdea(createSlot(offset, offset, 280, 210))
                    }
                >
                    Cornice per una foto
                </MenuItem>
                <Divider />
                <MenuItem
                    disabled={!elements.some(isSuggestion)}
                    onClick={() => {
                        updateElements(page.id, (current) =>
                            current.filter((element) => !isSuggestion(element)),
                        );
                        setSelectedId(null);
                        setIdeas(null);
                    }}
                >
                    Togli i suggerimenti da pagina {page.page_number}
                </MenuItem>
            </Menu>

            {textDialog && (
                <TextDialog
                    initial={
                        textDialog.origin === "prompt" ? "" : textDialog.text
                    }
                    hint={
                        textDialog.origin === "prompt"
                            ? textDialog.text
                            : undefined
                    }
                    onSave={(text) => {
                        put({ ...textDialog, text, origin: undefined });
                        setSelectedId(textDialog.id);
                        setTextDialog(null);
                    }}
                    onClose={() => setTextDialog(null)}
                />
            )}
            {picking && (
                <PhotoPicker
                    trip={trip}
                    photos={photos}
                    urls={photoUrls}
                    onPick={placePhoto}
                    onClose={() => setPicking(null)}
                />
            )}
        </Dialog>
    );
};

/** Spunti e cornici si toccano per completarli: non hanno opzioni. */
const isHint = (element: JournalElement) =>
    element.type === "slot" ||
    (element.type === "text" && element.origin === "prompt");
