"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ConvexGeometry } from "three/examples/jsm/geometries/ConvexGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** How complete one installation is: 0 while it is far off, 1 when the camera rests in front of it. */
export type Presence = RefObject<number[]>;
export type JourneyMaterials = ReturnType<typeof createJourneyMaterials>;
type InstallationProps = { material: JourneyMaterials; presence: Presence; index: number; compact: boolean; still: boolean };

/** Installations are built around their own origin, roughly 2 units in radius. */
export const INSTALLATION_RADIUS = 2;

export function createJourneyMaterials(rich: boolean) {
  const silver = new THREE.MeshPhysicalMaterial({ color: "#c9d1dd", metalness: 1, roughness: 0.2 });
  const satin = new THREE.MeshStandardMaterial({ color: "#8c98ab", metalness: 1, roughness: 0.38 });
  /** Bead-blasted aluminium: catches the key light on broad faces, where a mirror would only show the dark room. */
  const alloy = new THREE.MeshPhysicalMaterial({ color: "#a9b5c8", metalness: 0.45, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3 });
  const graphite = new THREE.MeshPhysicalMaterial({ color: "#475369", metalness: 0.5, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  const stone = new THREE.MeshStandardMaterial({ color: "#3a4353", metalness: 0.35, roughness: 0.62, flatShading: true });
  const lens = new THREE.MeshPhysicalMaterial(rich
    ? { color: "#f4f8ff", roughness: 0, transmission: 1, thickness: 1.6, ior: 1.5, dispersion: 2, clearcoat: 1 }
    : { color: "#9dbbe6", roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.12, depthWrite: false, clearcoat: 1 });
  const smoked = new THREE.MeshPhysicalMaterial(rich
    ? { color: "#b9cdf0", roughness: 0.12, transmission: 1, thickness: 0.4, ior: 1.3, clearcoat: 1 }
    : { color: "#5f7fb4", roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.28, depthWrite: false });
  /** The blue thread that joins the stages, and the parts it lights. */
  const thread = new THREE.MeshBasicMaterial({ color: new THREE.Color("#1677FF").multiplyScalar(1.7), toneMapped: false });
  const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff1dc").multiplyScalar(1.5), toneMapped: false });
  const lit = [silver, satin, alloy, graphite, stone, lens, smoked];
  return {
    silver, satin, alloy, graphite, stone, lens, smoked, thread, warm,
    setEnvironment(texture: THREE.Texture | null) { lit.forEach((item) => { item.envMap = texture; item.needsUpdate = true; }); },
    dispose() { [...lit, thread, warm].forEach((item) => item.dispose()); },
  };
}

/** Repeatable 0..1 noise, so each visit shows the same arrangement. */
function noise(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function merge(parts: THREE.BufferGeometry[]) {
  const flat = parts.map((part) => {
    const bare = part.index ? part.toNonIndexed() : part.clone();
    bare.deleteAttribute("uv");
    part.dispose();
    return bare;
  });
  const merged = mergeGeometries(flat);
  flat.forEach((part) => part.dispose());
  return merged;
}

/** Staggers a shared 0..1 progress across many parts. */
function stagger(progress: number, order: number, overlap = 0.55) {
  return THREE.MathUtils.smootherstep((progress - order * (1 - overlap)) / overlap, 0, 1);
}

function useOwned<T extends Record<string, THREE.BufferGeometry>>(create: (compact: boolean) => T, compact: boolean) {
  const geometry = useMemo(() => create(compact), [create, compact]);
  useEffect(() => () => Object.values(geometry).forEach((item) => item.dispose()), [geometry]);
  return geometry;
}

/** Many copies of one part in a single draw call, positioned every frame by `place`. */
function Parts({ count, geometry, material, presence, index, still, place }: {
  count: number; geometry: THREE.BufferGeometry; material: THREE.Material; presence: Presence; index: number; still: boolean;
  place: (part: THREE.Object3D, i: number, progress: number, time: number) => void;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const part = useMemo(() => new THREE.Object3D(), []);
  useFrame((state) => {
    const progress = presence.current[index];
    if (!mesh.current || progress <= 0) return;
    const time = still ? 0 : state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      part.position.set(0, 0, 0);
      part.rotation.set(0, 0, 0);
      part.scale.set(1, 1, 1);
      place(part, i, progress, time);
      part.updateMatrix();
      mesh.current.setMatrixAt(i, part.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh key={count} ref={mesh} args={[geometry, material, count]} frustumCulled={false} />;
}

/* 01 Discover: a precision lens passing over unsorted raw material. */

const STONES = 54;
const FINDS = 7;

function createDiscover(compact: boolean) {
  const rough = Array.from({ length: 16 }, (_, i) => {
    const y = 1 - (i / 15) * 2;
    const r = Math.sqrt(1 - y * y) * (0.75 + noise(i) * 0.4);
    return new THREE.Vector3(Math.cos(i * 2.4) * r, y * (0.8 + noise(i + 20) * 0.35), Math.sin(i * 2.4) * r);
  });
  const segments = compact ? 72 : 128;
  const ticks = Array.from({ length: 72 }, (_, i) => new THREE.BoxGeometry(i % 6 ? 0.05 : 0.11, 0.009, 0.012).translate(1.53 + (i % 6 ? 0.025 : 0.055), 0, 0.07).rotateZ((i / 72) * Math.PI * 2));
  return {
    stone: new ConvexGeometry(rough),
    glass: new THREE.SphereGeometry(1.36, segments, compact ? 28 : 48).scale(1, 1, 0.17),
    rim: merge([
      new THREE.TorusGeometry(1.42, 0.075, 16, segments),
      new THREE.TorusGeometry(1.7, 0.016, 8, segments),
      ...[0.5, 2.6, 4.7].map((angle) => new THREE.CylinderGeometry(0.028, 0.028, 0.3, 10).translate(0, 1.57, 0).rotateZ(angle)),
      ...ticks,
    ]),
    seam: new THREE.TorusGeometry(1.5, 0.008, 6, segments),
  };
}

function placeStone(part: THREE.Object3D, i: number, progress: number, time: number) {
  const angle = i * 2.399;
  const spread = Math.sqrt((i + 0.5) / STONES);
  const settle = 1.5 - 0.5 * stagger(progress, noise(i + 2));
  part.position.set(Math.cos(angle) * spread * 2.5 * settle, Math.sin(angle) * spread * 1.75 * settle + Math.sin(time * 0.3 + i) * 0.04, -0.9 - noise(i + 5) * 1.6);
  part.rotation.set(noise(i) * 6 + time * 0.04, noise(i + 9) * 6 + time * 0.03, 0);
  part.scale.setScalar((0.09 + noise(i + 30) ** 2 * 0.26) * (0.6 + progress * 0.4));
}

/** The few pieces worth keeping: small lit cores that line up as the lens finds them. */
function placeFind(part: THREE.Object3D, i: number, progress: number, time: number) {
  const angle = (i / FINDS) * Math.PI * 2 + time * 0.05;
  part.position.set(Math.cos(angle) * 0.62, Math.sin(angle) * 0.62, -0.8);
  part.rotation.set(angle, time * 0.2 + i, 0);
  part.scale.setScalar(0.075 * stagger(progress, i / FINDS));
}

export function DiscoverInstallation({ material, presence, index, compact, still }: InstallationProps) {
  const geometry = useOwned(createDiscover, compact);
  const lens = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!lens.current) return;
    const time = still ? 0 : state.clock.elapsedTime;
    const progress = presence.current[index];
    lens.current.position.set(Math.sin(time * 0.22) * 0.32 + (1 - progress) * 1.4, Math.sin(time * 0.31) * 0.14, 0.35);
    lens.current.rotation.set(Math.sin(time * 0.2) * 0.07, -0.3 + Math.sin(time * 0.17) * 0.12 - (1 - progress) * 0.8, 0);
  });
  const shared = { presence, index, still };
  return <>
    <Parts {...shared} count={STONES} geometry={geometry.stone} material={material.stone} place={placeStone} />
    <Parts {...shared} count={FINDS} geometry={geometry.stone} material={material.thread} place={placeFind} />
    <group ref={lens}>
      <mesh geometry={geometry.glass} material={material.lens} />
      <mesh geometry={geometry.rim} material={material.silver} />
      <mesh geometry={geometry.seam} material={material.thread} />
    </group>
  </>;
}

/* 02 Strategize: loose blocks drop into a measured plan, with one route drawn through it. */

const GRID = 7;
const PITCH = 0.46;
const route = new THREE.CatmullRomCurve3([[-2.4, 1.5], [-1.5, 1.5], [-0.69, 1.45], [-0.69, 0.69], [-0.69, 0.23], [0.23, 0.23], [0.69, 0.2], [0.69, -0.69], [0.69, -1.15], [1.5, -1.15], [2.4, -1.15]].map(([x, z]) => new THREE.Vector3(x, 0.03, z)), false, "catmullrom", 0.12);

function createStrategy(compact: boolean) {
  const line = (length: number, x: number, z: number, turned: boolean) => new THREE.BoxGeometry(turned ? 0.006 : length, 0.006, turned ? length : 0.006).translate(x, 0, z);
  const marks = Array.from({ length: GRID + 1 }, (_, i) => (i - GRID / 2) * PITCH);
  return {
    block: new THREE.BoxGeometry(0.33, 1, 0.33).translate(0, 0.5, 0),
    base: merge([new THREE.CylinderGeometry(2.42, 2.42, 0.05, compact ? 72 : 128).translate(0, -0.05, 0), new THREE.TorusGeometry(2.55, 0.012, 6, compact ? 72 : 128).rotateX(Math.PI / 2)]),
    drawing: merge([...marks.map((m) => line(GRID * PITCH, 0, m, false)), ...marks.map((m) => line(GRID * PITCH, m, 0, true))]),
    route: new THREE.TubeGeometry(route, compact ? 90 : 160, 0.026, 8),
    beacon: new THREE.CylinderGeometry(0.05, 0.05, 0.012, 24),
  };
}

function placeBlock(part: THREE.Object3D, i: number, progress: number, time: number) {
  const [column, row] = [i % GRID, Math.floor(i / GRID)];
  const [x, z] = [(column - (GRID - 1) / 2) * PITCH, (row - (GRID - 1) / 2) * PITCH];
  const far = Math.hypot(x, z) / 2;
  const landed = stagger(progress, noise(i + 3) * 0.6 + far * 0.4);
  const loose = 1 - landed;
  part.position.set(x + (noise(i) - 0.5) * 3.4 * loose, loose * (1.2 + noise(i + 8) * 1.8) + Math.sin(time * 0.5 + i) * 0.03 * loose, z + (noise(i + 4) - 0.5) * 3 * loose);
  part.rotation.set((noise(i + 6) - 0.5) * 3 * loose, (noise(i + 1) - 0.5) * 4 * loose, (noise(i + 2) - 0.5) * 3 * loose);
  part.scale.set(1, 0.1 + noise(i + 12) ** 2 * 0.75 * (1.15 - far) + (column === 4 && row === 3 ? 0.85 : 0), 1);
}

export function StrategyInstallation({ material, presence, index, compact, still }: InstallationProps) {
  const geometry = useOwned(createStrategy, compact);
  const plan = useRef<THREE.Group>(null);
  const drawn = useRef<THREE.Mesh>(null);
  const count = geometry.route.index?.count ?? 0;
  useFrame((state) => {
    const time = still ? 0 : state.clock.elapsedTime;
    if (plan.current) plan.current.rotation.y = 0.62 + Math.sin(time * 0.12) * 0.12 + (1 - presence.current[index]) * 0.7;
    // The route is drawn once the plan has settled.
    drawn.current?.geometry.setDrawRange(0, Math.floor((count * stagger(presence.current[index], 1, 0.6)) / 48) * 48);
  });
  return <group rotation={[0.62, 0, 0]}>
    <group ref={plan}>
      <mesh geometry={geometry.base} material={material.graphite} />
      <mesh geometry={geometry.drawing} material={material.satin} />
      <Parts presence={presence} index={index} still={still} count={GRID * GRID} geometry={geometry.block} material={material.alloy} place={placeBlock} />
      <mesh ref={drawn} geometry={geometry.route} material={material.thread} />
    </group>
  </group>;
}

/* 03 Design: one simple frame, repeated and turned until it becomes architecture. */

function createDesign() {
  const outline = (w: number, h: number) => [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.Shape(outline(1.3, 1.3));
  shape.holes.push(new THREE.Path(outline(1.235, 1.235)));
  const pane = new THREE.BoxGeometry(2.44, 2.44, 0.02);
  return {
    frame: new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }).translate(0, 0, -0.025),
    pane,
    edge: merge([-1, 1].flatMap((side) => [new THREE.BoxGeometry(2.62, 0.014, 0.014).translate(0, side * 1.31, 0), new THREE.BoxGeometry(0.014, 2.62, 0.014).translate(side * 1.31, 0, 0)])),
  };
}

/** Position along the sequence of frames, `u` in 0..1. */
function placeFrame(part: THREE.Object3D, u: number, progress: number, time: number) {
  const open = THREE.MathUtils.smootherstep(progress, 0, 1);
  const turn = (u - 0.5) * Math.PI * (0.12 + open * 0.98) + Math.sin(time * 0.18 + u * 2.4) * 0.05;
  part.position.set(0, 0, (0.5 - u) * (0.5 + open * 4));
  part.rotation.z = turn + Math.PI / 4;
  part.scale.setScalar(0.62 + 0.52 * Math.cos((u - 0.42) * Math.PI) ** 2);
}

export function DesignInstallation({ material, presence, index, compact, still }: InstallationProps) {
  const geometry = useOwned(createDesign, compact);
  const group = useRef<THREE.Group>(null);
  const frames = compact ? 20 : 30;
  const placeRib = useMemo(() => (part: THREE.Object3D, i: number, progress: number, time: number) => placeFrame(part, i / (frames - 1), progress, time), [frames]);
  const shared = { presence, index, still };
  useFrame((state) => {
    if (group.current) group.current.rotation.set(0.12, -0.72 + (still ? 0 : Math.sin(state.clock.elapsedTime * 0.14) * 0.1) + (1 - presence.current[index]) * 0.6, 0);
  });
  return <group ref={group}>
    <Parts {...shared} count={frames} geometry={geometry.frame} material={material.alloy} place={placeRib} />
    <Parts {...shared} count={3} geometry={geometry.pane} material={material.smoked} place={placePane} />
    <Parts {...shared} count={1} geometry={geometry.edge} material={material.thread} place={placeAccent} />
  </group>;
}

function placePane(part: THREE.Object3D, i: number, progress: number, time: number) {
  placeFrame(part, 0.2 + i * 0.27, progress, time);
}

function placeAccent(part: THREE.Object3D, _: number, progress: number, time: number) {
  placeFrame(part, 0, progress, time);
}

/* 04 Develop: separate machined parts closing into one working ring. */

function sector(inner: number, outer: number, count: number, gap: number, depth: number) {
  const half = Math.PI / count - gap;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, -half, half, false);
  shape.absarc(0, 0, inner, half, -half, true);
  return new THREE.ExtrudeGeometry(shape, { depth, curveSegments: 8, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 2 }).translate(0, 0, -depth / 2);
}

function createDevelop(compact: boolean) {
  const segments = compact ? 72 : 128;
  return {
    outer: sector(1.5, 1.95, 12, 0.02, 0.42),
    middle: sector(1.04, 1.44, 9, 0.026, 0.62),
    inner: sector(0.62, 0.98, 6, 0.04, 0.34),
    pin: new THREE.CylinderGeometry(0.045, 0.045, 0.62, 12).rotateX(Math.PI / 2),
    cap: new THREE.CylinderGeometry(0.075, 0.075, 0.03, 6).rotateX(Math.PI / 2).translate(0, 0, 0.3),
    core: merge([new THREE.CylinderGeometry(0.46, 0.52, 0.5, compact ? 40 : 64).rotateX(Math.PI / 2), new THREE.TorusGeometry(0.47, 0.03, 10, segments).translate(0, 0, 0.26)]),
    glow: merge([new THREE.TorusGeometry(0.58, 0.014, 8, segments), new THREE.TorusGeometry(1.01, 0.014, 8, segments), new THREE.TorusGeometry(1.47, 0.014, 8, segments), new THREE.TorusGeometry(0.3, 0.012, 8, segments).translate(0, 0, 0.27)]),
  };
}

/** Ring parts start apart, in depth and distance, and close from the inside out. */
function ringPlacer(count: number, order: number, reach: number, lift: number, radius: number, spin: number) {
  return (part: THREE.Object3D, i: number, progress: number, time: number) => {
    const closed = stagger(progress, order + (i / count) * 0.25);
    const angle = (i / count) * Math.PI * 2 + (1 - closed) * spin + time * spin * 0.05;
    const distance = radius + (1 - closed) * (reach + noise(i + order * 40) * 0.8);
    part.position.set(Math.cos(angle) * distance, Math.sin(angle) * distance, (1 - closed) * lift * (i % 2 ? 1 : -1));
    part.rotation.set(0, (1 - closed) * (i % 2 ? 0.9 : -0.9), angle);
  };
}

const placeOuter = ringPlacer(12, 0.6, 1.5, 0.9, 0, 0.5);
const placeMiddle = ringPlacer(9, 0.35, 1.1, 1.5, 0, -0.7);
const placeInner = ringPlacer(6, 0.1, 0.8, 1.1, 0, 0.9);
const placePin = ringPlacer(12, 0.72, 1.4, 1.4, 1.73, 0.5);

export function DevelopInstallation({ material, presence, index, compact, still }: InstallationProps) {
  const geometry = useOwned(createDevelop, compact);
  const group = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    const time = still ? 0 : state.clock.elapsedTime;
    const progress = presence.current[index];
    if (group.current) group.current.rotation.set(-0.34 + Math.sin(time * 0.16) * 0.06, 0.62 + Math.sin(time * 0.13) * 0.12 - (1 - progress) * 0.5, 0);
    // Power reaches the seams only once the parts have met.
    if (glow.current) glow.current.visible = progress > 0.82;
  });
  const shared = { presence, index, still };
  return <group ref={group}>
    <Parts {...shared} count={12} geometry={geometry.outer} material={material.graphite} place={placeOuter} />
    <Parts {...shared} count={9} geometry={geometry.middle} material={material.alloy} place={placeMiddle} />
    <Parts {...shared} count={6} geometry={geometry.inner} material={material.smoked} place={placeInner} />
    <Parts {...shared} count={12} geometry={geometry.pin} material={material.satin} place={placePin} />
    <Parts {...shared} count={12} geometry={geometry.cap} material={material.silver} place={placePin} />
    <mesh geometry={geometry.core} material={material.satin} />
    <mesh ref={glow} geometry={geometry.glow} material={material.thread} />
  </group>;
}

