"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { useSceneWarmup } from "../useSceneWarmup";
import { getAdaptiveDpr } from "../useSceneVisibility";
import { useStudioReflections, type StudioPanel } from "../useStudioReflections";
import Territory from "./cuibex/Territory";
import { compositions, opening, sideways } from "./compositions";
import Recognition from "./face/Recognition";
import { createKit, Opening, type Kit } from "./installations";
import { projects } from "./projectsData";
import { seeded, smooth, useBuilt } from "./shapes";
import Presence from "./visionary/Presence";
import { shots } from "./visionary/story";

const BACKGROUND = "#080B14";
const CAMERA_Z = 10;
const FOV = 35;
const STARS = 420;
const STAR_DEPTH = 26;

const STUDIO: StudioPanel[] = [
  ["#f1f5ff", 6.5, [-4, 5, 4], [5, 2.4]],
  ["#8fb4ee", 4, [6, 1, -1], [1.6, 7]],
  ["#dbe6fa", 2.2, [5, -2, 5], [1, 5]],
  ["#33507f", 1.8, [-6, -2, -3], [2, 5]],
];

type SceneProps = {
  /** Every shader is compiled: the scene can be drawn without a pause. */
  onReady: () => void;
  /** 0 is the opening; 1 to 9 are the projects. */
  position: RefObject<number>;
  /** The part of ONEXA Visionary's story on screen, 0 to 2. */
  beat: RefObject<number>;
  /** The step of CUIBEX's story, 0 to 9, and the outreach channel chosen there. */
  chapter: RefObject<number>;
  channel: RefObject<number>;
  /** The step of Face Recognition's story, 0 to 7; the chosen part of the face, the state on the recording and the frame. */
  stage: RefObject<number>;
  region: RefObject<number>;
  status: RefObject<number>;
  seen: RefObject<HTMLDivElement | null>;
  /** Where the face looks. */
  gaze: RefObject<[number, number]>;
  /** Set to true to move straight to the current position. */
  cut: RefObject<boolean>;
  reducedMotion: boolean;
};
type Props = Omit<SceneProps, "onReady"> & { active: boolean };

