"use client";

import { Bodoni_Moda } from "next/font/google";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type PointerEvent, type Ref } from "react";
import type { Project } from "../projectsData";
import { clamp, smooth } from "../shapes";
import { createRegister, DRUMS, start, turn, type Frame } from "./register";
import { LAST, phases, shots, views, WIDE, words } from "./story";

const engraved = Bodoni_Moda({ subsets: ["latin"], weight: ["500"], display: "swap", preload: false });

export type FinwiseHandle = {
  /** `offset` runs from -1, not yet arrived, through 0 to 1, gone. */
  move: (offset: number, step: number, width: number, height: number) => void;
};
type Props = {
  ref: Ref<FinwiseHandle>;
  project: Project;
  /** False while nothing here should move by itself. */
  playing: boolean;
  reducedMotion: boolean;
  onStep: (step: number) => void;
  onExplore: () => void;
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const final = phases.length + 1;

/** The wall of drums, the small register beside the software, and the frame of its screen. */
function arrange(W: number, H: number) {
  const wide = W >= 1024, flat = !wide && H < 520 && W > H, short = !wide && !flat && H <= 700;
  const margin = wide ? W * 0.05 : W >= 640 ? 32 : 20, top = wide ? 104 : flat ? 88 : 92, foot = H - (wide ? 116 : flat ? 62 : 118);
  const column = W / DRUMS, wall: Frame = { x: 0, y: 0, w: W, h: H, middle: wide ? H * 0.43 : flat ? H * 0.46 : H * 0.4, row: wide ? column * 1.16 : flat ? column * 0.96 : column * 1.5 };
  const w = wide ? W * 0.37 : flat ? W * 0.44 : W - margin * 2, row = wide ? Math.min(w * 0.128, (foot - top) * 0.115) : flat ? 40 : short ? 38 : Math.min(w * 0.128, 48);
  const h = row * (flat ? 3.2 : 3.7), y = wide ? top + (foot - top) * 0.27 : top;
  const small: Frame = { x: margin, y, w, h, middle: y + h / 2, row };
  const sheet = wide ? [W * 0.46, 0, W * 0.49, 0] : flat ? [W * 0.52, top, W * 0.48 - margin, foot - top] : [margin, y + h + 14, w, short ? 118 : Math.min(w * 0.64, foot - y - h - (W >= 640 ? 226 : 204))];
  if (wide) { sheet[3] = Math.min((sheet[2] * WIDE[1]) / WIDE[0], foot - top); sheet[1] = (top + foot - sheet[3]) / 2; }
  return { wall, small, sheet };
}

// Written out in full, because Tailwind only finds complete class names.
const text = "absolute inset-x-5 bottom-[118px] sm:inset-x-8 lg:inset-x-auto lg:bottom-[116px] [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[62px]";
const copy = "text-pretty text-[13px] leading-5 text-[#a9bbb4] lg:text-[clamp(.95rem,1.1vw,1.15rem)] lg:leading-[1.65]";
const button = "pointer-events-auto group inline-flex min-h-12 items-center gap-5 border border-[#63c29b]/70 bg-[#0c1a1b]/80 px-6 text-[13px] font-semibold text-[#ece7d8] transition-colors duration-300 hover:bg-[#63c29b] hover:text-[#06100d]";
const Arrow = ({ down }: { down?: boolean }) => <span aria-hidden="true" className={`transition-transform duration-300 ${down ? "group-hover:translate-y-0.5" : "group-hover:translate-x-1"}`}>{down ? "↓" : "→"}</span>;

/** FinWise AI: ten number drums spell the name, then hold one real month until it becomes a sentence. */
export default function FinwiseStory({ ref, project, playing, reducedMotion, onStep, onExplore }: Props) {
  const root = useRef<HTMLElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const register = useRef<ReturnType<typeof createRegister> | null>(null);
  const last = useRef<[number, number, number, number] | null>(null);
  const plan = useRef<{ key: string; layout: ReturnType<typeof arrange> } | null>(null);
  /** The stage of the answer, reached gradually; the passing light; and where the visitor points. */
  const reached = useRef(0);
  const glow = useRef<number | null>(null);
  const lean = useRef([0, 0]);
  const touched = useRef(false);
  const [current, setCurrent] = useState(-1);
  const [phase, setPhase] = useState(0);

  const draw = useCallback(() => {
    if (!last.current || !root.current || !room.current || !canvas.current || !plate.current) return;
    const [offset, step, W, H] = last.current;
    const shown = offset > -0.88 && offset < 0.62;
    room.current.style.visibility = shown ? "visible" : "hidden";
    setCurrent(shown ? Math.round(step) : -1);
    if (!shown) return;
    register.current ??= createRegister(canvas.current, engraved.style.fontFamily);
    if (plan.current?.key !== `${W}/${H}`) {
      const layout = arrange(W, H), { wall, small, sheet } = layout;
      plan.current = { key: `${W}/${H}`, layout };
      register.current.fit(W, H, Math.min(wall.row * 0.86, (W / DRUMS) * 0.98));
      const radius = Math.max(small.h * 0.62, small.row * 2.1), set = (name: string, value: number) => root.current!.style.setProperty(name, `${value.toFixed(2)}px`);
      ["x", "y", "w", "h"].forEach((side, i) => { set(`--sheet-${side}`, sheet[i]); set(`--small-${side}`, [small.x, small.y, small.w, small.h][i]); });
      [-1, 0, 1].forEach((line, i) => set(`--line-${i}`, small.middle + Math.sin((line * small.row) / radius) * radius));
      set("--middle", wall.middle);
      set("--window", wall.row * 0.56);
    }
    const { wall, small } = plan.current.layout;

    const open = clamp((offset + 0.86) / 0.48), gone = clamp((offset - 0.13) / 0.46);
    const inside = offset < 0 ? smooth((offset + 0.4) / 0.32) : 1 - smooth((offset - 0.02) / 0.16);
    ground.current!.style.opacity = open >= 1 && gone <= 0 ? "1" : "0";
    root.current.style.setProperty("--inside", String(inside));

    // The wall draws together into one small register, and opens into the wall again.
    const near = 1 - Math.abs(step - 1), gather = smooth(clamp(near * 1.35 - (step < 1 ? 0.35 : 0.2)));
    const frame = Object.fromEntries((Object.keys(wall) as (keyof Frame)[]).map((key) => [key, mix(wall[key], small[key], gather)])) as Frame;
    const stage = clamp(reached.current, 0, phases.length - 1), held = Math.min(Math.floor(stage), phases.length - 2);
    const turned = Array.from({ length: DRUMS }, (_, drum) => {
      const here = turn(held + 1, held + 2, stage - held, drum);
      if (step <= 0) return start(drum, offset < 0 ? clamp((offset + 0.62) / 0.56) : 1);
      if (step < 1) return mix(turn(0, 1, 0, drum), here, smooth((step - (drum / DRUMS) * 0.2) / 0.8));
      return mix(here, turn(final, final, 0, drum), smooth((step - 1 - (drum / DRUMS) * 0.2) / 0.8));
    });
    const closing = smooth((step - 1) / 0.9);
    register.current.paint(frame, turned, { open, gone, dim: mix(mix(0.17, 0.13, gather), 0.1, closing), lit: 1, wall: 1 - gather, glow: glow.current, window: mix(0.6, 0.85, gather) * (1 - closing) * smooth((open - 0.8) * 5) * (1 - smooth(gone * 6)) });
    root.current.style.setProperty("--gather", String(smooth((gather - 0.75) * 4)));

    root.current.querySelectorAll<HTMLElement>("[data-step]").forEach((element) => {
      const away = step - Number(element.dataset.step), visible = Math.abs(away) < 0.5;
      element.style.visibility = visible ? "inherit" : "hidden";
      if (!visible) return;
      element.querySelectorAll<HTMLElement>("[data-line]").forEach((line, n) => {
        const hidden = smooth((Math.abs(away) - 0.04 - (away < 0 ? (5 - Math.min(n, 5)) * 0.02 : 0)) / 0.24);
        line.style.opacity = String((1 - hidden) * inside);
      });
      // The screen is drawn out of the register's side.
      element.querySelectorAll<HTMLElement>("[data-drawer]").forEach((drawer) => {
        const out = 1 - smooth((Math.abs(away) - 0.03) / 0.4);
        drawer.style.clipPath = out < 1 ? `inset(0 ${(1 - out) * 100}% 0 0)` : "none";
        drawer.style.transform = out < 1 ? `translate3d(${(out - 1) * 9}%, 0, 0)` : "none";
        drawer.style.opacity = String(inside);
      });
    });

    const rise = smooth((step - 1.42) / 0.55) * (offset < 0 ? 1 : 1 - smooth((offset - 0.02) / 0.24)), [px, py] = lean.current;
    plate.current.style.opacity = String(smooth(rise * 6));
    plate.current.style.transform = `translate3d(0, ${(1 - rise) * 46}svh, ${(rise - 1) * 500}px) rotateX(${mix(52, 13, rise) + py * -3}deg) rotateY(${mix(-6, -21, rise) + px * 5}deg) rotateZ(${mix(0, 4.5, rise)}deg)`;
  }, []);

  useImperativeHandle(ref, () => ({ move(...place) { last.current = place; draw(); } }), [draw]);

  // The engraved figures arrive a moment after the page.
  useEffect(() => {
    let alive = true;
    document.fonts.load(`500 80px ${engraved.style.fontFamily}`, "FINWISE AI 0123456789.,%").then(() => { if (alive) { plan.current = null; draw(); } }).catch(() => undefined);
    return () => { alive = false; };
  }, [draw]);

  // A light passes slowly over the wall while it is looked at.
  useEffect(() => {
    if (!playing || reducedMotion || (current !== 0 && current !== LAST)) return;
    let frame = 0, before = 0;
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      if (time - before < 30) return;
      before = time;
      glow.current = ((time / 1000) * 2.1) % 26 - 8;
      draw();
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); glow.current = null; };
  }, [current, playing, reducedMotion, draw]);

  // The month answers itself once, until the visitor takes over.
  useEffect(() => {
    if (current !== 1 || !playing || reducedMotion || touched.current || phase >= phases.length - 1) return;
    const timer = window.setTimeout(() => { if (!touched.current) setPhase((now) => Math.min(now + 1, phases.length - 1)); }, 3200);
    return () => window.clearTimeout(timer);
  }, [current, phase, playing, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) { reached.current = phase; draw(); return; }
    let frame = 0;
    const from = reached.current, begun = performance.now();
    if (from === phase) return;
    const tick = (time: number) => {
      const t = clamp((time - begun) / 1300);
      reached.current = mix(from, phase, t);
      draw();
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, reducedMotion, draw]);

  const point = (event: PointerEvent) => {
    if (reducedMotion || event.pointerType !== "mouse") return;
    lean.current = [(event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1];
  };
  const area = (name: string) => ({ left: `var(--${name}-x)`, top: `var(--${name}-y)`, width: `var(--${name}-w)`, height: `var(--${name}-h)` });
  const view = views[phase], stage = phases[phase];

  return (
    <article ref={root} aria-labelledby={`project-${project.id}-name`} className="pointer-events-none absolute inset-0 z-[12] overflow-hidden">
      <div ref={room} onPointerMove={point} style={{ visibility: "hidden" }} className="absolute inset-0 overflow-hidden text-[#ece7d8]">
        <div ref={ground} aria-hidden="true" className="pointer-events-auto absolute inset-0 bg-[radial-gradient(90%_80%_at_70%_40%,#0f2022,#060c0e)] opacity-0" />
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />

        {/* 0. The financial world. The name itself stands on the drums. */}
        <div data-step="0" className="absolute inset-0">
          <h3 id={`project-${project.id}-name`} className="sr-only">{project.name}</h3>
          <div data-line aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[56%] bg-[linear-gradient(transparent,#060c0e_62%)] lg:h-[46%]" />
          <p data-line className="absolute left-5 flex items-center gap-3 bg-[#081113]/90 py-1 pr-3 text-xs sm:left-8 lg:left-[5vw]" style={{ top: "calc(var(--middle) + var(--window) + 18px)" }}><span className="font-mono text-[#63c29b]">{project.number}</span><span aria-hidden="true" className="h-px w-6 bg-current" /><span>{project.classification}</span></p>
          <div className={`${text} lg:left-[5vw] lg:right-[5vw] lg:flex lg:items-end lg:justify-between lg:gap-[5vw]`}>
            <p data-line className={`${engraved.className} text-[clamp(1.75rem,8vw,3rem)] leading-[1.1] tracking-[-.02em] lg:text-[clamp(2.4rem,min(3.9vw,7svh),4.8rem)] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.4rem]`}>{words.opening.map((line) => <span key={line} className="block">{line} </span>)}</p>
            <div className="[@media(max-height:519px)_and_(orientation:landscape)]:absolute [@media(max-height:519px)_and_(orientation:landscape)]:bottom-0 [@media(max-height:519px)_and_(orientation:landscape)]:right-0">
              <p data-line className={`${copy} mt-3 max-w-[36ch] lg:mt-0 [@media(max-height:519px)_and_(orientation:landscape)]:hidden`}>{project.category}</p>
              <div data-line className="mt-5"><button type="button" onClick={() => onStep(1)} className={button}>See a month explained<Arrow down /></button></div>
            </div>
          </div>
        </div>

        {/* 1. Intelligence in action */}
        <div data-step="1" className="absolute inset-0">
          <dl className="absolute inset-0" style={{ opacity: "var(--gather)" }}>
            {stage.rows.map(([label, value], i) => label && <div key={`${phase}/${label}`} data-line className="absolute left-[calc(var(--small-x)+14px)] -translate-y-1/2" style={{ top: `var(--line-${i})` }}>
              <dt className="text-[13px] text-[#c3d1cb] transition-opacity delay-500 duration-700 starting:opacity-0 motion-reduce:transition-none lg:text-[clamp(.95rem,1.15vw,1.25rem)]">{label}</dt><dd className="sr-only">{value}</dd>
            </div>)}
          </dl>
          <div data-drawer className="absolute overflow-hidden bg-[#f4f1ea] shadow-[0_30px_90px_-30px_#000]" style={area("sheet")}>
            {/* eslint-disable @next/next/no-img-element -- the captures are supplied ready-sized */}
            {(["form", "review"] as const).map((name) => {
              const on = view.shot === name, [x, y] = view.at, tall = shots[name].tall / 420;
              return <div key={name} aria-hidden={!on} className={`absolute inset-0 [container-type:size] transition-opacity duration-700 motion-reduce:transition-none ${on ? "opacity-100" : "opacity-0"}`}>
                <img src={shots[name].wide} alt={on ? shots[name].alt : ""} width={1800} height={1150} loading="lazy" decoding="async" style={{ transform: `scale(${on ? view.zoom : 1})`, transformOrigin: `${x}% ${y}%` }}
                  className="block h-auto w-full transition-transform duration-[1300ms] ease-[cubic-bezier(.5,0,.1,1)] motion-reduce:transition-none max-sm:hidden max-lg:[@media(max-height:519px)_and_(orientation:landscape)]:hidden" />
                <img src={shots[name].narrow} alt={on ? shots[name].alt : ""} width={840} height={shots[name].tall * 2} loading="lazy" decoding="async" style={{ transform: on ? `translateY(clamp(${(-tall * 100).toFixed(2)}cqw + 100cqh, 50cqh - ${((view.narrow / 420) * 100).toFixed(2)}cqw, 0px))` : undefined }}
                  className="block h-auto w-full transition-transform duration-[1300ms] ease-[cubic-bezier(.5,0,.1,1)] motion-reduce:transition-none sm:hidden max-lg:[@media(max-height:519px)_and_(orientation:landscape)]:block" />
              </div>;
            })}
          </div>
          <h4 data-line className={`${engraved.className} absolute hidden text-[clamp(2.2rem,min(3.7vw,7svh),4.6rem)] leading-[1.04] tracking-[-.025em] lg:left-[5vw] lg:top-[104px] lg:block lg:w-[38vw]`}><span key={phase} className="block transition-opacity duration-700 starting:opacity-0 motion-reduce:transition-none">{stage.title}</span></h4>
          <div className={`${text} lg:left-[5vw] lg:w-[37%] [@media(max-height:519px)_and_(orientation:landscape)]:!right-[52%]`} >
            <h4 data-line aria-hidden="true" className={`${engraved.className} mb-1.5 text-[clamp(1.5rem,6.6vw,2.4rem)] leading-[1.1] tracking-[-.02em] lg:hidden max-lg:[@media(max-height:700px)]:hidden`}>{stage.title}</h4>
            <div data-line aria-live="polite" className="flex min-h-[80px] flex-col lg:min-h-[8.6rem] lg:justify-end [@media(max-height:519px)_and_(orientation:landscape)]:min-h-0">
              <p key={phase} className={`transition-opacity duration-1000 starting:opacity-0 motion-reduce:transition-none ${phase === 2 ? `${engraved.className} text-pretty text-[17px] leading-[1.3] lg:text-[clamp(1.3rem,min(1.9vw,3.5svh),2.3rem)] lg:leading-[1.28] [@media(max-height:519px)_and_(orientation:landscape)]:text-[13px]` : copy}`}>{stage.text}</p>
            </div>
            <div data-line role="group" aria-label="From question to explanation" className="mt-3 grid grid-cols-3 gap-3 lg:mt-6 lg:gap-5 [@media(max-height:519px)_and_(orientation:landscape)]:mt-2">
              {phases.map((item, i) => <button key={item.name} type="button" aria-pressed={phase === i} onClick={() => { touched.current = true; setPhase(i); }} className={`pointer-events-auto min-h-11 border-t text-left text-[12px] transition-colors duration-500 lg:text-[15px] ${phase === i ? "border-[#63c29b] text-[#ece7d8]" : "border-white/20 text-[#a9bbb4] hover:text-[#ece7d8]"}`}>{item.name}</button>)}
            </div>
          </div>
        </div>

        {/* 2. The final reveal */}
        <div aria-hidden={current !== LAST} className="absolute inset-0 [perspective:1700px] [perspective-origin:60%_40%]">
          <div ref={plate} style={{ opacity: 0 }} className="absolute left-[14%] top-[92px] w-[92%] origin-[50%_30%] will-change-transform sm:left-[26%] sm:w-[74%] lg:left-[46%] lg:top-[15svh] lg:w-[52%] [@media(max-height:519px)_and_(orientation:landscape)]:left-[52%] [@media(max-height:519px)_and_(orientation:landscape)]:top-[90px] [@media(max-height:519px)_and_(orientation:landscape)]:w-[48%]">
            <img src={shots.page} alt="The FinWise review page: the month’s totals, its score and summary, and what deserves attention" width={1800} height={2533} loading="lazy" decoding="async" className="block h-auto w-full shadow-[-30px_50px_110px_-20px_#000]" />
            {/* eslint-enable @next/next/no-img-element */}
            <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(115deg,rgb(255_255_255/.16),transparent_34%,transparent_52%,rgb(6_12_14/.5)_92%)]" />
          </div>
        </div>
        <div data-step="2" className="absolute inset-0">
          <div data-line aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(transparent_20%,#060c0e_58%)] lg:bg-[linear-gradient(90deg,#060c0e_24%,transparent_62%),linear-gradient(transparent_68%,#060c0e_94%)] [@media(max-height:519px)_and_(orientation:landscape)]:bg-[linear-gradient(90deg,#060c0e_40%,transparent_66%),linear-gradient(transparent_60%,#060c0e_86%)]" />
          <div className={`${text} lg:left-[5vw] lg:top-[104px] lg:flex lg:w-[46%] lg:flex-col lg:justify-between [@media(max-height:519px)_and_(orientation:landscape)]:!right-[46%]`}>
            <p className={`${engraved.className} text-[clamp(1.7rem,7.6vw,3.2rem)] leading-[1.12] tracking-[-.025em] lg:text-[clamp(2.2rem,min(3.55vw,8svh),5rem)] lg:leading-[1.12] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.4rem]`}>{words.end.map((line, i) => <span key={line} data-line className={`block ${i === 2 ? "text-[#84d6b2]" : ""}`}>{line} </span>)}</p>
            <div>
              <ul data-line aria-label="Technology" className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] lg:mt-0 lg:gap-x-8 lg:text-[clamp(1rem,1.2vw,1.3rem)] [@media(max-height:519px)_and_(orientation:landscape)]:mt-2">{project.technologies.map((item) => <li key={item} className="border-l border-[#63c29b] pl-3">{item}</li>)}</ul>
              <p data-line className={`${copy} mt-3 lg:mt-5 lg:max-w-[36ch] [@media(max-height:519px)_and_(orientation:landscape)]:hidden`}>{words.caution}</p>
              <div data-line className="mt-4 lg:mt-6 [@media(max-height:519px)_and_(orientation:landscape)]:mt-3"><button type="button" onClick={onExplore} aria-haspopup="dialog" aria-label={`Explore project: ${project.name}`} className={button}>Explore project<Arrow /></button></div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
