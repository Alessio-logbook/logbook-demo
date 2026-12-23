import {
    BackSide,
    BoxGeometry,
    type BufferAttribute,
    CanvasTexture,
    DirectionalLight,
    FrontSide,
    Group,
    HemisphereLight,
    MathUtils,
    Matrix4,
    Mesh,
    MeshStandardMaterial,
    PCFShadowMap,
    PerspectiveCamera,
    PlaneGeometry,
    Quaternion,
    Scene,
    ShadowMaterial,
    SRGBColorSpace,
    Texture,
    Vector3,
    WebGLRenderer,
} from "three";
import coverUrl from "../../../assets/diary/cover.webp";
import edgeUrl from "../../../assets/diary/edge.webp";
import spineUrl from "../../../assets/diary/spine.webp";
import { PAGE_HEIGHT, PAGE_WIDTH } from "./model";

export const OPENING_MS = 2600;

// Il libro è appoggiato sul piano xy, con il dorso lungo l'asse y e z verso l'alto.
const HEIGHT = 1;
const WIDTH = PAGE_WIDTH / PAGE_HEIGHT;
const HALF = 0.12; // spessore di metà delle pagine
const LEATHER = 0.018;
const SHEETS = 7;
const SEGMENTS = 20;
const FIELD_OF_VIEW = 30;

const loadImage = async (url: string) => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
};

export const loadBookImages = async () => {
    const [cover, spine, edge] = await Promise.all(
        [coverUrl, spineUrl, edgeUrl].map(loadImage),
    );
    return { cover, spine, edge };
};

export type BookImages = Awaited<ReturnType<typeof loadBookImages>>;

/** Pagina a righe come quelle dell'editor, con il margine sul lato esterno. */
const paintPage = (outer: "left" | "right") => {
    const canvas = document.createElement("canvas");
    canvas.width = PAGE_WIDTH;
    canvas.height = PAGE_HEIGHT;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#fbf6e9";
    context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
    context.fillStyle = "rgba(90, 120, 160, 0.2)";
    for (let y = 39; y < PAGE_HEIGHT; y += 40) {
        context.fillRect(0, y, PAGE_WIDTH, 1.5);
    }
    context.fillStyle = "rgba(179, 38, 30, 0.35)";
    context.fillRect(outer === "left" ? 44 : PAGE_WIDTH - 44, 0, 1.5, PAGE_HEIGHT);
    const inner = outer === "left" ? PAGE_WIDTH : 0;
    const shade = context.createLinearGradient(
        inner,
        0,
        Math.abs(inner - PAGE_WIDTH * 0.1),
        0,
    );
    shade.addColorStop(0, "rgba(70, 45, 20, 0.28)");
    shade.addColorStop(1, "rgba(70, 45, 20, 0)");
    context.fillStyle = shade;
    context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
    return new CanvasTexture(canvas);
};

const ease = (value: number) => MathUtils.smootherstep(value, 0, 1);
const span = (value: number, from: number, to: number) =>
    ease((value - from) / (to - from));

