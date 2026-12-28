"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import {
  createJourneyMaterials, DesignInstallation, DevelopInstallation, DiscoverInstallation, EvolveInstallation, INSTALLATION_RADIUS, StrategyInstallation,
} from "./JourneyInstallations";
import { processSteps } from "./processSteps";
import { useSceneWarmup } from "./useSceneWarmup";
import { getAdaptiveDpr } from "./useSceneVisibility";
import { useStudioReflections, type StudioPanel } from "./useStudioReflections";

type SceneProps = {
  /** Every shader is compiled: the scene can be drawn without a pause. */
  onReady: () => void;
  /** Continuous position in the journey: 0 is the first step, 4 the last. */
  position: RefObject<number>;
  reducedMotion: boolean;
};
type Props = Omit<SceneProps, "onReady"> & { active: boolean };

const INSTALLATIONS = [DiscoverInstallation, StrategyInstallation, DesignInstallation, DevelopInstallation, EvolveInstallation];
const LAST = INSTALLATIONS.length - 1;
const BACKGROUND = "#080B14";
const FOV = 38;
const HALF_TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
/** Distance travelled between two steps. */
const SPACING = 17;
const FLOOR = -2.9;

/** Where each installation stands across the hall, so the path weaves. */
const STATION_X = [0, 1.6, -2.2, 1.4, -0.6];

/**
 * Where each installation sits on screen, as fractions of half the view (x right, y up),
 * and its size as a fraction of the view height. The HTML layouts leave these areas free.
 * The last step is fitted above its centred text instead.
 */
const WIDE = [
  { x: 0.42, y: 0.0, size: 0.35 },
  { x: 0.0, y: 0.2, size: 0.31 },
  { x: -0.46, y: -0.05, size: 0.3 },
  { x: 0.45, y: -0.13, size: 0.32 },
];

/** Neutral gallery light: broad white panels, a dark room, and one blue edge. */
const STUDIO: StudioPanel[] = [
  ["#ffffff", 5, [-3, 6, 2], [7, 2]],
  ["#dfe8f7", 4, [6, 2, 4], [1.2, 7]],
  ["#fff0dc", 2.6, [-6, 0, 4], [1, 6]],
  ["#1677ff", 5, [5, -2, -4], [2, 5]],
  ["#33435f", 0.9, [0, 0, 8], [10, 5]],
];

type Station = { x: number; camera: THREE.Vector3 };

/** Centres an installation in the free band between the navigation and the text below it (all in pixels). */
function fitAbove(top: number, bottom: number, height: number, largest: number, smallest = 0) {
  const radius = Math.max(smallest, Math.min(largest, (bottom - top) / 2.12));
  const centre = Math.max(top + radius, (top + bottom) / 2);
  return { y: 1 - (centre / height) * 2, size: radius / height };
}

function getStations(width: number, height: number): Station[] {
  const aspect = width / height;
  const beside = height < 520 && aspect > 1;
  // Matches the CSS breakpoint, which counts the scrollbar while the canvas width does not.
  const stacked = window.innerWidth < 1024 && !beside;
  return STATION_X.map((x, i) => {
    const pose = beside ? { x: 0.48, y: -0.12, size: 0.32 }
      : stacked ? { x: [0.12, 0, -0.1, 0.1, 0][i], ...fitAbove(118, height - 400, height, Math.min(height * 0.24, width * 0.4), height * 0.16) }
        : i === LAST ? { x: 0, ...fitAbove(92, height - 296 - width * 0.048, height, height * 0.235, 70) } : WIDE[i];
    // Never wider than the screen allows, however tall it is.
    const size = stacked ? pose.size : Math.min(pose.size, 0.25 * aspect);
    const distance = INSTALLATION_RADIUS / (2 * HALF_TAN * size);
    return { x, camera: new THREE.Vector3(x - pose.x * HALF_TAN * distance * aspect, -pose.y * HALF_TAN * distance, -i * SPACING + distance) };
  });
}

/** Sideways offsets where the thread enters and leaves each installation, chosen to stay clear of the text. */
const THREAD_IN = [-1.6, 0.2, -0.5, 1.2];
const THREAD_OUT = [1.6, -3, 0, 2.4];
/** Sideways offset of each step number behind its installation. */
const SIGN_X = [-2.4, 2.4, -2.4, 2.4, 0];

