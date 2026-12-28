"use client";

import { Canvas, useThree, type CanvasProps } from "@react-three/fiber";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { onActivity, quietFor, REST } from "./activity";
import { getAdaptiveDpr } from "./useSceneVisibility";

/** How far resolution has been lowered on a device that cannot keep up: 0, 1 or 2. It never goes back up, so it cannot flicker. */
let strain = 0;
const watchers = new Set<() => void>();
const watch = (changed: () => void) => { watchers.add(changed); return () => { watchers.delete(changed); }; };

/** Smallest gap between two drawings, in milliseconds. In use: every frame, or every second one on 120 Hz screens and faster. */
const IN_USE = 10.5;
/** Left alone, scenes only drift slowly, and 30 frames a second look the same. */
const AT_EASE = 30;
/** Time after the last scroll, movement or key that still counts as use. Scenes finish easing into place within it. */
const SETTLED = 1500;
/** Average gap over a whole sample that counts as struggling: below 27 frames a second. Browsers saving battery hold a page at a steady 30, which is not struggling. */
const STRUGGLING = 37;
const SAMPLE = 90;

/** Draws the scene only as often as it needs, and not at all once nobody is there. */
function Pacer({ still }: { still: boolean }) {
  const advance = useThree((state) => state.advance);
  const clock = useThree((state) => state.clock);
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);
  const wake = useRef<(() => void) | null>(null);

  useEffect(() => {
    let frame = 0;
    let previous = 0;
    let started = performance.now();
    let time = clock.elapsedTime;
    let speed = 1;
    // Left running, three's clock would add its own time to the time given here.
    clock.stop();
    clock.elapsedTime = time;
    let gaps = 0;
    let total = 0;
    const patience = still ? SETTLED : REST;

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const quiet = quietFor(now);
      const inUse = quiet < SETTLED;
      const gap = now - previous;
      if (gap < (inUse ? IN_USE : AT_EASE)) return;
      previous = now;

      if (inUse && now - started > 2000 && gap < 250 && strain < 2) {
        total += gap;
        if (++gaps === SAMPLE) {
          if (total / SAMPLE > STRUGGLING) { strain++; started = now; watchers.forEach((changed) => changed()); }
          gaps = total = 0;
        }
      }

      // Movement slows to a stop instead of freezing, and picks up quickly.
      const resting = quiet > patience && now - started > 2000;
      if (!still) speed += ((resting ? 0 : 1) - speed) * (1 - Math.exp(-Math.min(gap, 100) / (resting ? 700 : 120)));
      time += (Math.min(gap, 100) / 1000) * speed;
      advance(time);
      if (resting && (still || speed < 0.02)) { cancelAnimationFrame(frame); frame = 0; }
    };
    const start = () => {
      if (frame) return;
      previous = performance.now() - 16;
      frame = requestAnimationFrame(draw);
    };
    wake.current = () => { started = Math.max(started, performance.now() - 1000); start(); };
    const release = onActivity(start);
    start();
    return () => { release(); wake.current = null; cancelAnimationFrame(frame); };
  }, [advance, clock, still]);

  // A resized canvas is empty until it is drawn again.
  useEffect(() => { wake.current?.(); }, [size, dpr]);
  return null;
}

type Props = {
  /** On screen now. */
  active: boolean;
  still: boolean;
  /** For a scene that asks for each still frame itself. */
  onDemand?: boolean;
  /** The sharpest this scene is drawn, in canvas pixels per screen pixel. */
  sharpest?: number;
  camera: CanvasProps["camera"];
  /** Resolution of the picture seen through glass. */
  refraction?: number;
  style?: CSSProperties;
  children: (onReady: () => void) => ReactNode;
};

/** The canvas every section's 3D scene is drawn in. It fades in once the scene is prepared. */
export default function SceneCanvas({ active, still, onDemand = false, sharpest = 1.35, camera, refraction, style, children }: Props) {
  const [ready, setReady] = useState(false);
  const [lowest, highest] = getAdaptiveDpr();
  const lowered = useSyncExternalStore(watch, () => strain, () => 0);
  const drawing = active && ready;
  const asked = still && onDemand;
  return <Canvas
    className="!absolute inset-0"
    style={{ ...style, opacity: ready ? 1 : 0, transition: "opacity .7s ease-out" }}
    dpr={lowered === 0 ? [lowest, Math.min(highest, sharpest)] : lowered === 1 ? lowest : lowest * 0.75}
    camera={camera}
    frameloop={drawing && asked ? "demand" : "never"}
    gl={{ alpha: false, antialias: true, powerPreference: "high-performance" }}
    onCreated={({ gl }) => { if (refraction) gl.transmissionResolutionScale = refraction; }}
  >
    {drawing && !asked && <Pacer still={still} />}
    {children(() => setReady(true))}
  </Canvas>;
}
