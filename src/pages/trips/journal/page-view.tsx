import Box from "@mui/material/Box";
import InputBase from "@mui/material/InputBase";
import Konva from "konva";
import {
    type PointerEvent,
    type ReactNode,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    Circle,
    Group,
    Image as KonvaImage,
    Layer,
    Line,
    Rect,
    Stage,
    Text,
    Transformer,
} from "react-konva";
import {
    clampFontSize,
    FONTS,
    type JournalElement,
    type JournalPage,
    keepOnPage,
    PAGE_HEIGHT,
    PAGE_WIDTH,
    type PhotoElement,
    type SlotElement,
    type StrokeElement,
    type TextElement,
    type Tool,
    touchesStroke,
} from "./model";

const HINT_COLOR = "#75694f";
const LINE_HEIGHT = 1.25;
const ERASER_RADIUS = 10;
const MIN_POINT_DISTANCE = 2;

const useImage = (url: string | undefined) => {
    const [image, setImage] = useState<HTMLImageElement>();
    useEffect(() => {
        if (!url) return;
        const element = new Image();
        // Quando l'URL firmato viene rinnovato resta visibile l'immagine precedente.
        element.onload = () => setImage(element);
        element.src = url;
        return () => {
            element.onload = null;
        };
    }, [url]);
    return image;
};

type ElementProps<T> = {
    element: T;
    onChange: (changes: Partial<T>) => void;
};

const settleDrag = (node: Konva.Node) => {
    const position = keepOnPage(node.x(), node.y(), node.width(), node.height());
    node.position(position);
    return position;
};

const TextNode = ({
    element,
    hidden,
    onChange,
    onEdit,
}: ElementProps<TextElement> & { hidden: boolean; onEdit: () => void }) => (
    <Text
        id={element.id}
        name="element"
        x={element.x}
        y={element.y}
        width={element.width}
        text={element.text}
        fill={element.color}
        fontSize={element.fontSize}
        fontFamily={FONTS[element.font ?? "body"]}
        fontStyle={element.font === "title" ? "700" : "normal"}
        lineHeight={LINE_HEIGHT}
        opacity={hidden ? 0 : 1}
        draggable
        onDblClick={onEdit}
        onDblTap={onEdit}
        onDragEnd={({ target }) => onChange(settleDrag(target))}
        onTransform={({ target }) => {
            // Ridimensiona il testo anziché deformarlo.
            const node = target as Konva.Text;
            node.width(Math.max(40, node.width() * node.scaleX()));
            node.fontSize(clampFontSize(node.fontSize() * node.scaleY()));
            node.scale({ x: 1, y: 1 });
        }}
        onTransformEnd={({ target }) => {
            const node = target as Konva.Text;
            onChange({
                ...settleDrag(node),
                width: node.width(),
                fontSize: node.fontSize(),
            });
        }}
    />
);

const PhotoNode = ({
    element,
    url,
    missing,
    onChange,
}: ElementProps<PhotoElement> & {
    url: string | undefined;
    missing: boolean;
}) => {
    const image = useImage(url);
    const { x, y, width, height } = element;
    const common = {
        id: element.id,
        name: "element",
        x,
        y,
        width,
        height,
        draggable: true,
        stroke: "#ffffff",
        strokeWidth: 8,
        onDragEnd: ({ target }: Konva.KonvaEventObject<DragEvent>) =>
            onChange(settleDrag(target)),
        onTransformEnd: ({ target }: Konva.KonvaEventObject<Event>) => {
            const size = {
                width: target.width() * target.scaleX(),
                height: target.height() * target.scaleY(),
            };
            target.scale({ x: 1, y: 1 });
            target.size(size);
            onChange({ ...settleDrag(target), ...size });
        },
    };
    if (image) {
        return (
            <KonvaImage
                {...common}
                image={image}
                shadowColor="#000000"
                shadowOpacity={0.25}
                shadowBlur={8}
                shadowOffsetY={2}
            />
        );
    }
    return (
        <Group>
            <Rect {...common} fill="#ddd6c8" />
            {missing && (
                <Text
                    x={x}
                    y={y}
                    width={width}
                    height={height}
                    align="center"
                    verticalAlign="middle"
                    text="Foto non disponibile"
                    fontSize={18}
                    fill="#6b6455"
                    listening={false}
                />
            )}
        </Group>
    );
};

