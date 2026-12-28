"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { useSceneWarmup } from "./useSceneWarmup";
import { getAdaptiveDpr } from "./useSceneVisibility";
import { useStudioReflections, type StudioPanel } from "./useStudioReflections";

type SceneProps = {
  /** Every shader is compiled: the scene can be drawn without a pause. */
  onReady: () => void;
  /** 0 while the section is still below the screen, 1 once it fills it. */
  arrival: RefObject<number>;
  reducedMotion: boolean;
  /** The inquiry form is open: the aperture widens a little. */
  engaged: boolean;
};
type Props = Omit<SceneProps, "onReady"> & { active: boolean };

const BACKGROUND = "#080B14";
const FOV = 32;
const CAMERA_Z = 11;
const HALF_HEIGHT = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAMERA_Z;

/** Dark hall with a few long softboxes: silver highlights, one restrained blue edge. */
const STUDIO: StudioPanel[] = [
  ["#ffffff", 9, [-5, 5, 4], [4, 1.6]],
  ["#e8eefb", 6, [6, 1, 2], [1, 8]],
  ["#dfe7f5", 3.2, [-6, -1, 2], [1.6, 7]],
  ["#b9c8e4", 2.2, [1, -6, 3], [8, 2]],
  ["#aebcd6", 0.9, [1, 2, 8], [7, 3]],
  // Faces the front of the frames, so their polished faces read as silver.
  ["#cdd7e8", 0.95, [5.2, -3.4, 3.4], [2.6, 2.6]],
  ["#6f83a8", 0.7, [-3, -3, 7], [5, 3]],
  ["#1677ff", 3, [3, -3, -5], [5, 1.4]],
];

type Finish = "glass" | "chrome" | "brushed";
/** From the widest frame, nearest the visitor, to the smallest. */
const FINISHES: Finish[] = ["chrome", "glass", "brushed", "glass", "chrome", "glass", "chrome"];
/** How far the corners are cut: 2 is a square, 1.414 a regular octagon. */
const CUT = 1.52;
const frames = FINISHES.map((finish, i) => {
  const half = 1.74 * 0.79 ** i;
  return { finish, half, band: half * (finish === "glass" ? 0.2 : finish === "chrome" ? 0.105 : 0.075), depth: finish === "glass" ? 0.16 : finish === "chrome" ? 0.2 : 0.07, z: 1.05 - i * 0.5, turn: i * 0.2 };
});
const STRUTS = (frames.length - 1) * 4;

/** Corners of a frame's outline, anticlockwise from the opening on its right side. */
function corners(half: number, diagonal: number) {
  const short = diagonal - half;
  return [[half, short], [short, half], [-short, half], [-half, short], [-half, -short], [-short, -half], [short, -half], [half, -short]] as const;
}

/** A chamfered square ring with one slanted opening. */
function createFrame({ half, band, depth }: (typeof frames)[number]) {
  const inner = half - band;
  const [gap, slant] = [half * 0.1, band * 0.75];
  const outside = corners(half, half * CUT);
  const inside = corners(inner, half * CUT - band * Math.SQRT2);
  const shape = new THREE.Shape([
    new THREE.Vector2(half, gap + slant), ...outside.map(([x, y]) => new THREE.Vector2(x, y)), new THREE.Vector2(half, -gap + slant),
    new THREE.Vector2(inner, -gap - slant * 0.2), ...[...inside].reverse().map(([x, y]) => new THREE.Vector2(x, y)), new THREE.Vector2(inner, gap - slant * 0.2),
  ]);
  const bevel = Math.min(0.028, band * 0.14);
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 1 }).translate(0, 0, -depth / 2);
}

/** A hairline of light set into a frame's inner edge. */
function createInlay({ half, band, depth }: (typeof frames)[number]) {
  const inner = half - band * 1.02;
  const points = corners(inner, half * CUT - band * 1.02 * Math.SQRT2).map(([x, y]) => new THREE.Vector3(x, y, depth / 2 + 0.012));
  const path = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 1; i < points.length; i++) path.add(new THREE.LineCurve3(points[i - 1], points[i]));
  return new THREE.TubeGeometry(path, 220, 0.006, 4);
}

