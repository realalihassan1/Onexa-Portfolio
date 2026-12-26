"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ConvexGeometry } from "three/examples/jsm/geometries/ConvexGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { SculptureKit } from "./serviceMaterials";

/** Every sculpture is built to fit a sphere of roughly radius 1. */
export type SculptureProps = { kit: SculptureKit; compact: boolean; still: boolean };

const UP = new THREE.Vector3(0, 1, 0);
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Merges parts sharing a material into one draw call. */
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

/** Repeatable 0..1 noise, so the sculptures look the same on every visit. */
function noise(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function rod(a: THREE.Vector3, b: THREE.Vector3, radius: number, sides = 6) {
  const direction = b.clone().sub(a);
  const geometry = new THREE.CylinderGeometry(radius, radius, direction.length(), sides, 1);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, direction.normalize()));
  return geometry.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** A flat machined ring around the Y axis with crisp edges. */
function band(radius: number, width: number, thickness: number, segments: number) {
  const [inner, outer, h] = [radius - thickness / 2, radius + thickness / 2, width / 2];
  const corners = [[inner, -h], [outer, -h], [outer, h], [inner, h], [inner, -h]].map(([x, y]) => new THREE.Vector2(x, y));
  // One lathe per face: smooth around the ring, sharp between faces.
  return merge([0, 1, 2, 3].map((i) => new THREE.LatheGeometry([corners[i], corners[i + 1]], segments)));
}

/** An irregular cut crystal: rings of points, each [height, radius], wrapped in flat facets. */
function crystal(rings: [number, number][], sides: number, seed: number, irregularity: number) {
  const points: THREE.Vector3[] = [];
  rings.forEach(([y, radius], ring) => {
    if (radius === 0) { points.push(v((noise(seed + ring) - 0.5) * irregularity * 0.5, y, (noise(seed + ring + 9) - 0.5) * irregularity * 0.5)); return; }
    for (let i = 0; i < sides; i++) {
      const n = seed + ring * 17 + i * 3.7;
      const angle = ((i + ring * 0.12 + (noise(n) - 0.5) * irregularity) / sides) * Math.PI * 2;
      const r = radius * (1 + (noise(n + 5) - 0.5) * irregularity);
      points.push(v(Math.cos(angle) * r, y + (noise(n + 11) - 0.5) * irregularity * radius * 0.7, Math.sin(angle) * r));
    }
  });
  return new ConvexGeometry(points);
}

