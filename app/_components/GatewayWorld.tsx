"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { useSceneWarmup } from "./useSceneWarmup";
import { getAdaptiveDpr } from "./useSceneVisibility";
import { useStudioReflections, type StudioPanel } from "./useStudioReflections";

type SceneProps = {
  /** The destination in focus, or -1 while none is. */
  choice: number;
  /** The visitor has chosen, and is moving through the frames. */
  leaving: boolean;
  /** Where the frames stand on the page: they fill this element, with the waterline along its lower edge. */
  zone: RefObject<HTMLElement | null>;
  reducedMotion: boolean;
  onReady: () => void;
};
type Props = Omit<SceneProps, "onReady"> & { active: boolean };

const BACKGROUND = "#080B14";
const FOV = 32;
const DISTANCE = 11;
const EYE = 1.15;
const COUNT = 8;
const [WIDTH, HEIGHT, BAND, DEPTH] = [2.5, 3.1, 0.13, 0.3];

const STUDIO: StudioPanel[] = [
  ["#eef4ff", 8, [-5, 5, 3], [4, 2]],
  ["#dfe9fb", 5, [6, 2, 1], [1, 8]],
  ["#8fb4ea", 2.4, [-6, 0, -2], [1.4, 7]],
  ["#9db3d6", 0.8, [2, 2, 8], [6, 3]],
  ["#1677ff", 2.2, [4, -2, -5], [4, 2]],
];

/** Place, turn and size of one frame: x, z, turn about the vertical, size. */
type Stand = [number, number, number, number];
type Arrangement = { stand: (i: number) => Stand; light: number; tint: string; side: number };

/** At rest the eight frames make one passage. Each destination builds something else from the same eight. */
const REST: Arrangement = { stand: (i) => [0, 1.2 - i * 1.05, 0, 1], light: 0.62, tint: "#cfe0fb", side: 0 };
const ARRANGEMENTS: Arrangement[] = [
  // Capabilities: every frame turned through one shared axis, locked into a single structure.
  { stand: (i) => [0, -1, (i / COUNT) * Math.PI + 0.2, 0.94], light: 0.3, tint: "#7db4ff", side: -1 },
  // ONEXA: one inside another, down to the core.
  { stand: (i) => [0, 0.5 - i * 0.26, 0, 1 - i * 0.118], light: 0.5, tint: "#e6eefc", side: -1 },
  // Projects: opened out side by side, like works in a gallery.
  { stand: (i) => [(i - 3.5) * 0.58, -0.4 - Math.abs(i - 3.5) * 0.3, (i < 3.5 ? 1 : -1) * 0.98, 0.84], light: 0.4, tint: "#9cc6ff", side: 1 },
  // Contact: drawn together into one deep, open doorway.
  { stand: (i) => [0, 1 - i * 0.27, 0, 1.04], light: 1, tint: "#f1f6ff", side: 1 },
];