/** Prepara la scena; `render` disegna l'istante richiesto, da 0 (chiuso) a 1 (aperto). */
export const createBookScene = (
    canvas: HTMLCanvasElement,
    images: BookImages,
) => {
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;

    const texture = (source: Texture) => {
        source.colorSpace = SRGBColorSpace;
        source.anisotropy = renderer.capabilities.getMaxAnisotropy();
        source.needsUpdate = true;
        return source;
    };
    const material = (map: Texture, side: typeof FrontSide | typeof BackSide = FrontSide) =>
        new MeshStandardMaterial({ map, side, roughness: 0.85 });

    const cover = material(texture(new Texture(images.cover)));
    const spineLeather = material(texture(new Texture(images.spine)));
    const edge = material(texture(new Texture(images.edge)));
    const leather = new MeshStandardMaterial({ color: "#4a2c1c", roughness: 0.9 });
    const leftPage = texture(paintPage("left"));
    const rightPage = texture(paintPage("right"));

    const scene = new Scene();
    const add = (
        parent: Scene | Group,
        geometry: BoxGeometry | PlaneGeometry,
        look: Mesh["material"],
    ) => {
        const mesh = new Mesh(geometry, look);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
    };

    // Ordine delle facce di BoxGeometry: +x, -x, +y, -y, +z, -z.
    const pages = () => new BoxGeometry(WIDTH, HEIGHT * 0.985, HALF);
    const board = () => new BoxGeometry(WIDTH + 0.02, HEIGHT, LEATHER);

    // Metà destra, ferma. La cerniera è l'asse y all'altezza z = 0.
    add(scene, pages(), [edge, edge, edge, edge, material(rightPage), edge]).position.set(
        WIDTH / 2,
        0,
        -HALF / 2,
    );
    add(scene, board(), leather).position.set(WIDTH / 2, 0, -HALF - LEATHER / 2);

    // Metà sinistra: chiusa sta sopra l'altra, poi ruota attorno alla cerniera.
    const lid = new Group();
    scene.add(lid);
    add(lid, pages(), [edge, edge, edge, edge, edge, material(leftPage)]).position.set(
        WIDTH / 2,
        0,
        HALF / 2,
    );
    add(lid, board(), [leather, leather, leather, leather, cover, leather]).position.set(
        WIDTH / 2,
        0,
        HALF + LEATHER / 2,
    );

    const spine = add(
        scene,
        new BoxGeometry(2 * (HALF + LEATHER), HEIGHT, LEATHER),
        [leather, leather, leather, leather, spineLeather, leather],
    );

    // Fogli sciolti che seguono la copertina, flettendosi.
    const front = material(rightPage);
    // Vista dal retro la pagina destra è specchiata, cioè identica a una sinistra.
    const back = material(rightPage, BackSide);
    const sheets = Array.from({ length: SHEETS }, () => {
        const geometry = new PlaneGeometry(WIDTH, HEIGHT * 0.985, SEGMENTS, 1);
        add(scene, geometry, front);
        add(scene, geometry, back);
        return geometry;
    });
    const bendSheet = (geometry: PlaneGeometry, turn: number, lift: number) => {
        const position = geometry.attributes.position as BufferAttribute;
        const step = WIDTH / SEGMENTS;
        let x = 0;
        let z = lift;
        for (let column = 0; column <= SEGMENTS; column++) {
            for (const row of [0, 1]) {
                const index = row * (SEGMENTS + 1) + column;
                position.setX(index, x);
                position.setZ(index, z);
            }
            const angle = turn - Math.sin(turn) * 0.9 * (column / SEGMENTS);
            x += Math.cos(angle) * step;
            z += Math.sin(angle) * step;
        }
        position.needsUpdate = true;
        geometry.computeVertexNormals();
        geometry.computeBoundingSphere();
    };

    const table = add(scene, new PlaneGeometry(12, 12), new ShadowMaterial({ opacity: 0.35 }));
    table.position.z = -HALF - LEATHER - 0.001;
    table.castShadow = false;

    scene.add(new HemisphereLight("#ffffff", "#d8d0c4", 2.6));
    const lamp = new DirectionalLight("#fff4e2", 1.1);
    lamp.position.set(1.4, 2, 4);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.radius = 6;
    lamp.shadow.normalBias = 0.01;
    Object.assign(lamp.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 });
    scene.add(lamp);

    const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 60);
    // Inquadratura iniziale come nella foto; quella finale è dall'alto.
    const azimuth = MathUtils.degToRad(58);
    const elevation = MathUtils.degToRad(36);
    const startRotation = new Quaternion().setFromRotationMatrix(
        new Matrix4().lookAt(
            new Vector3(
                -Math.sin(azimuth) * Math.cos(elevation),
                -Math.cos(azimuth) * Math.cos(elevation),
                Math.sin(elevation),
            ),
            new Vector3(),
            new Vector3(0, 0, 1),
        ),
    );
    const endRotation = new Quaternion();
    const startTarget = new Vector3(WIDTH / 2, 0, 0);
    const endTarget = new Vector3();
    const target = new Vector3();
    let startDistance = 1;
    let endDistance = 1;
    const distanceFor = (visibleHeight: number) =>
        visibleHeight / (2 * Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2)));

    /** `page` è il rettangolo che la prima pagina occuperà nell'editor. */
    const resize = (
        width: number,
        height: number,
        page: { centerX: number; centerY: number; height: number },
    ) => {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        startDistance = distanceFor(Math.max(1.5, 1.95 / camera.aspect));
        endDistance = distanceFor(height / page.height);
        endTarget.set(
            -WIDTH / 2 + (width / 2 - page.centerX) / page.height,
            (page.centerY - height / 2) / page.height,
            0,
        );
    };

    const render = (progress: number) => {
        const turn = Math.PI * span(progress, 0.12, 0.72);
        lid.rotation.y = -turn;

        const lean = -(Math.PI + turn) / 2;
        const reach = LEATHER / 2 + HALF * (turn / Math.PI);
        spine.rotation.y = lean;
        spine.position.set(Math.sin(lean) * reach, 0, Math.cos(lean) * reach);

        sheets.forEach((geometry, index) => {
            const start = 0.2 + index * 0.035;
            const sheetTurn = Math.PI * span(progress, start, start + 0.55);
            // Mai davanti alla copertina che li precede.
            bendSheet(
                geometry,
                Math.min(sheetTurn, turn),
                0.0008 * (1 + Math.abs(SHEETS - 1 - index - (SHEETS - 1) * (sheetTurn / Math.PI))),
            );
        });

        const travel = span(progress, 0.08, 0.95);
        camera.quaternion.slerpQuaternions(startRotation, endRotation, travel);
        target.lerpVectors(startTarget, endTarget, travel);
        // A metà corsa si allontana, per tenere in campo la copertina che si alza.
        const distance =
            MathUtils.lerp(startDistance, endDistance, travel) +
            Math.sin(Math.PI * travel) * startDistance * 0.45;
        camera.position
            .set(0, 0, distance)
            .applyQuaternion(camera.quaternion)
            .add(target);
        renderer.render(scene, camera);
    };

    const dispose = () => {
        scene.traverse((node) => {
            if (!(node instanceof Mesh)) return;
            node.geometry.dispose();
            for (const look of [node.material].flat()) {
                look.map?.dispose();
                look.dispose();
            }
        });
        lamp.dispose();
        renderer.dispose();
    };

    return { resize, render, dispose };
};