/** A parametric sheet over u,v in 0..1. */
function sheet(point: (u: number, w: number) => THREE.Vector3, uSteps: number, vSteps: number) {
  const positions: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= uSteps; i++) for (let j = 0; j <= vSteps; j++) positions.push(...point(i / uSteps, j / vSteps).toArray());
  const row = vSteps + 1;
  for (let i = 0; i < uSteps; i++) for (let j = 0; j < vSteps; j++) {
    const a = i * row + j;
    index.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function useGeometry<T extends Record<string, THREE.BufferGeometry>>(create: (compact: boolean) => T, compact: boolean) {
  const geometry = useMemo(() => create(compact), [create, compact]);
  useEffect(() => () => Object.values(geometry).forEach((item) => item.dispose()), [geometry]);
  return geometry;
}

function Spin({ speed, still, axis = "y", children }: { speed: number; still: boolean; axis?: "x" | "y" | "z"; children: ReactNode }) {
  const group = useRef<THREE.Group>(null);
  useFrame((state) => { if (!still && group.current) group.current.rotation[axis] = state.clock.elapsedTime * speed; });
  return <group ref={group}>{children}</group>;
}

/** Small lights travelling along curves. One instanced draw call. */
function Energy({ curves, kit, still, size = 0.022, speed = 0.16, perCurve = 1 }: { curves: THREE.Curve<THREE.Vector3>[]; kit: SculptureKit; still: boolean; size?: number; speed?: number; perCurve?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 8, 6), []);
  const scratch = useMemo(() => ({ point: new THREE.Vector3(), matrix: new THREE.Matrix4() }), []);
  const count = curves.length * perCurve;
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame((state) => {
    if (!mesh.current) return;
    const time = still ? 0 : state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const travel = (time * speed + noise(i + 2)) % 1;
      curves[i % curves.length].getPoint(travel, scratch.point);
      const scale = size * Math.max(0.001, Math.sin(travel * Math.PI));
      mesh.current.setMatrixAt(i, scratch.matrix.makeScale(scale, scale, scale).setPosition(scratch.point));
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[geometry, kit.light, count]} frustumCulled={false} />;
}

/* 01: AI Automation. A glass mind holding a cut core, wired to orbiting spheres. */

const automationNodes = ([
  [0.86, 0.46, 0.2, 0.2, true], [-0.78, 0.58, 0.26, 0.15, false], [-0.92, -0.2, -0.12, 0.23, true], [0.62, -0.66, 0.38, 0.17, false],
  [-0.34, -0.86, 0.3, 0.19, true], [0.24, 0.93, -0.3, 0.13, false], [0.9, -0.16, -0.42, 0.12, false],
] as const).map(([x, y, z, radius, isGlass]) => ({ position: v(x, y, z), radius, isGlass }));

const automationLinks = automationNodes.map(({ position }, i) => {
  const start = position.clone().normalize().multiplyScalar(0.3);
  const bend = v(-position.y, position.x, 0.2 * (i % 2 ? 1 : -1)).multiplyScalar(0.28);
  return new THREE.QuadraticBezierCurve3(start, start.clone().lerp(position, 0.6).add(bend), position);
});

function createAutomation(compact: boolean) {
  const [w, h] = compact ? [24, 16] : [32, 20];
  const spheres = (glass: boolean) => automationNodes.filter((node) => node.isGlass === glass).map(({ position, radius }) => new THREE.SphereGeometry(radius, w, h).translate(...position.toArray()));
  const segments = compact ? 80 : 128;
  return {
    core: crystal([[0.44, 0], [0.18, 0.2], [-0.12, 0.24], [-0.44, 0]], 6, 4, 0.5),
    shell: new THREE.SphereGeometry(0.56, compact ? 36 : 56, compact ? 24 : 36),
    glass: merge(spheres(true)),
    chrome: merge([
      ...spheres(false),
      ...automationNodes.filter((node) => node.isGlass).map(({ position, radius }) => new THREE.IcosahedronGeometry(radius * 0.4, 0).translate(...position.toArray())),
      ...automationLinks.map((curve) => new THREE.TubeGeometry(curve, compact ? 16 : 28, 0.014, 6)),
    ]),
    ringOuter: band(1.05, 0.05, 0.018, segments),
    ringInner: band(0.74, 0.022, 0.034, segments),
    ringLight: new THREE.TorusGeometry(1.05, 0.0045, 6, segments).rotateX(Math.PI / 2).translate(0, 0.03, 0),
    beads: merge([0, 2.3, 4.1].map((angle) => new THREE.SphereGeometry(0.036, 16, 12).translate(Math.cos(angle) * 0.74, 0, Math.sin(angle) * 0.74))),
  };
}

export function AutomationSculpture({ kit, compact, still }: SculptureProps) {
  const geometry = useGeometry(createAutomation, compact);
  return <>
    <Spin speed={-0.22} still={still}><mesh geometry={geometry.core} material={kit.obsidian} /></Spin>
    <mesh geometry={geometry.shell} material={kit.bubble} />
    <mesh geometry={geometry.glass} material={kit.bubble} />
    <mesh geometry={geometry.chrome} material={kit.chrome} />
    <Energy curves={automationLinks} kit={kit} still={still} size={0.03} perCurve={2} />
    <group rotation={[0.42, 0, 0.34]}><Spin speed={0.1} still={still}>
      <mesh geometry={geometry.ringOuter} material={kit.chrome} />
      <mesh geometry={geometry.ringLight} material={kit.light} />
    </Spin></group>
    <group rotation={[1.2, 0, -0.5]}><Spin speed={-0.16} still={still}>
      <mesh geometry={geometry.ringInner} material={kit.graphite} />
      <mesh geometry={geometry.beads} material={kit.chrome} />
    </Spin></group>
  </>;
}

/** Radius of the glass shell in the sculpture above. */
export const GLASS_ORB_RADIUS = 0.56;

/** The part of each link that runs from the core to the inside of the glass. */
const innerLinks = automationLinks.map((curve) => {
  const [start, middle, end] = [0, 0.16, 0.32].map((t) => curve.getPoint(t));
  return new THREE.QuadraticBezierCurve3(start, middle, end);
});

function createGlassOrb(compact: boolean) {
  const { core, shell, ...rest } = createAutomation(compact);
  Object.values(rest).forEach((item) => item.dispose());
  return { core, shell };
}

/** Only the centre of the sculpture above: its glass, cut core and travelling lights. Used by the hero. */
export function GlassEnergyOrb({ kit, compact, still }: SculptureProps) {
  const geometry = useGeometry(createGlassOrb, compact);
  return <>
    <Spin speed={-0.22} still={still}><mesh geometry={geometry.core} material={kit.obsidian} /></Spin>
    <mesh geometry={geometry.shell} material={kit.bubble} />
    <Energy curves={innerLinks} kit={kit} still={still} size={0.017} perCurve={2} />
  </>;
}

/* 02: Custom Software. Interlocking machined frames around a chamfered block and glass layers. */

/** The twelve edges of a cube, cut as square bars with corner blocks. */
function cubeFrame(size: number, thickness: number) {
  const h = size / 2;
  const parts: THREE.BufferGeometry[] = [];
  for (const a of [-h, h]) for (const b of [-h, h]) {
    parts.push(new THREE.BoxGeometry(size, thickness, thickness).translate(0, a, b));
    parts.push(new THREE.BoxGeometry(thickness, size, thickness).translate(a, 0, b));
    parts.push(new THREE.BoxGeometry(thickness, thickness, size).translate(a, b, 0));
    for (const c of [-h, h]) parts.push(new THREE.BoxGeometry(thickness * 1.7, thickness * 1.7, thickness * 1.7).translate(a, b, c));
  }
  return parts;
}

function chamferedCube(size: number, chamfer: number) {
  const h = size / 2;
  const c = h - chamfer;
  const points: THREE.Vector3[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) points.push(v(x * h, y * c, z * c), v(x * c, y * h, z * c), v(x * c, y * c, z * h));
  return new ConvexGeometry(points);
}

const softwareSlabs = [-0.36, -0.12, 0.12, 0.36];

function createSoftware() {
  const turned = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.PI / 4, 0, Math.PI / 4));
  const pins = [[0.27, 0.27], [-0.27, 0.27], [0.27, -0.27], [-0.27, -0.27]];
  return {
    block: chamferedCube(0.5, 0.1),
    outer: merge(cubeFrame(1.08, 0.055)),
    inner: merge(cubeFrame(0.84, 0.032).map((part) => part.applyMatrix4(turned))),
    slabs: merge(softwareSlabs.map((y, i) => new THREE.BoxGeometry(i % 3 ? 0.98 : 0.78, 0.045, i % 3 ? 0.78 : 0.98).translate(i % 2 ? 0.07 : -0.07, y, 0))),
    pins: merge([
      ...pins.map(([x, z]) => rod(v(x, -0.68, z), v(x, 0.68, z), 0.016, 10)),
      ...pins.flatMap(([x, z]) => [-0.68, 0.68].map((y) => new THREE.CylinderGeometry(0.036, 0.036, 0.04, 6).translate(x, y, z))),
    ]),
    lines: merge(softwareSlabs.flatMap((y, i) => {
      const depth = (i % 3 ? 0.78 : 0.98) / 2;
      const x = i % 2 ? 0.07 : -0.07;
      return [-1, 1].map((side) => new THREE.BoxGeometry(i % 3 ? 0.98 : 0.78, 0.007, 0.007).translate(x, y, side * depth));
    })),
    bits: merge(Array.from({ length: 11 }, (_, i) => {
      const angle = i * 2.399;
      const y = 0.9 - (i / 10) * 1.8;
      const r = Math.sqrt(Math.max(0.12, 1 - y * y)) * 1.06;
      return chamferedCube(0.06 + noise(i) * 0.08, 0.014).rotateY(noise(i + 3) * 3).rotateX(noise(i + 7) * 3).translate(Math.cos(angle) * r, y, Math.sin(angle) * r);
    })),
  };
}

