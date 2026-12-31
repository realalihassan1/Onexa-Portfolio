"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { useSceneVisibility } from "../../useSceneVisibility";
import { useStillness } from "../../useStillness";
import { SceneGuard } from "../../webgl";
import type { Stop } from "./exhibits";
import { useSettled } from "./useSettled";

const ExhibitWorld = dynamic(() => import("./ExhibitWorld"), { ssr: false });

type Placement = Omit<Stop, "exhibit">;
type Pose = Required<Placement>;
const poseOf = ({ at = [0, 0], size = 0.7, turn = 0 }: Placement): Pose => ({ at, size, turn });
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const PHONE = "(max-width: 767px)";

/** What a page needs to know to draw a scene of its own. `position` is the stop being read, and how far on the way to the next. */
export type StageState = { active: boolean; still: boolean; position: RefObject<number> };

type Props = {
  /** On phones: stay above the words while they are read, or only open the page. */
  phone: "pinned" | "opening";
  /** Shown where there can be no 3D: one drawing, or one for every stop. */
  fallback: ReactNode | ReactNode[];
  className?: string;
  children: ReactNode;
} & (
  /** One stop for every element inside marked `data-stop`, in the same order: with an object each, or for the page's own scene. */
  | { stops: Stop[]; world?: undefined }
  | { stops: Placement[]; world: (state: StageState) => ReactNode }
);

/**
 * A 3D object that stays in view while the words pass, and changes with them. The words are ordinary page
 * content from the server; this only adds the picture. It loads after the page, and draws only in view.
 */
export default function ScrollStage(props: Props) {
  const { stops, phone, fallback, className = "", children } = props;
  const root = useRef<HTMLDivElement>(null);
  const still = useStillness();
  const settled = useSettled();
  const scene = useSceneVisibility<HTMLDivElement>("page");
  const [current, setCurrent] = useState(0);
  const pose = useRef<Pose>(poseOf(stops[0]));
  const position = useRef(0);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const marks = [...element.querySelectorAll<HTMLElement>("[data-stop]")];
    const narrow = window.matchMedia(PHONE);
    const update = () => {
      const line = window.innerHeight * (narrow.matches ? 0.66 : 0.5);
      const middles = marks.map((mark) => { const box = mark.getBoundingClientRect(); return box.top + box.height / 2; });
      let place = 0;
      while (place < middles.length - 1 && middles[place + 1] <= line) place++;
      const next = Math.min(place + 1, stops.length - 1);
      const raw = next > place ? Math.min(1, Math.max(0, (line - middles[place]) / (middles[next] - middles[place]))) : 0;
      // It rests while a part is being read, and moves on between two.
      const t = Math.min(1, Math.max(0, (raw - 0.28) / 0.44)), eased = t * t * (3 - 2 * t);
      const [from, to] = [poseOf(stops[place]), poseOf(stops[next])];
      position.current = place + (next > place ? eased : 0);
      const nearest = eased > 0.5 ? next : place;
      if (narrow.matches) pose.current = { at: [0, phone === "pinned" ? -0.1 : 0], size: phone === "pinned" ? 0.74 : 0.92, turn: mix(from.turn, to.turn, eased) };
      else pose.current = { at: [mix(from.at[0], to.at[0], eased), mix(from.at[1], to.at[1], eased)], size: mix(from.size, to.size, eased), turn: mix(from.turn, to.turn, eased) };
      marks.forEach((mark, i) => mark.toggleAttribute("data-current", i === nearest));
      setCurrent(nearest);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [stops, phone]);

  const drawing = (
    <div className="absolute inset-0 transition-transform duration-700 md:translate-x-[var(--side)] motion-reduce:transition-none" style={{ "--side": `${(stops[current].at?.[0] ?? 0) * 50}%` } as CSSProperties}>
      {Array.isArray(fallback) ? fallback[current] : fallback}
    </div>
  );

  return (
    <div ref={root} className={`relative md:grid md:grid-cols-1 ${className}`}>
      <div ref={scene.ref} aria-hidden="true" className={`pointer-events-none overflow-x-clip md:sticky md:top-0 md:z-0 md:col-start-1 md:row-start-1 md:h-[100svh] md:self-start ${phone === "pinned" ? "sticky top-0 z-10 h-[43svh] bg-[var(--midnight-black)]" : "relative h-[54svh]"}`}>
        {settled === false && drawing}
        {settled && scene.shouldRender && <SceneGuard fallback={drawing}>
          {props.world
            ? props.world({ active: scene.visible, still, position })
            : <ExhibitWorld active={scene.visible} still={still} shown={props.stops[current].exhibit} near={props.stops.slice(Math.max(0, current - 1), current + 2).map(({ exhibit }) => exhibit)} pose={pose} />}
        </SceneGuard>}
        {phone === "pinned" && <span className="absolute inset-x-0 top-full h-10 bg-gradient-to-b from-[var(--midnight-black)] to-transparent md:hidden" />}
      </div>
      <div className="relative z-[1] min-w-0 md:col-start-1 md:row-start-1">{children}</div>
    </div>
  );
}