/** Light trails that enter the aperture, wind down its axis and leave towards the text. */
function createTrail(seed: number) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const angle = seed * 2.1 + t * (5.2 + seed * 0.5);
    const spread = 0.24 + 2.5 * Math.pow(Math.abs(t - 0.42) * 1.75, 1.9) + 0.12 * Math.sin(seed * 5 + t * 9);
    points.push(new THREE.Vector3(Math.cos(angle) * spread + Math.max(0, t - 0.55) * (7 + seed), Math.sin(angle) * spread * 0.85 + Math.max(0, t - 0.6) * (seed % 2 ? 2.2 : -1.6), 3 - t * 6.4));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 260, 0.0065, 5);
}

const rings = [
  { radius: 2.5, tube: 0.011, tilt: [1.25, 0.32, 0], speed: 0.09 },
  { radius: 2.86, tube: 0.007, tilt: [1.42, -0.5, 0], speed: -0.06 },
  { radius: 3.4, tube: 0.005, tilt: [0.98, 0.62, 0], speed: 0.04 },
] as const;

/** Loose pieces, laid out along the rings so they read as one orbit rather than scatter. */
const FRAGMENTS = 16;
const fragments = Array.from({ length: FRAGMENTS }, (_, i) => {
  const noise = (n: number) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
  const ring = rings[i % 3];
  return {
    glass: i % 2 === 0, ring, angle: (i / FRAGMENTS) * Math.PI * 2 + noise(1) * 0.3, size: 0.045 + noise(2) ** 2.4 * 0.17, stretch: 0.6 + noise(3) * 1.5,
    offset: (noise(4) - 0.5) * 0.42, speed: 0.018 + noise(5) * 0.032, spin: 0.08 + noise(6) * 0.22, phase: noise(7) * 6.28,
  };
});

const lightVertex = /* glsl */ `
  varying float vAlong, vFade;
  uniform float uEnds;
  void main() {
    vAlong = uv.x;
    vFade = mix(1.0, smoothstep(0.0, 0.18, uv.x) * smoothstep(1.0, 0.7, uv.x), uEnds);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const lightFragment = /* glsl */ `
  uniform float uTime, uSpeed, uPhase, uBase, uStrength;
  varying float vAlong, vFade;
  void main() {
    float at = fract(vAlong - uTime * uSpeed + uPhase);
    // A short bright head with a long tail behind it.
    float pulse = pow(at, 14.0) * smoothstep(1.0, 0.985, at);
    vec3 color = mix(vec3(0.2, 0.42, 0.85), vec3(0.93, 0.96, 1.0), min(1.0, pulse * 1.5 + 0.25));
    gl_FragColor = vec4(color * (uBase + pulse) * vFade * uStrength, 1.0);
    #include <colorspace_fragment>
  }`;

/** Soft light at the far end of the aperture, so its frames stand out against it. */
const farVertex = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const farFragment = /* glsl */ `
  uniform float uStrength;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float fall = pow(max(0.0, 1.0 - d), 2.0);
    vec3 color = vec3(0.1, 0.19, 0.4) * fall * 0.5 + vec3(0.62, 0.76, 1.0) * pow(fall, 7.0) * 0.85;
    gl_FragColor = vec4(color * uStrength, 1.0);
    #include <colorspace_fragment>
  }`;

const dustVertex = /* glsl */ `
  attribute vec3 aDust;
  uniform float uTime, uPixel, uCalm;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    p += vec3(sin(uTime * aDust.x * 0.5 + aDust.z), cos(uTime * aDust.x * 0.4 + aDust.z * 1.7), sin(uTime * aDust.x * 0.3 + aDust.z * 2.3)) * 0.35;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    vAlpha = 0.12 + 0.5 * pow(0.5 + 0.5 * sin(uTime * aDust.x + aDust.z * 3.0), 2.0);
    gl_Position = projectionMatrix * view;
    // Quieter where the text is.
    vAlpha *= 1.0 - uCalm * 0.65 * smoothstep(-0.1, 0.15, gl_Position.x / gl_Position.w);
    gl_PointSize = max(1.5, aDust.y * uPixel / -view.z);
  }`;
const dustFragment = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(0.72, 0.82, 1.0) * pow(max(0.0, 1.0 - d), 2.0) * vAlpha, 1.0);
    #include <colorspace_fragment>
  }`;

