"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type CuibexCoreProps = {
  /** 0 when another project is in view, 1 when CUIBEX is centred. */
  getFocus: () => number;
  reducedMotion: boolean;
  accent: string;
};

/** One pod per step of the CUIBEX workflow, clockwise from the upper right. */
const POD_STEPS = [
  "Business discovery", "Website extraction", "Lead qualification", "Email drafting",
  "Campaign review", "Sending", "Lead tracking", "Excel export",
];

const SHELL_RADIUS = 1;
const POD_RADIUS = 2.3;
/** Radius of everything, in model units. Used to fit the assembly into the free screen area. */
const ASSEMBLY_RADIUS = 2.6;
const MAX_TILT = THREE.MathUtils.degToRad(6);
/** The assembly sits close to the camera, but should leave the frame as if it stood this deep in the hall. */
const APPARENT_DEPTH = 11;

const RINGS = [
  { tilt: [0.42, 0, 0.3], secondsPerTurn: 40 },
  { tilt: [1.12, 0, -0.52], secondsPerTurn: -60 },
  { tilt: [-0.62, 0, 0.72], secondsPerTurn: 90 },
] as const;

/**
 * On desktop the camera rests outside the corridor's glass wall, which writes depth and hides any
 * see-through object drawn after it. Negative orders draw these parts first.
 */
const ORDER = { strands: -2, plates: -1 };

const UP = new THREE.Vector3(0, 1, 0);

/** Eased 0..1 progress of one stage inside the overall reveal. */
function stage(value: number, from: number, to: number) {
  return THREE.MathUtils.smootherstep(value, from, to);
}

/**
 * Fits the assembly into the part of the screen the project card leaves free,
 * based on where the exhibition camera rests at this station (see CameraRig).
 */
function getLayout(width: number, height: number, fov: number) {
  const compact = width < 700;
  const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 100);
  camera.position.set(-8, compact ? 3.65 : 4.15, compact ? 10.5 : 12.8);
  camera.lookAt(0, compact ? 4.45 : 4.55, -5.8);
  camera.updateMatrixWorld();

  // Landscape screens have room beside the card; portrait ones only above it.
  const beside = width >= 640 && width > height;
  const left = beside ? 512 : 12;
  const right = width - (width >= 1000 ? 48 : 12);
  const top = beside ? Math.min(92, height * 0.12) : height < 700 ? 108 : 136;
  const bottom = height - (beside ? Math.min(84, height * 0.1) : width < 640 ? 352 : 400);
  const radius = Math.min((right - left) / 2, (bottom - top) / 2, 330);

  const depth = compact ? 2.4 : 4.2;
  const unitsPerPixel = (2 * depth * Math.tan(THREE.MathUtils.degToRad(fov / 2))) / height;
  const offsetX = ((left + right) / 2 - width / 2) * unitsPerPixel;
  const offsetY = (height / 2 - (top + bottom) / 2) * unitsPerPixel;
  const position = new THREE.Vector3(offsetX, offsetY, -depth).applyMatrix4(camera.matrixWorld);
  const facing = new THREE.Matrix4().lookAt(camera.position, position, UP);

  return {
    position,
    quaternion: new THREE.Quaternion().setFromRotationMatrix(facing),
    scale: Math.max(0.01, (radius * unitsPerPixel) / ASSEMBLY_RADIUS),
    restX: camera.position.x,
    follow: 1 - depth / APPARENT_DEPTH,
  };
}

/** Icosphere faces pulled apart into separate plates with even gaps between them. */
function createPlates(radius: number, inset: number) {
  const source = new THREE.IcosahedronGeometry(radius, 1);
  const position = source.getAttribute("position");
  const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const centre = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 3) {
    corners.forEach((corner, c) => corner.fromBufferAttribute(position, i + c));
    centre.copy(corners[0]).add(corners[1]).add(corners[2]).divideScalar(3);
    corners.forEach((corner, c) => {
      corner.lerp(centre, inset);
      position.setXYZ(i + c, corner.x, corner.y, corner.z);
    });
  }
  source.computeVertexNormals();
  return source;
}