function Scene({ position, beat, chapter, channel, stage, region, status, seen, gaze, cut, reducedMotion, onReady }: SceneProps) {
  const { size, scene, camera, gl, invalidate } = useThree();
  const studio = useStudioReflections(STUDIO, "#0b111d");
  const kit: Kit = useBuilt(createKit);
  const stations = useRef<(THREE.Group | null)[]>([]);
  const stars = useRef<THREE.Points>(null);
  const glow = useRef<THREE.PointLight>(null);
  const eased = useRef(position.current);
  const easedBeat = useRef(beat.current);
  const easedChapter = useRef(chapter.current);
  const easedStage = useRef(stage.current);
  const look = useRef({ x: 0, y: 0 });
  const clock = useRef(0);
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  // CUIBEX is lit in white, which keeps its green, red and yellow true.
  const accents = useMemo(() => ["#1677ff", ...projects.map((project, i) => (i === 2 ? "#e9eef7" : project.accent))].map((accent) => new THREE.Color(accent)), []);
  const dust = useMemo(() => {
    const random = seeded(77);
    return new Float32Array(Array.from({ length: STARS * 3 }, (_, i) => (random() - 0.5) * [26, 15, STAR_DEPTH][i % 3]));
  }, []);

  const drifting = useMemo(() => new Float32Array(dust), [dust]);

  useEffect(() => {
    scene.environment = studio;
    invalidate();
    return () => { scene.environment = null; };
  }, [scene, studio, invalidate]);
  // The project on screen comes first. The others follow, so that none interrupts the journey when it first appears.
  useSceneWarmup("work", studio !== null, onReady, () => stations.current.filter((_, i) => i !== Math.round(position.current)));

  useEffect(() => {
    if (reducedMotion) {
      // Still scenes are only drawn when the page moves.
      const redraw = () => invalidate();
      window.addEventListener("scroll", redraw, { passive: true });
      return () => window.removeEventListener("scroll", redraw);
    }
    if (!window.matchMedia("(hover: hover)").matches) return;
    const move = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [invalidate, reducedMotion]);

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05);
    if (reducedMotion) {
      eased.current = Math.round(position.current);
      easedBeat.current = Math.round(beat.current);
      easedChapter.current = Math.round(chapter.current);
      easedStage.current = Math.round(stage.current);
    } else if (cut.current) {
      eased.current = position.current;
      easedBeat.current = beat.current;
      easedChapter.current = chapter.current;
      easedStage.current = stage.current;
    } else {
      eased.current = THREE.MathUtils.damp(eased.current, position.current, 7, step);
      easedBeat.current = THREE.MathUtils.damp(easedBeat.current, beat.current, 5, step);
      easedChapter.current = THREE.MathUtils.damp(easedChapter.current, chapter.current, 6, step);
      easedStage.current = THREE.MathUtils.damp(easedStage.current, stage.current, 6, step);
    }
    cut.current = false;
    if (!reducedMotion) clock.current += step;

    const aim = pointer.current;
    aim.sx = THREE.MathUtils.damp(aim.sx, aim.x, 3, step);
    aim.sy = THREE.MathUtils.damp(aim.sy, aim.y, 3, step);

    const viewHeight = 2 * CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const viewWidth = (viewHeight * size.width) / size.height;
    const wide = size.width >= 1024;
    const low = !wide && size.height < 520 && size.width > size.height;
    const journey = eased.current;

    stations.current.forEach((station, i) => {
      if (!station) return;
      const offset = journey - i;
      station.visible = Math.abs(offset) < 0.97;
      // CUIBEX and Face Recognition frame themselves, in cuibex/Territory.tsx and face/Recognition.tsx.
      if (!station.visible || i === 3 || i === 4 || i === 5 || i === 6 || i === 7 || i === 8) return;
      const composition = i === 0 ? opening : compositions[i - 1];
      if (i === 1) {
        const [first, second, third] = shots[wide ? "desktop" : low ? "sideways" : "stacked"];
        const [from, to, t] = easedBeat.current < 1 ? [first, second, easedBeat.current] : [second, third, easedBeat.current - 1];
        const mix = (a: number, b: number) => a + (b - a) * t;
        const away = smooth(Math.abs(offset));
        const path = offset < 0 ? composition.from : composition.to;
        // In the command centre the face turns to the chosen panel.
        const attention = wide ? smooth(easedBeat.current - 1) : 0;
        const ease = reducedMotion ? 1 : 1 - Math.exp(-3.2 * step);
        look.current.x += (gaze.current[0] * attention - look.current.x) * ease;
        look.current.y += (gaze.current[1] * attention - look.current.y) * ease;
        station.position.set((mix(from.at[0], to.at[0]) * viewWidth) / 2 + path[0] * away, (mix(from.at[1], to.at[1]) * viewHeight) / 2 + path[1] * away, path[2] * away);
        station.rotation.set(aim.sy * 0.05 - look.current.y, aim.sx * 0.12 + mix(from.turn, to.turn) + look.current.x + Math.sin(clock.current * 0.4) * 0.035, 0);
        station.scale.setScalar(mix(from.scale, to.scale) * (wide ? Math.min(1, viewWidth / 9.6) : Math.min(1, viewWidth / 3.3)));
        return;
      }
      const { at, scale } = wide ? composition.desktop : low && i > 0 ? sideways : composition.stacked;
      const away = smooth(Math.abs(offset));
      const path = offset < 0 ? composition.from : composition.to;
      station.position.set((at[0] * viewWidth) / 2 + path[0] * away, (at[1] * viewHeight) / 2 + path[1] * away, path[2] * away);
      station.rotation.set(aim.sy * 0.06, aim.sx * 0.1 + offset * 0.5, 0);
      // Sized to the view's height, and to its width where that is the tighter of the two.
      station.scale.setScalar(scale * (wide ? Math.min(1, viewWidth / 9.6) : Math.min(1, viewWidth / 3.3)));
    });

    const near = THREE.MathUtils.clamp(Math.round(journey), 0, projects.length);
    if (glow.current) glow.current.color.lerp(accents[near], reducedMotion ? 1 : 1 - Math.exp(-4 * step));
    if (stars.current) {
      // Nothing drifts over CUIBEX's city or in front of a face.
      (stars.current.material as THREE.PointsMaterial).opacity = 0.6 * smooth((Math.abs(journey - 3.5) - 1.05) / 0.35);
      stars.current.position.set(-aim.sx * 0.25, aim.sy * 0.18, 0);
      const attribute = stars.current.geometry.getAttribute("position") as THREE.BufferAttribute;
      const travel = journey * 5 + clock.current * 0.05;
      for (let i = 0; i < STARS; i++) attribute.setZ(i, ((((dust[i * 3 + 2] + travel) % STAR_DEPTH) + STAR_DEPTH) % STAR_DEPTH) - STAR_DEPTH + 7);
      attribute.needsUpdate = true;
    }
    // Before the objects inside, which read the places eased here. Still scenes draw only one frame.
  }, -1);

  return <>
    <color attach="background" args={[BACKGROUND]} />
    <fog attach="fog" args={[BACKGROUND, 10.5, 25]} />
    <directionalLight position={[-4, 6, 6]} intensity={1.5} color="#e6eefc" />
    <pointLight ref={glow} position={[3, 1.5, 4]} intensity={20} distance={16} decay={1.9} color="#1677ff" />
    <group ref={(node) => { stations.current[0] = node; }}><Opening kit={kit} accent="#1677ff" clock={clock} /></group>
    <group ref={(node) => { stations.current[1] = node; }}><Presence journey={eased} beat={easedBeat} clock={clock} reducedMotion={reducedMotion} /></group>
    <group ref={(node) => { stations.current[3] = node; }}><Territory journey={eased} step={easedChapter} channel={channel} clock={clock} sway={pointer} /></group>
    <group ref={(node) => { stations.current[4] = node; }}><Recognition journey={eased} step={easedStage} region={region} status={status} frame={seen} clock={clock} sway={pointer} reducedMotion={reducedMotion} /></group>
    <points ref={stars} frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[drifting, 3]} /></bufferGeometry>
      <pointsMaterial color="#a9bddc" size={0.028} transparent opacity={0.6} sizeAttenuation depthWrite={false} />
    </points>
  </>;
}

/** The space the projects float in. Only the object on screen, and its neighbour while moving, are drawn. */
export default function ProjectWorld({ active, ...scene }: Props) {
  const [lowest, highest] = getAdaptiveDpr();
  const [smoothEnough, setSmoothEnough] = useState(true);
  const [ready, setReady] = useState(false);
  return <Canvas
    className="!absolute inset-0"
    style={{ pointerEvents: "none", opacity: ready ? 1 : 0, transition: "opacity .7s ease-out" }}
    dpr={smoothEnough ? [lowest, highest] : lowest}
    camera={{ position: [0, 0, CAMERA_Z], fov: FOV, near: 0.3, far: 40 }}
    frameloop={!active || !ready ? "never" : scene.reducedMotion ? "demand" : "always"}
    gl={{ alpha: false, antialias: true, powerPreference: "high-performance" }}
  >
    {/* Draw at a lower resolution on devices that cannot keep up. */}
    <PerformanceMonitor onDecline={() => setSmoothEnough(false)} />
    <Scene {...scene} onReady={() => setReady(true)} />
  </Canvas>;
}