export function SoftwareSculpture({ kit, compact, still }: SculptureProps) {
  const geometry = useGeometry(createSoftware, compact);
  return <group rotation={[0.42, 0.62, 0]}>
    <mesh geometry={geometry.block} material={kit.obsidian} />
    <mesh geometry={geometry.slabs} material={kit.glass} />
    <mesh geometry={geometry.outer} material={kit.chrome} />
    <mesh geometry={geometry.pins} material={kit.chrome} />
    <mesh geometry={geometry.lines} material={kit.light} />
    <Spin speed={0.14} still={still}><mesh geometry={geometry.inner} material={kit.graphite} /></Spin>
    <Spin speed={-0.05} still={still}><mesh geometry={geometry.bits} material={kit.chrome} /></Spin>
  </group>;
}

/* 03: Web & Digital. One endless ribbon wrapped around curved glass sails. */

/** A knot that never closes on itself visually, so the ribbon reads as continuous flow. */
function ribbonPoint(t: number, spread: number) {
  const a = t * Math.PI * 2;
  return v(
    (Math.sin(a) + 1.75 * Math.sin(2 * a)) * 0.335 * spread,
    (Math.cos(a) - 1.75 * Math.cos(2 * a)) * 0.315 * spread,
    -Math.sin(3 * a) * 0.36 * spread,
  );
}