/** The shell's edges as fine rods with a joint at each vertex, merged into a single draw call. */
function createFrame(radius: number, compact: boolean) {
  const edges = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(radius, 1), 1);
  const points = edges.getAttribute("position");
  const parts: THREE.BufferGeometry[] = [];
  const joints = new Map<string, THREE.Vector3>();
  for (let i = 0; i < points.count; i += 2) {
    const a = new THREE.Vector3().fromBufferAttribute(points, i);
    const b = new THREE.Vector3().fromBufferAttribute(points, i + 1);
    const direction = b.clone().sub(a);
    const rod = new THREE.CylinderGeometry(0.0075, 0.0075, direction.length(), 5, 1, true);
    rod.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, direction.normalize()));
    rod.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    parts.push(rod);
    [a, b].forEach((p) => joints.set(p.toArray().map((n) => n.toFixed(2)).join(), p));
  }
  joints.forEach((p) => parts.push(new THREE.SphereGeometry(0.021, compact ? 6 : 10, compact ? 4 : 8).translate(p.x, p.y, p.z)));
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  edges.dispose();
  return merged;
}

/** A flat machined band: a rectangular profile swept around the Y axis. */
function createBand(radius: number, width: number, thickness: number, segments: number) {
  const inner = radius - thickness / 2;
  const outer = radius + thickness / 2;
  const h = width / 2;
  const profile = [[inner, -h], [outer, -h], [outer, h], [inner, h], [inner, -h]].map(([x, y]) => new THREE.Vector2(x, y));
  const smooth = new THREE.LatheGeometry(profile, segments);
  const flat = smooth.toNonIndexed();
  flat.computeVertexNormals();
  smooth.dispose();
  return flat;
}

function createTicks(radius: number, count: number) {
  const parts = Array.from({ length: count }, (_, i) => {
    const major = i % 6 === 0;
    return new THREE.BoxGeometry(major ? 0.075 : 0.035, 0.008, 0.01)
      .translate(radius - (major ? 0.05 : 0.03), 0, 0)
      .rotateY((i / count) * Math.PI * 2);
  });
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return merged;
}

function createGeometries(compact: boolean) {
  const ringSegments = compact ? 96 : 160;
  return {
    heart: new THREE.SphereGeometry(0.6, compact ? 40 : 64, compact ? 28 : 48),
    seam: new THREE.TorusGeometry(0.603, 0.007, 6, 96).rotateX(Math.PI / 2),
    plates: createPlates(SHELL_RADIUS, 0.09),
    frame: createFrame(SHELL_RADIUS + 0.045, compact),
    ringBand: createBand(1.36, 0.075, 0.022, ringSegments),
    ringRod: new THREE.TorusGeometry(1.62, 0.011, 8, ringSegments).rotateX(Math.PI / 2),
    ringTicks: createTicks(1.62, compact ? 48 : 96),
    ringLine: new THREE.TorusGeometry(1.9, 0.0065, 6, ringSegments).rotateX(Math.PI / 2),
    carriage: new THREE.BoxGeometry(0.06, 0.12, 0.2),
    bead: new THREE.SphereGeometry(0.034, 16, 12),
    podBody: new THREE.CapsuleGeometry(0.098, 0.2, 8, 24),
    podCollar: new THREE.CylinderGeometry(0.112, 0.112, 0.05, 28),
    podBand: new THREE.CylinderGeometry(0.1005, 0.1005, 0.012, 28, 1, true),
    pulse: new THREE.SphereGeometry(0.024, 10, 8),
  };
}

function createMaterials(accent: string) {
  return {
    graphite: new THREE.MeshPhysicalMaterial({ color: "#4a5f7a", metalness: 1, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    podShell: new THREE.MeshPhysicalMaterial({ color: "#5d7696", metalness: 0.85, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.25 }),
    steel: new THREE.MeshStandardMaterial({ color: "#a9b8cc", metalness: 1, roughness: 0.26 }),
    frame: new THREE.MeshStandardMaterial({ color: "#9fb4d0", metalness: 0.9, roughness: 0.35 }),
    plate: new THREE.MeshPhysicalMaterial({
      color: "#4c6c94", metalness: 0.55, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08,
      transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false, flatShading: true,
    }),
    light: new THREE.MeshBasicMaterial({ color: accent, toneMapped: false }),
    line: new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.55 }),
    link: new THREE.MeshStandardMaterial({ color: "#6f8fb8", metalness: 0.6, roughness: 0.4, transparent: true, opacity: 0.8 }),
    pulse: new THREE.MeshBasicMaterial({ color: "#d8ecff", toneMapped: false, transparent: true }),
  };
}

