"use client";

import { Newsreader } from "next/font/google";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from "react";
import type { Project } from "../projectsData";
import { clamp, smooth } from "../shapes";
import { arrange, tones, type Disc, type Layout } from "./layout";
import { answer, concern, details, fields, form, FORM, journey, LAST, levels, light, parts, rings, screens, SHOT, words } from "./story";

/** The person's own words have a voice of their own; what the software makes of them is set in the site's typeface. */
const voice = Newsreader({ subsets: ["latin"], weight: ["400"], display: "swap", preload: false });

export type MediguideHandle = {
  /** `offset` runs from -1, not yet arrived, through 0 to 1, gone. */
  move: (offset: number, step: number, width: number, height: number) => void;
};
type Props = {
  ref: Ref<MediguideHandle>;
  project: Project;
  /** False while nothing here should move by itself. */
  playing: boolean;
  reducedMotion: boolean;
  onStep: (step: number) => void;
  onExplore: () => void;
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const CLAY = [205, 133, 104];
const spoken = concern.flatMap((piece) => (typeof piece === "string" ? piece : piece.say).split(" ")).length;
const phrases = concern.filter((piece) => typeof piece !== "string").sort((a, b) => a.detail - b.detail).map((piece) => piece.say.replace(/[.,]$/, ""));

// Written out in full, because Tailwind only finds complete class names.
const text = "absolute inset-x-5 bottom-[150px] sm:inset-x-8 lg:inset-x-auto [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[62px] [@media(max-height:519px)_and_(orientation:landscape)]:right-[53%]";
const title = "text-balance text-[clamp(1.6rem,7vw,2.7rem)] font-medium leading-[1.05] tracking-[-.04em] lg:text-[clamp(2.1rem,min(3.4vw,6.6svh),4.3rem)] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.4rem]";
const copy = "mt-3 max-w-[44ch] text-pretty text-[13px] leading-5 text-[var(--soft)] lg:mt-5 lg:text-[clamp(.95rem,1.1vw,1.15rem)] lg:leading-[1.65]";
const note = "mt-2 max-w-[56ch] text-pretty text-[11px] leading-4 text-[var(--soft)] lg:mt-4 lg:text-[13px] lg:leading-5";
const button = "pointer-events-auto group inline-flex min-h-12 items-center gap-4 rounded-full px-7 text-[13px] font-semibold transition-colors duration-300";
const option = "pointer-events-auto min-h-11 text-left transition-colors duration-300";
const picked = (on: boolean) => (on ? "text-[var(--ink)]" : "text-[var(--soft)] hover:text-[var(--ink)]");
const NIGHT = { "--ink": "#f4ecdf", "--soft": "#b8c6d1", "--mark": "#9fd6d8", color: "#f4ecdf" } as CSSProperties;
const MORNING = { "--ink": "#14263a", "--soft": "#475b6d", "--mark": "#22696f", color: "#14263a" } as CSSProperties;

const Arrow = ({ down }: { down?: boolean }) => <span aria-hidden="true" className={`transition-transform duration-300 ${down ? "group-hover:translate-y-0.5" : "group-hover:translate-x-1"}`}>{down ? "↓" : "→"}</span>;
/** The small light that marks the chosen line. */
const Light = ({ on }: { on: boolean }) => <span aria-hidden="true" className={`block h-2.5 w-2.5 shrink-0 rounded-full border border-[var(--mark)] transition-[background-color,transform] duration-500 motion-reduce:transition-none ${on ? "scale-125 bg-[var(--mark)]" : "scale-75 bg-transparent"}`} />;

/** Where an element rests inside the room, whatever moves it for the moment. */
function spot(element: HTMLElement, room: HTMLElement) {
  let x = 0, y = 0;
  for (let node: HTMLElement | null = element; node && node !== room; node = node.offsetParent as HTMLElement | null) { x += node.offsetLeft; y += node.offsetTop; }
  return [x, y] as const;
}
type Flight = { x: number; y: number; scale: number };
type Plan = { key: string; layout: Layout; flights: Flight[] };

/** MediGuide AI: one small light, from a concern at night to a clear next step in the morning. */
export default function MediguideStory({ ref, project, playing, reducedMotion, onStep, onExplore }: Props) {
  const root = useRef<HTMLElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const discs = useRef<(SVGCircleElement | null)[]>([]);
  const curves = useRef<(SVGPathElement | null)[]>([]);
  const lines = useRef<(SVGTextElement | null)[]>([]);
  const path = useRef<SVGPathElement>(null);
  const wordsSpoken = useRef<(HTMLSpanElement | null)[]>([]);
  const said = useRef<(HTMLSpanElement | null)[]>([]);
  const slots = useRef<(HTMLSpanElement | null)[]>([]);
  const sentence = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  const last = useRef<[number, number, number, number] | null>(null);
  const plan = useRef<Plan | null>(null);
  /** What the visitor chose, reached gradually: the level of urgency and the ring in question. */
  const now = useRef({ level: 0, rings: [1, 0, 0] });
  const [current, setCurrent] = useState(-1);
  const [field, setField] = useState(0);
  const [ring, setRing] = useState(0);
  const [part, setPart] = useState(0);
  const [level, setLevel] = useState(0);
  const [screen, setScreen] = useState(0);

  const measure = useCallback((W: number, H: number): Plan => {
    const size = parseFloat(getComputedStyle(sentence.current!).fontSize);
    const [x, y] = spot(end.current!, room.current!);
    const layout = arrange(W, H, [x + end.current!.offsetWidth / 2, y + end.current!.offsetHeight / 2, size * 0.115]);
    const flights = said.current.map((phrase, i) => {
      const slot = slots.current[i];
      if (!phrase || !slot) return { x: 0, y: 0, scale: 1 };
      const [fromX, fromY] = spot(phrase, room.current!), [toX, toY] = spot(slot, room.current!);
      return { x: toX - fromX, y: toY - fromY, scale: parseFloat(getComputedStyle(slot).fontSize) / size };
    });
    const set = (name: string, value: number) => root.current!.style.setProperty(name, `${value.toFixed(2)}px`);
    for (const name of ["sheet", "product"] as const) ["x", "y", "w", "h"].forEach((side, i) => set(`--${name}-${side}`, layout[name][i]));
    for (const name of ["edge", "rim", "stations"] as const) layout[name].forEach(([left, top], i) => { set(`--${name}-${i}-x`, left); set(`--${name}-${i}-y`, top); });
    set("--station", layout.discs[7][0][2]);
    // The words along the rings.
    const [cx, cy, outer] = layout.discs[4][0], type = clamp(outer * 0.05, 9.5, 17);
    [2, 1, 0].forEach((disc, i) => {
      const r = layout.discs[4][disc][2] - type * 1.8, around = Math.PI * 2 * r, line = lines.current[i];
      const arc = around / (rings[i].arc.length * 0.56) < 8.6 ? rings[i].brief : rings[i].arc, length = arc.length + 1;
      const times = Math.max(1, Math.round(around / (length * type * 0.56)));
      curves.current[i]?.setAttribute("d", `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r}`);
      if (!line) return;
      line.firstElementChild!.textContent = `${arc}\u00a0`.repeat(times);
      line.setAttribute("font-size", String(clamp(around / (length * times * 0.56), type * 0.92, type * 1.3)));
      line.firstElementChild!.setAttribute("textLength", String(around * 0.995));
      line.style.transformOrigin = `${cx}px ${cy}px`;
    });
    const [a, b, c, d] = layout.stations;
    path.current?.setAttribute("d", `M ${a} C ${a[0] + (b[0] - a[0]) * 0.4} ${a[1] + (b[1] - a[1]) * 0.55}, ${b[0] - (c[0] - a[0]) * 0.17} ${b[1] - (c[1] - a[1]) * 0.17}, ${b} S ${c[0] - (d[0] - b[0]) * 0.17} ${c[1] - (d[1] - b[1]) * 0.17}, ${c} S ${d[0] - (d[0] - c[0]) * 0.4} ${d[1] - (d[1] - c[1]) * 0.2}, ${d}`);
    return { key: `${W}/${H}`, layout, flights };
  }, []);

  const draw = useCallback(() => {
    if (!last.current || !root.current || !room.current || !sky.current) return;
    const [offset, step, W, H] = last.current;
    const shown = offset > -0.88 && offset < 0.56;
    room.current.style.visibility = shown ? "visible" : "hidden";
    setCurrent(shown ? Math.round(step) : -1);
    if (!shown) return;
    if (plan.current?.key !== `${W}/${H}`) plan.current = measure(W, H);
    const { layout, flights } = plan.current;

    // The room opens as one growing circle and closes into the light it ended with.
    const [ex, ey] = offset < 0 ? [W / 2, H] : [layout.discs[LAST][3][0], layout.discs[LAST][3][1]];
    const open = offset < 0 ? smooth((offset + 0.86) / 0.48) : 1 - smooth((offset - 0.13) / 0.4);
    room.current.style.clipPath = open < 1 ? `circle(${open * Math.hypot(Math.max(ex, W - ex), Math.max(ey, H - ey))}px at ${ex}px ${ey}px)` : "none";
    const inside = offset < 0 ? smooth((offset + 0.5) / 0.4) : 1 - smooth((offset - 0.03) / 0.2);
    root.current.style.setProperty("--inside", String(inside));

    const k = Math.min(Math.floor(step), LAST - 1), t = step - k;
    const from = tones[k], to = tones[k + 1], hue = smooth(t * 1.35 - 0.1);
    const colour = (n: number, lift = 0, clay = 0) => `rgb(${[0, 1, 2].map((c) => Math.round(mix(mix(from[n][c], to[n][c], hue) + lift, CLAY[c], clay))).join(" ")})`;
    sky.current.style.background = `linear-gradient(${colour(0)}, ${colour(1)})`;
    const guiding = smooth(1 - Math.abs(step - 6) * 1.8), reading = smooth(1 - Math.abs(step - 4) * 2.2), { level: urgent, rings: lit } = now.current;
    discs.current.forEach((element, i) => {
      if (!element) return;
      const p = smooth(t * 1.24 - i * 0.08);
      const pose = layout.discs[k][i].map((value, n) => mix(value, layout.discs[k + 1][i][n], p)) as Disc;
      // The more urgent the level, the wider and warmer the circles around it.
      if (guiding) pose[2] = mix(pose[2], layout.discs[6][3][2] * (1 + (3 - i) * (0.05 + urgent * 0.055)), guiding);
      element.setAttribute("cx", String(pose[0]));
      element.setAttribute("cy", String(pose[1]));
      element.setAttribute("r", String(Math.max(0, pose[2])));
      element.setAttribute("opacity", String(pose[3]));
      element.setAttribute("fill", colour(i + 2, i < 3 ? lit[2 - i] * 17 * reading : 0, i < 3 ? guiding * (urgent / 3) * (0.2 + i * 0.16) : 0));
    });
    root.current.style.setProperty("--arcs", String(reading * inside));
    const track = smooth((step - 6.62) / 0.4) * (1 - smooth((step - 7.05) / 0.25));
    if (path.current) { path.current.style.strokeDashoffset = String(1 - smooth((step - 6.62) / 0.4)); path.current.style.opacity = String(track * inside); }

    // The concern is spoken word by word; then its phrases travel to the details they become.
    const speaking = step > 0.5 && step < 2.5;
    sentence.current!.style.visibility = speaking ? "inherit" : "hidden";
    if (speaking) {
      sentence.current!.style.setProperty("--under", `${smooth((step - 1.03) / 0.16) * (1 - smooth((step - 1.5) / 0.3)) * 100}%`);
      const rest = 1 - smooth((step - 1.06) / 0.24);
      wordsSpoken.current.forEach((word, n) => { if (word) word.style.opacity = String(smooth((step - 0.58 - (n / spoken) * 0.33) / 0.08) * (word.dataset.kept === undefined ? rest : 1) * inside); });
      const leaving = 1 - smooth((step - 2.04) / 0.26);
      said.current.forEach((phrase, i) => {
        if (!phrase) return;
        const p = smooth((step - 1.2 - i * 0.05) / 0.52), flight = flights[i];
        phrase.style.transform = p ? `translate3d(${flight.x * p}px, ${flight.y * p}px, 0) scale(${mix(1, flight.scale, p)})` : "none";
        phrase.style.opacity = String(leaving);
      });
    }

    root.current.querySelectorAll<HTMLElement>("[data-step]").forEach((element) => {
      const away = step - Number(element.dataset.step);
      const visible = Math.abs(away) < 0.5;
      element.style.visibility = visible ? "inherit" : "hidden";
      if (!visible) return;
      element.querySelectorAll<HTMLElement>("[data-line]").forEach((line, n) => {
        const gone = smooth((Math.abs(away) - 0.05 - (away < 0 ? (6 - Math.min(n, 6)) * 0.016 : 0)) / 0.27);
        line.style.opacity = String((1 - gone) * inside);
        line.style.transform = gone && away < 0 ? `translate3d(0, ${gone * 16}px, 0)` : "none";
      });
    });
  }, [measure]);

  useImperativeHandle(ref, () => ({ move(...place) { last.current = place; draw(); } }), [draw]);

  // The serif arrives a moment after the page and changes where the words stand.
  useEffect(() => {
    const again = () => { plan.current = null; draw(); };
    document.fonts.addEventListener("loadingdone", again);
    return () => document.fonts.removeEventListener("loadingdone", again);
  }, [draw]);

  useEffect(() => {
    const goal = rings.map((_, i) => (i === ring ? 1 : 0)), state = now.current;
    if (reducedMotion) { state.level = level; state.rings = goal; draw(); return; }
    let frame = 0;
    const tick = () => {
      state.level = mix(state.level, level, 0.12);
      state.rings = state.rings.map((value, i) => mix(value, goal[i], 0.14));
      const close = Math.abs(state.level - level) < 0.004 && state.rings.every((value, i) => Math.abs(value - goal[i]) < 0.01);
      if (close) { state.level = level; state.rings = goal; }
      draw();
      if (!close) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [level, ring, reducedMotion, draw]);

  const at = (name: string, i: number) => ({ left: `var(--${name}-${i}-x)`, top: `var(--${name}-${i}-y)` });
  const area = (name: string) => ({ left: `var(--${name}-x)`, top: `var(--${name}-y)`, width: `var(--${name}-w)`, height: `var(--${name}-h)` });
  /** Brings the chosen part of the form to the middle of its frame. */
  const camera = (size: "wide" | "narrow") => {
    const [width, height] = FORM[size], [top, tall] = fields[field][size], unit = 100 / width;
    return `translateY(clamp(${(-height * unit).toFixed(2)}cqw + 100cqh, 50cqh - ${((top + tall / 2) * unit).toFixed(2)}cqw, 0px))`;
  };
  const phase = light(current) ? MORNING : NIGHT;
  let count = 0;

  return (
    <article ref={root} aria-labelledby={`project-${project.id}-name`} className="pointer-events-none absolute inset-0 z-[12] overflow-hidden">
      <div ref={room} style={{ visibility: "hidden" }} className="absolute inset-0 overflow-hidden">
        <div ref={sky} aria-hidden="true" className="absolute inset-0" />
        <svg aria-hidden="true" className="absolute inset-0 h-full w-full overflow-hidden">
          <defs>{rings.map((item, i) => <path key={item.name} id={`mediguide-ring-${i}`} ref={(node) => { curves.current[i] = node; }} />)}</defs>
          <path ref={path} pathLength={1} fill="none" stroke="#2f7f86" strokeWidth="1.5" strokeDasharray="1" style={{ opacity: 0 }} />
          {[0, 1, 2, 3].map((i) => <circle key={i} ref={(node) => { discs.current[i] = node; }} onClick={current === 4 && i < 3 ? () => setRing(2 - i) : undefined} className={current === 4 && i < 3 ? "pointer-events-auto cursor-pointer" : ""} />)}
          <g style={{ opacity: "var(--arcs)", visibility: current === 4 ? "inherit" : "hidden" }}>
            {rings.map((item, i) => <text key={item.name} ref={(node) => { lines.current[i] = node; }} fill={ring === i ? "#f4ecdf" : "#a9bcc8"} style={{ animationPlayState: playing && current === 4 ? "running" : "paused" }}
              className={`transition-[fill] duration-500 motion-reduce:animate-none ${i % 2 ? "animate-[spin_260s_linear_infinite_reverse]" : "animate-[spin_220s_linear_infinite]"}`}><textPath href={`#mediguide-ring-${i}`} lengthAdjust="spacing" /></text>)}
          </g>
        </svg>

        {/* 1 and 2. The concern, in one piece for both steps. */}
        <div ref={sentence} style={{ ...NIGHT, visibility: "hidden" }} className={`${voice.className} absolute inset-x-5 top-[clamp(96px,17svh,160px)] text-[clamp(1.75rem,min(7.9vw,5.4svh),3.4rem)] leading-[1.24] tracking-[-.02em] sm:inset-x-8 lg:left-[5vw] lg:right-[14vw] lg:top-[20svh] lg:text-[clamp(2.6rem,min(5.2vw,9.6svh),6.6rem)] lg:leading-[1.16] [@media(max-height:519px)_and_(orientation:landscape)]:top-[92px] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.9rem]`}>
          {concern.map((piece, index) => {
            const kept = typeof piece !== "string", list = (kept ? piece.say : piece).split(" ");
            const inner = list.map((word, n) => { const place = count++; return <span key={n} ref={(node) => { wordsSpoken.current[place] = node; }} data-kept={kept ? "" : undefined}>{word}{n < list.length - 1 && " "}</span>; });
            return kept ? <span key={piece.say}><span ref={(node) => { said.current[piece.detail] = node; }} className="inline-block origin-top-left whitespace-nowrap bg-[linear-gradient(#9fd6d8,#9fd6d8)] bg-[length:var(--under)_1.5px] bg-[position:0_94%] bg-no-repeat">{inner}</span> </span> : <span key={index}>{inner} </span>;
          })}<span ref={end} aria-hidden="true" className="inline-block h-[.7em] w-[.78em]" />
        </div>

        {/* 0. The project */}
        <div data-step="0" style={NIGHT} className="absolute inset-0 flex flex-col items-center justify-center px-5 pb-[150px] pt-[84px] text-center lg:pb-[17svh] [@media(max-height:519px)_and_(orientation:landscape)]:pb-[60px]">
          <p data-line className="flex items-center gap-3 text-xs text-[var(--soft)]"><span className="font-mono text-[var(--mark)]">{project.number}</span><span aria-hidden="true" className="h-1 w-1 rounded-full bg-current" /><span>{project.classification}</span></p>
          <h3 id={`project-${project.id}-name`} data-line className={`${voice.className} mt-4 text-[clamp(2.7rem,13.6vw,6rem)] uppercase leading-[.95] tracking-[-.035em] lg:mt-7 lg:text-[clamp(5rem,min(10.6vw,21svh),13rem)] [@media(max-height:519px)_and_(orientation:landscape)]:mt-1 [@media(max-height:519px)_and_(orientation:landscape)]:text-[3.6rem]`}>{project.name}</h3>
          <p data-line className="mt-5 max-w-[24ch] text-balance text-[clamp(1.15rem,5vw,1.6rem)] leading-[1.25] tracking-[-.02em] lg:mt-8 lg:max-w-none lg:text-[clamp(1.4rem,2vw,2.2rem)] [@media(max-height:519px)_and_(orientation:landscape)]:mt-1 [@media(max-height:519px)_and_(orientation:landscape)]:max-w-none">{words.line}</p>
          <p data-line className="mt-3 max-w-[42ch] text-balance text-[13px] leading-5 text-[var(--soft)] lg:mt-4 lg:max-w-none lg:text-base [@media(max-height:519px)_and_(orientation:landscape)]:max-w-none [@media(max-height:519px)_and_(orientation:landscape)]:mt-1">{project.category}</p>
          <div data-line className="mt-7 lg:mt-10 [@media(max-height:519px)_and_(orientation:landscape)]:mt-3"><button type="button" onClick={() => onStep(1)} className={`${button} bg-[#f4ecdf] text-[#14263a] hover:bg-white`}>Begin with a concern<Arrow down /></button></div>
        </div>

        {/* 1. A concern */}
        <div data-step="1" style={NIGHT} className="absolute inset-0">
          <h4 data-line className="absolute bottom-[156px] left-5 text-[13px] text-[var(--soft)] sm:left-8 lg:bottom-[136px] lg:left-[5vw] lg:text-base [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[66px]">{words.example}</h4>
        </div>

        {/* 2. The same words, as details */}
        <div data-step="2" style={NIGHT} className="absolute inset-0">
          <ul className="absolute inset-x-5 top-[84px] flex flex-col sm:inset-x-8 lg:bottom-[132px] lg:left-[42%] lg:right-[5vw] lg:top-[104px] [@media(max-height:519px)_and_(orientation:landscape)]:left-[50%] [@media(max-height:519px)_and_(orientation:landscape)]:top-[86px]">
            {details.map((item, i) => <li key={item.value} className="flex h-[min(54px,7.4svh)] items-center gap-3 sm:h-[8.4svh] lg:h-auto lg:flex-1 lg:gap-[1.6vw] [@media(max-height:519px)_and_(orientation:landscape)]:!h-[38px]">
              <span ref={(node) => { slots.current[i] = node; }} aria-hidden="true" className={`${voice.className} whitespace-nowrap text-[16px] leading-[1.24] opacity-0 sm:text-[26px] [@media(max-height:519px)_and_(orientation:landscape)]:text-[16px] lg:text-[clamp(1.2rem,1.75vw,2rem)] lg:leading-[1.16]`}>{phrases[i]}</span>
              <span data-line aria-hidden="true" className="h-px min-w-3 flex-1 bg-[var(--mark)]" />
              <span data-line className="w-[36%] text-right lg:w-[34%] lg:text-left"><span className="block text-[11px] leading-4 text-[var(--soft)] lg:text-sm">{item.field}</span><span className="block text-[15px] font-medium leading-5 tracking-[-.01em] sm:text-[22px] sm:leading-7 [@media(max-height:519px)_and_(orientation:landscape)]:text-[15px] [@media(max-height:519px)_and_(orientation:landscape)]:leading-5 lg:mt-0.5 lg:text-[clamp(1.2rem,1.7vw,1.95rem)] lg:leading-[1.2]">{item.value}</span></span>
            </li>)}
          </ul>
          <div className={`${text} lg:left-[5vw] lg:top-[104px] lg:w-[29%]`}>
            <h4 data-line className={title}>{words.understand.title}</h4>
            <p data-line className={copy}>{words.understand.text}</p>
          </div>
        </div>

        {/* 3. The form */}
        <div data-step="3" style={NIGHT} className="absolute inset-0">
          <div data-line className="absolute overflow-hidden rounded-[14px] bg-[#faf8f6] [container-type:size] lg:rounded-[22px]" style={area("sheet")}>
            {/* eslint-disable @next/next/no-img-element -- the captures are supplied ready-sized */}
            {(["wide", "narrow"] as const).map((size) => <div key={size} style={{ transform: camera(size) }} className={`absolute inset-x-0 top-0 transition-transform duration-[1100ms] ease-[cubic-bezier(.45,0,.15,1)] motion-reduce:transition-none ${size === "wide" ? "max-sm:hidden max-lg:[@media(max-height:519px)_and_(orientation:landscape)]:hidden" : "sm:hidden max-lg:[@media(max-height:519px)_and_(orientation:landscape)]:block"}`}>
              <img src={form[size]} alt={form.alt} width={FORM[size][0] * 2} height={FORM[size][1] * 2} loading="lazy" decoding="async" className="block h-auto w-full" />
              <span aria-hidden="true" className="absolute left-[1%] w-[3px] rounded-full bg-[#2f7f86] transition-[top,height] duration-[1100ms] ease-[cubic-bezier(.45,0,.15,1)] motion-reduce:transition-none" style={{ top: `${(fields[field][size][0] / FORM[size][1]) * 100}%`, height: `${(fields[field][size][1] / FORM[size][1]) * 100}%` }} />
            </div>)}
          </div>
          <div className={`${text} lg:bottom-[132px] lg:left-[5vw] lg:top-[104px] lg:flex lg:w-[33%] lg:flex-col`}>
            <h4 data-line className={title}>{words.form.title}</h4>
            <div data-line role="group" aria-label="Parts of the form" className="mt-2 grid grid-cols-2 gap-x-4 lg:mt-auto lg:block">
              {fields.map((item, i) => <button key={item.name} type="button" aria-pressed={field === i} onClick={() => setField(i)} className={`${option} ${picked(field === i)} flex items-center gap-3 text-[13px] lg:w-full lg:text-[clamp(1rem,1.35vw,1.5rem)] max-lg:[@media(max-height:700px)]:min-h-9`}><Light on={field === i} />{item.name}</button>)}
            </div>
            <p data-line aria-live="polite" className={`${copy} min-h-10 !mt-1 lg:!mt-4 lg:min-h-[5em] [@media(max-height:519px)_and_(orientation:landscape)]:min-h-0`}>{fields[field].text}</p>
            <p data-line className={`${note} max-lg:hidden lg:!mt-2`}>{words.form.note}</p>
          </div>
        </div>

        {/* 4. What is read together */}
        <div data-step="4" style={NIGHT} className="absolute inset-0">
          <div className={`${text} lg:bottom-[132px] lg:left-[5vw] lg:top-[104px] lg:flex lg:w-[36%] lg:flex-col`}>
            <h4 data-line className={title}>{words.process.title}</h4>
            <p data-line className={`${copy} max-lg:[@media(max-height:700px)]:hidden`}>{words.process.text}</p>
            <div data-line role="group" aria-label="What is read together" className="mt-2 lg:mt-auto">
              {rings.map((item, i) => <button key={item.name} type="button" aria-pressed={ring === i} onClick={() => setRing(i)} className={`${option} ${picked(ring === i)} flex w-full items-center gap-3 text-[14px] max-lg:min-h-9 lg:text-[clamp(1.1rem,1.6vw,1.8rem)]`}><Light on={ring === i} />{item.name}</button>)}
            </div>
            <p data-line aria-live="polite" className={`${copy} min-h-[60px] !mt-1 lg:!mt-4 lg:min-h-[6.6em] [@media(max-height:519px)_and_(orientation:landscape)]:min-h-0`}>{rings[ring].text}</p>
          </div>
        </div>

        {/* 5. The six parts */}
        <div data-step="5" style={MORNING} className="absolute inset-0">
          <div role="group" aria-label="Parts of the answer">
            {answer.map((item, i) => <button key={item.name} type="button" aria-pressed={part === i} onClick={() => setPart(i)} data-line style={at("edge", i)} className={`${option} ${picked(part === i)} absolute -ml-[5px] flex -translate-y-1/2 items-center gap-3 whitespace-nowrap pr-3 text-[15px] max-lg:min-h-9 lg:gap-5 lg:text-[clamp(1.05rem,1.5vw,1.7rem)] ${part === i ? "font-medium" : ""}`}><Light on={part === i} />{item.name}</button>)}
          </div>
          <div className={`${text} lg:bottom-[132px] lg:left-[5vw] lg:top-[104px] lg:flex lg:w-[24%] lg:flex-col lg:justify-center`}>
            <h4 data-line className={title}>{words.answer.title}</h4>
            <p data-line className={`${copy} max-lg:[@media(max-height:700px)]:hidden [@media(max-height:519px)_and_(orientation:landscape)]:hidden`}>{words.answer.text}</p>
            <p key={part} data-line className={`${voice.className} mt-4 min-h-[4em] text-[19px] leading-[1.32] tracking-[-.01em] lg:hidden [@media(max-height:519px)_and_(orientation:landscape)]:min-h-0`}>{answer[part].text}</p>
          </div>
          <p data-line aria-live="polite" className={`${voice.className} absolute right-[5vw] top-1/2 hidden w-[25vw] -translate-y-1/2 text-[clamp(1.5rem,2.3vw,2.7rem)] leading-[1.24] tracking-[-.02em] lg:block`}>{answer[part].text}</p>
        </div>

        {/* 6. The guidance */}
        <div data-step="6" style={MORNING} className="absolute inset-x-5 bottom-[150px] top-[84px] flex flex-col items-center justify-center text-center sm:inset-x-8 lg:inset-x-[5vw] lg:bottom-[132px] lg:top-[104px] [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[60px] [@media(max-height:519px)_and_(orientation:landscape)]:top-[78px]">
          <h4 data-line className="text-[14px] text-[var(--soft)] lg:text-lg">{words.guide.title}</h4>
          <div data-line aria-live="polite" className="flex min-h-[9.4em] w-full flex-col items-center justify-center text-[clamp(1.55rem,7.2vw,2.6rem)] lg:min-h-[5.4em] lg:text-[clamp(2.2rem,min(3.7vw,7svh),4.8rem)] [@media(max-height:519px)_and_(orientation:landscape)]:min-h-[3.6em] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.5rem]">
            <p key={level} className="transition-opacity duration-700 starting:opacity-0 motion-reduce:transition-none"><span className={`${voice.className} mx-auto block max-w-[17ch] text-balance leading-[1.12] tracking-[-.025em] lg:max-w-[19ch] [@media(max-height:519px)_and_(orientation:landscape)]:max-w-[34ch]`}>{levels[level].says}</span>
              <span className="mx-auto mt-3 block max-w-[34ch] text-[14px] leading-5 text-[var(--soft)] lg:mt-5 lg:max-w-none lg:text-lg">{levels[level].also}</span></p>
          </div>
          <div data-line role="group" aria-label="Levels of urgency" className="flex gap-1 lg:gap-3">
            {levels.map((item, i) => <button key={item.name} type="button" aria-pressed={level === i} onClick={() => setLevel(i)} className={`pointer-events-auto min-h-11 rounded-full px-3 text-[13px] transition-colors duration-500 sm:px-5 lg:px-6 lg:text-base ${level === i ? "bg-[#14263a] text-[#f8f4ec]" : "text-[#33485b] hover:bg-[#14263a]/10"}`}>{item.name}</button>)}
          </div>
          <p data-line className={`${note} text-balance lg:!mt-6 [@media(max-height:519px)_and_(orientation:landscape)]:max-w-none`}>{words.guide.note}</p>
        </div>

        {/* 7. The journey */}
        <div data-step="7" style={MORNING} className="absolute inset-0">
          <ol>
            {journey.map((item, i) => <li key={item.name} className="absolute" style={at("stations", i)}>
              <button type="button" onClick={() => onStep(item.at)} className="pointer-events-auto absolute flex -translate-y-1/2 items-center text-left max-lg:-ml-[34px] max-lg:min-h-[52px] max-lg:w-[58vw] max-lg:pl-[80px] lg:-translate-x-1/2 lg:-translate-y-[var(--station)] lg:flex-col lg:pt-[calc(var(--station)*2.7)] lg:text-center [@media(max-height:519px)_and_(orientation:landscape)]:!ml-0 [@media(max-height:519px)_and_(orientation:landscape)]:!w-[21vw] [@media(max-height:519px)_and_(orientation:landscape)]:-translate-x-1/2 [@media(max-height:519px)_and_(orientation:landscape)]:-translate-y-[22px] [@media(max-height:519px)_and_(orientation:landscape)]:!pl-0 [@media(max-height:519px)_and_(orientation:landscape)]:pt-[60px] [@media(max-height:519px)_and_(orientation:landscape)]:!justify-center [@media(max-height:519px)_and_(orientation:landscape)]:!text-center">
                <span data-line className="block lg:w-[19vw]"><span className={`${voice.className} block text-[22px] leading-6 tracking-[-.02em] lg:text-[clamp(1.7rem,2.6vw,3rem)] lg:leading-[1.1]`}>{item.name}</span><span className="block text-balance text-[12px] leading-4 text-[var(--soft)] max-lg:[@media(max-height:700px)_and_(orientation:portrait)]:hidden lg:mx-auto lg:mt-2 lg:max-w-[22ch] lg:text-[15px] lg:leading-6">{item.text}</span></span>
              </button>
            </li>)}
          </ol>
          <div className={`${text} lg:bottom-auto lg:left-[5vw] lg:top-[104px] lg:w-[44%] [@media(max-height:519px)_and_(orientation:landscape)]:!right-8`}>
            <h4 data-line className={`${title} lg:!text-[clamp(2.4rem,min(4.6vw,8.8svh),5.8rem)]`}>{words.journey.title}</h4>
            <p data-line className={copy}>{words.journey.text}</p>
          </div>
        </div>

        {/* 8. The software */}
        <div data-step="8" style={MORNING} className="absolute inset-0">
          <div data-line className="absolute overflow-hidden rounded-[12px] bg-[#faf8f6] shadow-[0_24px_70px_-30px_rgb(20_38_58/.45)] lg:rounded-[18px]" style={area("product")}>
            {screens.map((item, i) => <picture key={item.name}>
              <source media="(min-width: 1024px)" srcSet={item.shot.wide} width={SHOT.wide[0]} height={SHOT.wide[1]} />
              <img src={item.shot.narrow} alt={screen === i ? item.shot.alt : ""} aria-hidden={screen !== i} width={SHOT.narrow[0]} height={SHOT.narrow[1]} loading="lazy" decoding="async" className={`absolute inset-x-0 top-0 h-auto w-full transition-opacity duration-500 motion-reduce:transition-none ${screen === i ? "opacity-100" : "opacity-0"}`} />
            </picture>)}
            {/* eslint-enable @next/next/no-img-element */}
          </div>
          <div className={`${text} lg:bottom-[132px] lg:left-[67vw] lg:right-[5vw] lg:top-[104px] lg:flex lg:flex-col lg:justify-center`}>
            <h4 data-line className={title}>{words.product.title}</h4>
            <div data-line role="group" aria-label="Screens of MediGuide" className="mt-1 grid grid-cols-3 gap-x-3 lg:mt-[4svh] lg:block">
              {screens.map((item, i) => <button key={item.name} type="button" aria-pressed={screen === i} onClick={() => setScreen(i)} className={`${option} ${picked(screen === i)} flex items-center gap-2.5 text-[12px] leading-4 lg:w-full lg:gap-3 lg:text-[clamp(1rem,1.3vw,1.45rem)] max-lg:[@media(max-height:700px)]:min-h-9`}><Light on={screen === i} />{item.name}</button>)}
            </div>
            <p data-line className={note}>{words.product.note}</p>
          </div>
        </div>

        {/* 9. The conclusion */}
        <div data-step="9" style={MORNING} className="absolute inset-0">
          <ul aria-label="Technology">
            {project.technologies.map((item, i) => <li key={item} data-line style={at("rim", i)} className="absolute -ml-[5px] flex -translate-y-1/2 items-center gap-3 text-[14px] leading-4 max-lg:max-w-[46vw] lg:gap-5 lg:whitespace-nowrap lg:text-[clamp(1.05rem,1.5vw,1.7rem)] lg:leading-normal"><Light on />{item}</li>)}
          </ul>
          <div className={`${text} lg:bottom-[132px] lg:left-[5vw] lg:top-[104px] lg:flex lg:w-[43%] lg:flex-col lg:justify-between`}>
            <p data-line className={`${voice.className} text-balance text-[clamp(1.8rem,8.2vw,3.1rem)] leading-[1.06] tracking-[-.03em] lg:text-[clamp(2.8rem,min(5vw,9.6svh),6.6rem)] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.7rem]`}>{words.end}</p>
            <div>
              <p data-line className={`${copy} max-lg:[@media(max-height:700px)]:hidden`}>{words.caution}</p>
              <div data-line className="mt-4 lg:mt-7 [@media(max-height:519px)_and_(orientation:landscape)]:mt-3"><button type="button" onClick={onExplore} aria-haspopup="dialog" aria-label={`Explore project: ${project.name}`} className={`${button} bg-[#14263a] text-[#f8f4ec] hover:bg-[#22696f]`}>Explore project<Arrow /></button></div>
            </div>
          </div>
        </div>

        <nav aria-label="Parts of MediGuide AI" style={{ ...phase, opacity: "var(--inside)" }} className="absolute inset-x-5 bottom-[104px] z-10 flex justify-between gap-x-3 sm:justify-center sm:gap-x-9 lg:bottom-[80px] [@media(max-height:519px)_and_(orientation:landscape)]:hidden">
          {parts.map((item) => { const on = current >= item.at && current <= item.to; return <button key={item.name} type="button" onClick={() => onStep(item.at)} aria-current={on ? "step" : undefined} className={`pointer-events-auto flex min-h-9 items-center text-[12px] transition-colors duration-300 lg:text-[13px] ${on ? "text-[var(--mark)]" : "text-[var(--soft)] hover:text-[var(--ink)]"}`}>{item.name}</button>; })}
        </nav>
      </div>
    </article>
  );
}