function createDust(count: number) {
  const random = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  const position = new Float32Array(count * 3);
  const dust = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    position.set([(random() - 0.5) * 15, (random() - 0.5) * 7.5, -5 + random() * 10], i * 3);
    dust.set([0.25 + random() * 0.7, 0.012 + random() ** 4 * 0.05, random() * 40], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("aDust", new THREE.BufferAttribute(dust, 3));
  return geometry;
}

/** Centre and size of the sculpture: left of the text on wide screens, alone in its canvas otherwise. */
function getPose(width: number, height: number) {
  const aspect = width / height;
  if (window.innerWidth >= 1024) return { x: -0.47 * HALF_HEIGHT * aspect, y: 0.02, scale: Math.min(1.22, 0.62 * aspect) };
  // Centred in the space below the fixed navigation.
  const nav = 76 / height;
  return { x: 0, y: -nav * HALF_HEIGHT, scale: Math.min(1.3 * (1 - nav), 1.04 * aspect) };
}

function Installation({ arrival, reducedMotion, engaged, onReady }: SceneProps) {
  const { size, gl, invalidate } = useThree();
  const compact = window.innerWidth < 768;
  // Real refraction draws the scene a second time, so small or weak devices get simpler glass.
  const rich = !compact && getAdaptiveDpr()[0] === 1;
  const studio = useStudioReflections(STUDIO, "#10182a");
  const pose = useMemo(() => getPose(size.width, size.height), [size.width, size.height]);

  const geometry = useMemo(() => ({
    frames: frames.map(createFrame),
    inlays: [0, 4, 6].map((i) => ({ frame: i, tube: createInlay(frames[i]) })),
    trails: (compact ? [1, 2, 3] : [1, 2, 3, 4, 5]).map(createTrail),
    rings: rings.map(({ radius, tube }) => new THREE.TorusGeometry(radius, tube, 6, 220)),
    strut: new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0),
    spindle: new THREE.OctahedronGeometry(1).scale(0.085, 0.085, 1.5),
    needle: new THREE.CylinderGeometry(0.006, 0.006, 5.6, 6).rotateX(Math.PI / 2),
    shard: new THREE.OctahedronGeometry(1),
    bead: new THREE.SphereGeometry(0.026, 12, 8),
    far: new THREE.PlaneGeometry(3.4, 3.4),
    dust: createDust(compact ? 90 : 220),
  }), [compact]);

  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uPixel: { value: 1 }, uStrength: { value: 1 }, uCalm: { value: 0 } }), []);
  const material = useMemo(() => {
    const glass = new THREE.MeshPhysicalMaterial(rich
      ? { color: "#f4f8ff", roughness: 0.02, transmission: 1, thickness: 0.4, ior: 1.3, specularIntensity: 0.6, dispersion: 0.8, clearcoat: 0.35, clearcoatRoughness: 0.03, attenuationColor: "#8db4f0", attenuationDistance: 2.4 }
      : { color: "#33496e", roughness: 0.05, metalness: 0.25, transparent: true, depthWrite: false, clearcoat: 1 });
    glass.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float facing = clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0);
        totalEmissiveRadiance += vec3(0.2, 0.3, 0.5) * pow(1.0 - facing, 2.6);`);
      // Without refraction, glass is told by its edges and highlights: keep the middle clear.
      if (!rich) shader.fragmentShader = shader.fragmentShader.replace("#include <tonemapping_fragment>", `
        gl_FragColor.a = clamp(0.16 + 0.6 * pow(1.0 - facing, 2.0) + dot(gl_FragColor.rgb, vec3(0.45)), 0.0, 0.92);
        #include <tonemapping_fragment>`);
    };
    const chrome = new THREE.MeshPhysicalMaterial({ color: "#d5dbe6", metalness: 1, roughness: 0.09 });
    const brushed = new THREE.MeshPhysicalMaterial({ color: "#77839a", metalness: 1, roughness: 0.38, anisotropy: 0.85 });
    // Built here rather than in JSX, where shared uniforms would be copied and stop updating.
    // Opaque on purpose: only opaque objects are seen, and refracted, through the glass.
    const glow = (vertexShader: string, fragmentShader: string, own: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: own, transparent: false, depthWrite: false, blending: THREE.AdditiveBlending });
    const line = (speed: number, phase: number, base: number, ends: number) => glow(lightVertex, lightFragment, { ...uniforms, uSpeed: { value: speed }, uPhase: { value: phase }, uBase: { value: base }, uEnds: { value: ends } });
    return {
      glass, chrome, brushed, dust: glow(dustVertex, dustFragment, uniforms), far: glow(farVertex, farFragment, uniforms),
      inlays: [line(0.05, 0, 0.3, 0), line(0.07, 0.4, 0.42, 0), line(0.09, 0.7, 0.9, 0)],
      trails: [1, 2, 3, 4, 5].map((seed) => line(0.035 + seed * 0.009, seed * 0.37, 0.07, 1)),
      bead: new THREE.MeshBasicMaterial({ color: "#dbe8ff" }),
    };
  }, [rich, uniforms]);

  useEffect(() => {
    [material.glass, material.chrome, material.brushed].forEach((item) => { item.envMap = studio; item.needsUpdate = true; });
    invalidate();
  }, [material, studio, invalidate]);
  useEffect(() => () => Object.values(material).flat().forEach((item) => item.dispose()), [material]);
  useEffect(() => () => {
    const { inlays, ...rest } = geometry;
    [...Object.values(rest).flat(), ...inlays.map(({ tube }) => tube)].forEach((item) => item.dispose());
  }, [geometry]);

  useSceneWarmup("contact", studio !== null, onReady);

  const root = useRef<THREE.Group>(null);
  const parts = useRef<(THREE.Group | null)[]>([]);
  const struts = useRef<THREE.InstancedMesh>(null);
  const orbits = useRef<(THREE.Group | null)[]>([]);
  const glassPieces = useRef<THREE.InstancedMesh>(null);
  const chromePieces = useRef<THREE.InstancedMesh>(null);
  const pointer = useRef(new THREE.Vector2());
  const drift = useRef(new THREE.Vector2());
  const arrived = useRef(reducedMotion ? 1 : arrival.current);
  const opening = useRef(0);
  const scratch = useMemo(() => ({ part: new THREE.Object3D(), a: new THREE.Vector3(), b: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) }), []);

  // The text lies over part of the canvas, so the pointer is followed on the window.
  useEffect(() => {
    if (reducedMotion || !window.matchMedia("(pointer: fine)").matches) return;
    const follow = (event: PointerEvent) => { pointer.current.set((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2); };
    window.addEventListener("pointermove", follow, { passive: true });
    return () => window.removeEventListener("pointermove", follow);
  }, [reducedMotion]);

  useFrame((state, rawDelta) => {
    if (!root.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const time = reducedMotion ? 6 : state.clock.elapsedTime;
    if (!reducedMotion) {
      arrived.current = THREE.MathUtils.damp(arrived.current, arrival.current, 3.2, delta);
      opening.current = THREE.MathUtils.damp(opening.current, engaged ? 1 : 0, 2.2, delta);
      drift.current.x = THREE.MathUtils.damp(drift.current.x, pointer.current.x, 1.8, delta);
      drift.current.y = THREE.MathUtils.damp(drift.current.y, pointer.current.y, 1.8, delta);
    }
    const loose = (1 - arrived.current) ** 2;
    uniforms.uTime.value = time;
    uniforms.uPixel.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    uniforms.uCalm.value = pose.x < 0 ? 1 : 0;
    uniforms.uStrength.value = (1 - loose) * (1 + opening.current * 0.35);

    root.current.position.set(pose.x, pose.y + Math.sin(time * 0.32) * 0.07, 0);
    root.current.scale.setScalar(pose.scale);
    root.current.rotation.set(0.2 + Math.sin(time * 0.17) * 0.035 - drift.current.y * 0.05, 0.5 + Math.sin(time * 0.12) * 0.1 + drift.current.x * 0.08 - loose * 0.5, 0);

    // Each frame turns a little after the one before it, so the twist travels through the sculpture.
    parts.current.forEach((part, i) => {
      if (!part) return;
      part.rotation.z = frames[i].turn + time * 0.022 + Math.sin(time * 0.21 - i * 0.42) * 0.13 + opening.current * i * 0.05 + loose * i * 0.34;
      part.position.z = frames[i].z * (1 + loose * 1.3 + opening.current * 0.09) + Math.sin(time * 0.27 - i * 0.6) * 0.03;
    });

    const { part, a, b, up } = scratch;
    if (struts.current) {
      for (let i = 0; i < STRUTS; i++) {
        const from = Math.floor(i / 4);
        const joint = (index: number, out: THREE.Vector3) => {
          const { half, band } = frames[index];
          const radius = (half * CUT) / Math.SQRT2 - band / 2;
          const angle = (parts.current[index]?.rotation.z ?? 0) + Math.PI / 4 + (i % 4) * (Math.PI / 2);
          return out.set(Math.cos(angle) * radius, Math.sin(angle) * radius, parts.current[index]?.position.z ?? 0);
        };
        joint(from, a);
        joint(from + 1, b).sub(a);
        const length = b.length();
        const thickness = 0.017 * 0.88 ** from;
        part.position.copy(a);
        part.quaternion.setFromUnitVectors(up, b.normalize());
        part.scale.set(thickness, length, thickness);
        part.updateMatrix();
        struts.current.setMatrixAt(i, part.matrix);
      }
      struts.current.instanceMatrix.needsUpdate = true;
    }

    orbits.current.forEach((orbit, i) => { if (orbit) orbit.rotation.z = time * rings[i].speed; });

    let [glassCount, chromeCount] = [0, 0];
    fragments.forEach((piece) => {
      const angle = piece.angle + time * piece.speed;
      const radius = piece.ring.radius + piece.offset + loose * 1.6;
      a.set(Math.cos(angle) * radius, Math.sin(angle) * radius, piece.offset + Math.sin(time * 0.3 + piece.phase) * 0.12).applyEuler(part.rotation.set(piece.ring.tilt[0], piece.ring.tilt[1], 0));
      part.position.copy(a);
      part.rotation.set(piece.phase + time * piece.spin, piece.phase * 2 + time * piece.spin * 0.7, 0);
      part.scale.set(piece.size, piece.size * piece.stretch, piece.size * 0.55);
      part.updateMatrix();
      if (piece.glass) glassPieces.current?.setMatrixAt(glassCount++, part.matrix);
      else chromePieces.current?.setMatrixAt(chromeCount++, part.matrix);
    });
    if (glassPieces.current) glassPieces.current.instanceMatrix.needsUpdate = true;
    if (chromePieces.current) chromePieces.current.instanceMatrix.needsUpdate = true;
  });

  return <>
    <color attach="background" args={[BACKGROUND]} />
    <directionalLight position={[-4, 5, 6]} intensity={1.5} color="#e9f0ff" />
    <points geometry={geometry.dust} material={material.dust} frustumCulled={false} />
    <group ref={root}>
      {frames.map(({ finish }, i) => (
        <group key={i} ref={(node) => { parts.current[i] = node; }}>
          <mesh geometry={geometry.frames[i]} material={material[finish]} />
          {geometry.inlays.map(({ frame, tube }, n) => frame === i && <mesh key={n} geometry={tube} material={material.inlays[n]} />)}
        </group>
      ))}
      <instancedMesh ref={struts} args={[geometry.strut, material.chrome, STRUTS]} frustumCulled={false} />
      <mesh geometry={geometry.spindle} material={material.chrome} position-z={-0.5} />
      <mesh geometry={geometry.needle} material={material.chrome} position-z={-0.4} />
      <mesh geometry={geometry.far} material={material.far} position-z={-2.35} />
      {geometry.trails.map((trail, i) => <mesh key={i} geometry={trail} material={material.trails[i]} frustumCulled={false} />)}
      {rings.map(({ radius, tilt }, i) => (
        <group key={i} rotation={[tilt[0], tilt[1], tilt[2]]}>
          <group ref={(node) => { orbits.current[i] = node; }}>
            <mesh geometry={geometry.rings[i]} material={material.chrome} />
            <mesh geometry={geometry.bead} material={material.bead} position-x={radius} />
          </group>
        </group>
      ))}
      <instancedMesh ref={glassPieces} args={[geometry.shard, material.glass, FRAGMENTS / 2]} frustumCulled={false} />
      <instancedMesh ref={chromePieces} args={[geometry.shard, material.chrome, FRAGMENTS / 2]} frustumCulled={false} />
    </group>
  </>;
}

export default function ContactWorld({ active, ...scene }: Props) {
  const [smoothEnough, setSmoothEnough] = useState(true);
  const [ready, setReady] = useState(false);
  const [lowest, highest] = getAdaptiveDpr();
  return <Canvas
    className="!absolute inset-0"
    style={{ pointerEvents: "none", opacity: ready ? 1 : 0, transition: "opacity .7s ease-out" }}
    dpr={smoothEnough ? [lowest, Math.min(highest, 1.25)] : lowest}
    camera={{ position: [0, 0, CAMERA_Z], fov: FOV, near: 0.5, far: 40 }}
    // A still scene only needs drawing when something changes.
    frameloop={!active || !ready ? "never" : scene.reducedMotion ? "demand" : "always"}
    gl={{ alpha: false, antialias: true, powerPreference: "high-performance" }}
    onCreated={({ gl }) => { gl.transmissionResolutionScale = 0.6; }}
  >
    {/* Draw at a lower resolution on devices that cannot keep up. */}
    <PerformanceMonitor onDecline={() => setSmoothEnough(false)} />
    <Installation {...scene} onReady={() => setReady(true)} />
  </Canvas>;
}