/** Spunto o cornice: un tocco lo completa, la crocetta lo toglie. */
const HintNode = ({
    element,
    scale,
    hidden,
    onChange,
    onUse,
    onRemove,
}: ElementProps<TextElement | SlotElement> & {
    scale: number;
    hidden: boolean;
    onUse: () => void;
    onRemove: () => void;
}) => {
    const isSlot = element.type === "slot";
    const text = isSlot
        ? {
              text: "+\nAggiungi una foto",
              fontSize: 22,
              fontFamily: FONTS.body,
              align: "center",
          }
        : {
              text: element.text,
              fontSize: element.fontSize,
              fontFamily: FONTS[element.font ?? "body"],
              fontStyle: element.font === "title" ? "700" : "italic",
          };
    const { width } = element;
    const { text: content, fontSize, fontFamily, fontStyle } = {
        fontStyle: "normal",
        ...text,
    };
    const textHeight = useMemo(
        () =>
            new Konva.Text({
                text: content,
                fontSize,
                fontFamily,
                fontStyle,
                width,
                lineHeight: LINE_HEIGHT,
            }).height(),
        [content, fontSize, fontFamily, fontStyle, width],
    );
    const height = isSlot ? element.height : textHeight;
    const setCursor = (cursor: string) => (event: Konva.KonvaEventObject<MouseEvent>) => {
        event.target.getStage()!.container().style.cursor = cursor;
    };
    // La crocetta resta della stessa misura su ogni schermo.
    const cross = 4 / scale;
    // Dentro l'angolo della cornice: sul bordo la coprirebbero le maniglie di ciò che sta accanto.
    const inset = 18 / scale;
    return (
        <Group
            x={element.x}
            y={element.y}
            width={width}
            height={height}
            visible={!hidden}
            draggable
            onClick={onUse}
            onTap={onUse}
            onMouseEnter={setCursor("pointer")}
            onMouseLeave={setCursor("")}
            onDragEnd={({ target }) => onChange(settleDrag(target))}
        >
            <Rect
                x={isSlot ? 0 : -8}
                y={isSlot ? 0 : -6}
                width={width + (isSlot ? 0 : 16)}
                height={height + (isSlot ? 0 : 12)}
                fill={isSlot ? "rgba(255, 253, 247, 0.75)" : "rgba(222, 203, 150, 0.16)"}
                stroke="#a08e6c"
                strokeWidth={isSlot ? 1.5 : 0}
                dash={[9, 7]}
                cornerRadius={2}
            />
            <Text
                {...text}
                width={width}
                y={isSlot ? (height - textHeight) / 2 : 0}
                lineHeight={LINE_HEIGHT}
                fill={HINT_COLOR}
                listening={false}
            />
            <Group
                x={isSlot ? width - inset : width + 8 / scale}
                y={isSlot ? inset : -6}
                name="remove-hint"
                onClick={(event) => {
                    event.cancelBubble = true;
                    onRemove();
                }}
                onTap={(event) => {
                    event.cancelBubble = true;
                    onRemove();
                }}
            >
                <Circle
                    radius={10 / scale}
                    hitStrokeWidth={14 / scale}
                    fill="#fffdf7"
                    stroke="#a08e6c"
                    strokeWidth={1 / scale}
                />
                <Line
                    points={[-cross, -cross, cross, cross]}
                    stroke={HINT_COLOR}
                    strokeWidth={1.75 / scale}
                    listening={false}
                />
                <Line
                    points={[-cross, cross, cross, -cross]}
                    stroke={HINT_COLOR}
                    strokeWidth={1.75 / scale}
                    listening={false}
                />
            </Group>
        </Group>
    );
};

