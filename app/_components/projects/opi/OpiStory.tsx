"use client";

import { Archivo } from "next/font/google";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type PointerEvent, type Ref } from "react";
import MediaSlot from "../MediaSlot";
import { projectMedia } from "../projectMedia";
import type { Project } from "../projectsData";
import { clamp, smooth } from "../shapes";
import { createLines, type Areas } from "./lines";
import { LAST, phases, words } from "./story";

/** Drawn wide, like lettering on a plan. */
const plan = Archivo({ subsets: ["latin"], axes: ["wdth"], display: "swap", preload: false });

export type OpiHandle = {
  /** `offset` runs from -1, not yet arrived, to 0, here. This is the last project. */
  move: (offset: number, step: number, width: number, height: number) => void;
};
type Props = {
  ref: Ref<OpiHandle>;
  project: Project;
  index: number;
  /** False while nothing here should move by itself. */
  playing: boolean;
  reducedMotion: boolean;
  onStep: (step: number) => void;
  onExplore: () => void;
};

// Written out in full, because Tailwind only finds complete class names.
const block = "absolute inset-x-5 bottom-[118px] sm:inset-x-8 lg:left-[5vw] lg:right-auto lg:bottom-[116px] [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[62px]";
const wide = `${plan.className} [font-stretch:118%]`;
const button = "pointer-events-auto group inline-flex min-h-12 items-center gap-5 px-6 text-[13px] font-semibold transition-colors duration-300";

