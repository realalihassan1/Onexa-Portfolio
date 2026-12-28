import * as THREE from "three";

/**
 * Geometry for the OneX transformation. The same filaments and the same pieces of glass exist
 * in every stage; only their positions change:
 *   0 orb -> 1 dispersed strands -> 2 organic network -> 3 digital architecture
 */
export const FILAMENTS = 24;
export const POINTS = 256;
/** Every STEP-th point of a filament is a node of the network. */
export const STEP = 32;
export const MODULES = 5;
export const SHELL_RADIUS = 1.08;
/** Distance from the centre of the architecture to its outermost corner. */
export const ARCHITECTURE_RADIUS = 2.75;

const TAU = Math.PI * 2;
type Point = [number, number, number];

/** The homepage orb's generator (see EnergyOrb.tsx), so both orbs share one set of filaments. */
function createRandom(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Filament = { points: Point[]; width: number; alpha: number; phase: number; rate: number; freq: number };

function createOrbFilaments(): Filament[] {
  const rand = createRandom(20261106);
  const rotation = () => {
    const [u1, u2, u3] = [rand(), rand(), rand()];
    const [a, b] = [Math.sqrt(1 - u1), Math.sqrt(u1)];
    return new THREE.Quaternion(a * Math.sin(TAU * u2), a * Math.cos(TAU * u2), b * Math.sin(TAU * u3), b * Math.cos(TAU * u3));
  };
  const filaments: Filament[] = [];
  const add = (at: (t: number) => THREE.Vector3, options: { width: number; alpha: number }) => {
    const points = Array.from({ length: POINTS }, (_, i) => at((i / POINTS) * TAU).toArray() as Point);
    filaments.push({ points, ...options, phase: rand() * 6.283, rate: 0.35 + rand() * 0.9, freq: 1 + Math.floor(rand() * 3) });
  };
  // Wave bands that weave across a tilted equator.
  for (let c = 0; c < 13; c++) {
    const turn = rotation();
    const k = 2 + Math.floor(rand() * 4);
    const amplitude = 0.45 + rand() * 0.75;
    const phase = rand() * 6.283;
    const scale = 0.8 + rand() * 0.22;
    const hero = c < 6;
    add((t) => {
      const lat = amplitude * Math.sin(k * t + phase);
      return new THREE.Vector3(Math.cos(lat) * Math.cos(t), Math.sin(lat), Math.cos(lat) * Math.sin(t)).applyQuaternion(turn).multiplyScalar(scale);
    }, { width: hero ? 1.1 + rand() * 0.5 : 0.5 + rand() * 0.6, alpha: hero ? 0.95 : 0.35 + rand() * 0.45 });
  }
  // Flat rings pressed onto the sphere, then smaller inner rings.
  for (let c = 0; c < 11; c++) {
    const inner = c >= 8;
    const turn = rotation();
    const angle = inner ? 0.7 + rand() * 0.7 : 0.55 + rand() * 0.8;
    const scale = inner ? 0.52 + rand() * 0.24 : 0.8 + rand() * 0.22;
    add((t) => new THREE.Vector3(Math.sin(angle) * Math.cos(t), Math.cos(angle), Math.sin(angle) * Math.sin(t)).applyQuaternion(turn).multiplyScalar(scale),
      inner ? { width: 0.4 + rand() * 0.3, alpha: 0.2 + rand() * 0.25 } : { width: 0.45 + rand() * 0.55, alpha: 0.3 + rand() * 0.45 });
  }
  return filaments;
}

/* The architecture: five framed modules around a core that keeps the orb's rings. */

const HALF = new THREE.Vector3(0.5, 0.5, 0.42);
export const moduleDirections = Array.from({ length: MODULES }, (_, i) => {
  const angle = Math.PI / 2 - (i / MODULES) * TAU;
  return new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0);
});
export const moduleCentres = moduleDirections.map((direction, i) => direction.clone().multiplyScalar(2.05).setZ(i % 2 ? -0.18 : 0.12));