function ribbon(spread: number, width: number, twists: number, steps: number) {
  return sheet((u, w) => {
    const centre = ribbonPoint(u, spread);
    const tangent = ribbonPoint(u + 0.002, spread).sub(centre).normalize();
    const side = new THREE.Vector3().crossVectors(tangent, centre.clone().normalize()).normalize();
    const angle = u * Math.PI * 2 * twists;
    side.applyAxisAngle(tangent, angle);
    // A shallow curve across the width catches light like bent sheet metal.
    const across = (w - 0.5) * width * (0.72 + 0.28 * Math.sin(u * Math.PI * 4 + 1));
    const crown = new THREE.Vector3().crossVectors(side, tangent).multiplyScalar(0.05 * (1 - (2 * w - 1) ** 2));
    return centre.addScaledVector(side, across).add(crown);
  }, steps, 8);
}

/** A thin, solid, curved pane: two offset sheets joined at the edges. */
function sail(radius: number, arc: number, height: number, turn: number, thickness: number, steps: number) {
  return sheet((u, w) => {
    const loop = w < 0.45 ? [w / 0.45, 1] : w < 0.5 ? [1, 1 - (w - 0.45) * 40] : w < 0.95 ? [1 - (w - 0.5) / 0.45, -1] : [0, -1 + (w - 0.95) * 40];
    const angle = turn + (u - 0.5) * arc;
    const y = (loop[0] - 0.5) * height * Math.sin(Math.PI * (0.12 + u * 0.76)) + Math.sin(u * 3) * 0.12;
    const r = radius + loop[1] * thickness * 0.5 - Math.abs(y) * 0.22;
    return v(Math.cos(angle) * r, y, Math.sin(angle) * r);
  }, steps, 24);
}

const experienceCurves = [new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => ribbonPoint(i / 40, 1.12)), true)];

function createExperience(compact: boolean) {
  const steps = compact ? 120 : 200;
  return {
    ribbon: ribbon(0.94, 0.36, 1, steps),
    strand: ribbon(1.12, 0.045, 2, steps),
    sails: merge([sail(0.6, 2.1, 1.25, 0.6, 0.035, compact ? 24 : 40), sail(0.5, 1.8, 0.95, 3.7, 0.035, compact ? 24 : 40)]),
    drops: merge([[0.02, 0.05, 0, 0.17], [0.78, 0.62, 0.1, 0.075], [-0.84, 0.5, -0.1, 0.05], [0.1, -0.98, 0.12, 0.06]].map(([x, y, z, r]) => new THREE.SphereGeometry(r, compact ? 24 : 40, compact ? 16 : 28).translate(x, y, z))),
  };
}