/** OPI: hundreds of lines leave their separate documents, become one layer that can answer, and in the end write its name. */
export default function OpiStory({ ref, project, index, playing, reducedMotion, onStep, onExplore }: Props) {
  const root = useRef<HTMLElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const blocks = useRef<(HTMLDivElement | null)[]>([]);
  const drawing = useRef<ReturnType<typeof createLines> | null>(null);
  const last = useRef<[number, number, number, number] | null>(null);
  const fitted = useRef("");
  const reached = useRef(0);
  const clock = useRef(0);
  const lean = useRef([0, 0, 0, 0]);
  const touched = useRef(false);
  const [current, setCurrent] = useState(-1);
  const [phase, setPhase] = useState(0);
  /** The real application. Until its files are listed in projectMedia.ts, nothing stands in for it. */
  const screen = Boolean(projectMedia[project.media.main]);

  const draw = useCallback(() => {
    if (!last.current || !root.current || !room.current || !canvas.current) return;
    const [offset, step, W, H] = last.current, shown = offset > -0.88;
    room.current.style.visibility = shown ? "visible" : "hidden";
    setCurrent(shown ? Math.round(step) : -1);
    if (!shown) return;
    drawing.current ??= createLines(canvas.current);
    if (fitted.current !== `${W}/${H}`) {
      fitted.current = `${W}/${H}`;
      const desktop = W >= 1024, flat = !desktop && H < 520 && W > H, margin = desktop ? W * 0.05 : W >= 640 ? 32 : 20, top = desktop ? 104 : 90;
      const over = (i: number) => (blocks.current[i]?.offsetTop ?? H * 0.6) - 18;
      const right = (from: number, foot: number) => ({ x: W * from, y: top, w: W * (1 - from) - margin, h: H - foot - top });
      const areas: Areas = desktop
        ? { scattered: { x: W * 0.43, y: 88, w: W * 0.55, h: H - 178 }, layer: right(0.44, 116), letters: { x: margin, y: top + 4, w: screen ? W * 0.46 : W * 0.9, h: over(2) - top - 20 } }
        : flat
          ? { scattered: { ...right(0.5, 60), w: W * 0.48 }, layer: right(0.5, 66), letters: { ...right(0.54, 80) } }
          : { scattered: { x: 0, y: 84, w: W, h: over(0) - 84 }, layer: { x: margin, y: top, w: W - margin * 2, h: over(1) - top }, letters: { x: margin, y: top + 8, w: W - margin * 2, h: over(2) - top - 12 } };
      drawing.current.fit(W, H, areas, getComputedStyle(root.current).fontFamily);
      (["x", "y", "w", "h"] as const).forEach((side) => root.current!.style.setProperty(`--layer-${side}`, `${areas.layer[side]}px`));
    }
    drawing.current.paint({ step, phase: reached.current, arrived: clamp((offset + 0.8) / 0.74), time: clock.current, lean: lean.current });

    root.current.querySelectorAll<HTMLElement>("[data-step]").forEach((element) => {
      const at = Number(element.dataset.step), away = step - at, visible = Math.abs(away) < 0.5;
      element.style.visibility = visible ? "inherit" : "hidden";
      if (!visible) return;
      const here = at ? 1 : smooth((offset + 0.34) / 0.26);
      element.querySelectorAll<HTMLElement>("[data-line]").forEach((line, n) => {
        const hidden = smooth((Math.abs(away) - 0.02 - (away < 0 ? (5 - Math.min(n, 5)) * 0.022 : 0)) / 0.2);
        line.style.opacity = String((1 - hidden) * here);
      });
    });
  }, [screen]);

  useImperativeHandle(ref, () => ({ move(...place) { last.current = place; draw(); } }), [draw]);

  // The lettering arrives a moment after the page, and changes how much room the words need.
  useEffect(() => {
    let alive = true;
    document.fonts.load(`600 60px ${plan.style.fontFamily}`, "OPI").then(() => { if (alive) { fitted.current = ""; draw(); } }).catch(() => undefined);
    return () => { alive = false; };
  }, [draw]);

  // The sheets drift, and a light travels along the lines.
  useEffect(() => {
    if (!playing || reducedMotion || current < 0) return;
    let frame = 0, before = performance.now();
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      if (time - before < 30) return;
      clock.current += Math.min(time - before, 60) / 1000;
      before = time;
      const l = lean.current;
      l[0] += (l[2] - l[0]) * 0.07;
      l[1] += (l[3] - l[1]) * 0.07;
      draw();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [current, playing, reducedMotion, draw]);

  // The question finds its answer once, until the visitor takes over.
  useEffect(() => {
    if (current !== 1 || !playing || reducedMotion || touched.current || phase >= phases.length - 1) return;
    const timer = window.setTimeout(() => { if (!touched.current) setPhase((now) => Math.min(now + 1, phases.length - 1)); }, 3000);
    return () => window.clearTimeout(timer);
  }, [current, phase, playing, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) { reached.current = phase; draw(); return; }
    const from = reached.current, begun = performance.now(), span = 900 + Math.abs(phase - from) * 200;
    if (from === phase) return;
    let frame = 0;
    const tick = (time: number) => {
      const t = clamp((time - begun) / span);
      reached.current = from + (phase - from) * t;
      draw();
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, reducedMotion, draw]);

  const point = (event: PointerEvent) => {
    if (reducedMotion || event.pointerType !== "mouse") return;
    lean.current[2] = (event.clientX / window.innerWidth) * 2 - 1;
    lean.current[3] = (event.clientY / window.innerHeight) * 2 - 1;
  };
  const answered = phase === phases.length - 1;

  return (
    <article ref={root} aria-labelledby={`project-${project.id}-name`} className="pointer-events-none absolute inset-0 z-[12] overflow-hidden">
      <div ref={room} onPointerMove={point} style={{ visibility: "hidden" }} className="absolute inset-0 overflow-hidden">
        <canvas ref={canvas} aria-hidden="true" className="pointer-events-auto absolute inset-0 h-full w-full bg-[#d3d6d3]" />

        {/* 0. Fragmented knowledge */}
        <div data-step="0" className="absolute inset-0 text-[#14171c]">
          <div ref={(node) => { blocks.current[0] = node; }} className={`${block} lg:w-[36vw] [@media(max-height:519px)_and_(orientation:landscape)]:!right-[50%]`}>
            <p data-line className="flex items-center gap-3 text-xs"><span className="font-mono text-[#1a4fae]">{project.number}</span><span aria-hidden="true" className="h-px w-6 bg-current" /><span>{project.classification}</span></p>
            <h3 id={`project-${project.id}-name`} data-line className={`${wide} mt-2 text-[clamp(4.2rem,25vw,8rem)] font-semibold leading-[.86] tracking-[-.045em] max-lg:[@media(max-height:700px)]:text-[4rem] lg:mt-6 lg:text-[clamp(7rem,min(13.5vw,27svh),17rem)]`}>{project.name}</h3>
            <p data-line className="mt-3 text-[15px] font-medium lg:mt-7 lg:text-[clamp(1.1rem,1.5vw,1.6rem)]">{words.full}</p>
            <p data-line className="mt-1.5 max-w-[34ch] text-[13px] leading-5 text-[#3a414a] lg:mt-3 lg:text-[clamp(1rem,1.15vw,1.2rem)] lg:leading-[1.6]">{words.opening}</p>
            <div data-line className="mt-4 lg:mt-8"><button type="button" onClick={() => onStep(1)} className={`${button} bg-[#14171c] text-[#eceeec] hover:bg-[#1a4fae]`}>Bring it together<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-y-0.5">↓</span></button></div>
          </div>
        </div>

        {/* 1. One centralized intelligence */}
        <div data-step="1" className="absolute inset-0 text-[#e6e8ec]">
          <div ref={(node) => { blocks.current[1] = node; }} className={`${block} lg:top-[104px] lg:flex lg:w-[34vw] lg:flex-col lg:justify-between [@media(max-height:519px)_and_(orientation:landscape)]:!right-[52%]`}>
            <h4 data-line className={`${wide} mb-4 text-[17px] font-medium leading-[1.25] tracking-[-.02em] max-lg:[@media(max-height:700px)]:hidden lg:mb-6 lg:text-[clamp(1.5rem,min(2.35vw,4.5svh),2.9rem)] lg:leading-[1.16]`}>{words.contrast.map((line, i) => <span key={line} className={`block ${i ? "" : "text-[#8b95a5]"}`}>{line} </span>)}</h4>
            <ol data-line aria-label="From knowledge to answer">
              {phases.map((item, i) => (
                <li key={item.name} className="border-t border-white/[.14]">
                  <button type="button" aria-expanded={phase === i} onClick={() => { touched.current = true; setPhase(i); }} className={`pointer-events-auto flex min-h-[34px] w-full items-center gap-4 text-left text-[13px] font-medium transition-colors duration-300 lg:min-h-[clamp(40px,6.2svh,58px)] lg:text-[clamp(1rem,1.25vw,1.35rem)] [@media(max-height:519px)_and_(orientation:landscape)]:min-h-[28px] ${phase === i ? "text-white" : "text-[#8b95a5] hover:text-white"}`}>
                    <span aria-hidden="true" className={`h-[3px] shrink-0 transition-all duration-500 ${phase === i ? "w-7 bg-[#6aa5ff]" : "w-3 bg-white/25"}`} />{item.name}
                  </button>
                  {phase === i && <p className="h-[52px] text-[13px] leading-[17px] text-[#b4bcc8] transition-opacity duration-700 starting:opacity-0 motion-reduce:transition-none lg:h-[clamp(64px,10.5svh,96px)] lg:pl-11 lg:text-[clamp(.92rem,1.02vw,1.1rem)] lg:leading-[1.55]">{item.text}</p>}
                </li>
              ))}
            </ol>
          </div>
          {!(screen && answered) && <p data-line className="absolute text-[12px] leading-4 text-[#8b95a5] max-lg:hidden" style={{ left: "var(--layer-x)", top: "calc(var(--layer-y) + var(--layer-h) + 20px)" }}>{words.caption}</p>}
          {screen && <div data-line className="absolute flex items-start" style={{ left: "var(--layer-x)", top: "var(--layer-y)", width: "var(--layer-w)", height: "var(--layer-h)" }}>
            <div className={`mx-auto w-[min(100%,calc(var(--layer-h)*1.6))] shadow-[0_40px_90px_-30px_#000] transition-[clip-path,opacity] duration-1000 motion-reduce:transition-none ${answered ? "opacity-100 [clip-path:inset(0)]" : "opacity-0 [clip-path:inset(0_0_100%_0)]"}`}><MediaSlot name={project.media.main} project={index} video="ambient" playing={playing && current === 1 && answered && !reducedMotion} /></div>
          </div>}
        </div>

        {/* 2. Intelligence for the organization */}
        <div data-step="2" className="absolute inset-0 text-[#e6e8ec]">
          <div ref={(node) => { blocks.current[2] = node; }} className={`${block} lg:!right-[5vw] lg:flex lg:items-end lg:justify-between lg:gap-[5vw] [@media(max-height:519px)_and_(orientation:landscape)]:!right-[48%]`}>
            <div className="min-w-0 lg:max-w-[58vw]">
              <p className={`${wide} text-[clamp(1.35rem,6.3vw,2.8rem)] font-medium leading-[1.12] tracking-[-.035em] lg:text-[clamp(2.4rem,min(4.1vw,7.6svh),5.4rem)] lg:leading-[1.06] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.3rem]`}>{words.end.map((line) => <span key={line} data-line className="block">{line} </span>)}</p>
              <ul data-line aria-label="Technologies and concepts" className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#b4bcc8] lg:mt-6 lg:gap-x-6 lg:text-[14px] [@media(max-height:519px)_and_(orientation:landscape)]:mt-2 [@media(max-height:519px)_and_(orientation:landscape)]:text-[11px]">{project.technologies.map((item) => <li key={item} className="flex items-center gap-2 before:h-[3px] before:w-3 before:bg-[#6aa5ff]">{item}</li>)}</ul>
            </div>
            <div className="shrink-0 lg:w-[27vw]">
              <p data-line className="mt-4 text-pretty text-[13px] leading-5 text-[#b4bcc8] lg:mt-0 lg:text-[clamp(.95rem,1.1vw,1.15rem)] lg:leading-[1.6] [@media(max-height:519px)_and_(orientation:landscape)]:hidden">{project.introduction}</p>
              <div data-line className="mt-4 lg:mt-6 [@media(max-height:519px)_and_(orientation:landscape)]:mt-3"><button type="button" onClick={onExplore} aria-haspopup="dialog" aria-label={`Explore project: ${project.name}`} className={`${button} bg-[#e6e8ec] text-[#0a0c11] hover:bg-[#6aa5ff]`}>Explore project<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span></button></div>
            </div>
          </div>
          {screen && <div data-line className="absolute right-[5vw] top-[112px] w-[min(38vw,58svh)] shadow-[0_40px_90px_-30px_#000] max-lg:hidden"><MediaSlot name={project.media.main} project={index} video="ambient" playing={playing && current === LAST && !reducedMotion} /></div>}
        </div>
      </div>
    </article>
  );
}