/** Precise rings that stay recognisable as the orb: radius and orientation. */
export const coreRings = [
  { radius: 1.12, turn: new THREE.Euler(0, 0, 0) },
  { radius: 0.98, turn: new THREE.Euler(1.15, 0.35, 0) },
  { radius: 0.98, turn: new THREE.Euler(-1.05, 0.6, 0) },
  { radius: 0.86, turn: new THREE.Euler(0.2, 1.25, 0) },
  { radius: 0.86, turn: new THREE.Euler(1.5, 0, 0) },
  { radius: 0.4, turn: new THREE.Euler(0.8, 0.4, 0) },
  { radius: 0.4, turn: new THREE.Euler(-0.7, 0.9, 0) },
];

const corner = (module: number, bits: number) => module * 8 + bits;
const coreNode = (module: number) => MODULES * 8 + (module % MODULES);

type GraphNode = { precise: THREE.Vector3; organic: THREE.Vector3; module: number; weight: number };

function createGraph() {
  const rand = createRandom(77);
  const nodes: GraphNode[] = [];
  const add = (precise: THREE.Vector3, module: number, weight: number) => {
    const organic = precise.clone().multiplyScalar(1.15).add(new THREE.Vector3((rand() - 0.5) * 1.7, (rand() - 0.5) * 1.4, (rand() - 0.5) * 2.2));
    nodes.push({ precise, organic, module, weight });
  };
  moduleCentres.forEach((centre, m) => {
    for (let bits = 0; bits < 8; bits++) {
      add(centre.clone().add(new THREE.Vector3(bits & 1 ? HALF.x : -HALF.x, bits & 2 ? HALF.y : -HALF.y, bits & 4 ? HALF.z : -HALF.z)), m, 1);
    }
  });
  moduleDirections.forEach((direction, m) => add(direction.clone().multiplyScalar(1.12), m, 0));

  /** Corners of a module ordered from nearest the core to furthest, on its front or back face. */
  const byDistance = (m: number, front: boolean) => [0, 1, 2, 3].map((b) => corner(m, b + (front ? 4 : 0)))
    .sort((a, b) => nodes[a].precise.length() - nodes[b].precise.length());

  // Closed walks along the edges, eight steps each: one per filament.
  const walks: number[][] = [];
  for (let m = 0; m < MODULES; m++) {
    walks.push([0, 1, 3, 2, 6, 7, 5, 4].map((b) => corner(m, b)), [0, 2, 6, 4, 5, 7, 3, 1].map((b) => corner(m, b)));
  }
  for (let m = 0; m < MODULES; m++) {
    const next = (m + 1) % MODULES;
    const [front, back] = [byDistance(m, true), byDistance(next, false)];
    walks.push([coreNode(m), front[0], front[1], coreNode(m), coreNode(next), back[0], back[1], coreNode(next)]);
  }
  for (const front of [true, false]) {
    const outer = moduleDirections.map((_, m) => byDistance(m, front)[3]);
    walks.push([...outer, outer[0], outer[0], outer[0]]);
  }

  // Metal members: every module edge, and two beams from the core to each module.
  const members: [number, number][] = [];
  for (let m = 0; m < MODULES; m++) {
    for (let bits = 0; bits < 8; bits++) for (const axis of [1, 2, 4]) if (!(bits & axis)) members.push([corner(m, bits), corner(m, bits | axis)]);
    members.push([coreNode(m), byDistance(m, true)[0]], [coreNode(m), byDistance(m, false)[0]]);
  }
  return { nodes, walks, members };
}

