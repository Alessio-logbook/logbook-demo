import Box from "@mui/material/Box";
import type Konva from "konva";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import {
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
    FONT_FAMILY,
    type JournalElement,
    type JournalPage,
    keepOnPage,
    PAGE_HEIGHT,
    PAGE_WIDTH,
    type PhotoElement,
    type StrokeElement,
    type TextElement,
    type Tool,
    touchesStroke,
} from "./model";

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
    onChange,
    onEdit,
}: ElementProps<TextElement> & { onEdit: () => void }) => (
    <Text
        id={element.id}
        name="element"
        x={element.x}
        y={element.y}
        width={element.width}
        text={element.text}
        fill={element.color}
        fontSize={element.fontSize}
        fontFamily={FONT_FAMILY}
        lineHeight={1.25}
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
    tool: Tool;
    pen: { color: string; width: number };
    selectedId: string | null;
    /** URL per foto; undefined finché l'elenco delle foto non è caricato. */
    photoUrls: Map<string, string | undefined> | undefined;
    onActivate: () => void;
    onSelect: (elementId: string | null) => void;
    onEditText: (element: TextElement) => void;
    onChange: (
        change: (elements: JournalElement[]) => JournalElement[],
    ) => void;
};

export const PageView = ({
    page,
    scale,
    active,
    tool,
    pen,
    selectedId,
    photoUrls,
    onActivate,
    onSelect,
    onEditText,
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

    useEffect(() => {
        const node = selectedId
            ? stage.current?.findOne(
                  (candidate: Konva.Node) => candidate.id() === selectedId,
              )
            : undefined;
        transformer.current?.nodes(node ? [node] : []);
        // Dipende dagli elementi: una foto cambia nodo quando finisce di caricarsi.
    });

    const changeElement = (id: string, changes: Partial<JournalElement>) =>
        onChange((current) =>
            current.map((element) =>
                element.id === id
                    ? ({ ...element, ...changes } as JournalElement)
                    : element,
            ),
        );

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

    return (
        <Box
            role="group"
            aria-label={`Pagina ${page.page_number}`}
            aria-current={active ? "page" : undefined}
            sx={{
                position: "relative",
                width: PAGE_WIDTH * scale,
                height: PAGE_HEIGHT * scale,
                overflow: "hidden",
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
                }}
            >
                <Layer>
                    {elements.map((element) => {
                        switch (element.type) {
                            case "text":
                                return (
                                    <TextNode
                                        key={element.id}
                                        element={element}
                                        onChange={(changes) =>
                                            changeElement(element.id, changes)
                                        }
                                        onEdit={() => onEditText(element)}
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
