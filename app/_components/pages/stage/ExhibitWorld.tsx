"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { createJourneyMaterials, DesignInstallation, DevelopInstallation, DiscoverInstallation, EvolveInstallation, StrategyInstallation } from "../../JourneyInstallations";
import SceneCanvas from "../../SceneCanvas";
import { createSculptureKit } from "../../serviceMaterials";
import { AutomationSculpture, ExperienceSculpture, LeadSculpture, SoftwareSculpture, SystemsSculpture } from "../../ServiceSculptures";
import { getAdaptiveDpr } from "../../useSceneVisibility";
import { useSceneWarmup } from "../../useSceneWarmup";
import { useStudioReflections, type StudioPanel } from "../../useStudioReflections";
import { accents, type ExhibitName, type Stop } from "./exhibits";
import Monogram from "./Monogram";

type Props = {
  active: boolean;
  still: boolean;
  /** The object on show. */
  shown: ExhibitName;
  /** Those before and after it, made ready while it is being looked at. */
  near: ExhibitName[];
  /** Where it should be right now. Written while the page scrolls, read when a frame is drawn. */
  pose: RefObject<Required<Omit<Stop, "exhibit">>>;
};

const BACKGROUND = "#080B14";
const FOV = 32;
const CAMERA_Z = 9;
const HALF = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAMERA_Z;

/** Dark room, hard-edged softboxes, one blue edge and one warm accent. */
const STUDIO: StudioPanel[] = [
  ["#f4f7ff", 8, [-5, 4, 3], [2.2, 6]],
  ["#ffffff", 6, [1, 7, 1], [6, 1.6]],
  ["#1677ff", 8, [6, 0.5, -1], [1.6, 8]],
  ["#00a8ff", 4, [3, -5, 3], [5, 1.2]],
  ["#ffd9b0", 3.4, [5, 3.5, 4], [0.7, 3]],
  ["#33507f", 0.9, [0, 0, 8], [9, 5]],
];

const SCULPTURES = { automation: AutomationSculpture, software: SoftwareSculpture, experience: ExperienceSculpture, systems: SystemsSculpture, leads: LeadSculpture };
const INSTALLATIONS = { discover: DiscoverInstallation, strategy: StrategyInstallation, design: DesignInstallation, develop: DevelopInstallation, evolve: EvolveInstallation };
const isInstallation = (name: ExhibitName): name is keyof typeof INSTALLATIONS => name in INSTALLATIONS;