export function ExperienceSculpture({ kit, compact, still }: SculptureProps) {
  const geometry = useGeometry(createExperience, compact);
  return <group rotation={[0.12, 0, 0.18]}>
    <mesh geometry={geometry.ribbon} material={kit.film} />
    <mesh geometry={geometry.strand} material={kit.film} />
    <mesh geometry={geometry.drops} material={kit.chrome} />
    <Spin speed={-0.12} still={still}><mesh geometry={geometry.sails} material={kit.glass} /></Spin>
    <Energy curves={experienceCurves} kit={kit} still={still} size={0.022} speed={0.05} perCurve={9} />
  </group>;
}

/* 04: Business Systems. A small city of cut crystals held together by shared decks. */

const towers = ([
  // x, z, bottom, top, radius, glass
  [0, 0, -0.98, 1.08, 0.27, false], [0.47, 0.16, -0.7, 0.62, 0.17, true], [-0.45, 0.24, -0.86, 0.46, 0.19, false],
  [0.18, -0.48, -0.6, 0.78, 0.17, false], [-0.34, -0.38, -0.5, 0.84, 0.14, true], [0.2, 0.52, -0.92, 0.2, 0.15, false], [0.7, -0.26, -0.42, 0.28, 0.11, false],
] as const).map(([x, z, bottom, top, radius, isGlass]) => ({ x, z, bottom, top, radius, isGlass }));

const systemLinks = ([[0, 1, 0.3], [0, 2, 0.12], [0, 3, 0.5], [0, 4, 0.58], [1, 5, -0.16], [2, 5, -0.38], [3, 6, 0.02], [1, 6, 0.1], [2, 4, 0.22]] as const)
  .map(([a, b, y]) => new THREE.LineCurve3(v(towers[a].x, y, towers[a].z), v(towers[b].x, y, towers[b].z)));

/** A thin hexagonal deck with the middle cut away. */
function deck(radius: number, y: number, turn: number) {
  const outline = (r: number) => Array.from({ length: 6 }, (_, i) => new THREE.Vector2(Math.cos((i / 6) * Math.PI * 2) * r, Math.sin((i / 6) * Math.PI * 2) * r));
  const shape = new THREE.Shape(outline(radius));
  shape.holes.push(new THREE.Path(outline(radius * 0.86)));
  return new THREE.ExtrudeGeometry(shape, { depth: 0.022, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 }).rotateX(Math.PI / 2).rotateY(turn).translate(0, y, 0);
}

function createSystems() {
  const cut = (isGlass: boolean) => merge(towers.filter((tower) => tower.isGlass === isGlass).map(({ x, z, bottom, top, radius }, i) => {
    const height = top - bottom;
    return crystal([[top, 0], [top - height * 0.17, radius * 0.86], [bottom + height * 0.3, radius], [bottom, 0]], 6, i * 13 + (isGlass ? 50 : 2), 0.32).translate(x, 0, z);
  }));
  return {
    stone: cut(false),
    glass: cut(true),
    decks: merge([deck(0.98, -0.3, 0.1), deck(0.74, 0.12, 0.6), deck(0.5, 0.5, 0.25)]),
    lines: merge(systemLinks.map((curve) => rod(curve.v1, curve.v2, 0.006, 5))),
    shards: merge(Array.from({ length: 9 }, (_, i) => {
      const angle = i * 2.399 + 0.4;
      return crystal([[0.09, 0], [0.02, 0.035], [-0.09, 0]], 5, i * 7, 0.5).rotateZ(noise(i) - 0.5).scale(1 + noise(i + 4), 1 + noise(i + 4), 1 + noise(i + 4)).translate(Math.cos(angle) * 0.94, -0.75 + noise(i + 8) * 1.4, Math.sin(angle) * 0.94);
    })),
  };
}

