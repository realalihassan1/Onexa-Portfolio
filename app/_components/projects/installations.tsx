"use client";

import { useEffect, useMemo, useRef, type ComponentType, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { circlePieces, clamp, faceDepth, framePieces, linePieces, seeded, smooth, useBuilt } from "./shapes";

/** One abstract object per project, about 2.4 units in radius. None of them depicts a real product screen. */

export type Kit = {
  steel: THREE.MeshPhysicalMaterial;
  graphite: THREE.MeshPhysicalMaterial;
  glass: THREE.MeshPhysicalMaterial;
  paper: THREE.MeshStandardMaterial;
  hairline: THREE.LineBasicMaterial;
  faint: THREE.LineBasicMaterial;
  dispose(): void;
};

export function createKit(): Kit {
  const steel = new THREE.MeshPhysicalMaterial({ color: "#c2ccdc", metalness: 1, roughness: 0.24 });
  const graphite = new THREE.MeshPhysicalMaterial({ color: "#5a6a88", metalness: 0.88, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#a9c4ea", metalness: 0.1, roughness: 0.06, transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide });
  const paper = new THREE.MeshStandardMaterial({ color: "#d9d3c5", roughness: 0.82, metalness: 0, envMapIntensity: 0.55, side: THREE.DoubleSide });
  const hairline = new THREE.LineBasicMaterial({ color: "#c5d2e6", transparent: true, opacity: 0.5 });
  const faint = new THREE.LineBasicMaterial({ color: "#8995a8", transparent: true, opacity: 0.24 });
  return { steel, graphite, glass, paper, hairline, faint, dispose() { [steel, graphite, glass, paper, hairline, faint].forEach((item) => item.dispose()); } };
}

export type InstallationProps = { kit: Kit; accent: string; /** Seconds, and always 0 with reduced motion. */ clock: RefObject<number> };

/** Runs only while the installation is on screen. */
function useMotion(root: RefObject<THREE.Group | null>, clock: RefObject<number>, step: (time: number) => void) {
  const drawn = useRef(false);
  useFrame(() => {
    if (drawn.current && !root.current?.parent?.visible) return;
    drawn.current = true;
    step(clock.current);
  });
}

const dummy = new THREE.Object3D();
const tint = new THREE.Color();
function place(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, sx: number, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  dummy.position.set(x, y, z);
  dummy.rotation.set(rx, ry, rz);
  dummy.scale.set(sx, sy, sz);
  dummy.updateMatrix();
  mesh.setMatrixAt(i, dummy.matrix);
}

/* 01. A voice, drawn as a ring of sound around a listening lens. */
const BARS = 132;
function Voice({ kit, accent, clock }: InstallationProps) {
  const root = useRef<THREE.Group>(null);
  const bars = useRef<THREE.InstancedMesh>(null);
  const rings = useRef<THREE.Group>(null);
  const layers = useBuilt(() => linePieces([1.86, 2.06, 2.42].flatMap((radius, i) => circlePieces(radius, 110, i * 1.9, i * 1.9 + 3.9))));
  useMotion(root, clock, (time) => {
    const mesh = bars.current;
    if (!mesh) return;
    for (let i = 0; i < BARS; i++) {
      const angle = (i / BARS) * Math.PI * 2;
      const phrase = 0.3 + 0.7 * Math.abs(Math.sin(angle * 1.5 + time * 0.55));
      const wave = 0.5 + 0.5 * Math.sin(angle * 9 + time * 2.1) * Math.sin(angle * 5 - time * 1.4);
      const length = 0.1 + 1.05 * phrase * wave;
      place(mesh, i, Math.cos(angle) * (1.12 + length / 2), Math.sin(angle) * (1.12 + length / 2), 0, length, 0.026, 0.13, 0, 0, angle);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (rings.current) rings.current.children.forEach((ring, i) => { ring.position.z = (1.5 - i) * (0.2 + 0.07 * Math.sin(time * 0.8)); });
  });
  return <group ref={root}>
    <instancedMesh ref={bars} args={[undefined, undefined, BARS]} material={kit.steel} frustumCulled={false}><boxGeometry /></instancedMesh>
    <mesh material={kit.glass} scale={[1, 1, 0.42]}><sphereGeometry args={[0.92, 48, 32]} /></mesh>
    <mesh position={[0, 0, 0.1]}><sphereGeometry args={[0.07, 24, 16]} /><meshBasicMaterial color={accent} /></mesh>
    <group ref={rings} rotation={[0.28, -0.5, 0]}>{[0.3, 0.46, 0.62, 0.78].map((radius) => <mesh key={radius} material={kit.steel}><torusGeometry args={[radius, 0.014, 10, 96]} /></mesh>)}</group>
    {[-0.55, 0.55].map((z) => <lineSegments key={z} geometry={layers} material={kit.hairline} position={[0, 0, z]} rotation={[0, 0, z * 2]} />)}
  </group>;
}

/* 02. Clinical sheets in register, read by an optometrist's trial lens. */
function sheetRules() {
  const points: number[] = [];
  const rule = (x1: number, y1: number, x2: number, y2: number) => points.push(x1, y1, 0, x2, y2, 0);
  rule(-0.78, 1.12, -0.1, 1.12); rule(-0.78, 1.0, 0.2, 1.0); rule(0.5, 1.12, 0.78, 1.12);
  for (let row = 0; row <= 5; row++) rule(-0.78, 0.7 - row * 0.2, 0.78, 0.7 - row * 0.2);
  [-0.78, -0.3, 0.06, 0.42, 0.78].forEach((x) => rule(x, 0.7, x, -0.3));
  [0.72, 0.5, 0.66, 0.3].forEach((end, i) => rule(-0.78, -0.55 - i * 0.14, end, -0.55 - i * 0.14));
  rule(0.3, -1.16, 0.78, -1.16);
  return points;
}
function Clinical({ kit, accent, clock }: InstallationProps) {
  const root = useRef<THREE.Group>(null);
  const lens = useRef<THREE.Group>(null);
  const ticks = useRef<THREE.InstancedMesh>(null);
  const rules = useBuilt(() => linePieces(sheetRules()));
  const outline = useBuilt(() => linePieces(framePieces(1.9, 2.66)));
  useEffect(() => {
    const mesh = ticks.current;
    if (!mesh) return;
    for (let i = 0; i < 48; i++) {
      const angle = (i / 48) * Math.PI * 2;
      place(mesh, i, Math.cos(angle) * 0.96, Math.sin(angle) * 0.96, 0, i % 6 ? 0.05 : 0.11, 0.011, 0.02, 0, 0, angle);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);
  useMotion(root, clock, (time) => {
    lens.current?.position.set(0.72 + Math.sin(time * 0.35) * 0.42, 0.18 + Math.cos(time * 0.28) * 0.4, 1.35);
  });
  return <group ref={root}>
    <group rotation={[0.04, -0.52, 0.02]}>
      {[0, 1, 2, 3, 4].map((i) => <group key={i} position={[-0.7 + i * 0.36, 0.34 - i * 0.12, -1.7 + i * 0.62]}>
        <mesh material={i === 4 ? kit.paper : kit.glass}><boxGeometry args={[1.9, 2.66, 0.018]} /></mesh>
        <lineSegments geometry={outline} material={kit.hairline} position={[0, 0, 0.012]} />
        <lineSegments geometry={rules} position={[0, 0, 0.016]}><lineBasicMaterial color={i === 4 ? "#29405f" : "#b7cbea"} transparent opacity={i === 4 ? 0.85 : 0.42} /></lineSegments>
      </group>)}
    </group>
    <group ref={lens} rotation={[0, -0.22, 0]}>
      <mesh material={kit.steel}><torusGeometry args={[0.82, 0.055, 20, 96]} /></mesh>
      <mesh material={kit.glass} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.8, 0.8, 0.03, 64]} /></mesh>
      <instancedMesh ref={ticks} args={[undefined, undefined, 48]} material={kit.steel} frustumCulled={false}><boxGeometry /></instancedMesh>
      <mesh material={kit.steel} position={[0, -1.22, 0]}><boxGeometry args={[0.1, 0.55, 0.05]} /></mesh>
      <mesh position={[0, 0.82, 0.06]}><sphereGeometry args={[0.025, 12, 8]} /><meshBasicMaterial color={accent} /></mesh>
    </group>
  </group>;
}

/* 03. Many businesses above, a few qualified in the middle, one clear lead below. */
function pathwayNetwork() {
  const random = seeded(303);
  const spread = (count: number, radius: number, y: number) => Array.from({ length: count }, (_, i) => {
    const angle = i * 2.39996 + random() * 0.4;
    const reach = radius * Math.sqrt((i + 0.6) / count);
    return new THREE.Vector3(Math.cos(angle) * reach, y + (random() - 0.5) * 0.16, Math.sin(angle) * reach);
  });
  const found = spread(34, 2.35, 1.35);
  const qualified = spread(8, 1.25, -0.1);
  const lead = new THREE.Vector3(0, -1.6, 0);
  const links = found.map((from) => ({ from, to: qualified.reduce((best, node) => node.distanceTo(from) < best.distanceTo(from) ? node : best) }));
  const chosen = qualified.map((from) => ({ from, to: lead }));
  return { found, qualified, lead, links, chosen };
}
function Pathway({ kit, accent, clock }: InstallationProps) {
  const root = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const nodes = useRef<THREE.InstancedMesh>(null);
  const pulses = useRef<THREE.InstancedMesh>(null);
  const network = useMemo(pathwayNetwork, []);
  const links = useBuilt(() => linePieces(network.links.flatMap(({ from, to }) => [...from.toArray(), ...to.toArray()])));
  const chosen = useBuilt(() => linePieces(network.chosen.flatMap(({ from, to }) => [...from.toArray(), ...to.toArray()])));
  const tiers = useBuilt(() => linePieces([[2.5, 1.35], [2.42, 1.35], [1.42, -0.1], [0.5, -1.6]].flatMap(([radius, y]) => {
    const flat = circlePieces(radius, 110);
    return flat.map((_, i) => i % 3 === 0 ? flat[i] : i % 3 === 1 ? y : flat[i - 1]);
  })));
  const routes = useMemo(() => [...network.links.filter((_, i) => i % 3 === 0), ...network.chosen], [network]);
  useEffect(() => {
    const mesh = nodes.current;
    if (!mesh) return;
    [...network.found, ...network.qualified].forEach((node, i) => place(mesh, i, node.x, node.y, node.z, i < network.found.length ? 0.055 + (i % 4) * 0.014 : 0.14));
    mesh.instanceMatrix.needsUpdate = true;
  }, [network]);
  useMotion(root, clock, (time) => {
    if (turn.current) turn.current.rotation.y = time * 0.09;
    const mesh = pulses.current;
    if (!mesh) return;
    routes.forEach(({ from, to }, i) => {
      const t = (time * 0.22 + i * 0.137) % 1;
      place(mesh, i, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, from.z + (to.z - from.z) * t, 0.034 * Math.sin(t * Math.PI));
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <group ref={root} rotation={[0.34, 0, 0]}><group ref={turn}>
    <instancedMesh ref={nodes} args={[undefined, undefined, network.found.length + network.qualified.length]} material={kit.steel} frustumCulled={false}><icosahedronGeometry args={[1, 1]} /></instancedMesh>
    <instancedMesh ref={pulses} args={[undefined, undefined, routes.length]} frustumCulled={false}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color={accent} /></instancedMesh>
    <lineSegments geometry={links} material={kit.faint} />
    <lineSegments geometry={chosen}><lineBasicMaterial color={accent} transparent opacity={0.6} /></lineSegments>
    <lineSegments geometry={tiers} material={kit.hairline} />
    {([[2.42, 1.35], [1.42, -0.1]] as const).map(([radius, y]) => <mesh key={y} material={kit.glass} position={[0, y, 0]}><cylinderGeometry args={[radius, radius, 0.02, 72]} /></mesh>)}
    <mesh material={kit.steel} position={[0, -1.6, 0]}><octahedronGeometry args={[0.34, 0]} /></mesh>
  </group></group>;
}

/* 04. A face as contour lines, with measured points and a moving reading line. */
const LANDMARKS: [number, number][] = [
  [-0.72, 0.3], [-0.46, 0.36], [-0.22, 0.27], [0.22, 0.27], [0.46, 0.36], [0.72, 0.3],
  [-0.74, 0.62], [-0.28, 0.66], [0.28, 0.66], [0.74, 0.62], [0, 0.36], [0, -0.3], [-0.2, -0.38], [0.2, -0.38],
  [-0.36, -0.88], [0, -0.78], [0.36, -0.88], [0, -1.05], [0, -1.52], [-0.72, -0.95], [0.72, -0.95],
];
const MEASURES = [[0, 1], [1, 2], [2, 10], [10, 3], [3, 4], [4, 5], [6, 7], [8, 9], [7, 10], [8, 10], [10, 11], [11, 12], [11, 13], [12, 14], [13, 16], [14, 15], [15, 16], [14, 17], [17, 16], [17, 18], [18, 19], [18, 20], [0, 19], [5, 20], [2, 12], [3, 13]];
const SCAN_POINTS = 90;
function Contours({ kit, accent, clock }: InstallationProps) {
  const root = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const points = useRef<THREE.InstancedMesh>(null);
  const contours = useBuilt(() => {
    const vertices: number[] = [], colors: number[] = [];
    const add = (x: number, y: number, z: number) => {
      // Lit from the upper left, so the relief can be read from the lines alone.
      const e = 0.02;
      const slopeX = ((faceDepth(x + e, y) ?? z) - (faceDepth(x - e, y) ?? z)) / (2 * e);
      const slopeY = ((faceDepth(x, y + e) ?? z) - (faceDepth(x, y - e) ?? z)) / (2 * e);
      const facing = clamp((0.5 * slopeX - 0.5 * slopeY + 0.72) / Math.hypot(slopeX, slopeY, 1));
      const light = 0.05 + 0.95 * facing ** 1.7;
      vertices.push(x, y, z - 0.6);
      colors.push(0.62 * light, 0.75 * light, light);
    };
    for (let row = 0; row < 92; row++) {
      const y = -1.82 + row * 0.04;
      let last: [number, number] | null = null;
      for (let x = -1.26; x <= 1.26; x += 0.028) {
        const z = faceDepth(x, y);
        if (z !== null && last) { add(last[0], y, last[1]); add(x, y, z); }
        last = z === null ? null : [x, z];
      }
    }
    return linePieces(vertices, colors);
  });
  const marks = useMemo(() => LANDMARKS.map(([x, y]) => new THREE.Vector3(x, y, (faceDepth(x, y) ?? 0) - 0.56)), []);
  const measures = useBuilt(() => linePieces(MEASURES.flatMap(([a, b]) => [...marks[a].toArray(), ...marks[b].toArray()])));
  const corners = useBuilt(() => linePieces([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([x, y]) => [x * 1.62, y * 2.1, 0, x * 1.28, y * 2.1, 0, x * 1.62, y * 2.1, 0, x * 1.62, y * 1.76, 0])));
  const scan = useBuilt(() => linePieces(new Array<number>(SCAN_POINTS * 6).fill(0)));
  useEffect(() => {
    const mesh = points.current;
    if (!mesh) return;
    marks.forEach((mark, i) => place(mesh, i, mark.x, mark.y, mark.z, 0.032));
    mesh.instanceMatrix.needsUpdate = true;
  }, [marks]);
  useMotion(root, clock, (time) => {
    if (head.current) head.current.rotation.y = -0.34 + Math.sin(time * 0.3) * 0.3;
    const y = Math.sin(time * 0.45 + 0.4) * 1.5;
    const position = scan.getAttribute("position");
    let count = 0;
    for (let i = 0; i < SCAN_POINTS; i++) {
      const x1 = -1.25 + (i * 2.5) / SCAN_POINTS, x2 = x1 + 2.5 / SCAN_POINTS;
      const z1 = faceDepth(x1, y), z2 = faceDepth(x2, y);
      if (z1 === null || z2 === null) continue;
      position.setXYZ(count++, x1, y, z1 - 0.575);
      position.setXYZ(count++, x2, y, z2 - 0.575);
    }
    scan.setDrawRange(0, count);
    position.needsUpdate = true;
  });
  return <group ref={root}>
    <group ref={head} scale={1.12} rotation={[0.3, 0, 0]}>
      <lineSegments geometry={contours}><lineBasicMaterial vertexColors transparent opacity={0.95} /></lineSegments>
      <lineSegments geometry={measures}><lineBasicMaterial color={accent} transparent opacity={0.5} /></lineSegments>
      <lineSegments geometry={scan} frustumCulled={false}><lineBasicMaterial color="#f8faff" /></lineSegments>
      <instancedMesh ref={points} args={[undefined, undefined, LANDMARKS.length]} frustumCulled={false}><octahedronGeometry /><meshBasicMaterial color="#e5eaf3" /></instancedMesh>
    </group>
    <lineSegments geometry={corners} material={kit.hairline} position={[0, 0, 0.4]} />
  </group>;
}

/* 05. Paper forms on the left; the same information, in order, on the right. */
const COLUMNS = 6, ROWS = 9, CELLS = COLUMNS * ROWS;
function formLines() {
  const random = seeded(55);
  const points: number[] = [];
  for (let row = 0; row < 9; row++) {
    const y = 0.86 - row * 0.21;
    points.push(-0.7, y, 0, -0.42, y, 0);
    // Handwriting, as a loose line.
    const end = 0.05 + random() * 0.6;
    for (let x = -0.28; x < end; x += 0.045) points.push(x, y + (random() - 0.4) * 0.075, 0, x + 0.045, y + (random() - 0.4) * 0.075, 0);
  }
  points.push(-0.7, 1.12, 0, 0.3, 1.12, 0);
  return points;
}
function Digitise({ kit, accent, clock }: InstallationProps) {
  const root = useRef<THREE.Group>(null);
  const cells = useRef<THREE.InstancedMesh>(null);
  const writing = useBuilt(() => linePieces(formLines()));
  const table = useBuilt(() => {
    const points = framePieces(2.52, 2.5);
    for (let row = 1; row < ROWS; row++) points.push(-1.26, 1.25 - (row * 2.5) / ROWS, 0, 1.26, 1.25 - (row * 2.5) / ROWS, 0);
    for (let column = 1; column < COLUMNS; column++) points.push(-1.26 + column * 0.42, -1.25, 0, -1.26 + column * 0.42, 1.25, 0);
    return linePieces(points);
  });
  const gate = useBuilt(() => linePieces([0, 0.12].flatMap((z) => framePieces(1.7, 3.1, z))));
  const colors = useMemo(() => ({ ink: new THREE.Color(accent), data: new THREE.Color("#8fb4ee"), head: new THREE.Color("#e5eaf3") }), [accent]);
  useMotion(root, clock, (time) => {
    const mesh = cells.current;
    if (!mesh) return;
    for (let i = 0; i < CELLS; i++) {
      const row = Math.floor(i / COLUMNS), column = i % COLUMNS;
      const goal = [1.0 + column * 0.42, 1.25 - ((row + 0.5) * 2.5) / ROWS];
      // Each entry leaves the form once per cycle, crosses the gate and then rests in its place.
      const cycle = (time * 0.075 + 0.42 + i / CELLS) % 1;
      const travel = clamp(cycle / 0.3);
      const t = smooth(travel);
      const width = 0.2 + ((i * 7) % 5) * 0.026;
      const startY = 0.86 - (i % 9) * 0.21;
      const arc = Math.sin(t * Math.PI);
      place(mesh, i, -2.0 + (goal[0] + 2.0) * t, startY + (goal[1] - startY) * t, 0.12 + arc * 0.75, width, 0.075, 0.03, 0, arc * 0.7, 0);
      mesh.setColorAt(i, tint.copy(colors.ink).lerp(row === 0 ? colors.head : colors.data, t));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return <group ref={root} rotation={[0.02, -0.14, 0]}>
    {[0, 1, 2, 3].map((i) => <group key={i} position={[-2.3 - i * 0.14, -0.06 + i * 0.1, -i * 0.2]} rotation={[0, 0.42, [0.03, -0.07, 0.1, -0.04][i]]}>
      <mesh material={kit.paper}><boxGeometry args={[1.7, 2.46, 0.012]} /></mesh>
      {i === 0 && <lineSegments geometry={writing} position={[0, 0, 0.012]}><lineBasicMaterial color="#26303f" /></lineSegments>}
    </group>)}
    <lineSegments geometry={gate} material={kit.hairline} position={[-0.42, 0, 0]} rotation={[0, 1.05, 0]} />
    <mesh material={kit.glass} position={[-0.42, 0, 0]} rotation={[0, 1.05, 0]}><planeGeometry args={[1.7, 3.1]} /></mesh>
    <lineSegments geometry={table} material={kit.hairline} position={[2.05, 0, 0.06]} />
    <mesh material={kit.graphite} position={[2.05, 0, 0]}><boxGeometry args={[2.62, 2.6, 0.06]} /></mesh>
    <instancedMesh ref={cells} args={[undefined, undefined, CELLS]} frustumCulled={false}><boxGeometry /><meshStandardMaterial roughness={0.45} metalness={0.15} /></instancedMesh>
  </group>;
}

/* 06. A market as terrain: sectors of businesses, with the opportunities standing out. */
function marketField() {
  const random = seeded(606);
  const cells: { x: number; z: number; height: number; sector: number; distance: number }[] = [];
  for (let q = -7; q <= 7; q++) for (let r = -7; r <= 7; r++) {
    if (Math.abs(q + r) > 7) continue;
    const x = 0.365 * (q + r / 2), z = 0.316 * r;
    const sector = Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 5) % 5;
    const height = 0.12 + 0.3 * (0.5 + 0.5 * Math.sin(x * 2.1 + 1) * Math.cos(z * 2.4)) + random() * 0.14;
    cells.push({ x, z, height, sector, distance: Math.hypot(x, z) });
  }
  const picks = [[-1.6, -0.6], [-0.5, 0.95], [0.55, -1.2], [1.75, 0.3], [0.2, 0], [-1.1, -1.6], [1.2, 1.5]]
    .map(([x, z]) => cells.reduce((best, cell) => Math.hypot(cell.x - x, cell.z - z) < Math.hypot(best.x - x, best.z - z) ? cell : best));
  picks.forEach((cell, i) => { cell.height = 0.85 + (i % 3) * 0.28; });
  return { cells, picks };
}
function Market({ kit, accent, clock }: InstallationProps) {
  const root = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const columns = useRef<THREE.InstancedMesh>(null);
  const sweep = useRef<THREE.Group>(null);
  const market = useMemo(marketField, []);
  const ring = useBuilt(() => linePieces(circlePieces(1, 96)));
  const arcs = useBuilt(() => {
    const points: number[] = [];
    market.picks.forEach((from, i) => {
      const to = market.picks[(i + 1) % market.picks.length];
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(from.x, from.height + 0.34, from.z),
        new THREE.Vector3((from.x + to.x) / 2, 2.1, (from.z + to.z) / 2),
        new THREE.Vector3(to.x, to.height + 0.34, to.z),
      ).getPoints(28);
      for (let p = 1; p < curve.length; p++) points.push(...curve[p - 1].toArray(), ...curve[p].toArray());
    });
    return linePieces(points);
  });
  useEffect(() => {
    const mesh = columns.current;
    if (!mesh) return;
    const shades = ["#9aa9c6", "#6f80a0", "#c0cbdd", "#5d6f92", "#a3b2d6"];
    market.cells.forEach((cell, i) => mesh.setColorAt(i, tint.set(market.picks.includes(cell) ? "#dbe5f6" : shades[cell.sector])));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [market]);
  useMotion(root, clock, (time) => {
    if (turn.current) turn.current.rotation.y = 0.3 + time * 0.045;
    const radius = 0.2 + ((time * 0.42 + 1.4) % 3);
    if (sweep.current) sweep.current.scale.setScalar(radius);
    const mesh = columns.current;
    if (!mesh) return;
    market.cells.forEach((cell, i) => {
      const height = cell.height + 0.16 * Math.exp(-(((cell.distance - radius) / 0.24) ** 2));
      place(mesh, i, cell.x, height / 2, cell.z, 0.176, height, 0.176);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <group ref={root} rotation={[0.52, 0, 0]} position={[0, -0.5, 0]}><group ref={turn}>
    <instancedMesh ref={columns} args={[undefined, undefined, market.cells.length]} frustumCulled={false}><cylinderGeometry args={[1, 1, 1, 6]} /><meshPhysicalMaterial metalness={0.72} roughness={0.36} clearcoat={0.4} /></instancedMesh>
    {market.picks.map((cell) => <group key={`${cell.x}/${cell.z}`} position={[cell.x, cell.height, cell.z]}>
      <mesh position={[0, 0.17, 0]}><boxGeometry args={[0.008, 0.34, 0.008]} /><meshBasicMaterial color={accent} /></mesh>
      <mesh position={[0, 0.36, 0]}><octahedronGeometry args={[0.062]} /><meshBasicMaterial color={accent} /></mesh>
    </group>)}
    <lineSegments geometry={arcs}><lineBasicMaterial color={accent} transparent opacity={0.6} /></lineSegments>
    <group ref={sweep} position={[0, 0.75, 0]} rotation={[-Math.PI / 2, 0, 0]}><lineSegments geometry={ring} material={kit.hairline} /></group>
    <lineSegments geometry={ring} material={kit.hairline} rotation={[-Math.PI / 2, 0, 0]} scale={3.05} />
  </group></group>;
}

/* 07. Calm, soft-edged layers with ripples: information settling into order. */
function crossShape(arm: number, half: number, corner: number) {
  const shape = new THREE.Shape();
  const outline: [number, number][] = [[-half, arm], [half, arm], [half, half], [arm, half], [arm, -half], [half, -half], [half, -arm], [-half, -arm], [-half, -half], [-arm, -half], [-arm, half], [-half, half]];
  outline.forEach(([x, y], i) => {
    const [px, py] = outline[(i + 11) % 12], [nx, ny] = outline[(i + 1) % 12];
    const enter = [x + Math.sign(px - x) * corner, y + Math.sign(py - y) * corner];
    const leave = [x + Math.sign(nx - x) * corner, y + Math.sign(ny - y) * corner];
    if (i === 0) shape.moveTo(enter[0], enter[1]); else shape.lineTo(enter[0], enter[1]);
    shape.quadraticCurveTo(x, y, leave[0], leave[1]);
  });
  shape.closePath();
  return shape;
}
const RIPPLES = 6;
function Guidance({ kit, accent, clock }: InstallationProps) {
  const root = useRef<THREE.Group>(null);
  const layers = useRef<THREE.Group>(null);
  const ripples = useRef<THREE.Group>(null);
  const slab = useBuilt(() => new THREE.ExtrudeGeometry(crossShape(1.16, 0.44, 0.3), { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 4, curveSegments: 14 }));
  const ring = useBuilt(() => linePieces(circlePieces(1, 128)));
  useMotion(root, clock, (time) => {
    if (layers.current) {
      layers.current.rotation.set(0.12 + Math.sin(time * 0.25) * 0.05, -0.5 + Math.sin(time * 0.2) * 0.16, 0);
      const breath = 0.5 + 0.5 * Math.sin(time * 0.7);
      layers.current.children.forEach((layer, i) => { layer.position.z = (i - 1.5) * (0.36 + breath * 0.1); });
    }
    ripples.current?.children.forEach((line, i) => {
      const t = (time * 0.055 + i / RIPPLES) % 1;
      line.scale.setScalar(1.25 + t * 1.5);
      ((line as THREE.LineSegments).material as THREE.LineBasicMaterial).opacity = Math.sin(t * Math.PI) * 0.5;
    });
  });
  return <group ref={root}>
    <group ref={layers}>
      {[0, 1, 2, 3].map((i) => <mesh key={i} geometry={slab} material={i === 2 ? undefined : kit.glass} scale={1 - Math.abs(i - 2) * 0.05}>
        {i === 2 && <meshPhysicalMaterial color="#d6e8ec" metalness={0.15} roughness={0.38} clearcoat={1} clearcoatRoughness={0.2} />}
      </mesh>)}
    </group>
    <group ref={ripples} position={[0, 0, -0.9]}>{Array.from({ length: RIPPLES }, (_, i) => <lineSegments key={i} geometry={ring}><lineBasicMaterial color={accent} transparent opacity={0.3} /></lineSegments>)}</group>
    {/* Answers in short, ordered lines. */}
    {([[-1.9, 1.35, 0.9], [-1.74, 1.13, 0.58], [1.0, -1.62, 0.95], [0.89, -1.84, 0.73], [0.76, -2.06, 0.47]] as const).map(([x, y, width]) => <mesh key={y} material={kit.steel} position={[x, y, 0.5]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.045, width, 6, 16]} /></mesh>)}
  </group>;
}

/* 08. Layered curves cut from metal. Abstract on purpose: they show no real figures. */
const RIDGES = 13, RIDGE_STEPS = 72;
function ridgeHeight(layer: number, u: number) {
  const envelope = Math.sin(Math.PI * u) ** 0.7;
  return 0.12 + envelope * (0.62 + 0.36 * Math.sin(u * 5.2 + layer * 0.42) + 0.2 * Math.sin(u * 11 - layer * 0.61) + 0.09 * Math.sin(u * 23 + layer * 1.3));
}
function Ridges({ kit, accent, clock }: InstallationProps) {
  const root = useRef<THREE.Group>(null);
  const layers = useRef<THREE.Group>(null);
  const ridges = useMemo(() => Array.from({ length: RIDGES }, (_, layer) => {
    const shape = new THREE.Shape();
    const edge: number[] = [];
    shape.moveTo(-2.3, 0);
    for (let i = 0; i <= RIDGE_STEPS; i++) {
      const u = i / RIDGE_STEPS, x = -2.3 + 4.6 * u, y = ridgeHeight(layer, u);
      shape.lineTo(x, y);
      if (i) edge.push(-2.3 + (4.6 * (i - 1)) / RIDGE_STEPS, ridgeHeight(layer, (i - 1) / RIDGE_STEPS), 0, x, y, 0);
    }
    shape.lineTo(2.3, 0);
    return { plate: new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false }), edge: linePieces(edge) };
  }), []);
  useEffect(() => () => ridges.forEach(({ plate, edge }) => { plate.dispose(); edge.dispose(); }), [ridges]);
  const floor = useBuilt(() => {
    const points: number[] = [];
    for (let i = 0; i <= 10; i++) points.push(-2.5 + i * 0.5, 0, -2, -2.5 + i * 0.5, 0, 2);
    for (let i = 0; i <= 8; i++) points.push(-2.5, 0, -2 + i * 0.5, 2.5, 0, -2 + i * 0.5);
    return linePieces(points);
  });
  useMotion(root, clock, (time) => {
    layers.current?.children.forEach((ridge, i) => { ridge.scale.y = 1.35 + 0.16 * Math.sin(time * 0.5 + i * 0.5); });
  });
  return <group ref={root} rotation={[0.38, -0.5, 0]} position={[0, -0.8, 0]}>
    <group ref={layers}>
      {ridges.map(({ plate, edge }, i) => <group key={i} position={[0, 0, -1.75 + i * 0.29]}>
        <mesh geometry={plate} material={kit.graphite} />
        <lineSegments geometry={edge} position={[0, 0.002, 0.037]}><lineBasicMaterial color={accent} transparent opacity={0.3 + (i / RIDGES) * 0.7} /></lineSegments>
      </group>)}
    </group>
    <lineSegments geometry={floor} material={kit.faint} position={[0, -0.02, 0]} />
  </group>;
}

/* 09. Lines of language wrapped around a shared context, appearing word by word. */
function languageLines() {
  const random = seeded(909);
  const tokens: { angle: number; y: number; radius: number; width: number; layer: number }[] = [];
  for (let layer = 0; layer < 3; layer++) {
    const radius = 1.75 + layer * 0.42;
    for (let line = 0; line < 13; line++) {
      let angle = -1.75 + layer * 0.35 + random() * 0.15;
      const stop = angle + (line % 4 === 3 ? 1.3 : 2.9) + random() * 0.4;
      while (angle < stop) {
        const width = 0.05 + random() * 0.17;
        tokens.push({ angle: angle + width / radius / 2, y: 1.3 - line * 0.2 - layer * 0.05, radius, width, layer });
        angle += (width + 0.05) / radius;
      }
    }
  }
  return tokens;
}
function Language({ kit, clock }: InstallationProps) {
  const root = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const words = useRef<THREE.InstancedMesh>(null);
  const tokens = useMemo(languageLines, []);
  const rims = useBuilt(() => linePieces([1.5, -1.35].flatMap((y) => [1.75, 2.17, 2.59].flatMap((radius) => {
    const flat = circlePieces(radius, 96);
    return flat.map((_, i) => i % 3 === 0 ? flat[i] : i % 3 === 1 ? y : flat[i - 1]);
  }))));
  useEffect(() => {
    const mesh = words.current;
    if (!mesh) return;
    tokens.forEach(({ angle, y, radius, width }, i) => place(mesh, i, Math.sin(angle) * radius, y, Math.cos(angle) * radius, width, 0.036, 0.012, 0, angle, 0));
    mesh.instanceMatrix.needsUpdate = true;
  }, [tokens]);
  useMotion(root, clock, (time) => {
    if (turn.current) turn.current.children.forEach((child) => { child.rotation.y = Math.sin(time * 0.12) * 0.4; });
    const mesh = words.current;
    if (!mesh) return;
    const head = ((time * 0.06 + 0.55) % 1.25) * tokens.length;
    for (let i = 0; i < tokens.length; i++) {
      const behind = head - i;
      const light = behind < 0 ? 0.07 : 0.2 + 0.8 * Math.exp(-behind / 40);
      mesh.setColorAt(i, tint.setRGB(0.72 * light, 0.82 * light, light));
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return <group ref={root} rotation={[0.16, 0, 0]}><group ref={turn}>
    <instancedMesh ref={words} args={[undefined, undefined, tokens.length]} frustumCulled={false}><boxGeometry /><meshBasicMaterial /></instancedMesh>
    <lineSegments geometry={rims} material={kit.faint} />
  </group></group>;
}

export const installations: ComponentType<InstallationProps>[] = [Voice, Clinical, Pathway, Contours, Digitise, Market, Guidance, Ridges, Language];

/* The opening: nine plates, one per project, standing in a spiral that leads into the distance. */
export function Opening({ kit, accent, clock }: InstallationProps) {
  const root = useRef<THREE.Group>(null);
  const spiral = useRef<THREE.Group>(null);
  const edge = useBuilt(() => linePieces([0.026, -0.026].flatMap((z) => framePieces(1.5, 0.94, z))));
  const path = useBuilt(() => {
    const points: number[] = [];
    const at = (t: number) => [Math.cos(0.5 + t * 0.76) * 2.7, Math.sin(0.5 + t * 0.76) * 2.7, 2.2 - t * 1.75];
    for (let i = 0; i < 260; i++) points.push(...at(-3 + i * 0.075), ...at(-3 + (i + 1) * 0.075));
    return linePieces(points);
  });
  useMotion(root, clock, (time) => { if (spiral.current) spiral.current.rotation.z = time * 0.035; });
  return <group ref={root}><group ref={spiral}>
    {Array.from({ length: 9 }, (_, i) => {
      const angle = 0.5 + i * 0.76;
      return <group key={i} position={[Math.cos(angle) * 2.7, Math.sin(angle) * 2.7, 2.2 - i * 1.75]} rotation={[Math.sin(angle) * 0.35, -Math.cos(angle) * 0.5, angle * 0.12]}>
        <mesh material={i % 3 === 1 ? kit.glass : kit.graphite}><boxGeometry args={[1.5, 0.94, 0.05]} /></mesh>
        <lineSegments geometry={edge} material={kit.hairline} />
        <mesh position={[-0.64, 0.36, 0.03]}><planeGeometry args={[0.05, 0.05]} /><meshBasicMaterial color={accent} /></mesh>
      </group>;
    })}
    <lineSegments geometry={path} material={kit.faint} />
  </group></group>;
}