/** A small photographic lighting set, baked once so only this object's metals reflect it. */
function createStudio(gl: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b1220");
  const box = new THREE.PlaneGeometry(1, 1);
  const panels: [string, number, [number, number, number], [number, number]][] = [
    ["#eaf2ff", 7, [-4, 5, 4], [5, 3]],
    ["#5aa2ff", 6, [6, 1, -2], [2, 7]],
    ["#cfe0ff", 2.4, [5, -1.5, 5], [1.2, 5]],
    ["#2b5fae", 2, [-6, -2, -3], [2, 5]],
  ];
  const materials = panels.map(([color, strength, position, size]) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide });
    const panel = new THREE.Mesh(box, material);
    panel.position.set(...position);
    panel.scale.set(size[0], size[1], 1);
    panel.lookAt(0, 0, 0);
    scene.add(panel);
    return material;
  });
  const generator = new THREE.PMREMGenerator(gl);
  const target = generator.fromScene(scene, 0.03);
  generator.dispose();
  box.dispose();
  materials.forEach((material) => material.dispose());
  return target;
}

function createPods(compact: boolean) {
  return POD_STEPS.map((step, i) => {
    const angle = Math.PI / 2 - ((i + 0.5) / POD_STEPS.length) * Math.PI * 2;
    const depth = i % 2 ? -0.62 : 0.62;
    const flat = Math.sqrt(POD_RADIUS ** 2 - depth ** 2);
    const position = new THREE.Vector3(Math.cos(angle) * flat, Math.sin(angle) * flat, depth);
    const outward = position.clone().normalize();
    const start = outward.clone().multiplyScalar(SHELL_RADIUS + 0.05);
    const end = outward.clone().multiplyScalar(POD_RADIUS - 0.26);
    const bend = new THREE.Vector3(-outward.y, outward.x, 0).multiplyScalar(0.16);
    const curve = new THREE.QuadraticBezierCurve3(start, start.clone().lerp(end, 0.5).add(bend), end);
    return {
      step,
      position,
      curve,
      quaternion: new THREE.Quaternion().setFromUnitVectors(UP, outward),
      link: new THREE.TubeGeometry(curve, compact ? 14 : 24, 0.0085, 5),
      phase: i * 2.4,
      pulseOffset: ((i * 5) % 8) / 8,
    };
  });
}