export function SystemsSculpture({ kit, compact, still }: SculptureProps) {
  const geometry = useGeometry(createSystems, compact);
  return <group rotation={[0.16, 0, -0.06]} scale={0.93}>
    <mesh geometry={geometry.stone} material={kit.obsidian} />
    <mesh geometry={geometry.glass} material={kit.glass} />
    <Spin speed={0.06} still={still}><mesh geometry={geometry.decks} material={kit.chrome} /></Spin>
    <mesh geometry={geometry.lines} material={kit.light} />
    <Energy curves={systemLinks} kit={kit} still={still} size={0.022} speed={0.2} />
    <Spin speed={-0.08} still={still}><mesh geometry={geometry.shards} material={kit.obsidian} /></Spin>
  </group>;
}

/* 05: Lead Generation. Two strands climb out of a point, gathering larger spheres as they widen. */

function helixPoint(t: number, strand: number) {
  const angle = t * Math.PI * 3.1 + strand * Math.PI;
  const radius = 0.07 + 0.88 * t ** 1.35;
  return v(Math.cos(angle) * radius, -1.02 + t * 1.72, Math.sin(angle) * radius);
}

const leadCurves = [0, 1].map((strand) => new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => helixPoint(i / 47, strand))));
const leadNodes = [0, 1].flatMap((strand) => Array.from({ length: 10 }, (_, i) => {
  const t = 0.12 + (i / 9) * 0.88;
  return { position: helixPoint(t, strand), radius: 0.026 + t * t * 0.13 * (0.75 + noise(i + strand * 20) * 0.5), isGlass: (i + strand) % 2 === 0, step: i, strand };
}));

function createLeads(compact: boolean) {
  const [w, h] = compact ? [16, 12] : [24, 16];
  const spheres = (glass: boolean) => leadNodes.filter((node) => node.isGlass === glass).map(({ position, radius }) => new THREE.SphereGeometry(radius, w, h).translate(...position.toArray()));
  const segments = compact ? 64 : 100;
  return {
    glass: merge([...spheres(true), new THREE.SphereGeometry(0.27, compact ? 28 : 40, compact ? 20 : 28).scale(1, 0.72, 1).translate(0, 0.56, 0)]),
    chrome: merge([
      ...spheres(false),
      ...leadCurves.map((curve) => new THREE.TubeGeometry(curve, compact ? 60 : 90, 0.015, 6)),
      ...leadNodes.filter((node) => node.isGlass).map(({ position, radius }) => new THREE.IcosahedronGeometry(radius * 0.36, 0).translate(...position.toArray())),
    ]),
    spindle: crystal([[0.6, 0], [0.34, 0.15], [-0.2, 0.09], [-1.1, 0]], 6, 31, 0.3),
    rungs: merge(leadNodes.filter((node) => node.strand === 0 && node.step % 2 === 0).map((node) => rod(node.position, leadNodes[10 + node.step].position, 0.0045, 5))),
    rings: merge([band(0.98, 0.014, 0.03, segments).translate(0, 0.7, 0), band(0.52, 0.012, 0.024, segments).translate(0, 0.06, 0), band(0.24, 0.01, 0.018, segments).translate(0, -0.48, 0)]),
  };
}

export function LeadSculpture({ kit, compact, still }: SculptureProps) {
  const geometry = useGeometry(createLeads, compact);
  return <group rotation={[0.3, 0, 0.14]}>
    <mesh geometry={geometry.spindle} material={kit.obsidian} />
    <Spin speed={0.1} still={still}>
      <mesh geometry={geometry.glass} material={kit.bubble} />
      <mesh geometry={geometry.chrome} material={kit.chrome} />
      <mesh geometry={geometry.rungs} material={kit.light} />
      <Energy curves={leadCurves} kit={kit} still={still} size={0.026} speed={0.09} perCurve={7} />
    </Spin>
    <mesh geometry={geometry.rings} material={kit.graphite} />
  </group>;
}
