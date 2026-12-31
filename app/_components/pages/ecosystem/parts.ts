import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/*
 * Seen from above, the core is a cross. Its four open corners are exactly as large as the four machines
 * around it, so together they close to one square block.
 */
export const WIDTH = 1.9;
export const ARM = 0.42;
const GAP = 0.03;
export const MODULE = (WIDTH - ARM) / 2 - GAP;
/** Distance of a docked machine's middle from the core's, along x and z. */
export const DOCKED = ARM / 2 + GAP + MODULE / 2;
export const HEIGHT = 1.72;
export const LAYERS = 9;
export const LAYER = HEIGHT / LAYERS;

/** A box with fine flat bevels that catch the light, moved into place. Written out directly, as dozens are made while the page loads. */
export function block(x: number, y: number, z: number, at: [number, number, number] = [0, 0, 0], bevel = 0.012) {
  const size = [x, y, z], b = Math.min(bevel, x / 2.01, y / 2.01, z / 2.01);
  const position: number[] = [], normal: number[] = [], uv: number[] = [];
  /** The corner on this side, pulled in from every face but `face`. */
  const corner = (side: number[], face: number) => side.map((s, axis) => s * (size[axis] / 2 - (axis === face ? 0 : b)));
  const flat = (points: number[][], direction: number[], along = -1) => {
    const [p, q, r] = points, turn = [0, 1, 2].reduce((sum, k) => {
      const [m, n] = [(k + 1) % 3, (k + 2) % 3];
      return sum + ((q[m] - p[m]) * (r[n] - p[n]) - (q[n] - p[n]) * (r[m] - p[m])) * direction[k];
    }, 0);
    const order = points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
    if (turn < 0) order.reverse();
    const length = Math.hypot(...direction);
    // The brush runs along each face, and across the vertical.
    const [across, up] = along === 1 ? [0, 2] : [along === 0 ? 2 : 0, 1];
    for (const n of order) {
      const point = points[n];
      position.push(point[0] + at[0], point[1] + at[1], point[2] + at[2]);
      normal.push(direction[0] / length, direction[1] / length, direction[2] / length);
      uv.push(along < 0 ? 0 : point[across] / size[across] + 0.5, along < 0 ? 0 : point[up] / size[up] + 0.5);
    }
  };
  const put = (axis: number, value: number, m: number, n: number) => { const side = [0, 0, 0]; side[axis] = value; side[(axis + 1) % 3] = m; side[(axis + 2) % 3] = n; return side; };
  for (let axis = 0; axis < 3; axis++) for (const s of [-1, 1]) {
    flat([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([m, n]) => corner(put(axis, s, m, n), axis)), put(axis, s, 0, 0), axis);
    // The four bevels running along this axis.
    for (const t of [-1, 1]) {
      const [low, high] = [put(axis, -1, s, t), put(axis, 1, s, t)], [m, n] = [(axis + 1) % 3, (axis + 2) % 3];
      flat([corner(low, m), corner(high, m), corner(high, n), corner(low, n)], put(axis, 0, s, t));
    }
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) flat([0, 1, 2].map((face) => corner([sx, sy, sz], face)), [sx, sy, sz]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geometry;
}

/** One geometry, and one draw call, from many. */
export function join(parts: THREE.BufferGeometry[]) {
  const flat = parts.map((part) => part.index ? part.toNonIndexed() : part);
  const joined = mergeGeometries(flat);
  new Set([...parts, ...flat]).forEach((part) => part.dispose());
  return joined;
}

const rod = (radius: number, length: number, at: [number, number, number], sides = 20) => new THREE.CylinderGeometry(radius, radius, length, sides).translate(...at);
const S = MODULE, H = HEIGHT;
const corners = (inset: number): [number, number][] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [x * (S / 2 - inset), z * (S / 2 - inset)]);

/** A foot, a head and four posts: the housing three of the machines share. */
const housing = () => join([
  block(S, 0.1, S, [0, 0.05, 0]), block(S, 0.1, S, [0, H - 0.05, 0]),
  ...corners(0.045).map(([x, z]) => block(0.07, H - 0.2, 0.07, [x, H / 2, z], 0.008)),
]);

/** A disc with one deep notch and a row of small ones, like the selector of a sorting machine. */
function selector(radius: number, thickness: number) {
  const shape = new THREE.Shape();
  const teeth = 36;
  for (let i = 0; i < teeth * 2; i++) {
    const angle = (i / (teeth * 2)) * Math.PI * 2;
    const notch = i < 5 ? 0.72 : i % 2 ? 0.94 : 1;
    const next = ((i + 1) / (teeth * 2)) * Math.PI * 2;
    for (const a of [angle, next]) {
      const [x, y] = [Math.cos(a) * radius * notch, Math.sin(a) * radius * notch];
      if (i === 0 && a === angle) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
  }
  shape.holes.push(new THREE.Path().absarc(0, 0, 0.09, 0, Math.PI * 2, true));
  return new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1, curveSegments: 20 }).rotateX(-Math.PI / 2);
}

/** Blocks of the software machine, each at its place in a grid of 3 × 6 × 3. The middle ones are never seen. */
export const cells = Array.from({ length: 54 }, (_, i) => [i % 3, Math.floor(i / 9), Math.floor(i / 3) % 3] as const).filter(([x, , z]) => x !== 1 || z !== 1);
const CELL = S / 3, CELL_Y = (H - 0.12) / 6;
export const cellPlace = ([x, y, z]: readonly [number, number, number], out = 0): [number, number, number] => [(x - 1) * (CELL + out), 0.12 + CELL_Y * (y + 0.5), (z - 1) * (CELL + out)];