/** Filament positions for all four stages, plus the per-filament look. */
function createStructure() {
  const orb = createOrbFilaments();
  const graph = createGraph();
  const rand = createRandom(4242);
  const data = new Float32Array(POINTS * FILAMENTS * 4 * 4);
  const write = (stage: number, f: number, i: number, p: THREE.Vector3, w: number) => data.set([p.x, p.y, p.z, w], ((stage * FILAMENTS + f) * POINTS + i) * 4);
  const seeds = orb.map(() => rand());

  // The brightest filaments and a few plain rings become the core; the rest walk the frame.
  const ringOf = new Map([0, 1, 2, 13, 14, 15, 16].map((f, ring) => [f, ring]));
  let walk = 0;
  orb.forEach((filament, f) => {
    const ring = ringOf.get(f);
    const steps = ring === undefined ? graph.walks[walk++] : null;
    const [k, phase, lean] = [2 + Math.floor(rand() * 3), rand() * TAU, rand() * 0.5];
    const bows = Array.from({ length: POINTS / STEP }, () => new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.7));
    for (let i = 0; i < POINTS; i++) {
      const t = (i / POINTS) * TAU;
      const a = new THREE.Vector3(...filament.points[i]);
      write(0, f, i, a, 0);

      // Strands: parts of each loop are drawn far out while the rest stays near the centre.
      const pull = Math.pow(0.5 + 0.5 * Math.sin(k * t + phase), 2.2);
      const strand = a.clone().normalize().multiplyScalar(0.75 + lean + pull * (1.7 + lean * 2));
      strand.add(new THREE.Vector3(Math.sin(t * 3 + phase), Math.cos(t * 2 + phase * 2), Math.sin(t * 2 + phase * 3)).multiplyScalar(0.16));
      write(1, f, i, strand, 0);

      if (steps) {
        const s = Math.floor(i / STEP);
        const u = (i % STEP) / STEP;
        const [from, to] = [graph.nodes[steps[s]], graph.nodes[steps[(s + 1) % steps.length]]];
        const organic = from.organic.clone().lerp(to.organic, u).addScaledVector(bows[s], from === to ? 0 : Math.sin(u * Math.PI));
        // How far this point follows its module when the module is selected: none halfway between two modules.
        const follow = from.module === to.module ? THREE.MathUtils.lerp(from.weight, to.weight, u) : Math.abs(1 - 2 * u);
        write(2, f, i, organic, follow);
        write(3, f, i, from.precise.clone().lerp(to.precise, u), u < 0.5 ? from.module : to.module);
      } else {
        const { radius, turn } = coreRings[ring ?? 0];
        const circle = new THREE.Vector3(Math.cos(t), Math.sin(t), 0).applyEuler(turn);
        const wobble = 1 + 0.16 * Math.sin(t * k + phase) + 0.09 * Math.sin(t * 5 + phase * 2);
        write(2, f, i, circle.clone().multiplyScalar(radius * 1.35 * wobble), 0);
        write(3, f, i, circle.multiplyScalar(radius), 0);
      }
    }
  });

  const texture = new THREE.DataTexture(data, POINTS, FILAMENTS * 4, THREE.RGBAFormat, THREE.FloatType);
  texture.needsUpdate = true;
  return { texture, graph, orb, seeds };
}

export type Structure = ReturnType<typeof createStructure>;