export default function CuibexCore({ getFocus, reducedMotion, accent }: CuibexCoreProps) {
  const gl = useThree((state) => state.gl);
  const size = useThree((state) => state.size);
  const fov = useThree((state) => (state.camera as THREE.PerspectiveCamera).fov);
  const compact = size.width < 700;

  const layout = useMemo(() => getLayout(size.width, size.height, fov), [size.width, size.height, fov]);
  const geometry = useMemo(() => createGeometries(compact), [compact]);
  const pods = useMemo(() => createPods(compact), [compact]);
  const material = useMemo(() => createMaterials(accent), [accent]);

  const root = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const heart = useRef<THREE.Group>(null);
  const shell = useRef<THREE.Group>(null);
  const rings = useRef<(THREE.Group | null)[]>([]);
  const podArms = useRef<(THREE.Group | null)[]>([]);
  const pulses = useRef<(THREE.Mesh | null)[]>([]);
  const reveal = useRef(0);

  useEffect(() => {
    const studio = createStudio(gl);
    const reflective = [material.graphite, material.podShell, material.steel, material.frame, material.plate, material.link];
    reflective.forEach((item) => { item.envMap = studio.texture; item.needsUpdate = true; });
    return () => {
      reflective.forEach((item) => { item.envMap = null; });
      studio.dispose();
    };
  }, [gl, material]);
  useEffect(() => () => Object.values(geometry).forEach((item) => item.dispose()), [geometry]);
  useEffect(() => () => pods.forEach((pod) => pod.link.dispose()), [pods]);
  useEffect(() => () => Object.values(material).forEach((item) => item.dispose()), [material]);

  useFrame((state, rawDelta) => {
    if (!root.current || !tilt.current || !heart.current || !shell.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const focus = getFocus();
    reveal.current = reducedMotion ? (focus > 0.15 ? 1 : 0) : THREE.MathUtils.damp(reveal.current, focus, 2.2, delta);
    const amount = reveal.current;
    root.current.visible = amount > 0.01;
    if (!root.current.visible) return;

    root.current.position.copy(layout.position);
    root.current.position.x += (state.camera.position.x - layout.restX) * layout.follow;

    const time = reducedMotion ? 0 : state.clock.elapsedTime;
    const pointerX = reducedMotion ? 0 : state.pointer.x;
    const pointerY = reducedMotion ? 0 : state.pointer.y;
    tilt.current.rotation.x = THREE.MathUtils.damp(tilt.current.rotation.x, -pointerY * MAX_TILT, 3, delta);
    tilt.current.rotation.y = THREE.MathUtils.damp(tilt.current.rotation.y, pointerX * MAX_TILT, 3, delta);

    // Core first, then rings, then pods.
    const core = stage(amount, 0, 0.55);
    heart.current.scale.setScalar(Math.max(0.001, core));
    heart.current.rotation.set(0.35, time * -0.09, 0.22);
    shell.current.scale.setScalar(Math.max(0.001, 1.35 - core * 0.35));
    shell.current.rotation.set(0.18, 0.4 + time * 0.055, 0);
    material.plate.opacity = 0.26 * core;

    rings.current.forEach((ring, i) => {
      if (!ring) return;
      const open = stage(amount, 0.2 + i * 0.09, 0.68 + i * 0.09);
      ring.scale.setScalar(Math.max(0.001, 0.55 + open * 0.45));
      ring.visible = open > 0.01;
      ring.rotation.y = i * 1.9 + (time / RINGS[i].secondsPerTurn) * Math.PI * 2 + (1 - open) * 1.2;
    });

    podArms.current.forEach((arm, i) => {
      if (!arm) return;
      const pod = pods[i];
      const out = stage(amount, 0.42 + i * 0.022, 0.8 + i * 0.022);
      arm.visible = out > 0.01;
      arm.scale.setScalar(Math.max(0.001, 0.45 + out * 0.55));
      // Pivoting at the centre keeps each link attached at both ends while its pod floats.
      arm.rotation.set(
        Math.sin(time * 0.42 + pod.phase) * 0.018,
        Math.cos(time * 0.35 + pod.phase) * 0.022,
        Math.sin(time * 0.29 + pod.phase * 1.7) * 0.016,
      );
      const pulse = pulses.current[i];
      if (!pulse) return;
      const cycle = (time / 7 + pod.pulseOffset) % 1;
      const travel = cycle / 0.45;
      pulse.visible = !reducedMotion && travel < 1 && amount > 0.9;
      if (!pulse.visible) return;
      pod.curve.getPoint(1 - THREE.MathUtils.smoothstep(travel, 0, 1), pulse.position);
      pulse.scale.setScalar(Math.max(0.001, Math.sin(travel * Math.PI)));
    });
  });

  return <group ref={root} name="CUIBEX intelligence core" visible={false} quaternion={layout.quaternion} scale={layout.scale}>
    <group ref={tilt}>
      <group ref={heart}>
        <mesh geometry={geometry.heart} material={material.graphite} />
        <mesh geometry={geometry.seam} material={material.light} />
      </group>
      <group ref={shell}>
        <mesh geometry={geometry.plates} material={material.plate} renderOrder={ORDER.plates} />
        <mesh geometry={geometry.frame} material={material.frame} />
      </group>

      {RINGS.map((ring, i) => <group key={ring.secondsPerTurn} rotation={[ring.tilt[0], ring.tilt[1], ring.tilt[2]]}>
        <group ref={(node) => { rings.current[i] = node; }}>
          {i === 0 && <>
            <mesh geometry={geometry.ringBand} material={material.graphite} />
            <mesh geometry={geometry.carriage} material={material.steel} position={[1.36, 0, 0]} />
            <mesh geometry={geometry.carriage} material={material.steel} position={[-1.36, 0, 0]} />
          </>}
          {i === 1 && <>
            <mesh geometry={geometry.ringRod} material={material.steel} />
            <mesh geometry={geometry.ringTicks} material={material.frame} />
          </>}
          {i === 2 && <>
            <mesh geometry={geometry.ringLine} material={material.line} renderOrder={ORDER.strands} />
            {[0, 2.1, 3.9].map((angle) => <mesh key={angle} geometry={geometry.bead} material={material.steel} position={[Math.cos(angle) * 1.9, 0, Math.sin(angle) * 1.9]} />)}
          </>}
        </group>
      </group>)}

      {pods.map((pod, i) => <group key={pod.step} name={pod.step} ref={(node) => { podArms.current[i] = node; }}>
        <mesh geometry={pod.link} material={material.link} renderOrder={ORDER.strands} />
        <mesh ref={(node) => { pulses.current[i] = node; }} geometry={geometry.pulse} material={material.pulse} renderOrder={ORDER.strands} visible={false} />
        <group position={pod.position} quaternion={pod.quaternion} scale={1.4}>
          <mesh geometry={geometry.podBody} material={material.podShell} />
          <mesh geometry={geometry.podCollar} material={material.steel} position={[0, -0.06, 0]} />
          <mesh geometry={geometry.podBand} material={material.light} position={[0, 0.045, 0]} />
        </group>
      </group>)}
    </group>
  </group>;
}