const StrokeNode = ({ stroke }: { stroke: Omit<StrokeElement, "id"> }) => (
    <Line
        points={stroke.points}
        stroke={stroke.color}
        strokeWidth={stroke.width}
        lineCap="round"
        lineJoin="round"
        listening={false}
    />
);

type Props = {
    page: JournalPage;
    scale: number;
    active: boolean;
    /** Posizione nel quaderno aperto; assente se si vede una pagina sola. */
    side?: "left" | "right";
    tool: Tool;
    pen: { color: string; width: number };
    selectedId: string | null;
    writingId: string | null;
    /** URL per foto; undefined finché l'elenco delle foto non è caricato. */
    photoUrls: Map<string, string | undefined> | undefined;
    /** Comandi dell'elemento selezionato, mostrati accanto ad esso. */
    options: ReactNode;
    onActivate: () => void;
    onSelect: (elementId: string | null) => void;
    onWrite: (element: TextElement) => void;
    onWriteNew: (x: number, y: number) => void;
    onWritten: () => void;
    onFillSlot: (slot: SlotElement) => void;
    onChange: (
        change: (elements: JournalElement[]) => JournalElement[],
    ) => void;
};

export const PageView = ({
    page,
    scale,
    active,
    side,
    tool,
    pen,
    selectedId,
    writingId,
    photoUrls,
    options,
    onActivate,
    onSelect,
    onWrite,
    onWriteNew,
    onWritten,
    onFillSlot,
    onChange,
}: Props) => {
    const stage = useRef<Konva.Stage>(null);
    const transformer = useRef<Konva.Transformer>(null);
    const drawing = useRef<{ pointerId: number; points: number[] } | null>(
        null,
    );
    const [draft, setDraft] = useState<number[] | null>(null);
    const { elements } = page.content;
    const selected = elements.find(({ id }) => id === selectedId);
    const writing = elements.find(
        (element): element is TextElement =>
            element.type === "text" && element.id === writingId,
    );
    const [dragging, setDragging] = useState(false);
    /** Ingombro dell'elemento selezionato, in pixel. */
    const [frame, setFrame] = useState<{
        center: number;
        top: number;
        bottom: number;
    } | null>(null);

    useEffect(() => {
        const node = selectedId
            ? stage.current?.findOne(
                  (candidate: Konva.Node) => candidate.id() === selectedId,
              )
            : undefined;
        // Dipende dagli elementi: una foto cambia nodo quando finisce di caricarsi.
        transformer.current?.nodes(node && !writingId ? [node] : []);
        const box = node?.getClientRect({ skipShadow: true });
        const next = box && {
            center: Math.round(box.x + box.width / 2),
            top: Math.round(box.y),
            bottom: Math.round(box.y + box.height),
        };
        setFrame((current) =>
            current?.center === next?.center &&
            current?.top === next?.top &&
            current?.bottom === next?.bottom
                ? current
                : (next ?? null),
        );
    });

    const changeElement = (id: string, changes: Partial<JournalElement>) =>
        onChange((current) =>
            current.map((element) =>
                element.id === id
                    ? ({
                          ...element,
                          // Un testo già pronto, se toccato, diventa dell'utente.
                          ...(element.type === "text" &&
                              element.origin === "auto" && {
                                  origin: undefined,
                              }),
                          ...changes,
                      } as JournalElement)
                    : element,
            ),
        );

    const removeElement = (id: string) =>
        onChange((current) => current.filter((element) => element.id !== id));

    const pointAt = (event: PointerEvent) => {
        const box = event.currentTarget.getBoundingClientRect();
        const round = (value: number, max: number) =>
            Math.round(Math.min(max, Math.max(0, value)) * 10) / 10;
        return [
            round((event.clientX - box.left) / scale, PAGE_WIDTH),
            round((event.clientY - box.top) / scale, PAGE_HEIGHT),
        ];
    };

    const eraseAt = (x: number, y: number) => {
        const hit = (element: JournalElement) =>
            element.type === "stroke" &&
            touchesStroke(element, x, y, ERASER_RADIUS);
        if (elements.some(hit)) {
            onChange((current) => current.filter((element) => !hit(element)));
        }
    };

    const start = (event: PointerEvent) => {
        if (drawing.current || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        onActivate();
        const [x, y] = pointAt(event);
        // Il secondo punto, quasi coincidente, rende visibile anche un semplice tocco.
        drawing.current = {
            pointerId: event.pointerId,
            points: [x, y, x + 0.1, y],
        };
        if (tool === "erase") eraseAt(x, y);
        else setDraft(drawing.current.points);
    };

    const move = (event: PointerEvent) => {
        const current = drawing.current;
        if (current?.pointerId !== event.pointerId) return;
        const [x, y] = pointAt(event);
        if (tool === "erase") {
            eraseAt(x, y);
            return;
        }
        const [lastX, lastY] = current.points.slice(-2);
        if (Math.hypot(x - lastX, y - lastY) < MIN_POINT_DISTANCE) return;
        current.points = [...current.points, x, y];
        setDraft(current.points);
    };

    const end = (event: PointerEvent) => {
        const current = drawing.current;
        if (current?.pointerId !== event.pointerId) return;
        drawing.current = null;
        setDraft(null);
        if (tool === "draw") {
            onChange((existing) => [
                ...existing,
                {
                    id: crypto.randomUUID(),
                    type: "stroke",
                    points: current.points,
                    ...pen,
                },
            ]);
        }
    };

    // Doppio clic sulla carta: si scrive in quel punto.
    const writeHere = ({ target }: Konva.KonvaEventObject<Event>) => {
        const point = stage.current?.getRelativePointerPosition();
        if (target === target.getStage() && point) {
            onWriteNew(Math.min(point.x, PAGE_WIDTH - 200), point.y - 16);
        }
    };

    return (
        <Box
            role="group"
            aria-label={`Pagina ${page.page_number}`}
            aria-current={active ? "page" : undefined}
            sx={{
                position: "relative",
                width: PAGE_WIDTH * scale,
                height: PAGE_HEIGHT * scale,
                // Nella pagina non c'è nulla da scorrere: ogni gesto è per l'editor.
                touchAction: "none",
                userSelect: "none",
            }}
        >
            <Stage
                ref={stage}
                width={PAGE_WIDTH * scale}
                height={PAGE_HEIGHT * scale}
                scaleX={scale}
                scaleY={scale}
                onPointerDown={({ target }) => {
                    onActivate();
                    if (target === target.getStage()) onSelect(null);
                    else if (target.name() === "element") onSelect(target.id());
                    else if (!target.findAncestor("Transformer")) onSelect(null);
                }}
                onDblClick={writeHere}
                onDblTap={writeHere}
                onDragStart={() => setDragging(true)}
                onDragEnd={() => setDragging(false)}
            >
                <Layer>
                    {elements.map((element) => {
                        switch (element.type) {
                            case "slot":
                                return (
                                    <HintNode
                                        key={element.id}
                                        element={element}
                                        scale={scale}
                                        hidden={false}
                                        onChange={(changes) =>
                                            changeElement(element.id, changes)
                                        }
                                        onUse={() => onFillSlot(element)}
                                        onRemove={() => removeElement(element.id)}
                                    />
                                );
                            case "text":
                                if (element.origin === "prompt") {
                                    return (
                                        <HintNode
                                            key={element.id}
                                            element={element}
                                            scale={scale}
                                            hidden={element === writing}
                                            onChange={(changes) =>
                                                changeElement(
                                                    element.id,
                                                    changes,
                                                )
                                            }
                                            onUse={() => onWrite(element)}
                                            onRemove={() =>
                                                removeElement(element.id)
                                            }
                                        />
                                    );
                                }
                                return (
                                    <TextNode
                                        key={element.id}
                                        element={element}
                                        onChange={(changes) =>
                                            changeElement(element.id, changes)
                                        }
                                        hidden={element === writing}
                                        onEdit={() => onWrite(element)}
                                    />
                                );
                            case "photo":
                                return (
                                    <PhotoNode
                                        key={element.id}
                                        element={element}
                                        url={photoUrls?.get(element.photo_id)}
                                        missing={
                                            !!photoUrls &&
                                            !photoUrls.has(element.photo_id)
                                        }
                                        onChange={(changes) =>
                                            changeElement(element.id, changes)
                                        }
                                    />
                                );
                            case "stroke":
                                return (
                                    <StrokeNode
                                        key={element.id}
                                        stroke={element}
                                    />
                                );
                        }
                    })}
                    {draft && (
                        <StrokeNode
                            stroke={{ type: "stroke", points: draft, ...pen }}
                        />
                    )}
                    <Transformer
                        ref={transformer}
                        rotateEnabled={false}
                        flipEnabled={false}
                        ignoreStroke
                        padding={10}
                        anchorSize={14}
                        anchorCornerRadius={7}
                        enabledAnchors={[
                            "top-left",
                            "top-right",
                            "bottom-left",
                            "bottom-right",
                            ...(selected?.type === "text"
                                ? ["middle-left", "middle-right"]
                                : []),
                        ]}
                        boundBoxFunc={(before, after) =>
                            after.width < 24 || after.height < 12
                                ? before
                                : after
                        }
                    />
                </Layer>
            </Stage>
            {writing && (
                <InputBase
                    key={writing.id}
                    multiline
                    autoFocus
                    value={writing.origin === "prompt" ? "" : writing.text}
                    placeholder={
                        writing.origin === "prompt" ? writing.text : "Scrivi…"
                    }
                    inputProps={{ "aria-label": "Testo" }}
                    onChange={(event) =>
                        changeElement(writing.id, {
                            text: event.target.value,
                            origin: undefined,
                        })
                    }
                    onBlur={onWritten}
                    onKeyDown={(event) => {
                        // Esc termina la scrittura, senza chiudere il diario.
                        if (event.key === "Escape") {
                            event.stopPropagation();
                            (event.target as HTMLElement).blur();
                        }
                    }}
                    sx={{
                        position: "absolute",
                        left: writing.x * scale,
                        top: writing.y * scale,
                        width: writing.width * scale,
                        p: 0,
                        color: writing.color,
                        fontFamily: FONTS[writing.font ?? "body"],
                        fontWeight: writing.font === "title" ? 700 : 400,
                        fontSize: writing.fontSize * scale,
                        lineHeight: LINE_HEIGHT,
                        outline: "1.5px dashed #a08e6c",
                        outlineOffset: 6,
                        "& textarea": {
                            outline: "none",
                            "&::placeholder": { color: HINT_COLOR, opacity: 1 },
                        },
                    }}
                />
            )}
            {options && frame && !dragging && (
                <Box
                    sx={{
                        position: "absolute",
                        zIndex: 3,
                        // Sopra l'elemento, o sotto se in alto non c'è posto.
                        top: frame.top > 70 ? frame.top - 72 : frame.bottom + 22,
                        // I comandi possono sporgere sull'altra pagina, mai fuori dal quaderno.
                        left:
                            side === "left"
                                ? `clamp(190px, ${frame.center}px, 200% - 190px)`
                                : side === "right"
                                  ? `clamp(190px - 100%, ${frame.center}px, 100% - 190px)`
                                  : `clamp(min(50%, 200px), ${frame.center}px, max(50%, 100% - 200px))`,
                        transform: "translateX(-50%)",
                    }}
                >
                    {options}
                </Box>
            )}
            {tool !== "move" && (
                <Box
                    data-testid="drawing-surface"
                    onPointerDown={start}
                    onPointerMove={move}
                    onPointerUp={end}
                    onPointerCancel={end}
                    sx={{
                        position: "absolute",
                        inset: 0,
                        touchAction: "none",
                        cursor: tool === "draw" ? "crosshair" : "cell",
                    }}
                />
            )}
        </Box>
    );
};