/** One ribbon per filament, widened in screen space by the shader. */
function createRibbons({ orb, seeds }: Structure) {
  const [position, look, extra, index]: number[][] = [[], [], [], []];
  orb.forEach((filament, f) => {
    const start = position.length / 3;
    for (let i = 0; i <= POINTS; i++) for (const side of [-1, 1]) {
      position.push(i, f, side);
      look.push(filament.width, filament.alpha, filament.phase, filament.rate);
      extra.push(filament.freq, seeds[f]);
      if (i < POINTS && side === 1) { const v = start + i * 2; index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("aLook", new THREE.Float32BufferAttribute(look, 4));
  geometry.setAttribute("aExtra", new THREE.Float32BufferAttribute(extra, 2));
  geometry.setIndex(index);
  return geometry;
}

/** Nodes on the filaments (kind 0), lights travelling along them (1) and the orb's stardust (2). */
export function createSparks({ seeds }: Structure, compact: boolean) {
  const rand = createRandom(909);
  const [position, spark, dust]: number[][] = [[], [], []];
  const add = (i: number, f: number, kind: number, at: Point) => {
    position.push(i, f, kind);
    spark.push(seeds[f], rand());
    dust.push(...at);
  };
  for (let f = 0; f < FILAMENTS; f++) for (let i = 0; i < POINTS; i += STEP) add(i, f, 0, [0, 0, 0]);
  for (let n = 0; n < (compact ? 48 : 96); n++) add(rand() * POINTS, n % FILAMENTS, 1, [0, 0, 0]);
  for (let n = 0; n < (compact ? 60 : 130); n++) {
    const at = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(Math.cbrt(rand()));
    add(0, 0, 2, at.toArray() as Point);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("aSpark", new THREE.Float32BufferAttribute(spark, 2));
  geometry.setAttribute("aDust", new THREE.Float32BufferAttribute(dust, 3));
  return geometry;
}

/* The glass shell: one sphere cut into pieces that fit together exactly while it is closed. */

type Panel = { centre: THREE.Vector3; half: [number, number]; normal: THREE.Vector3; module: number };

function createPanels(): Panel[][] {
  const front = new THREE.Vector3(0, 0, 1);
  return moduleCentres.map((centre, m) => {
    const tiles: Panel[] = [];
    const add = (x: number, y: number, z: number, half: [number, number]) => tiles.push({ centre: centre.clone().add(new THREE.Vector3(x, y, z)), half, normal: front, module: m });
    // Three layers per module: tiles, uprights and shelves, stacked in a different order each time.
    const depth = [0.3, 0, -0.3].map((_, i, all) => all[(i + m) % 3]);
    for (let i = 0; i < 4; i++) {
      add(i % 2 ? 0.225 : -0.225, i > 1 ? 0.225 : -0.225, depth[0], [0.205, 0.205]);
      add(-0.345 + i * 0.23, 0, depth[1], [0.085, 0.43]);
      add(0, -0.345 + i * 0.23, depth[2], [0.43, 0.085]);
    }
    return tiles;
  });
}

function fibonacci(count: number, jitter: () => number) {
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - ((i + 0.5) / count) * 2;
    const angle = i * 2.399963;
    const r = Math.sqrt(1 - y * y);
    return new THREE.Vector3(Math.cos(angle) * r + jitter(), y + jitter(), Math.sin(angle) * r + jitter()).normalize();
  });
}

const SIDES = 32;
const RINGS = [0.4, 0.75, 0.94, 1];

function createShell() {
  const rand = createRandom(31);
  const cells = fibonacci(80, () => (rand() - 0.5) * 0.2);
  const panels = createPanels();

  // Give each module the pieces that already face it; the rest close up again around the core.
  const targets: (Panel | undefined)[] = cells.map(() => undefined);
  for (let slot = 0; slot < 12; slot++) for (let m = 0; m < MODULES; m++) {
    let best = -1;
    cells.forEach((cell, c) => { if (!targets[c] && (best < 0 || cell.dot(moduleDirections[m]) > cells[best].dot(moduleDirections[m]))) best = c; });
    targets[best] = panels[m][slot];
  }
  const core = fibonacci(cells.length - MODULES * 12, () => 0);
  let slot = 0;

  const attributes: Record<string, number[]> = { position: [], normal: [], aFlat: [], aFlatNormal: [], aCentre: [], aTarget: [], aPiece: [] };
  const index: number[] = [];

  cells.forEach((n, c) => {
    const u = new THREE.Vector3(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0).cross(n).normalize();
    const v = n.clone().cross(u);
    // Borders with neighbouring cells, as lines in the plane touching the sphere at n.
    const borders = cells.filter((other) => other !== n && other.dot(n) > 0).map((other) => {
      const d = n.clone().sub(other);
      return [u.dot(d), v.dot(d), n.dot(d)];
    });
    let polygon: [number, number][] = [[-3, -3], [3, -3], [3, 3], [-3, 3]];
    for (const [a, b, k] of borders) {
      const next: [number, number][] = [];
      polygon.forEach((p, i) => {
        const q = polygon[(i + 1) % polygon.length];
        const [dp, dq] = [a * p[0] + b * p[1] + k, a * q[0] + b * q[1] + k];
        if (dp >= 0) next.push(p);
        if (dp >= 0 !== dq >= 0) { const t = dp / (dp - dq); next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      });
      polygon = next;
    }
    // Sample the outline evenly, but always hit its true corners so neighbours leave no gaps.
    const angles = Array.from({ length: SIDES }, (_, i) => (i / SIDES) * TAU);
    const used = new Set<number>();
    polygon.forEach(([x, y]) => {
      const angle = (Math.atan2(y, x) + TAU) % TAU;
      let best = Math.round((angle / TAU) * SIDES) % SIDES;
      while (used.has(best)) best = (best + 1) % SIDES;
      used.add(best);
      angles[best] = angle;
    });
    angles.sort((a, b) => a - b);
    const reach = angles.map((angle) => Math.min(...borders.map(([a, b, k]) => { const d = a * Math.cos(angle) + b * Math.sin(angle); return d < 0 ? -k / d : Infinity; })));

    const seed = rand();
    const centre = n.clone().multiplyScalar(SHELL_RADIUS);
    let panel = targets[c];
    if (!panel) {
      const direction = core[slot++];
      panel = { centre: direction.clone().multiplyScalar(0.64), half: [0.19, 0.19], normal: direction, module: -1 };
    }
    const facing = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), panel.normal);

    const add = (side: number, k: number, face: 1 | -1 | 0) => {
      const [angle, r] = [angles[side], reach[side] * k];
      const direction = n.clone().addScaledVector(u, Math.cos(angle) * r).addScaledVector(v, Math.sin(angle) * r).normalize();
      return (outer: boolean) => {
        const at = direction.clone().multiplyScalar(outer ? SHELL_RADIUS : SHELL_RADIUS - 0.055).sub(centre);
        const normal = face ? direction.clone().multiplyScalar(face) : u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v, Math.sin(angle));
        const even = (side / SIDES) * TAU;
        const [x, y] = [Math.cos(even), Math.sin(even)];
        const m = Math.max(Math.abs(x), Math.abs(y));
        const flat = new THREE.Vector3((x / m) * k * panel.half[0], (y / m) * k * panel.half[1], outer ? 0.014 : -0.014).applyQuaternion(facing);
        const flatNormal = (face ? new THREE.Vector3(0, 0, face) : Math.abs(x) >= Math.abs(y) ? new THREE.Vector3(Math.sign(x), 0, 0) : new THREE.Vector3(0, Math.sign(y), 0)).applyQuaternion(facing);
        attributes.position.push(...at.toArray());
        attributes.normal.push(...normal.toArray());
        attributes.aFlat.push(...flat.toArray());
        attributes.aFlatNormal.push(...flatNormal.toArray());
        attributes.aCentre.push(...centre.toArray());
        attributes.aTarget.push(...panel.centre.toArray());
        attributes.aPiece.push(seed, panel.module, face ? k : 1);
      };
    };
    for (const face of [1, -1] as const) {
      const base = attributes.position.length / 3;
      const triangle = (a: number, b: number, d: number) => index.push(base + a, base + (face > 0 ? b : d), base + (face > 0 ? d : b));
      add(0, 0, face)(face > 0);
      RINGS.forEach((k) => { for (let s = 0; s < SIDES; s++) add(s, k, face)(face > 0); });
      for (let s = 0; s < SIDES; s++) {
        const next = (s + 1) % SIDES;
        triangle(0, 1 + s, 1 + next);
        for (let ring = 1; ring < RINGS.length; ring++) {
          const [inner, outer] = [1 + (ring - 1) * SIDES, 1 + ring * SIDES];
          triangle(inner + s, outer + s, outer + next);
          triangle(inner + s, outer + next, inner + next);
        }
      }
    }
    const rim = attributes.position.length / 3;
    for (let s = 0; s < SIDES; s++) { const vertex = add(s, 1, 0); vertex(true); vertex(false); }
    for (let s = 0; s < SIDES; s++) {
      const [a, b] = [rim + s * 2, rim + ((s + 1) % SIDES) * 2];
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  });

  const geometry = new THREE.BufferGeometry();
  Object.entries(attributes).forEach(([name, values]) => geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, 3)));
  geometry.setIndex(index);
  return geometry;
}

/** Built on first use and then kept: the hero and About Us show the same orb. Disposing of a part only frees its copy on the graphics card. */
function once<T>(build: () => T) {
  let kept: T | undefined;
  return () => (kept ??= build());
}
export const getStructure = once(createStructure);
export const getRibbons = once(() => createRibbons(getStructure()));
export const getShell = once(createShell);

/** Builds the orb one part at a time, so that a slow phone can respond in between. */
export async function prepareOrb() {
  for (const build of [getStructure, getRibbons, getShell]) {
    build();
    await new Promise((resolve) => { window.setTimeout(resolve); });
  }
}