/** The thread runs along the floor, rises through each installation and ends in the last one. */
const threadCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-5, FLOOR + 0.05, 14), new THREE.Vector3(-3, FLOOR + 0.05, 6),
  ...STATION_X.flatMap((x, i) => {
    const z = -i * SPACING;
    const centre = new THREE.Vector3(x, i === 1 ? -0.5 : 0, z);
    return i === LAST ? [new THREE.Vector3(x + 4, FLOOR + 0.05, z - 1), new THREE.Vector3(x + 1.4, FLOOR + 0.3, z - 4), centre]
      : [new THREE.Vector3(x + THREAD_IN[i], FLOOR + 0.5, z + 3.6), centre.clone().add(new THREE.Vector3(0, -2.2, -2.4)), new THREE.Vector3(x + THREAD_OUT[i], FLOOR + 0.05, z - 7)];
  }),
], false, "centripetal");

const threadFragment = /* glsl */ `
  varying vec2 vUv;
  varying float vDepth;
  uniform float uTime;
  void main() {
    float pulse = pow(0.5 + 0.5 * sin((vUv.x * 70.0 - uTime * 0.7) * 6.28318 / 4.0), 18.0);
    vec3 color = mix(vec3(0.0, 0.18, 0.72), vec3(0.45, 0.78, 1.0), pulse) * (0.75 + pulse * 1.4);
    gl_FragColor = vec4(mix(color, vec3(0.0024, 0.0033, 0.007), smoothstep(12.0, 38.0, vDepth)), 1.0);
    #include <colorspace_fragment>
  }`;

const floorFragment = /* glsl */ `
  varying vec3 vWorld;
  varying float vDepth;
  uniform vec3 uBase;
  uniform vec2 uStations[5];
  uniform vec3 uTint;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec3 color = uBase * 0.72;
    // Light pools under each installation, stretched towards the viewer like a polished floor.
    for (int i = 0; i < 5; i++) {
      vec2 d = (vWorld.xz - uStations[i]) * vec2(0.34, 0.2);
      color += uTint * exp(-dot(d, d) * 1.7) * 0.055;
    }
    // Large stone slabs with fine joints.
    vec2 cell = abs(fract(vWorld.xz / vec2(4.0, 5.0)) - 0.5);
    vec2 width = fwidth(vWorld.xz / vec2(4.0, 5.0)) * 1.2;
    float joint = max(smoothstep(0.5 - width.x, 0.5, cell.x), smoothstep(0.5 - width.y, 0.5, cell.y));
    color *= 1.0 - joint * 0.45;
    color = mix(color, uBase, smoothstep(9.0, 34.0, vDepth));
    gl_FragColor = vec4(color + (hash(gl_FragCoord.xy) - 0.5) / 420.0, 1.0);
    #include <colorspace_fragment>
  }`;

const worldVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld;
  varying float vDepth;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vec4 view = viewMatrix * world;
    vDepth = -view.z;
    gl_Position = projectionMatrix * view;
  }`;

const dustVertex = /* glsl */ `
  attribute float aSeed;
  uniform float uTime, uPixel, uCamera;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.07 + aSeed * 50.0) * 0.6;
    p.y += sin(uTime * 0.05 + aSeed * 90.0) * 0.5;
    // Dust repeats along the hall, so a small amount fills the whole journey.
    p.z = uCamera - mod(uCamera - p.z, 26.0) + 1.0;
    vec4 view = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = (0.012 + aSeed * aSeed * 0.028) * uPixel / -view.z;
    vAlpha = (0.12 + 0.4 * fract(aSeed * 17.0)) * smoothstep(1.0, 4.0, -view.z) * smoothstep(25.0, 14.0, -view.z);
  }`;

const dustFragment = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(0.78, 0.85, 0.96), vAlpha * smoothstep(1.0, 0.0, d));
  }`;

function Dust({ still, compact }: { still: boolean; compact: boolean }) {
  const { gl, size } = useThree();
  const count = compact ? 90 : 220;
  const data = useMemo(() => {
    let seed = 11;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const position = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      position.set([(random() - 0.5) * 20, FLOOR + random() * 8, -random() * 26], i * 3);
      seeds[i] = random();
    }
    return { position, seeds };
  }, [count]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uPixel: { value: 1 }, uCamera: { value: 0 } }), []);
  const material = useRef<THREE.ShaderMaterial>(null);
  useFrame((state) => {
    if (!material.current) return;
    const { uTime, uPixel, uCamera } = material.current.uniforms;
    uTime.value = still ? 0 : state.clock.elapsedTime;
    uPixel.value = (size.height * gl.getPixelRatio()) / (2 * HALF_TAN);
    uCamera.value = state.camera.position.z;
  });
  return <points key={count} frustumCulled={false} renderOrder={3}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[data.position, 3]} />
      <bufferAttribute attach="attributes-aSeed" args={[data.seeds, 1]} />
    </bufferGeometry>
    <shaderMaterial ref={material} uniforms={uniforms} vertexShader={dustVertex} fragmentShader={dustFragment} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
  </points>;
}