const backdropFragment = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 uBase, uAccent;
  uniform vec2 uCentre;
  uniform float uAspect;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 p = (vUv - uCentre) * vec2(uAspect, 1.0);
    float glow = 0.055 * exp(-dot(p, p) * 7.0);
    vec2 edge = smoothstep(vec2(0.0), vec2(0.22), vUv) * smoothstep(vec2(1.0), vec2(0.78), vUv);
    vec3 color = uBase + mix(uAccent, vec3(0.08, 0.3, 1.0), 0.6) * glow * edge.x * edge.y;
    gl_FragColor = vec4(color + (hash(gl_FragCoord.xy) - 0.5) / 400.0, 1.0);
    #include <colorspace_fragment>
  }`;

type ExhibitProps = { name: ExhibitName; chosen: boolean; still: boolean; rich: boolean; compact: boolean; studio: THREE.Texture | null };

/** One object with its own materials. It gathers itself when chosen, and draws nothing once it has gone. */
function Exhibit({ name, chosen, still, rich, compact, studio }: ExhibitProps) {
  const { gl, camera, scene } = useThree();
  const root = useRef<THREE.Group>(null);
  const presence = useRef([0]);
  const prepared = useRef(false);
  const kit = useMemo(() => isInstallation(name) ? null : createSculptureKit(accents[name], rich), [name, rich]);
  const material = useMemo(() => isInstallation(name) ? createJourneyMaterials(rich) : null, [name, rich]);

  useEffect(() => () => { kit?.dispose(); material?.dispose(); }, [kit, material]);
  useEffect(() => {
    if (!studio || !root.current) return;
    kit?.setEnvironment(studio);
    material?.setEnvironment(studio);
    // Shaders are compiled in the background, so that changing objects never holds up the page.
    let left = false;
    gl.compileAsync(root.current, camera, scene).then(() => { if (!left) prepared.current = true; }, () => { if (!left) prepared.current = true; });
    return () => { left = true; };
  }, [studio, kit, material, gl, camera, scene]);

  useFrame((_, delta) => {
    const group = root.current;
    if (!group) return;
    const goal = chosen && prepared.current ? 1 : 0;
    const now = still ? goal : THREE.MathUtils.damp(presence.current[0], goal, goal ? 2.6 : 7, Math.min(delta, 0.05));
    presence.current[0] = goal && now > 0.995 ? 1 : now;
    group.visible = now > 0.01;
    kit?.setBrightness(now);
    group.scale.setScalar((isInstallation(name) ? 0.5 : 1) * (0.72 + 0.28 * now));
    group.rotation.y = (1 - now) * (goal ? -1.1 : 0.9);
    group.position.z = (now - 1) * (goal ? 1.6 : 3.2);
  });

  const Installation = isInstallation(name) ? INSTALLATIONS[name] : null;
  const Sculpture = name in SCULPTURES ? SCULPTURES[name as keyof typeof SCULPTURES] : null;
  return <group ref={root} visible={false}>
    {Installation && material && <Installation material={material} presence={presence} index={0} compact={compact} still={still} />}
    {Sculpture && kit && <Sculpture kit={kit} compact={compact} still={still} />}
    {name === "monogram" && kit && <Monogram kit={kit} />}
  </group>;
}

function Room({ still, shown, near, pose, onReady }: Omit<Props, "active"> & { onReady: () => void }) {
  const { size, gl } = useThree();
  const compact = size.width < 768;
  // Refraction draws the scene twice, so small and weak devices get the simpler glass.
  const rich = !compact && getAdaptiveDpr()[0] === 1;
  const studio = useStudioReflections(STUDIO, "#0a101c");
  /** The one that is leaving stays until the next change, so that it can be seen to go. */
  const [turn, setTurn] = useState({ shown, before: shown });
  if (turn.shown !== shown) setTurn({ shown, before: turn.shown });
  const [settled, setSettled] = useState(false);
  // Neighbours wait until the first object stands.
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), 1200);
    return () => clearTimeout(timer);
  }, []);
  const kept = [...new Set([shown, turn.before, ...(settled ? near : [])])];

  const carrier = useRef<THREE.Group>(null);
  const lean = useRef<THREE.Group>(null);
  const pointer = useRef([0, 0]);
  const eased = useRef<{ x: number; y: number; scale: number; turn: number } | null>(null);
  const uniforms = useMemo(() => ({ uBase: { value: new THREE.Color(BACKGROUND) }, uAccent: { value: new THREE.Color("#1677ff") }, uCentre: { value: new THREE.Vector2(0.5, 0.5) }, uAspect: { value: 1 } }), []);
  const backdrop = useRef<THREE.ShaderMaterial>(null);
  const accent = useMemo(() => new THREE.Color(accents[shown]), [shown]);

  useEffect(() => { gl.transmissionResolutionScale = 0.45; }, [gl]);
  // The words lie above the stage, so the pointer is followed on the page itself.
  useEffect(() => {
    if (still) return;
    const follow = (event: PointerEvent) => { if (event.pointerType === "mouse") pointer.current = [(event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2]; };
    window.addEventListener("pointermove", follow, { passive: true });
    return () => window.removeEventListener("pointermove", follow);
  }, [still]);
  useSceneWarmup("page", studio !== null, onReady);

  const aspect = size.width / size.height;
  useFrame((state, rawDelta) => {
    if (!carrier.current || !lean.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const { at, size: share, turn } = pose.current;
    // Beside words the object has half the width. On phones it has all of it.
    const goal = { x: at[0] * HALF * aspect, y: at[1] * HALF, scale: share * HALF * Math.min(1, compact ? aspect : aspect / 1.5), turn };
    const view = (eased.current ??= { ...goal });
    const ease = (from: number, to: number, rate: number) => still ? to : THREE.MathUtils.damp(from, to, rate, delta);
    view.x = ease(view.x, goal.x, 7);
    view.y = ease(view.y, goal.y, 7);
    view.scale = ease(view.scale, goal.scale, 7);
    view.turn = ease(view.turn, goal.turn, 7);
    const time = still ? 0 : state.clock.elapsedTime;
    carrier.current.position.set(view.x, view.y + Math.sin(time * 0.5) * 0.035 * view.scale, 0);
    carrier.current.scale.setScalar(view.scale);
    carrier.current.rotation.y = view.turn + Math.sin(time * 0.17) * 0.16;
    lean.current.rotation.x = ease(lean.current.rotation.x, -pointer.current[1] * 0.1, 3);
    lean.current.rotation.y = ease(lean.current.rotation.y, pointer.current[0] * 0.2, 3);
    if (backdrop.current) {
      backdrop.current.uniforms.uCentre.value.set(0.5 + view.x / (2 * HALF * aspect), 0.5 + view.y / (2 * HALF));
      backdrop.current.uniforms.uAspect.value = aspect;
      backdrop.current.uniforms.uAccent.value.lerp(accent, still ? 1 : 0.05);
    }
  });

  return <>
    <color attach="background" args={[BACKGROUND]} />
    <directionalLight position={[-4, 5, 6]} color="#eef4ff" intensity={1.6} />
    <directionalLight position={[5, -1, 3]} color="#1677FF" intensity={1.2} />
    <mesh position={[0, 0, -9]} scale={[HALF * aspect * 4, HALF * 4, 1]} renderOrder={-1}>
      <planeGeometry />
      <shaderMaterial ref={backdrop} uniforms={uniforms} fragmentShader={backdropFragment} depthWrite={false}
        vertexShader="varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }" />
    </mesh>
    <group ref={carrier}><group ref={lean}>
      {kept.map((name) => <Exhibit key={name} name={name} chosen={name === shown} still={still} rich={rich} compact={compact} studio={studio} />)}
    </group></group>
  </>;
}

export default function ExhibitWorld({ active, still, ...room }: Props) {
  return <SceneCanvas active={active} still={still} sharpest={1.2} camera={{ position: [0, 0, CAMERA_Z], fov: FOV, near: 0.5, far: 40 }} style={{ pointerEvents: "none" }}>
    {(onReady) => <Room {...room} still={still} onReady={onReady} />}
  </SceneCanvas>;
}