/** An open frame standing on the water; its reflection closes it. */
function createFrame(band: number, depth: number, inset: number, bevel: number) {
  const [x, top] = [WIDTH / 2 - inset, HEIGHT - inset];
  const shape = new THREE.Shape([[-x, 0], [-x, top], [x, top], [x, 0], [x - band, 0], [x - band, top - band], [-x + band, top - band], [-x + band, 0]].map(([a, b]) => new THREE.Vector2(a, b)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

const worldVertex = /* glsl */ `
  varying vec2 vUv; varying vec3 vWorld;
  void main() { vUv = uv; vec4 world = modelMatrix * vec4(position, 1.0); vWorld = world.xyz; gl_Position = projectionMatrix * viewMatrix * world; }`;
/** Daylight at the far end of the passage. */
const lightFragment = /* glsl */ `
  uniform vec3 uTint; uniform float uLight; varying vec2 vUv;
  void main() {
    float across = smoothstep(0.0, 0.02, vUv.x) * (1.0 - smoothstep(0.98, 1.0, vUv.x));
    float up = (1.0 - smoothstep(0.985, 1.0, vUv.y)) * mix(1.0, 0.1, smoothstep(0.0, 1.0, vUv.y));
    gl_FragColor = vec4(uTint * across * up * uLight, 1.0);
  }`;
/** A low band of light where the water meets the dark. */
const horizonFragment = /* glsl */ `
  uniform vec3 uTint; uniform float uLight, uSide; varying vec2 vUv;
  void main() {
    float x = (vUv.x - 0.5 - uSide * 0.1) * 3.6;
    float y = (vUv.y - 0.5) * 9.0;
    gl_FragColor = vec4(uTint * vec3(0.32, 0.55, 1.0) * exp(-x * x - abs(y) * 1.7) * (0.1 + uLight * 0.1), 1.0);
  }`;
/** Still black water: it darkens what it mirrors, and long low ripples break the image up. */
const waterFragment = /* glsl */ `
  uniform vec3 uBase; uniform float uFlow; varying vec3 vWorld;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    float near = smoothstep(-7.0, 6.5, vWorld.z);
    float ripple = noise(vec2(vWorld.x * 0.8 + uFlow * 0.3, vWorld.z * 5.0 + uFlow)) * 0.6 + noise(vec2(vWorld.x * 2.3 - uFlow * 0.5, vWorld.z * 13.0 - uFlow)) * 0.4;
    float cover = mix(0.38, 0.82, near) + (ripple - 0.5) * mix(0.25, 0.75, near);
    gl_FragColor = vec4(uBase, clamp(cover, 0.0, 1.0));
    #include <colorspace_fragment>
  }`;

const above = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
const below = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)];
const ease = (t: number) => t * t * (3 - 2 * t);

function Frames({ choice, leaving, zone, reducedMotion, onReady }: SceneProps) {
  const { camera, gl, size, invalidate, frameloop } = useThree();
  const studio = useStudioReflections(STUDIO, "#070a12");
  const bodies = useRef<THREE.InstancedMesh>(null);
  const edges = useRef<THREE.InstancedMesh>(null);
  const mirroredBodies = useRef<THREE.InstancedMesh>(null);
  const mirroredEdges = useRef<THREE.InstancedMesh>(null);
  const key = useRef<THREE.DirectionalLight>(null);

  const uniforms = useMemo(() => ({ uTint: { value: new THREE.Color(REST.tint) }, uLight: { value: 0 }, uSide: { value: 0 }, uFlow: { value: 0 }, uBase: { value: new THREE.Color(BACKGROUND) } }), []);
  const geometry = useMemo(() => ({ body: createFrame(BAND, DEPTH, 0, 0.014), edge: createFrame(0.012, 0.012, BAND + 0.012, 0) }), []);
  const material = useMemo(() => {
    const body = (clippingPlanes: THREE.Plane[], color: string) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.24, clippingPlanes });
    const edge = (clippingPlanes: THREE.Plane[]) => new THREE.MeshBasicMaterial({ clippingPlanes });
    // Built here rather than as JSX, which would copy the uniforms instead of sharing them.
    const shader = (fragmentShader: string, extra: THREE.ShaderMaterialParameters) => new THREE.ShaderMaterial({ uniforms, vertexShader: worldVertex, fragmentShader, transparent: true, depthWrite: false, ...extra });
    return {
      body: body(above, "#a9b7cf"), edge: edge(above), mirroredBody: body(below, "#7f8ea8"), mirroredEdge: edge(below),
      light: shader(lightFragment, { blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
      horizon: shader(horizonFragment, { blending: THREE.AdditiveBlending }),
      water: shader(waterFragment, {}),
    };
  }, [uniforms]);

  /** Everything that eases: each frame's stand, then the lighting, the visitor's place and the pointer. */
  const now = useRef({ stands: Array.from({ length: COUNT }, (_, i) => REST.stand(i)), light: REST.light, side: 0, travel: 0, look: new THREE.Vector2(), risen: reducedMotion ? 1 : 0 });
  const pointer = useRef(new THREE.Vector2());
  const arrival = useRef(1);
  const scratch = useMemo(() => ({ part: new THREE.Object3D(), tint: new THREE.Color() }), []);

  useEffect(() => { gl.localClippingEnabled = true; }, [gl]);
  useEffect(() => {
    [material.body, material.mirroredBody].forEach((item) => { item.envMap = studio; item.needsUpdate = true; });
    invalidate();
  }, [material, studio, invalidate]);
  useEffect(() => () => { [...Object.values(geometry), ...Object.values(material)].forEach((item) => item.dispose()); }, [geometry, material]);
  // The reflection is the same eight frames, turned over.
  useEffect(() => {
    if (!bodies.current || !edges.current || !mirroredBodies.current || !mirroredEdges.current) return;
    edges.current.instanceMatrix = mirroredBodies.current.instanceMatrix = mirroredEdges.current.instanceMatrix = bodies.current.instanceMatrix;
  }, []);

  // Nothing is drawn while nothing changes. These are the things that change it.
  useEffect(() => { invalidate(); }, [choice, leaving, frameloop, invalidate]);

  // Fits the frames to their place in the layout, without distorting the perspective.
  useEffect(() => {
    const lens = camera as THREE.PerspectiveCamera;
    const canvas = gl.domElement.getBoundingClientRect(), place = zone.current?.getBoundingClientRect();
    if (!place || !size.height) return;
    const wanted = Math.min(place.height * 0.86, place.width * 0.98) / HEIGHT;
    lens.zoom = wanted / (size.height / 2 / (Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * DISTANCE));
    const waterline = place.bottom - canvas.top, middle = place.left + place.width / 2 - canvas.left;
    lens.setViewOffset(size.width, size.height, size.width / 2 - middle, size.height / 2 + EYE * wanted - waterline, size.width, size.height);
    invalidate();
  }, [camera, gl, size, zone, invalidate]);

  useEffect(() => {
    if (reducedMotion) return;
    const arrive = () => {
      const next = THREE.MathUtils.clamp(1.15 - gl.domElement.getBoundingClientRect().top / window.innerHeight, 0, 1);
      if (next !== arrival.current) { arrival.current = next; invalidate(); }
    };
    arrive();
    window.addEventListener("scroll", arrive, { passive: true });
    const fine = window.matchMedia("(pointer: fine)").matches;
    const follow = (event: PointerEvent) => { pointer.current.set((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2); invalidate(); };
    if (fine) window.addEventListener("pointermove", follow, { passive: true });
    return () => {
      window.removeEventListener("scroll", arrive);
      window.removeEventListener("pointermove", follow);
    };
  }, [gl, reducedMotion, invalidate]);

  useSceneWarmup("begin", studio !== null, onReady);

  useFrame((_, rawDelta) => {
    const view = now.current, delta = Math.min(rawDelta, 0.034), goal = ARRANGEMENTS[choice] ?? REST;
    let moving = 0;
    const toward = (from: number, to: number, speed: number) => {
      if (reducedMotion) return to;
      const next = THREE.MathUtils.damp(from, to, speed, delta);
      if (Math.abs(to - next) < 0.0008) return to;
      moving++;
      return next;
    };

    view.risen = toward(view.risen, arrival.current, 5);
    view.light = toward(view.light, goal.light, 3.4);
    view.side = toward(view.side, goal.side, 3);
    view.travel = toward(view.travel, leaving ? 1 : 0, leaving ? 2.6 : 9);
    view.look.x = toward(view.look.x, pointer.current.x, 2.6);
    view.look.y = toward(view.look.y, pointer.current.y, 2.6);

    view.stands.forEach((stand, i) => {
      // The nearest frames lead and the others follow.
      goal.stand(i).forEach((value, n) => { stand[n] = toward(stand[n], value, 4.6 - i * 0.26); });
      const risen = ease(THREE.MathUtils.clamp(view.risen * 1.9 - i * 0.12, 0, 1));
      const { part } = scratch;
      part.position.set(stand[0], (risen - 1) * (HEIGHT + 0.3), stand[1]);
      part.rotation.set(0, stand[2], 0);
      part.scale.setScalar(stand[3]);
      part.updateMatrix();
      bodies.current?.setMatrixAt(i, part.matrix);
    });
    if (bodies.current) bodies.current.instanceMatrix.needsUpdate = true;

    const strength = view.light * view.risen;
    if (reducedMotion) uniforms.uTint.value.set(goal.tint);
    else uniforms.uTint.value.lerp(scratch.tint.set(goal.tint), 1 - Math.exp(-3.4 * delta));
    uniforms.uLight.value = strength * (1 + view.travel * 0.5);
    uniforms.uSide.value = view.side;
    if (!reducedMotion) uniforms.uFlow.value += delta * 0.5;
    material.edge.color.copy(uniforms.uTint.value).multiplyScalar(choice < 0 ? 0.42 : 0.72);
    material.mirroredEdge.color.copy(material.edge.color).multiplyScalar(0.7);
    key.current?.position.set(view.side * 6 - 1.5, 5, 6);

    camera.position.set(view.look.x * 0.42 * (1 - view.travel), EYE + view.look.y * 0.1, DISTANCE - view.travel * 9.4);
    camera.rotation.set(0, view.look.x * 0.026 * (1 - view.travel), 0);
    if (moving) invalidate();
  });

  const stage = (mirrored: boolean) => <>
    <instancedMesh ref={mirrored ? mirroredBodies : bodies} args={[geometry.body, mirrored ? material.mirroredBody : material.body, COUNT]} frustumCulled={false} />
    <instancedMesh ref={mirrored ? mirroredEdges : edges} args={[geometry.edge, mirrored ? material.mirroredEdge : material.edge, COUNT]} frustumCulled={false} />
    <mesh position={[0, 1.45, -7.5]} material={material.light}>
      <planeGeometry args={[2.1, 2.9]} />
    </mesh>
  </>;

  return <>
    <color attach="background" args={[BACKGROUND]} />
    <directionalLight ref={key} intensity={1.6} color="#e6efff" />
    <mesh position={[0, 0, -26]} material={material.horizon}>
      <planeGeometry args={[60, 14]} />
    </mesh>
    {stage(false)}
    <group scale-y={-1}>{stage(true)}</group>
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.001, -9]} renderOrder={2} material={material.water}>
      <planeGeometry args={[60, 34]} />
    </mesh>
  </>;
}

/** Eight frames standing in black water. It draws only while something is moving. */
export default function GatewayWorld({ active, ...scene }: Props) {
  const [lowest, highest] = getAdaptiveDpr();
  const [ready, setReady] = useState(false);
  return <Canvas
    className="!absolute inset-0"
    style={{ pointerEvents: "none", opacity: ready ? 1 : 0, transition: "opacity .7s ease-out" }}
    dpr={[lowest, highest]}
    camera={{ position: [0, EYE, DISTANCE], fov: FOV, near: 0.1, far: 60 }}
    frameloop={active && ready ? "demand" : "never"}
    gl={{ alpha: false, antialias: true }}
  >
    <Frames {...scene} onReady={() => setReady(true)} />
  </Canvas>;
}