/** Step numbers drawn once each, to stand in the hall like exhibition signage. */
function useNumerals() {
  const textures = useMemo(() => processSteps.map(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 512;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }), []);
  useEffect(() => {
    let cancelled = false;
    const font = `500 560px ${getComputedStyle(document.body).fontFamily}`;
    const draw = () => {
      if (cancelled) return;
      textures.forEach((texture, i) => {
        const context = (texture.image as HTMLCanvasElement).getContext("2d");
        if (!context) return;
        context.clearRect(0, 0, 768, 512);
        context.font = font;
        context.letterSpacing = "-24px";
        context.textAlign = "center";
        context.textBaseline = "alphabetic";
        context.fillStyle = "#fff";
        context.fillText(processSteps[i].number, 372, 456, 760);
        texture.needsUpdate = true;
      });
    };
    document.fonts.load(font).then(draw, draw);
    return () => { cancelled = true; };
  }, [textures]);
  useEffect(() => () => textures.forEach((texture) => texture.dispose()), [textures]);
  return textures;
}

/** Tall fins on both sides give the hall its scale and make the travel readable. */
function Hall({ compact }: { compact: boolean }) {
  const fins = useRef<THREE.InstancedMesh>(null);
  const count = compact ? 32 : 56;
  useEffect(() => {
    if (!fins.current) return;
    const part = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      const step = Math.floor(i / 2);
      part.position.set(side * (compact ? 6.4 : 10.5), FLOOR + 5.5, 12 - step * (compact ? 6.4 : 3.6));
      part.rotation.y = side * 0.5;
      part.updateMatrix();
      fins.current.setMatrixAt(i, part.matrix);
    }
    fins.current.instanceMatrix.needsUpdate = true;
  }, [count, compact]);
  return <instancedMesh key={count} ref={fins} args={[undefined, undefined, count]} frustumCulled={false}>
    <boxGeometry args={[0.12, 11, 1.1]} />
    <meshStandardMaterial color="#1b2436" metalness={0.6} roughness={0.5} />
  </instancedMesh>;
}