export const SELECTORS = 5;
export const LOUVRES = 11;
export const TRACK = 2.42;

function fadingFloor() {
  // The floor fades out before its own edge, so that it has none.
  const floor = new THREE.RingGeometry(0, 7, 64, 14).rotateX(-Math.PI / 2);
  const fade = new Float32Array(floor.attributes.position.count * 4);
  for (let i = 0; i < floor.attributes.position.count; i++) {
    const far = Math.hypot(floor.attributes.position.getX(i), floor.attributes.position.getZ(i)) / 7;
    fade.set([1, 1, 1, THREE.MathUtils.smoothstep(1 - far, 0.3, 0.8)], i * 4);
  }
  floor.setAttribute("color", new THREE.BufferAttribute(fade, 4));
  return floor;
}

/** One builder for each part. */
function builders() {
  const arms = (width: number, height: number, bevel = 0.012) => join([block(WIDTH, height, width, [0, 0, 0], bevel), block(width, height, WIDTH, [0, 0, 0], bevel)]);
  return {
    layer: () => arms(ARM, LAYER - 0.028),
    /** Runs through all layers. It shows between them when the core opens. */
    spine: () => join([block(0.2, HEIGHT, 0.2, [0, HEIGHT / 2, 0], 0.02), ...[-1, 1].flatMap((s) => [rod(0.028, HEIGHT, [s * 0.68, HEIGHT / 2, 0]), rod(0.028, HEIGHT, [0, HEIGHT / 2, s * 0.68])])]),
    crown: () => join([arms(0.3, 0.05), block(0.2, 0.07, 0.2, [0, 0.03, 0])]),
    seam: () => join([block(WIDTH - 0.34, 0.012, 0.018, [0, 0, 0], 0.004), block(0.018, 0.012, WIDTH - 0.34, [0, 0, 0], 0.004)]),
    plinth: () => join([block(2.5, 0.06, 2.5, [0, 0.03, 0], 0.014), block(2.16, 0.06, 2.16, [0, 0.09, 0], 0.014)]),
    /** The bed a machine travels on, with two guides. High enough to pass over the plinth, and no longer than the travel. */
    tracks: () => block(TRACK, 0.125, 0.5, [TRACK / 2, 0.0625, 0], 0.014),
    rails: () => join([-0.16, 0.16].map((z) => block(TRACK - 0.06, 0.02, 0.05, [TRACK / 2, 0.134, z], 0.006))),
    floor: () => fadingFloor(),
    /** From the core to a machine. One unit long, to be stretched. */
    link: () => join([rod(0.026, 1, [0, 0, 0], 16).rotateZ(Math.PI / 2).translate(0.5, 0, 0.09), rod(0.026, 1, [0, 0, 0], 16).rotateZ(Math.PI / 2).translate(0.5, 0, -0.09)]),
    collar: () => block(0.09, 0.15, 0.34, [0, 0, 0], 0.012),
    housing: () => housing(),
    // Software: identical blocks that can be taken out and put back.
    cell: () => block(CELL - 0.014, CELL_Y - 0.014, CELL - 0.014, [0, 0, 0], 0.012),
    base: () => join([block(S, 0.1, S, [0, 0.05, 0]), block(S * 0.42, H - 0.2, S * 0.42, [0, H / 2, 0])]),
    // Automation: a carriage on two guides, driven by a screw.
    guides: () => join([rod(0.03, H - 0.2, [-0.2, H / 2, 0]), rod(0.03, H - 0.2, [0.2, H / 2, 0])]),
    screw: () => join([rod(0.038, H - 0.2, [0, H / 2, 0], 16), ...Array.from({ length: 26 }, (_, i) => new THREE.TorusGeometry(0.045, 0.011, 4, 10).rotateX(Math.PI / 2 - 0.14).translate(0, 0.16 + (i * (H - 0.32)) / 25, 0))]),
    carriage: () => join([block(S - 0.2, 0.2, S - 0.24), block(S - 0.3, 0.07, S - 0.1, [0, 0.12, 0]), block(S - 0.3, 0.07, S - 0.1, [0, -0.12, 0])]),
    // Intelligence: louvres behind smoked glass, turning until they let through what matters.
    pane: () => block(S - 0.02, H - 0.2, S - 0.02, [0, H / 2, 0], 0.01),
    louvre: () => block(S - 0.2, 0.014, 0.17, [0, 0, 0], 0.004),
    axle: () => join([-1, 1].map((s) => block(0.03, H - 0.2, 0.05, [s * (S / 2 - 0.09), H / 2, 0], 0.005))),
    // Orchestration: selectors on one shaft, each finding its own position until all notches line up.
    selector: () => selector(S / 2 - 0.05, 0.17),
    shaft: () => rod(0.055, H - 0.18, [0, H / 2, 0]),
  };
}

export type EcosystemParts = Record<keyof ReturnType<typeof builders>, THREE.BufferGeometry>;

/** Builds the parts a few at a time, so that a slow phone can still scroll meanwhile. Returns a way to stop. */
export function buildParts(onBuilt: (parts: EcosystemParts) => void) {
  const waiting = Object.entries(builders());
  const parts: Record<string, THREE.BufferGeometry> = {};
  let timer = 0;
  const step = () => {
    const start = performance.now();
    while (waiting.length && performance.now() - start < 8) { const [name, build] = waiting.shift()!; parts[name] = build(); }
    if (waiting.length) timer = window.setTimeout(step, 4);
    else onBuilt(parts as EcosystemParts);
  };
  timer = window.setTimeout(step);
  return () => { window.clearTimeout(timer); Object.values(parts).forEach((part) => part.dispose()); };
}