/* 05 Deploy & Evolve: the finished form opens around its light, with room to keep growing. */

function createEvolve() {
  // A smooth polished leaf: narrow at the root, full near the tip, slightly cupped.
  const blade = new THREE.SphereGeometry(1, 20, 14);
  const points = blade.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i) * 0.5 + 0.5;
    const x = points.getX(i) * 0.15 * (0.35 + y * 0.9);
    points.setXYZ(i, x, y, points.getZ(i) * 0.022 + x * x * 3 + y * y * 0.1);
  }
  blade.computeVertexNormals();
  return {
    blade,
    core: new THREE.IcosahedronGeometry(0.3, 4),
    halo: new THREE.TorusGeometry(2.12, 0.01, 6, 128),
  };
}

export function EvolveInstallation({ material, presence, index, compact, still }: InstallationProps) {
  const geometry = useOwned(createEvolve, compact);
  const group = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);
  const blades = compact ? 70 : 118;
  const placeBlade = useMemo(() => (part: THREE.Object3D, i: number, progress: number, time: number) => {
    const u = (i + 0.5) / blades;
    const open = stagger(progress, 1 - u, 0.6);
    const polar = Math.sqrt(u) * (0.35 + open * 1.5) + Math.sin(time * 0.45 - u * 5) * 0.035 * open;
    const angle = i * 2.39996;
    // Blades point along +Y; tip them away from the viewer-facing axis, then around it.
    part.rotation.order = "ZXY";
    part.rotation.set(Math.PI / 2 - polar, 0, angle);
    part.position.set(-Math.sin(angle), Math.cos(angle), 0).multiplyScalar(Math.sin(polar) * 0.3);
    part.position.z = Math.cos(polar) * 0.3;
    const length = 0.75 + u * 1.15;
    part.scale.set(0.8 + u * 0.9, length * (0.7 + open * 0.3), 1);
  }, [blades]);
  useFrame((state) => {
    const time = still ? 0 : state.clock.elapsedTime;
    const progress = presence.current[index];
    if (group.current) group.current.rotation.set(-0.3 + Math.sin(time * 0.15) * 0.06, -0.24 + Math.sin(time * 0.12) * 0.12, time * 0.03);
    if (halo.current) halo.current.scale.setScalar(0.6 + 0.4 * stagger(progress, 1, 0.5));
  });
  return <>
    <group ref={group}>
      <Parts presence={presence} index={index} still={still} count={blades} geometry={geometry.blade} material={material.silver} place={placeBlade} />
      <mesh geometry={geometry.core} material={material.warm} />
    </group>
    <mesh ref={halo} geometry={geometry.halo} material={material.thread} rotation={[0.1, 0.2, 0]} />
    <pointLight color="#ffe2b8" intensity={26} distance={5} decay={2} />
  </>;
}
