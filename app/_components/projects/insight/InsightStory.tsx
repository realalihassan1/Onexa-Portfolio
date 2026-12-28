"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import type { Project } from "../projectsData";
import { clamp, smooth } from "../shapes";
import { arrange, type Layout, type Plate } from "./layout";
import { acts, adds, businesses, chores, CHOSEN, findings, FINDINGS, kinds, LAST, NARROW, pages, screens, WIDE, words, workflow, type Box, type Screen } from "./story";

export type InsightHandle = {
  /** `offset` runs from -1, not yet arrived, through 0 to 1, gone. */
  move: (offset: number, step: number, width: number, height: number) => void;
};
type Props = {
  ref: Ref<InsightHandle>;
  project: Project;
  /** False while nothing here should move by itself. */
  playing: boolean;
  reducedMotion: boolean;
  onStep: (step: number) => void;
  onExplore: () => void;
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ACCENT = [255, 128, 88], PLATE = [35, 40, 47];

/** Seconds between two emails leaving, and seconds each one takes, in the demonstration. */
const PAUSE = 2.3, PASS = 1.5;
type Run = "waiting" | "running" | "paused" | "cancelled";
const passed = (clock: number, i: number) => clamp((clock - i * PAUSE) / PASS);
const stateOf = (clock: number, i: number, run: Run) => { const p = passed(clock, i); return p >= 1 ? "Accepted" : p > 0 ? "Sending" : run === "cancelled" ? "Cancelled" : "Waiting"; };
const total = (CHOSEN - 1) * PAUSE + PASS;

// Written out in full, because Tailwind only finds complete class names.
const text = "absolute inset-x-5 bottom-[150px] sm:inset-x-8 lg:inset-x-auto [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[62px] [@media(max-height:519px)_and_(orientation:landscape)]:right-[53%]";
const title = "text-balance text-[clamp(1.65rem,7.2vw,2.8rem)] font-medium leading-[1.03] tracking-[-.045em] lg:text-[clamp(2.3rem,min(3.9vw,7.4svh),4.9rem)] lg:leading-[1] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.45rem]";
const copy = "mt-3 max-w-[44ch] text-pretty text-[13px] leading-5 text-[#a9b0b8] lg:mt-6 lg:text-[clamp(.95rem,1.1vw,1.15rem)] lg:leading-[1.65]";
const note = "mt-2 max-w-[52ch] text-[11px] leading-4 text-[#929aa3] lg:mt-4 lg:text-xs lg:leading-5";
const button = "pointer-events-auto group inline-flex min-h-12 items-center gap-5 bg-[#ff8058] px-6 text-[13px] font-semibold text-[#1c0d06] transition-colors duration-300 hover:bg-[#ffa182]";
const option = "pointer-events-auto min-h-11 border-t text-left transition-colors duration-300";
const chosen = (on: boolean) => (on ? "border-[#ff8058] text-[#f1eee8]" : "border-white/20 text-[#a9b0b8] hover:text-[#f1eee8]");

const Arrow = () => <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span>;

/* eslint-disable @next/next/no-img-element -- the captures are supplied ready-sized */
const Capture = ({ screen, shown }: { screen: Screen; shown: boolean }) => <picture>
  <source media="(min-width: 1024px)" srcSet={screen.wide} width={WIDE[0]} height={WIDE[1]} />
  <img src={screen.narrow} alt={shown ? screen.alt : ""} aria-hidden={!shown} width={NARROW[0]} height={NARROW[1]} loading="lazy" decoding="async" className={`absolute inset-x-0 top-0 h-auto w-full transition-opacity duration-500 motion-reduce:transition-none ${shown ? "opacity-100" : "opacity-0"}`} />
</picture>;

/** Insight: eight business records are followed from the search to the last email. */
export default function InsightStory({ ref, project, playing, reducedMotion, onStep, onExplore }: Props) {
  const root = useRef<HTMLElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const bands = useRef<(HTMLSpanElement | null)[]>([]);
  const deck = useRef<HTMLDivElement>(null);
  const plates = useRef<(HTMLDivElement | null)[]>([]);
  const cells = useRef<(HTMLSpanElement | null)[]>([]);
  const last = useRef<[number, number, number, number] | null>(null);
  const plan = useRef<{ key: string; layout: Layout } | null>(null);
  /** Seconds into the demonstration of the queue. */
  const clock = useRef(0);
  const [current, setCurrent] = useState(-1);
  const [known, setKnown] = useState(0);
  const [page, setPage] = useState(0);
  const [kind, setKind] = useState(0);
  const [prospect, setProspect] = useState(0);
  const [run, setRun] = useState<Run>("waiting");
  const [states, setStates] = useState<string[]>(() => Array.from({ length: CHOSEN }, () => "Waiting"));
  const [screen, setScreen] = useState(0);
  const touched = useRef(false);

  const draw = useCallback(() => {
    if (!last.current || !root.current || !room.current || !deck.current) return;
    const [offset, step, W, H] = last.current;
    const away = smooth((offset - 0.12) / 0.5);
    const shown = offset > -0.86 && away < 1;
    room.current.style.visibility = shown ? "visible" : "hidden";
    setCurrent(shown ? Math.round(step) : -1);
    if (!shown) return;
    if (plan.current?.key !== `${W}/${H}`) {
      const layout = arrange(W, H);
      plan.current = { key: `${W}/${H}`, layout };
      for (const [name, box] of Object.entries(layout.areas) as [string, Box][]) ["x", "y", "w", "h"].forEach((side, i) => root.current!.style.setProperty(`--${name}-${side}`, `${box[i].toFixed(2)}px`));
      root.current.style.setProperty("--m", `${layout.m}px`);
      root.current.style.setProperty("--slat", `${(layout.areas.word[3] / 8).toFixed(3)}px`);
    }
    const { layout } = plan.current;
    // The room opens like a blind, one slat after another, and closes the same way.
    bands.current.forEach((band, i) => {
      if (!band) return;
      const open = offset < 0 ? smooth((offset + 0.85 - i * 0.022) / 0.34) : 1 - smooth((offset - 0.12 - i * 0.022) / 0.32);
      band.style.transform = `scaleY(${open})`;
      band.style.transformOrigin = offset < 0 ? "50% 0%" : "50% 100%";
    });
    const inside = offset < 0 ? smooth((offset + 0.52) / 0.4) : 1 - smooth((offset - 0.05) / 0.2);

    const k = Math.min(Math.floor(step), LAST - 1), t = step - k;
    const [a, b] = [layout.tilt[k], layout.tilt[k + 1]], e = smooth(t);
    const lean = [mix(a[0], b[0], e), mix(a[1], b[1], e)];
    deck.current.style.transform = lean[0] || lean[1] ? `perspective(1700px) rotateX(${lean[0]}deg) rotateZ(${lean[1]}deg)` : "none";
    deck.current.style.opacity = String(inside);
    root.current.style.setProperty("--inside", String(inside));
    deck.current.style.setProperty("--word", String(1 - smooth(step / 0.34)));
    deck.current.style.setProperty("--tech", String(smooth((step - LAST + 0.3) / 0.28)));

    deck.current.style.setProperty("--area", String(smooth(1 - Math.abs(step - 1) * 2.4)));
    const queued = smooth(1 - Math.abs(step - 8) * 2.2);
    deck.current.style.setProperty("--gate", String(queued));
    plates.current.forEach((element, i) => {
      if (!element) return;
      const from = layout.plates[k][i], to = layout.plates[k + 1][i];
      // The records leave one after another.
      const p = smooth(t * 1.42 - (i / 8) * 0.42);
      const pose = {} as Plate;
      (Object.keys(from) as (keyof Plate)[]).forEach((key) => { pose[key] = mix(from[key], to[key], p); });
      // Words fade out early and in late, so that they are not seen while their plate changes shape.
      for (const key of ["name", "sub"] as const) pose[key] = to[key] > from[key] ? smooth((p - 0.6) / 0.4) : to[key] < from[key] ? 1 - smooth(p / 0.35) : from[key];
      if (i < CHOSEN && queued > 0) {
        const { track } = layout.areas, sent = passed(clock.current, i), q = smooth(sent);
        pose.x += (track[2] - pose.w) * q * queued;
        pose.lit = Math.max(pose.lit, Math.sin(Math.PI * sent) * queued);
      }
      element.style.visibility = pose.shown > 0.004 ? "inherit" : "hidden";
      if (pose.shown <= 0.004) return;
      const fold = offset < 0 ? (1 - inside) * (i % 2 ? 1 : -1) * W * 0.16 : 0;
      element.style.transform = `translate3d(${pose.x + fold}px, ${pose.y}px, 0)`;
      element.style.width = `${Math.max(pose.w, 1)}px`;
      element.style.height = `${Math.max(pose.h, 1)}px`;
      element.style.opacity = String(pose.shown);
      // Thin records are drawn as light lines.
      const thin = smooth((14 - Math.min(pose.h, pose.w)) / 10) * 0.62 * smooth(step * 2);
      element.style.backgroundColor = `rgb(${PLATE.map((value, c) => Math.round(mix(mix(value, 206, thin), ACCENT[c], pose.lit))).join(" ")})`;
      element.style.color = pose.lit > 0.45 ? "#1c0d06" : "#f1eee8";
      element.style.setProperty("--name", String(pose.name));
      element.style.setProperty("--sub", String(pose.sub));
    });

    const jobs = step > 5.5 && step < 7.5;
    cells.current.forEach((element, n) => {
      if (!element) return;
      element.style.visibility = jobs ? "inherit" : "hidden";
      if (!jobs) return;
      const p = smooth(clamp(step - 6) * 1.42 - (Math.floor(n / 4) / 8) * 0.42);
      const from = layout.cells[0][n], to = layout.cells[1][n];
      const arriving = smooth((step - 5.56 - (n % 4) * 0.07 - Math.floor(n / 4) * 0.02) / 0.16);
      element.style.transform = `translate3d(${mix(from[0], to[0], p)}px, ${mix(from[1], to[1], p)}px, 0)`;
      element.style.width = `${mix(from[2], to[2], p)}px`;
      element.style.height = `${mix(from[3], to[3], p)}px`;
      element.style.opacity = String(arriving * inside * (1 - smooth((p - 0.35) / 0.5)));
    });

    root.current.querySelectorAll<HTMLElement>("[data-step]").forEach((element) => {
      const from = step - Number(element.dataset.step);
      const visible = Math.abs(from) < 0.5;
      element.style.visibility = visible ? "inherit" : "hidden";
      if (!visible) return;
      // Lines turn into view like the slats of a blind; pictures only fade.
      element.querySelectorAll<HTMLElement>("[data-line]").forEach((line, n) => {
        const gone = Math.max(smooth((Math.abs(from) - 0.05 - (from < 0 ? (4 - Math.min(n, 4)) * 0.012 : Math.min(n, 4) * 0.02)) / 0.3), 1 - inside);
        line.style.opacity = String(1 - gone);
        line.style.transform = gone ? `perspective(900px) rotateX(${(from < 0 ? -1 : 1) * gone * 72}deg)` : "none";
      });
      element.querySelectorAll<HTMLElement>("[data-fade]").forEach((picture) => { picture.style.opacity = String((1 - smooth((Math.abs(from) - 0.04) / (Number(picture.dataset.fade) || 0.2))) * inside); });
    });
  }, []);

  useImperativeHandle(ref, () => ({ move(...place) { last.current = place; draw(); } }), [draw]);

  // What the search adds, one after another until the visitor chooses.
  useEffect(() => {
    if (current !== 1 || touched.current) return;
    if (reducedMotion) { setKnown(2); return; }
    if (!playing) return;
    const timer = window.setInterval(() => { if (!touched.current) setKnown((n) => Math.min(n + 1, 2)); }, 2200);
    return () => window.clearInterval(timer);
  }, [current, playing, reducedMotion]);

  // The queue starts by itself when it is first seen. With reduced motion it waits for its button.
  useEffect(() => { if (current === 8 && playing && !reducedMotion) setRun((now) => (now === "waiting" ? "running" : now)); }, [current, playing, reducedMotion]);
  useEffect(() => {
    if (run !== "running" || current !== 8 || !playing) return;
    let frame = 0, before = performance.now();
    const tell = () => setStates((old) => {
      const now = old.map((_, i) => stateOf(clock.current, i, run));
      return now.some((state, i) => state !== old[i]) ? now : old;
    });
    if (reducedMotion) {
      // Each email is simply on one side or the other.
      const timer = window.setInterval(() => { clock.current = Math.min(total, Math.floor(clock.current / PAUSE) * PAUSE + PAUSE - 0.001 + (clock.current > total - PASS ? PASS : 0)); if (clock.current > total - 0.8) clock.current = total; tell(); draw(); if (clock.current >= total) window.clearInterval(timer); }, 1200);
      return () => window.clearInterval(timer);
    }
    const tick = (time: number) => {
      clock.current = Math.min(total, clock.current + Math.min((time - before) / 1000, 0.05));
      before = time;
      tell(); draw();
      if (clock.current < total) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, current, playing, reducedMotion, draw]);

  const accepted = states.filter((state) => state === "Accepted").length;
  const done = accepted === CHOSEN, over = done || run === "cancelled";
  const control = (next: "main" | "cancel") => {
    if (next === "cancel") {
      // An email already on its way still arrives, as in the software.
      clock.current = Math.min(total, Math.max(0, ...businesses.slice(0, CHOSEN).map((_, i) => (passed(clock.current, i) > 0 ? i * PAUSE + PASS : 0))));
      setRun("cancelled"); setStates((old) => old.map((_, i) => stateOf(clock.current, i, "cancelled"))); draw();
      return;
    }
    if (over) { clock.current = 0; setStates((old) => old.map(() => "Waiting")); draw(); }
    setRun(!over && run === "running" ? "paused" : "running");
  };

  const area = (name: string) => ({ left: `var(--${name}-x)`, top: `var(--${name}-y)`, width: `var(--${name}-w)`, height: `var(--${name}-h)` });
  const second = (i: number) => current <= 1 ? businesses[i].known[known] : current === 8 || current === 7 ? states[i] ?? "" : "";
  const at = (box: Box, size: readonly [number, number]) => ({ left: `${(box[0] / size[0]) * 100}%`, top: `${(box[1] / size[1]) * 100}%`, width: `${(box[2] / size[0]) * 100}%`, height: `${(box[3] / size[1]) * 100}%` });
  const go = (step: number, name: string) => <button type="button" onClick={() => onStep(step)} className="pointer-events-auto group mt-1 flex min-h-11 items-center gap-3 font-medium text-[#ff9a78] transition-colors duration-300 hover:text-[#ffc3ae] lg:mt-2">{name}<Arrow /></button>;
  const letter = businesses[prospect];
  // On a narrow screen the long capture moves to the chosen part.
  const slide = -(clamp((kinds[kind].narrow[1] + kinds[kind].narrow[3] / 2) / FINDINGS.narrow[1], 0, 1) * 100);

  return (
    <article ref={root} aria-labelledby={`project-${project.id}-name`} className="pointer-events-none absolute inset-0 z-[12] overflow-hidden">
      <div ref={room} style={{ visibility: "hidden" }} className="absolute inset-0 overflow-hidden text-[#f1eee8]">
        <div aria-hidden="true" className="absolute inset-0 flex flex-col">{businesses.map((item, i) => <span key={item.name} ref={(node) => { bands.current[i] = node; }} className="-mb-px block flex-1 bg-[#13171c]" />)}</div>

        {/* 2. The page of a website. It lies beneath the records, so that one of them can become its address bar. */}
        <div data-step="2" className="absolute inset-0">
          <div data-fade className="absolute [perspective:1600px]" style={area("page")}>
            {pages.map((item, i) => {
              const depth = (i - page + pages.length) % pages.length;
              return <div key={item.name} aria-hidden={depth > 0} className="absolute bottom-0 left-0 top-[34px] w-[79%] origin-left bg-[#e7e3da] px-5 py-4 text-[#1b1f24] transition-[transform,filter] duration-700 ease-[cubic-bezier(.6,0,.15,1)] motion-reduce:transition-none lg:top-[46px] lg:w-[76%] lg:px-[6%] lg:py-[5%]"
                style={{ zIndex: 4 - depth, transform: `translate3d(${depth * 8.4}%, 0, 0) scaleY(${1 - depth * 0.07})`, filter: `brightness(${1 - depth * 0.2})` }}>
                <p className="text-[11px] text-[#5c6167] lg:text-sm">{item.name}</p>
                <p className="mt-2 text-xl font-semibold leading-tight tracking-[-.03em] lg:mt-5 lg:text-[clamp(2.2rem,min(4vw,7svh),4.6rem)] [@media(max-height:519px)_and_(orientation:landscape)]:mt-0">{item.heading}</p>
                <p className="mt-2 max-w-[46ch] text-[13px] leading-5 text-[#3f454b] lg:mt-8 lg:text-[clamp(1.15rem,min(1.9vw,3.4svh),2.1rem)] lg:leading-[1.5] [@media(max-height:519px)_and_(orientation:landscape)]:mt-1">{item.lines.map((line) => <span key={line}>{line} </span>)}
                  <mark className="bg-[linear-gradient(#ff8058,#ff8058)] bg-[length:100%_2px] bg-bottom bg-no-repeat bg-transparent pb-0.5 text-[#1b1f24]">{item.mark}</mark></p>
              </div>;
            })}
          </div>
        </div>

        <div ref={deck} aria-hidden="true" className="absolute inset-0 origin-[68%_45%]">
          {/* The area that is searched. */}
          <div className="absolute border border-white/25 bg-[linear-gradient(rgb(255_255_255/.07)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/.07)_1px,transparent_1px)] bg-[length:12.5%_20%] max-lg:hidden" style={{ left: "calc(var(--field-x) - 28px)", top: "calc(var(--field-y) - 24px)", width: "calc(var(--field-w) + 56px)", height: "calc(var(--field-h) + 48px)", opacity: "var(--area)" }}><span className="absolute bottom-full left-0 pb-2 text-[13px] text-[#a9b0b8]">Chatham County, Georgia</span></div>
          {/* The gate of the queue: emails pass one at a time. */}
          <span className="absolute w-px bg-[#ff8058]" style={{ left: "calc(var(--track-x) + var(--track-w) / 2)", top: "calc(var(--track-y) - 8px)", height: "calc(var(--track-h) + 8px)", opacity: "var(--gate)" }} />
          {businesses.map((item, i) => <div key={item.name} ref={(node) => { plates.current[i] = node; }} style={{ visibility: "hidden" }} className="absolute left-0 top-0 overflow-hidden shadow-[inset_0_1px_0_rgb(255_255_255/.09)]">
            <svg viewBox="0 0 1000 176" preserveAspectRatio="none" className="absolute left-[var(--m)] h-[var(--word-h)] w-[calc(var(--word-w)-var(--m)*2)]" style={{ top: `calc(var(--slat) * ${-i})`, opacity: "var(--word)" }}><text x="-6" y="175" textLength="1010" lengthAdjust="spacingAndGlyphs" fontSize="246" fontWeight="600" fill="#f1eee8">INSIGHT</text></svg>
            <span className="absolute inset-0 flex items-center gap-x-4 px-2 lg:px-4" style={{ flexWrap: current === 1 || current === 0 ? "wrap" : "nowrap", alignContent: "center" }}>
              <span className="min-w-0 truncate text-[11px] font-medium leading-4 lg:text-[clamp(.8rem,1vw,1.05rem)] lg:leading-5" style={{ opacity: "var(--name)" }}>{current >= 5 && current <= 8 ? <><span className="lg:hidden">{item.short}</span><span className="max-lg:hidden">{item.name}</span></> : current === 2 || current === 3 ? (i ? "" : item.site) : item.name}</span>
              {current !== 5 && current !== 6 && <span className={`min-w-0 text-[10px] leading-4 opacity-80 lg:text-[13px] ${current === 1 || current === 0 ? "w-full truncate" : "ml-auto shrink-0 text-right"}`} style={{ opacity: "var(--sub)" }}>
                {current === 3 || current === 4 ? <><span className={i < CHOSEN ? "lg:hidden" : "xl:hidden"}>{item.brief}</span><span className={i < CHOSEN ? "max-lg:hidden" : "max-xl:hidden"}>{item.reason}</span></> : second(i)}
              </span>}
            </span>
            <span className="absolute inset-0 flex items-center whitespace-nowrap px-3 text-[13px] font-medium tracking-[-.02em] lg:px-6 lg:text-[clamp(1.2rem,2vw,2.2rem)]" style={{ opacity: "var(--tech)" }}>{project.technologies[i] ?? "Developed by ONEXA"}</span>
          </div>)}
        </div>
        <div aria-hidden="true" className="absolute inset-0">{Array.from({ length: 20 }, (_, n) => <span key={n} ref={(node) => { cells.current[n] = node; }} style={{ visibility: "hidden" }} className="absolute left-0 top-0 flex items-center overflow-hidden border border-white/20 px-2 text-[11px] text-[#c5cad0] lg:px-4 lg:text-[clamp(.8rem,1vw,1.05rem)]"><span className="lg:hidden">{chores[n % 4].short}</span><span className="max-lg:hidden">{chores[n % 4].task}</span></span>)}</div>

        {/* 0. The project */}
        <div data-step="0" className="absolute inset-0">
          <h3 id={`project-${project.id}-name`} className="sr-only">{project.name}</h3>
          <div className={`${text} lg:bottom-[132px] lg:left-[5vw] lg:right-[5vw] lg:grid lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-[6vw]`}>
            <div>
              <p data-line className="flex items-center gap-3 text-xs text-[#a9b0b8]"><span className="font-mono text-[#ff8058]">{project.number}</span><span aria-hidden="true" className="h-px w-6 bg-current" /><span>ONEXA CRM</span><span aria-hidden="true" className="h-px w-6 bg-current" /><span>{project.classification}</span></p>
              <p data-line className="mt-3 max-w-[19ch] text-balance text-[clamp(1.6rem,7.2vw,2.8rem)] font-medium leading-[1.05] tracking-[-.045em] lg:mt-5 lg:text-[clamp(2.2rem,min(3.7vw,6.6svh),4.6rem)] [@media(max-height:519px)_and_(orientation:landscape)]:mt-1 [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.35rem]">{words.line}</p>
            </div>
            <div>
              <p data-line className="mt-3 text-pretty text-[13px] leading-5 text-[#a9b0b8] lg:mt-0 lg:text-base lg:leading-7 [@media(max-height:519px)_and_(orientation:landscape)]:mt-1">{project.category}. <span className="[@media(max-height:519px)_and_(orientation:landscape)]:hidden">{words.idea}</span></p>
              <div data-line className="mt-4 lg:mt-6 [@media(max-height:519px)_and_(orientation:landscape)]:mt-2"><button type="button" onClick={() => onStep(1)} className={button}>Follow eight businesses<Arrow /></button></div>
            </div>
          </div>
        </div>

        {/* 1. The search */}
        <div data-step="1" className="absolute inset-0">
          <div className={`${text} lg:bottom-[132px] lg:left-[5vw] lg:top-[104px] lg:flex lg:w-[31%] lg:flex-col`}>
            <h4 data-line className={title}>{words.search.title}</h4>
            <p data-line className={`${copy} max-lg:[@media(max-height:700px)_and_(orientation:portrait)]:hidden`}>{words.search.text}</p>
            <div data-line role="group" aria-label="What the search adds" className="mt-3 grid grid-cols-3 gap-3 lg:mt-auto lg:block [@media(max-height:519px)_and_(orientation:landscape)]:mt-1">
              {adds.map((item, i) => <button key={item.name} type="button" aria-pressed={known === i} onClick={() => { touched.current = true; setKnown(i); }} className={`${option} ${chosen(known === i)} text-[13px] lg:flex lg:w-full lg:items-center lg:justify-between lg:text-base`}>{item.name}<span className="hidden text-sm text-[#a9b0b8] lg:inline">{item.text}</span></button>)}
            </div>
            <p data-line className={`${note} [@media(max-height:519px)_and_(orientation:landscape)]:hidden`}>{words.search.note}</p>
          </div>
        </div>

        {/* 2. A website */}
        <div data-step="2" className="absolute inset-0">
          <div className={`${text} lg:bottom-[132px] lg:left-[5vw] lg:top-[104px] lg:flex lg:w-[31%] lg:flex-col`}>
            <h4 data-line className={title}>{words.site.title}</h4>
            <p data-line className={`${copy} max-lg:[@media(max-height:700px)_and_(orientation:portrait)]:hidden`}>{words.site.text}</p>
            <div data-line role="group" aria-label="Pages of the sample website" className="mt-3 grid grid-cols-4 gap-3 lg:mt-auto lg:grid-cols-2 lg:gap-x-5 [@media(max-height:519px)_and_(orientation:landscape)]:mt-1">
              {pages.map((item, i) => <button key={item.name} type="button" aria-pressed={page === i} onClick={() => setPage(i)} className={`${option} ${chosen(page === i)} text-[13px] lg:text-base`}>{item.name}</button>)}
            </div>
            <p data-line aria-live="polite" className="mt-1 border-white/20 text-[13px] leading-5 lg:mt-4 lg:border-t lg:pt-3 lg:text-base"><span className="text-[#a9b0b8]">{words.site.kept}: </span>{pages[page].kept}</p>
          </div>
        </div>

        {/* 3. The research */}
        <div data-step="3" className="absolute inset-0">
          <div data-fade="0.24" className="absolute overflow-hidden bg-white" style={{ left: "var(--shot-x)", top: "var(--shot-y)", width: "var(--shot-w)", height: "var(--shot-h)" }}>
            <div className="absolute inset-x-0 top-1/2 transition-transform duration-700 ease-[cubic-bezier(.6,0,.15,1)] motion-reduce:transition-none lg:!top-0 lg:!transform-none" style={{ transform: `translateY(${slide}%)` }}>
              <picture><source media="(min-width: 1024px)" srcSet={findings.wide} width={1640} height={1125} /><img src={findings.narrow} alt={findings.alt} width={820} height={1812} loading="lazy" decoding="async" className="h-auto w-full" /></picture>
              {(["wide", "narrow"] as const).map((size) => <span key={size} aria-hidden="true" className={`absolute outline outline-2 outline-[#e2542a] shadow-[0_0_0_2000px_rgb(19_23_28/.58)] transition-all duration-700 ease-[cubic-bezier(.6,0,.15,1)] motion-reduce:transition-none ${size === "wide" ? "max-lg:hidden" : "lg:hidden"}`} style={at(kinds[kind][size], FINDINGS[size])} />)}
            </div>
          </div>
          <div className={`${text} lg:bottom-[132px] lg:left-[5vw] lg:top-[104px] lg:flex lg:w-[29%] lg:flex-col`}>
            <h4 data-line className={`${title} lg:!text-[clamp(2rem,min(3.1vw,6svh),3.9rem)]`}>{words.research.title}</h4>
            <p data-line className={`${copy} max-lg:[@media(max-height:700px)]:hidden`}>{words.research.text}</p>
            <div data-line role="group" aria-label="Kinds of information" className="mt-3 grid grid-cols-3 gap-3 lg:mt-auto lg:block [@media(max-height:519px)_and_(orientation:landscape)]:mt-1">
              {kinds.map((item, i) => <button key={item.name} type="button" aria-pressed={kind === i} onClick={() => setKind(i)} className={`${option} ${chosen(kind === i)} text-[13px] lg:block lg:w-full lg:py-2.5 lg:text-lg`}>{item.name}<span className={`hidden text-sm leading-5 text-[#a9b0b8] ${kind === i ? "lg:block" : ""}`}>{item.text}</span></button>)}
            </div>
            <p data-line aria-live="polite" className="mt-1 min-h-10 text-[13px] leading-5 text-[#a9b0b8] lg:hidden [@media(max-height:519px)_and_(orientation:landscape)]:min-h-0">{kinds[kind].text}</p>
          </div>
        </div>

        {/* 4. The decision */}
        <div data-step="4" className="absolute inset-0">
          <p data-line className="absolute left-[var(--split-x)] top-[var(--split-y)] hidden text-sm text-[#ff9a78] lg:block">{words.decide.yes}</p>
          <div className={`${text} lg:bottom-auto lg:left-[5vw] lg:top-[104px] lg:w-[36%]`}>
            <h4 data-line className={`${title} lg:!text-[clamp(2.6rem,min(4.6vw,8.6svh),5.8rem)]`}>{words.decide.title}</h4>
            <p data-line className={copy}>{words.decide.text}</p>
          </div>
          <p data-line className="absolute left-[5vw] hidden text-sm text-[#a9b0b8] lg:block" style={{ bottom: "calc(140px + 3 * (min(62px, 7.5svh) + 10px))" }}>{words.decide.no}</p>
          {/* For screen readers, the records above. */}
          <ul className="sr-only">{businesses.map((item) => <li key={item.name}>{item.name}: {item.brief}. {item.reason}.</li>)}</ul>
        </div>

        {/* 5. The emails */}
        <div data-step="5" className="absolute inset-0">
          <div data-fade="0.26" className="absolute flex flex-col overflow-hidden bg-[#e7e3da] text-[#1b1f24]" style={area("letter")}>
            <div className="border-b border-[#1b1f24]/15 px-4 py-2 text-[11px] leading-4 lg:px-[5%] lg:py-5 lg:text-sm lg:leading-6"><p className="truncate"><span className="text-[#5c6167]">To </span>hello@{letter.site}</p><p className="truncate font-semibold"><span className="font-normal text-[#5c6167]">Subject </span>{letter.subject}</p></div>
            <div key={prospect} className="min-h-0 flex-1 transition-opacity duration-500 starting:opacity-0 px-4 py-3 text-[12px] leading-[1.45] sm:text-[15px] [@media(max-height:519px)_and_(orientation:landscape)]:text-[12px] motion-reduce:transition-none lg:px-[5%] lg:py-[3.6%] lg:text-[clamp(.95rem,min(1.25vw,2.2svh),1.4rem)] lg:leading-[1.6]">
              <p className="max-lg:[@media(max-height:700px)_and_(orientation:portrait)]:hidden [@media(max-height:519px)_and_(orientation:landscape)]:hidden">Hi {letter.name} team,</p>
              <p className="mt-2 lg:mt-[1.1em] [@media(max-height:519px)_and_(orientation:landscape)]:mt-0">The {letter.name} website says: <mark className="bg-[#ffc9b5] box-decoration-clone px-0.5 text-[#1b1f24]">“{letter.says}”</mark></p>
              <p className="mt-2 lg:mt-[1.1em]">ONEXA builds software for steps like this one. If {letter.about} takes time by hand today, <span className="border-b-2 border-[#c9481f] font-medium">{letter.service}</span> may be a fit. If it does not, no reply is needed.</p>
              <p className="mt-2 max-lg:hidden lg:mt-[1.1em]">Would a short call to compare notes be useful?</p>
              <p className="mt-2 max-lg:hidden lg:mt-[1.1em] [@media(max-height:760px)]:hidden">Best regards,<br />ONEXA Team</p>
            </div>
            <p className="flex gap-5 px-4 pb-2.5 text-[10px] text-[#4b5157] max-lg:[@media(max-height:700px)_and_(orientation:portrait)]:hidden lg:px-[5%] lg:pb-5 lg:text-[13px]"><span className="flex items-center gap-2"><span aria-hidden="true" className="h-3 w-4 bg-[#ffc9b5]" />{words.write.says}</span><span className="flex items-center gap-2"><span aria-hidden="true" className="h-3 w-4 border-b-2 border-[#c9481f]" />{words.write.fits}</span></p>
          </div>
          <div className={`${text} lg:bottom-auto lg:left-[5vw] lg:top-[104px] lg:w-[31%]`}><h4 data-line className={title}>{words.write.title}</h4><p data-line className={copy}>{words.write.text}</p></div>
          {/* The buttons lie exactly on the records. */}
          <div role="group" aria-label="Sample prospects" className="absolute max-lg:left-[var(--grid-x)] max-lg:top-[var(--grid-y)] max-lg:flex max-lg:h-11 max-lg:w-[var(--grid-w)] lg:bottom-[132px] lg:left-[5vw] lg:w-[28vw]">
            {businesses.slice(0, CHOSEN).map((item, i) => <button key={item.name} type="button" onClick={() => setProspect(i)} aria-pressed={prospect === i} aria-label={item.name} className={`pointer-events-auto block transition-shadow duration-300 max-lg:h-10 max-lg:flex-1 lg:h-[min(50px,5.6svh)] lg:w-full ${prospect === i ? "shadow-[inset_0_-2px_0_#ff8058] lg:shadow-[inset_3px_0_0_#ff8058]" : "hover:shadow-[inset_3px_0_0_rgb(255_255_255/.35)]"}`} />)}
          </div>
        </div>

        {/* 6. By hand */}
        <div data-step="6" className="absolute inset-0">
          <div className={`${text} lg:bottom-auto lg:left-[5vw] lg:right-[5vw] lg:top-[104px] lg:grid lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-[5vw]`}>
            <h4 data-line className={`${title} lg:!text-[clamp(2.8rem,min(5.4vw,10svh),7rem)]`}>{words.hand.title}</h4><div data-line className={`${copy} lg:!mt-0 lg:pb-2`}>{words.hand.text}{go(7, words.hand.go)}</div>
          </div>
        </div>

        {/* 7. One campaign */}
        <div data-step="7" className="absolute inset-0">
          <ol data-fade="0.24" className="absolute grid grid-cols-4 text-[#1c0d06]" style={{ ...area("beam"), paddingInline: "var(--m)" }}>
            {chores.map((item) => <li key={item.stage} className="flex flex-col justify-center border-l border-[#1c0d06]/35 pl-2 pr-1 lg:justify-start lg:pl-[7%] lg:pr-[10%] lg:pt-[min(4vw,9svh)]"><p className="text-balance text-[12px] font-semibold leading-[1.15] tracking-[-.02em] lg:text-[clamp(1.2rem,2vw,2.3rem)]">{item.stage}</p><p className="mt-3 text-[15px] leading-6 max-lg:hidden">{item.detail}</p></li>)}
          </ol>
          <div className={`${text} lg:bottom-auto lg:left-[5vw] lg:right-[5vw] lg:top-[104px] lg:grid lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-[5vw]`}>
            <h4 data-line className={`${title} lg:!text-[clamp(2.8rem,min(5.4vw,10svh),7rem)]`}>{words.one.title}</h4><div data-line className={`${copy} lg:!mt-0 lg:pb-2`}>{words.one.text}{go(6, words.one.go)}</div>
          </div>
        </div>

        {/* 8. The queue */}
        <div data-step="8" className="absolute inset-0">
          <div className={`${text} lg:bottom-auto lg:left-[5vw] lg:right-[5vw] lg:top-[104px] lg:grid lg:grid-cols-[1.25fr_1fr] lg:items-start lg:gap-[5vw]`}>
            <h4 data-line className={`${title} lg:!text-[clamp(2.6rem,min(4.8vw,9svh),6.2rem)]`}>{words.queue.title}</h4>
            <div>
              <p data-line className={`${copy} max-lg:[@media(max-height:700px)_and_(orientation:portrait)]:hidden lg:!mt-1 [@media(max-height:519px)_and_(orientation:landscape)]:hidden`}>{words.queue.text}</p>
              <div data-line className="mt-3 flex items-center gap-3 lg:mt-5 [@media(max-height:519px)_and_(orientation:landscape)]:mt-1">
                <button type="button" onClick={() => control("main")} className="pointer-events-auto min-h-11 min-w-[104px] bg-[#ff8058] px-5 text-[13px] font-semibold text-[#1c0d06] transition-colors duration-300 hover:bg-[#ffa182]">{over ? "Start again" : run === "running" ? "Pause" : run === "paused" ? "Resume" : "Start"}</button>
                <button type="button" onClick={() => control("cancel")} disabled={over || run === "waiting"} className="pointer-events-auto min-h-11 border border-white/30 px-5 text-[13px] font-medium transition-colors duration-300 enabled:hover:border-white/70 disabled:opacity-40">Cancel</button>
                <p aria-live="polite" className="text-[13px] tabular-nums text-[#a9b0b8]">{accepted} of {CHOSEN} accepted</p>
              </div>
              <p data-line className={`${note} [@media(max-height:519px)_and_(orientation:landscape)]:!mt-1`}>{words.queue.note}</p>
            </div>
          </div>
        </div>

        {/* 9. The whole workflow */}
        <div data-step="9" className="absolute inset-0">
          <ol data-fade="0.28" className="absolute flex flex-col lg:flex-row" style={area("lines")}>
            {workflow.map((item, i) => <li key={item.name} className={`flex-1 border-t border-white/15 lg:border-l lg:border-t-0 ${i === 6 ? "lg:border-[#ff8058]" : ""}`}>
              <button type="button" onClick={() => onStep(item.at)} className={`pointer-events-auto flex h-full w-[52%] items-center text-left text-[12px] leading-[1.15] transition-colors duration-300 hover:text-white lg:h-[64px] lg:w-full lg:items-start lg:px-3 lg:text-[clamp(.85rem,1.12vw,1.2rem)] lg:leading-[1.2] ${i === 6 ? "font-semibold text-[#ff9a78]" : "text-[#d5d9dd]"}`}><span className="lg:max-w-[12ch]">{item.name}</span></button>
            </li>)}
          </ol>
          {businesses.slice(CHOSEN).map((item, i) => <p key={item.name} data-fade="0.28" className="absolute hidden -translate-y-1/2 whitespace-nowrap pl-3 text-[13px] text-[#a9b0b8] lg:block" style={{ left: `calc(var(--lines-x) + var(--lines-w) / 7 * ${item.until})`, top: `calc(var(--lines-y) + 80px + (var(--lines-h) - 92px) / 8 * ${CHOSEN + i})` }}>{item.short}: {item.brief.toLowerCase()}</p>)}
          <div className={`${text} lg:bottom-auto lg:left-[5vw] lg:right-[5vw] lg:top-[104px] lg:grid lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-[5vw]`}>
            <h4 data-line className={`${title} lg:!text-[clamp(2.6rem,min(4.8vw,9svh),6.2rem)]`}>{words.whole.title}</h4><p data-line className={`${copy} lg:!mt-0 lg:pb-2`}>{words.whole.text}</p>
          </div>
        </div>

        {/* 10. The software */}
        <div data-step="10" className="absolute inset-0">
          <div data-fade="0.26" className="absolute overflow-hidden bg-[#eef4fb]" style={area("product")}>{screens.map((item, i) => <Capture key={item.name} screen={item.screen} shown={screen === i} />)}</div>
          <div className={`${text} lg:bottom-[132px] lg:left-[5vw] lg:top-[104px] lg:flex lg:w-[25%] lg:flex-col`}>
            <h4 data-line className={`${title} max-lg:[@media(max-height:700px)_and_(orientation:portrait)]:!text-[1.3rem] lg:!text-[clamp(1.7rem,min(2.6vw,5svh),3.3rem)]`}>{words.product.title}</h4>
            <div data-line role="group" aria-label="Screens of the software" className="mt-3 flex flex-wrap gap-x-4 lg:mt-auto lg:block [@media(max-height:519px)_and_(orientation:landscape)]:mt-1">
              {screens.map((item, i) => <button key={item.name} type="button" aria-pressed={screen === i} onClick={() => setScreen(i)} className={`${option} ${chosen(screen === i)} text-[13px] lg:block lg:w-full lg:text-base [@media(max-height:519px)_and_(orientation:landscape)]:!min-h-9`}>{item.name}</button>)}
            </div>
            <p data-line className={`${note} [@media(max-height:519px)_and_(orientation:landscape)]:hidden`}>{words.product.note}</p>
          </div>
        </div>

        {/* 11. The conclusion */}
        <div data-step="11" className="absolute inset-0">
          <div className={`${text} lg:bottom-[132px] lg:left-[5vw] lg:top-[104px] lg:flex lg:w-[42%] lg:flex-col lg:justify-between`}>
            <p className="text-[clamp(1.35rem,6.5vw,3rem)] font-medium leading-[1.06] tracking-[-.045em] lg:text-[clamp(2.4rem,min(4.1vw,8svh),5.4rem)] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.45rem]">{words.end.map((line) => <span key={line} data-line className="block">{line} </span>)}</p>
            <div>
              <p data-line className={`${copy} max-lg:[@media(max-height:700px)]:hidden [@media(max-height:519px)_and_(orientation:landscape)]:hidden`}>{project.introduction}</p>
              <ul className="sr-only">{project.technologies.map((item) => <li key={item}>{item}</li>)}</ul>
              <div data-line className="mt-4 lg:mt-7 [@media(max-height:519px)_and_(orientation:landscape)]:mt-2"><button type="button" onClick={onExplore} aria-haspopup="dialog" aria-label={`Explore project: ${project.name}`} className={button}>Explore project<Arrow /></button></div>
            </div>
          </div>
        </div>

        <nav aria-label="Parts of Insight" style={{ opacity: "var(--inside)" }} className="absolute inset-x-5 bottom-[104px] z-10 flex justify-between gap-x-4 sm:inset-x-8 sm:justify-start sm:gap-x-8 lg:inset-x-[5vw] lg:bottom-[80px] [@media(max-height:519px)_and_(orientation:landscape)]:hidden">
          {acts.map((act) => { const on = current >= act.at && current <= act.to; return <button key={act.name} type="button" onClick={() => onStep(act.at)} aria-current={on ? "step" : undefined} className={`pointer-events-auto flex min-h-9 items-center text-[12px] transition-colors duration-300 lg:text-[13px] ${on ? "text-[#ff9a78]" : "text-[#a9b0b8] hover:text-[#f1eee8]"}`}>{act.name}</button>; })}
        </nav>
      </div>
    </article>
  );
}