function Journey({ position, reducedMotion, onReady }: SceneProps) {
  const { size } = useThree();
  const compact = window.innerWidth < 768;
  // Refraction needs a second pass over the scene, so small or weak devices get simpler glass.
  const rich = !compact && getAdaptiveDpr()[0] === 1;
  const stations = useMemo(() => getStations(size.width, size.height), [size.width, size.height]);
  const studio = useStudioReflections(STUDIO, "#070a11");
  const material = useMemo(() => createJourneyMaterials(rich), [rich]);
  const numerals = useNumerals();
  const thread = useMemo(() => new THREE.TubeGeometry(threadCurve, compact ? 260 : 520, 0.022, 6), [compact]);
  const threadUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const floorUniforms = useMemo(() => ({
    uBase: { value: new THREE.Color(BACKGROUND) }, uTint: { value: new THREE.Color("#5f8fe0") },
    uStations: { value: STATION_X.map((x, i) => new THREE.Vector2(x, -i * SPACING + 0.6)) },
  }), []);

  const presence = useRef(processSteps.map(() => 0));
  const roots = useRef<(THREE.Group | null)[]>([]);
  const signs = useRef<(THREE.Mesh | null)[]>([]);
  const key = useRef<THREE.DirectionalLight>(null);
  const threadMaterial = useRef<THREE.ShaderMaterial>(null);
  const floorMaterial = useRef<THREE.ShaderMaterial>(null);
  const shown = useRef(position.current);
  const drift = useRef(new THREE.Vector2());
  const tones = useMemo(() => ["#cfe0ff", "#e6eeff", "#f3f5ff", "#ffffff", "#ffe9cf"].map((tone) => new THREE.Color(tone)), []);

  useEffect(() => { material.setEnvironment(studio); }, [material, studio]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => thread.dispose(), [thread]);
  useSceneWarmup("process", studio !== null, onReady);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    shown.current = reducedMotion ? Math.round(position.current) : THREE.MathUtils.damp(shown.current, position.current, 7, delta);
    const p = THREE.MathUtils.clamp(shown.current, 0, LAST);
    const index = Math.min(LAST - 1, Math.floor(p));
    const t = p - index;
    const { camera, pointer, clock } = state;

    // Travel to the next step, swinging clear of the installation being left behind.
    const from = stations[index].camera;
    const to = stations[index + 1].camera;
    const side = from.x <= stations[index].x ? -1 : 1;
    camera.position.lerpVectors(from, to, t);
    camera.position.x += side * Math.sin(t * Math.PI) * 1.5;
    camera.position.y += Math.sin(t * Math.PI) * 0.35;
    drift.current.x = THREE.MathUtils.damp(drift.current.x, reducedMotion ? 0 : pointer.x, 2, delta);
    drift.current.y = THREE.MathUtils.damp(drift.current.y, reducedMotion ? 0 : pointer.y, 2, delta);
    camera.position.x += drift.current.x * 0.16;
    camera.position.y += drift.current.y * 0.1;
    camera.rotation.set(0, -side * Math.sin(t * Math.PI) * 0.07 - drift.current.x * 0.012, 0);

    INSTALLATIONS.forEach((_, i) => {
      const root = roots.current[i];
      if (!root) return;
      const offset = p - i;
      const amount = 1 - THREE.MathUtils.smoothstep(Math.abs(offset), 0.04, 0.8);
      root.visible = offset < 0.9 && offset > -0.98;
      presence.current[i] = root.visible ? Math.max(amount, 0.001) : 0;
      // What has been completed steps aside and recedes; what comes next grows as it nears.
      const leaving = THREE.MathUtils.smoothstep(offset, 0, 0.75);
      const away = stations[i].camera.x <= stations[i].x ? 1 : -1;
      root.position.set(stations[i].x + away * leaving * 3.4, -leaving * 0.5 + (reducedMotion ? 0 : Math.sin(clock.elapsedTime * 0.4 + i) * 0.04), -i * SPACING - leaving * 2.5);
      const arriving = THREE.MathUtils.smoothstep(offset, -0.98, -0.6);
      root.scale.setScalar((0.82 + amount * 0.18 - leaving * 0.2) * arriving);
      const sign = signs.current[i];
      if (sign) {
        sign.visible = offset < 0.95 && offset > -1.9;
        (sign.material as THREE.MeshBasicMaterial).opacity = 0.05 + amount * 0.1;
      }
    });

    if (key.current) {
      key.current.position.set(camera.position.x - 4, 6, camera.position.z + 1);
      key.current.target.position.set(camera.position.x, 0, camera.position.z - 9);
      key.current.target.updateMatrixWorld();
      key.current.color.copy(tones[index]).lerp(tones[index + 1], t);
      if (floorMaterial.current) floorMaterial.current.uniforms.uTint.value.set("#5f8fe0").lerp(key.current.color, 0.25 + (p / LAST) * 0.45);
    }
    if (threadMaterial.current) threadMaterial.current.uniforms.uTime.value = reducedMotion ? 0 : clock.elapsedTime;
  });

  return <>
    <color attach="background" args={[BACKGROUND]} />
    <fog attach="fog" args={[BACKGROUND, 9, 36]} />
    <directionalLight ref={key} intensity={2.4} />
    <ambientLight intensity={0.25} />
    <Hall compact={compact} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR, -34]}>
      <planeGeometry args={[60, 130]} />
      <shaderMaterial ref={floorMaterial} uniforms={floorUniforms} vertexShader={worldVertex} fragmentShader={floorFragment} />
    </mesh>
    <mesh geometry={thread}>
      <shaderMaterial ref={threadMaterial} uniforms={threadUniforms} vertexShader={worldVertex} fragmentShader={threadFragment} />
    </mesh>
    {INSTALLATIONS.map((Installation, i) => <group key={processSteps[i].number}>
      <group ref={(node) => { roots.current[i] = node; }} name={processSteps[i].phase}>
        <Installation material={material} presence={presence} index={i} compact={compact} still={reducedMotion} />
      </group>
      <mesh ref={(node) => { signs.current[i] = node; }} position={[STATION_X[i] + SIGN_X[i], FLOOR + 2.75, -i * SPACING - 4.6]}>
        <planeGeometry args={[9, 6]} />
        <meshBasicMaterial map={numerals[i]} color="#9db4d8" transparent opacity={0.1} depthWrite={false} />
      </mesh>
    </group>)}
    <Dust still={reducedMotion} compact={compact} />
  </>;
}

export default function WorkflowWorld({ active, ...scene }: Props) {
  const [smooth, setSmooth] = useState(true);
  const [ready, setReady] = useState(false);
  const [lowest, highest] = getAdaptiveDpr();
  return <Canvas
    className="!absolute inset-0"
    style={{ opacity: ready ? 1 : 0, transition: "opacity .7s ease-out" }}
    dpr={smooth ? [lowest, Math.min(highest, 1.2)] : lowest}
    camera={{ position: [0, 0, 9], fov: FOV, near: 0.3, far: 60 }}
    frameloop={active && ready ? "always" : "never"}
    gl={{ alpha: false, antialias: true, powerPreference: "high-performance" }}
    onCreated={({ gl }) => { gl.transmissionResolutionScale = 0.5; }}
  >
    {/* Draw at a lower resolution on devices that cannot keep up. */}
    <PerformanceMonitor onDecline={() => setSmooth(false)} />
    <Journey {...scene} onReady={() => setReady(true)} />
  </Canvas>;
}
