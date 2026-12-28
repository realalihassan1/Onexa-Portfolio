"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import type { Project } from "../projectsData";
import { clamp, smooth } from "../shapes";
import { arrange, onSheet, type Cell, type Pose } from "./layout";
import { controls, copied, fields, FORM, grounds, groups, LAST, media, NARROW, SHEET, slip, upload, WIDE, words, workflow, type Box, type Screen } from "./story";

export type MomentumHandle = {
  /** `offset` runs from -1, not yet arrived, through 0 to 1, gone; `along` is how far the record has been followed. */
  move: (offset: number, step: number, along: number, width: number, height: number) => void;
};
type Props = {
  ref: Ref<MomentumHandle>;
  project: Project;
  /** False while nothing here should move by itself. */
  playing: boolean;
  reducedMotion: boolean;
  onStep: (step: number) => void;
  onExplore: () => void;
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = <T extends readonly number[]>(a: T, b: T, t: number) => a.map((value, i) => mix(value, b[i], t)) as unknown as T;

// Written out in full, because Tailwind only finds complete class names.
const text = "absolute inset-x-5 bottom-[112px] sm:inset-x-8 lg:inset-x-auto [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[58px] [@media(max-height:519px)_and_(orientation:landscape)]:right-[56%]";
const middle = "lg:bottom-[124px] lg:top-[104px] lg:flex lg:flex-col lg:justify-center";
const title = "text-balance text-[clamp(1.75rem,7.8vw,2.9rem)] font-semibold leading-[1.02] tracking-[-.05em] lg:text-[clamp(2.5rem,min(4.3vw,8svh),5.4rem)] lg:leading-[.98] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.5rem]";
const copy = "mt-3 max-w-[46ch] text-pretty text-[13px] leading-5 lg:mt-6 lg:text-[clamp(.95rem,1.1vw,1.15rem)] lg:leading-[1.65]";
const note = "mt-3 text-[11px] leading-4 lg:mt-6 lg:text-xs";
const button = "pointer-events-auto group inline-flex min-h-12 items-center gap-5 bg-[#24508f] px-6 text-[13px] font-semibold text-white transition-colors duration-300 hover:bg-[#1a3c6e]";

/* eslint-disable @next/next/no-img-element -- the captures are supplied ready-sized */
const Capture = ({ screen, shown = true }: { screen: Screen; shown?: boolean }) => <picture>
  <source media="(min-width: 1024px)" srcSet={screen.wide} width={WIDE[0]} height={WIDE[1]} />
  <img src={screen.narrow} alt={shown ? screen.alt : ""} aria-hidden={!shown} width={NARROW[0]} height={NARROW[1]} loading="lazy" decoding="async" className={`absolute inset-x-0 top-0 h-auto w-full transition-opacity duration-500 motion-reduce:transition-none ${shown ? "opacity-100" : "opacity-0"}`} />
</picture>;

const total = copied.reduce((sum, row) => sum + row.join("").length + row.length * 5, 0) + slip.length + 26;
/** What has been typed after so many keystrokes, with one slip that has to be noticed and put right. */
function typed(keys: number) {
  let left = keys;
  let at = 0;
  const rows = copied.map((row, r) => row.map((value, c) => {
    if (left <= 0) return "";
    at = r * row.length + c;
    if (r === 0 && c === 0) {
      if (left <= slip.length + 12) { const shown = slip.slice(0, left); left = 0; return shown; }
      left -= slip.length + 12;
      if (left <= 2) { const shown = slip.slice(0, slip.length - left); left = 0; return shown; }
      left -= 2;
      const shown = value.slice(0, slip.length - 2 + left);
      left -= value.length - slip.length + 2 + 5;
      return shown;
    }
    const shown = value.slice(0, left);
    // A look back at the form before the next value.
    left -= value.length + 5;
    return shown;
  }));
  return { rows, at };
}

/** Copying forms by hand: one value, then the next. */
function Retyping({ playing, whole }: { playing: boolean; whole: boolean }) {
  const [keys, setKeys] = useState(0);
  useEffect(() => {
    // Set after the first drawing, which has to match the page as sent.
    if (whole) { setKeys(total); return; }
    if (!playing) return;
    const timer = window.setInterval(() => setKeys((n) => (n > total + 30 ? 0 : n + 1)), 95);
    return () => window.clearInterval(timer);
  }, [playing, whole]);
  const { rows, at } = typed(keys);
  return <div aria-hidden="true" className="grid h-full grid-cols-[1.5fr_.9fr_1.4fr_.9fr] grid-rows-[repeat(6,1fr)] border-l border-t border-white/15 text-[10px] leading-tight text-[#f0ebe0] lg:text-[clamp(13px,1.05vw,18px)]">
    {["Shop name", "Unit", "Business", "Status"].map((name) => <span key={name} className="flex items-center border-b border-r border-white/15 whitespace-nowrap bg-white/[.06] px-1 text-[#b5aea0] lg:px-4">{name}</span>)}
    {Array.from({ length: 20 }, (_, i) => {
      const value = rows[Math.floor(i / 4)]?.[i % 4] ?? "";
      const on = keys < total && i === at;
      return <span key={i} className={`flex min-w-0 items-center border-b border-r whitespace-nowrap border-white/15 px-1 lg:px-4 ${on ? "outline outline-2 -outline-offset-1 outline-[#8fb0e0]" : ""}`}>{value}{on && <span className="ml-px h-[1.1em] w-px bg-[#8fb0e0]" />}</span>;
    })}
  </div>;
}

/** Momentum International: one survey form is followed from the desk, through the reading, into a record, the real software and Excel. */
export default function MomentumStory({ ref, project, playing, reducedMotion, onStep, onExplore }: Props) {
  const root = useRef<HTMLElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const ink = useRef<HTMLImageElement>(null);
  const pile = useRef<(HTMLImageElement | null)[]>([]);
  const uploadScreen = useRef<HTMLDivElement>(null);
  const reviewScreen = useRef<HTMLDivElement>(null);
  const ledger = useRef<HTMLDivElement>(null);
  const record = useRef<HTMLDivElement>(null);
  const cells = useRef<(HTMLDivElement | null)[]>([]);
  const workbook = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(-1);
  const [control, setControl] = useState(0);
  const [group, setGroup] = useState(0);

  useImperativeHandle(ref, () => ({
    move(offset, step, along, width, height) {
      if (!root.current || !room.current || !grid.current || !sheet.current || !ink.current || !uploadScreen.current || !reviewScreen.current || !ledger.current || !record.current || !workbook.current) return;
      const gone = smooth((offset - 0.12) / 0.5);
      const shown = offset > -0.86 && gone < 1;
      room.current.style.visibility = shown ? "visible" : "hidden";
      setCurrent(shown ? Math.round(step) : -1);
      if (!shown) return;
      // The whole table passes from right to left, like a roll of paper.
      const arrived = smooth((offset + 0.85) / 0.5);
      const shift = (1 - arrived) * 100 - gone * 100;
      room.current.style.transform = shift ? `translate3d(${shift}%, 0, 0)` : "none";
      const k = Math.min(Math.floor(step), LAST - 1), t = step - k;
      room.current.style.setProperty("--ground", `rgb(${blend(grounds[k], grounds[k + 1], smooth(t)).map(Math.round).join(" ")})`);
      grid.current.style.transform = `translate3d(${-((step * width * 0.42) % 96)}px, 0, 0)`;

      const plan = arrange(width, height);
      const box = (element: HTMLElement, [x, y, w, h]: Box, opacity: number, dx = 0) => {
        element.style.visibility = opacity > 0.005 ? "inherit" : "hidden";
        if (opacity <= 0.005) return;
        element.style.opacity = String(opacity);
        element.style.transform = `translate3d(${x + dx}px, ${y}px, 0)`;
        element.style.width = `${w}px`;
        element.style.height = `${h}px`;
      };

      // The form.
      const on = step < 4;
      sheet.current.style.visibility = on ? "inherit" : "hidden";
      const [a, b] = [plan.sheet[Math.min(k, 4)], plan.sheet[Math.min(k + 1, 4)]];
      const pose: Pose = { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), width: mix(a.width, b.width, t), turn: mix(a.turn, b.turn, t) };
      if (on) {
        sheet.current.style.transform = `translate3d(${pose.x}px, ${pose.y}px, 0) scale(${pose.width / FORM[0]}) rotate(${pose.turn}deg)`;
        // On the upload screen, the screen's own picture of the form takes over.
        sheet.current.style.opacity = String(1 - smooth((0.12 - Math.abs(step - 2)) / 0.1));
        const heap = clamp(1.6 - Math.abs(step - 1) * 1.6);
        pile.current.forEach((page, i) => {
          if (!page) return;
          page.style.visibility = heap > 0 ? "inherit" : "hidden";
          page.style.transform = `translate(${[-38, 46, -14, 62][i] * heap}px, ${[34, 58, 88, 112][i] * heap}px) rotate(${[2.6, -3.4, 5, 1.2][i] * heap}deg)`;
        });
      }

      // Its answers, once they begin to be read.
      const lifted = step > 2.62 && step < 5.995;
      ink.current.style.visibility = lifted ? "hidden" : "inherit";
      cells.current.forEach((element, i) => {
        if (!element) return;
        element.style.visibility = lifted ? "inherit" : "hidden";
        if (!lifted) return;
        let cell: Cell;
        if (step < 3) {
          const area = onSheet(pose, i), rest = plan.cells[3][i];
          cell = { ...rest, box: area, hand: [0, 0, area[2] / fields[i].on[2], 1], outline: smooth((step - 2.7 - i * 0.012) / 0.12) };
        } else {
          // They leave one after another, in the order in which they are read.
          const from = plan.cells[Math.min(k, 5) as 3 | 4 | 5][i], to = plan.cells[Math.min(k + 1, 6) as 4 | 5 | 6][i], e = smooth(t * 1.55 - (i / 12) * 0.55);
          const late = smooth((e - 0.55) / 0.45), early = smooth(e / 0.4);
          const change = (p: number, q: number) => mix(p, q, q > p ? late : early);
          cell = {
            box: blend(from.box, to.box, e),
            label: [mix(from.label[0], to.label[0], e), mix(from.label[1], to.label[1], e), mix(from.label[2], to.label[2], e), change(from.label[3], to.label[3]), mix(from.label[4], to.label[3] ? to.label[4] : from.label[4], e)],
            hand: [mix(from.hand[0], to.hand[0], e), mix(from.hand[1], to.hand[1], e), to.hand[3] ? mix(from.hand[2], to.hand[2], e) : from.hand[2], change(from.hand[3], to.hand[3])],
            typed: [mix(from.typed[0], to.typed[0], e), mix(from.typed[1], to.typed[1], e), mix(from.typed[2], to.typed[2], e), change(from.typed[3], to.typed[3])],
            outline: mix(from.outline, to.outline, early), rule: mix(from.rule, to.rule, from.rule > to.rule ? early : late),
          };
        }
        const dx = k >= 4 && plan.travel ? -plan.travel * along * (k === 4 ? smooth(t) : 1 - smooth(t * 1.55 - (i / 12) * 0.55)) : 0;
        const away = step > 5 ? 1 - smooth((step - 5.9) / 0.08) : 1;
        const [outline, label, hand, value] = element.children as unknown as HTMLElement[];
        element.style.opacity = String(away);
        element.style.transform = `translate3d(${cell.box[0] + dx}px, ${cell.box[1]}px, 0)`;
        element.style.width = `${cell.box[2]}px`;
        element.style.height = `${cell.box[3]}px`;
        element.style.boxShadow = cell.rule ? `inset 0 -1px 0 rgb(34 33 30 / ${cell.rule * 0.2})` : "none";
        outline.style.opacity = String(cell.outline);
        label.style.opacity = String(cell.label[3]);
        label.style.width = `${cell.label[4]}px`;
        label.style.fontSize = `${cell.label[2]}px`;
        label.style.transform = `translate3d(${cell.label[0]}px, calc(${cell.label[1]}px - 50%), 0)`;
        hand.style.opacity = String(cell.hand[3]);
        hand.style.transform = `translate3d(${cell.hand[0]}px, ${cell.hand[1] - 10 * cell.hand[2]}px, 0) scale(${cell.hand[2]})`;
        value.style.opacity = String(cell.typed[3]);
        value.style.fontSize = `${cell.typed[2]}px`;
        value.style.transform = `translate3d(${cell.typed[0]}px, calc(${cell.typed[1]}px - 50%), 0)`;
      });
      box(ledger.current, [plan.ledger[0], plan.ledger[1], plan.ledger[2], plan.row], smooth(1 - Math.abs(step - 4) * 2.4));

      // The lines of the table are ruled as the columns arrive.
      const ruled = step < 5 ? smooth((step - 4.35) / 0.6) : 1 - smooth((step - 5.04) / 0.3);
      box(record.current, plan.record, clamp(ruled * 3), -plan.travel * along);
      record.current.style.setProperty("--ruled", String(ruled));
      record.current.style.setProperty("--head", `${plan.head}px`);

      // The software.
      const up = step < 2 ? smooth((step - 1.4) / 0.5) : 1 - smooth((step - 2.04) / 0.4);
      box(uploadScreen.current, plan.upload, up, step < 2 ? (1 - up) * width * 0.3 : -(1 - up) * width * 0.12);
      const review = step < 6 ? smooth((step - 5.3) / 0.5) : 1 - smooth((step - 6.04) / 0.45);
      box(reviewScreen.current, plan.review, review, step < 6 ? 0 : -(1 - review) * width * 0.4);

      // The workbook runs in along its own columns.
      const sheetIn = step < 7 ? smooth((step - 6.15) / 0.85) : 1, out = smooth((step - 7.05) / 0.6);
      workbook.current.style.visibility = sheetIn > 0 && out < 1 ? "inherit" : "hidden";
      workbook.current.style.transform = `translate3d(${(1 - sheetIn) * width * 1.15 - out * width * 1.2}px, 0, 0)`;

      // Words follow the same direction, the first line leading.
      root.current.querySelectorAll<HTMLElement>("[data-step]").forEach((element) => {
        const at = Number(element.dataset.step);
        const from = step - at;
        const visible = Math.abs(from) < 0.5;
        element.style.visibility = visible ? "inherit" : "hidden";
        if (!visible) return;
        element.querySelectorAll<HTMLElement>("[data-line]").forEach((line, n) => {
          const hidden = smooth((Math.abs(from) - 0.05 - (from < 0 ? n * 0.03 : 0)) / 0.32);
          line.style.opacity = String(1 - hidden);
          line.style.transform = hidden ? `translate3d(${(from < 0 ? 1 : -1) * hidden * (70 + n * 34)}px, 0, 0)` : "none";
        });
      });
    },
  }), []);

  const scale = `calc(var(--tall) / ${SHEET[1]})`;
  return (
    <article ref={root} aria-labelledby={`project-${project.id}-name`} className="pointer-events-none absolute inset-0 z-[12] overflow-hidden">
      <div ref={room} style={{ visibility: "hidden" }} className="absolute inset-0 overflow-hidden bg-[var(--ground)] text-[#22211e] shadow-[0_0_90px_rgb(0_0_0/.5)] [--ground:#efe9dd]">
        <div ref={grid} aria-hidden="true" className="absolute inset-y-0 -right-24 left-0 bg-[repeating-linear-gradient(90deg,rgb(128_120_102/.17)_0_1px,transparent_1px_96px)]" />

        <div aria-hidden="true" className="absolute inset-0">
          <div ref={sheet} className="absolute left-0 top-0 h-[1754px] w-[1240px] origin-top-left">
            {[3, 2, 1, 0].map((i) => <img key={i} ref={(node) => { pile.current[i] = node; }} src={media.print} alt="" width={FORM[0]} height={FORM[1]} loading="lazy" decoding="async" style={{ visibility: "hidden" }} className="absolute inset-0 bg-[#f4efe4] shadow-[0_0_0_2px_rgb(34_33_30/.14),0_30px_60px_-20px_rgb(20_18_12/.5)]" />)}
            <div className="absolute inset-0 bg-[#fdfbf6] shadow-[0_0_0_2px_rgb(34_33_30/.1),0_70px_120px_-50px_rgb(60_48_22/.6)]" />
            <img src={media.print} alt="" width={FORM[0]} height={FORM[1]} loading="lazy" decoding="async" className="absolute inset-0" />
            <img ref={ink} src={media.ink} alt="" width={FORM[0]} height={FORM[1]} loading="lazy" decoding="async" className="absolute inset-0" />
          </div>
        </div>
        <div ref={uploadScreen} style={{ visibility: "hidden" }} className="absolute left-0 top-0 overflow-hidden bg-white shadow-[0_0_0_1px_rgb(34_33_30/.12),0_50px_90px_-50px_rgb(60_48_22/.7)]"><Capture screen={upload} /></div>
        {/* Keeps the words and controls clear of whatever lies beneath. */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-[var(--ground)] via-[var(--ground)] via-72% to-transparent lg:h-[17%] lg:via-55% [@media(max-height:519px)_and_(orientation:landscape)]:h-[21%]" />

        <div ref={reviewScreen} style={{ visibility: "hidden" }} className="absolute left-0 top-0 overflow-hidden bg-white shadow-[0_60px_110px_-50px_rgb(0_0_0/.8)]">{controls.map((item, i) => <Capture key={item.name} screen={item.screen} shown={control === i} />)}</div>
        <div aria-hidden="true" className="absolute inset-0">
          <div ref={record} style={{ visibility: "hidden" }} className="absolute left-0 top-0">
            <span className="absolute inset-x-0 top-0 h-[var(--head)] origin-left bg-[#24508f]/10" style={{ transform: "scaleX(var(--ruled))" }} />
            {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={`absolute inset-x-0 h-px origin-left ${i < 3 ? "bg-[#22211e]/50" : "bg-[#22211e]/20"}`} style={{ top: i < 3 ? `calc(var(--head) * ${i})` : `calc(var(--head) * 2 + (100% - var(--head) * 2) * ${(i - 2) / 3})`, transform: "scaleX(var(--ruled))" }} />)}
            {[...fields, null].map((_, i) => <span key={i} className="absolute inset-y-0 w-px origin-top bg-[#22211e]/20" style={{ left: `${(fields.slice(0, i).reduce((sum, item) => sum + item.share, 0) / fields.reduce((sum, item) => sum + item.share, 0)) * 100}%`, transform: "scaleY(var(--ruled))" }} />)}
          </div>
          <div ref={ledger} style={{ visibility: "hidden" }} className="absolute left-0 top-0 border-b border-[#22211e]/60 text-[10px] text-[#5f5a50] lg:text-xs">
            {[["Heading", "0"], ["On the form", "40%"], ["As data", "73%"]].map(([name, left]) => <span key={name} className="absolute top-1/2 -translate-y-1/2" style={{ left }}>{name}</span>)}
          </div>
          {fields.map((item, i) => <div key={item.label} ref={(node) => { cells.current[i] = node; }} style={{ visibility: "hidden" }} className="absolute left-0 top-0">
            <span className={`absolute inset-0 border-2 ${item.value ? "border-[#24508f] bg-[#24508f]/[.07]" : "border-dashed border-[#9a4f2c] bg-[#9a4f2c]/[.06]"}`} />
            <span className="absolute left-0 top-0 leading-[1.15] text-[#5f5a50]">{item.label}</span>
            <span className="absolute left-0 top-0 h-[92px] origin-top-left bg-no-repeat" style={{ width: Math.min(item.on[2], 480), backgroundImage: `url(${media.ink})`, backgroundPosition: `${-item.on[0]}px ${10 - item.on[1]}px` }} />
            <span className={`absolute left-0 top-0 whitespace-nowrap font-medium leading-none ${item.value ? "text-[#1c3f73]" : "text-[#9a4f2c]"}`}>{item.value || "—"}</span>
          </div>)}
        </div>

        {/* 0. The project */}
        <div data-step="0" className="absolute inset-0">
          <div className="absolute inset-x-5 top-[92px] sm:inset-x-8 lg:inset-x-[5vw] lg:top-[104px] [@media(max-height:519px)_and_(orientation:landscape)]:top-[80px]">
            <p data-line className="flex items-center gap-3 text-xs text-[#5f5a50]"><span className="font-mono">{project.number}</span><span aria-hidden="true" className="h-px w-6 bg-current" /><span>{project.classification}</span></p>
            <h3 id={`project-${project.id}-name`} className="mt-3 font-semibold uppercase leading-[.86] tracking-[-.065em] lg:mt-5 [@media(max-height:519px)_and_(orientation:landscape)]:mt-1">
              <span data-line className="-ml-[.05em] block text-[15.6vw] lg:text-[min(15.4vw,26svh)] [@media(max-height:519px)_and_(orientation:landscape)]:text-[9vw]">{words.title[0]} </span>
              <span data-line className="block text-[7.6vw] leading-none tracking-[-.045em] text-[#24508f] lg:mt-1 lg:text-[min(5.4vw,9svh)] [@media(max-height:519px)_and_(orientation:landscape)]:text-[4.4vw]">{words.title[1]}</span>
            </h3>
          </div>
          <div className={`${text} lg:bottom-[124px] lg:left-[5vw] lg:w-[46%]`}>
            <p data-line className="max-w-[24ch] text-pretty text-[clamp(1.25rem,5.6vw,1.8rem)] font-medium leading-[1.16] tracking-[-.03em] lg:text-[clamp(1.5rem,min(2.5vw,4.4svh),3rem)] [@media(max-height:519px)_and_(orientation:landscape)]:text-base">{words.line}</p>
            <p data-line className="mt-2 max-w-[40ch] text-[13px] leading-5 text-[#5f5a50] lg:mt-4 lg:text-base lg:leading-7">{project.category}</p>
            <div data-line className="mt-4 lg:mt-7 [@media(max-height:519px)_and_(orientation:landscape)]:mt-2"><button type="button" onClick={() => onStep(1)} className={button}>Follow one form<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span></button></div>
          </div>
        </div>

        {/* 1. The paperwork */}
        <div data-step="1" className="absolute inset-0 text-[#f3eee3]">
          <div className={`${text} lg:bottom-auto lg:left-[5vw] lg:right-[5vw] lg:top-[104px] lg:grid lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-[5vw]`}>
            <h4 className={`${title} lg:!text-[clamp(2.8rem,min(5.4vw,10svh),7rem)]`}>{words.manual.title.map((line) => <span key={line} data-line className="block">{line} </span>)}</h4>
            <p data-line className={`${copy} text-[#bdb6a8] lg:!mt-0 lg:pb-2`}>{words.manual.text}</p>
          </div>
          <div data-line className="absolute left-[39%] right-5 top-[13svh] h-[32svh] sm:right-8 lg:bottom-[124px] lg:right-[5vw] lg:top-[47svh] lg:h-auto [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[70px] [@media(max-height:519px)_and_(orientation:landscape)]:left-[73%] [@media(max-height:519px)_and_(orientation:landscape)]:top-[88px] [@media(max-height:519px)_and_(orientation:landscape)]:h-auto">
            <Retyping playing={current === 1 && playing && !reducedMotion} whole={reducedMotion} />
          </div>
        </div>

        {/* 2. The upload */}
        <div data-step="2" className="absolute inset-0">
          <div className={`${text} lg:bottom-[124px] lg:left-[5vw] lg:w-[29%]`}><h4 data-line className={title}>{words.upload.title}</h4><p data-line className={`${copy} text-[#5a554b]`}>{words.upload.text}</p><p data-line className={`${note} text-[#686257]`}>{words.upload.note}</p></div>
        </div>

        {/* 3. The reading */}
        <div data-step="3" className="absolute inset-0">
          <div className={`${text} ${middle} lg:left-[61%] lg:right-[5vw]`}><h4 data-line className={title}>{words.read.title}</h4><p data-line className={`${copy} text-[#5a554b]`}>{words.read.text}</p><p data-line className={`${note} text-[#686257]`}>{words.read.note}</p></div>
        </div>

        {/* 4. Answers and headings */}
        <div data-step="4" className="absolute inset-0">
          <div className={`${text} lg:left-[5vw] lg:top-[104px] lg:w-[29%]`}><h4 data-line className={title}>{words.match.title}</h4><p data-line className={`${copy} text-[#5a554b]`}>{words.match.text}</p></div>
        </div>

        {/* 5. The record */}
        <div data-step="5" className="absolute inset-0">
          <div className={`${text} lg:bottom-auto lg:left-[5vw] lg:right-[5vw] lg:top-[104px] lg:flex lg:items-end lg:justify-between lg:gap-[5vw]`}><h4 data-line className={`${title} lg:max-w-[11ch] lg:!text-[clamp(2.8rem,min(5.6vw,10.5svh),7.4rem)]`}>{words.record.title}</h4><p data-line className={`${copy} text-[#5a554b] lg:max-w-[34ch] lg:pb-2`}>{words.record.text}</p></div>
        </div>

        {/* 6. The review */}
        <div data-step="6" className="absolute inset-0 text-[#f3eee3]">
          <div className={`${text} ${middle} lg:left-[67%] lg:right-[5vw]`}>
            <h4 data-line className={`${title} lg:!text-[clamp(2.1rem,min(3.4vw,6.4svh),4.4rem)]`}>{words.review.title}</h4>
            <p data-line className={`${copy} text-[#bdb6a8] lg:!mt-4`}>{words.review.text}</p>
            <div data-line role="group" aria-label="What an employee can do" className="mt-3 grid grid-cols-4 gap-x-3 lg:mt-7 lg:block lg:border-b lg:border-white/20 [@media(max-height:519px)_and_(orientation:landscape)]:mt-1">
              {controls.map((item, i) => <button key={item.name} type="button" onClick={() => setControl(i)} aria-pressed={control === i} className={`pointer-events-auto block min-h-11 w-full border-t text-left text-[13px] font-medium leading-4 transition-colors duration-300 lg:min-h-0 lg:py-3 lg:text-[17px] lg:leading-6 ${control === i ? "border-[#8fb0e0] text-white max-lg:shadow-[inset_0_1px_0_#8fb0e0]" : "border-white/20 text-[#b5aea0] hover:text-white"}`}>
                {item.name}
                <span className={`hidden overflow-hidden text-sm font-normal leading-5 text-[#bdb6a8] ${control === i ? "lg:block" : ""}`}>{item.text}</span>
              </button>)}
            </div>
            <p data-line aria-live="polite" className="mt-1 min-h-10 text-[13px] leading-5 text-[#bdb6a8] lg:hidden [@media(max-height:519px)_and_(orientation:landscape)]:min-h-0">{controls[control].text}</p>
          </div>
        </div>

        {/* 7. Excel */}
        <div ref={workbook} style={{ visibility: "hidden" }} className="absolute inset-x-0 top-[96px] [--tall:34svh] sm:[--tall:38svh] lg:top-[104px] lg:[--tall:min(43svh,30vw)] [@media(max-height:519px)_and_(orientation:landscape)]:top-[80px] [@media(max-height:519px)_and_(orientation:landscape)]:[--tall:38svh]">
          <div className="relative h-[var(--tall)] transition-transform duration-[1100ms] ease-[cubic-bezier(.6,0,.15,1)] motion-reduce:transition-none" style={{ width: `calc(${SHEET[0]} * ${scale})`, marginLeft: "max(5vw, 20px)", transform: `translateX(max(calc(${-groups[group].at} * ${scale}), calc(100vw - 10vw - ${SHEET[0]} * ${scale})))` }}>
            <img src={media.sheet} alt="The exported Excel sheet with sample records: a green row of headings and one row per renter, with business, premises and connection columns" width={SHEET[0]} height={SHEET[1]} loading="lazy" decoding="async" className="h-full w-full max-w-none bg-white shadow-[0_50px_90px_-50px_rgb(60_48_22/.7)]" />
            {/* The chosen group of columns stands out. */}
            <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-[#f4f0e7]/70 transition-[width] duration-[1100ms] ease-[cubic-bezier(.6,0,.15,1)] motion-reduce:transition-none" style={{ width: `${(groups[group].at / SHEET[0]) * 100}%` }} />
            <span aria-hidden="true" className="absolute inset-y-0 right-0 bg-[#f4f0e7]/70 transition-[width] duration-[1100ms] ease-[cubic-bezier(.6,0,.15,1)] motion-reduce:transition-none" style={{ width: `${(1 - groups[group].to / SHEET[0]) * 100}%` }} />
          </div>
        </div>
        <div data-step="7" className="absolute inset-0">
          <div className={`${text} lg:bottom-[124px] lg:left-[5vw] lg:right-[5vw] lg:grid lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-[5vw] [@media(max-height:519px)_and_(orientation:landscape)]:!right-8 [@media(max-height:519px)_and_(orientation:landscape)]:grid [@media(max-height:519px)_and_(orientation:landscape)]:grid-cols-2 [@media(max-height:519px)_and_(orientation:landscape)]:gap-8`}>
            <div><h4 data-line className={`${title} lg:!text-[clamp(2.6rem,min(5.2vw,9.6svh),6.8rem)]`}>{words.excel.title}</h4>
              <div data-line role="group" aria-label="Columns shown" className="mt-3 flex gap-6 lg:mt-6 lg:gap-9 [@media(max-height:519px)_and_(orientation:landscape)]:mt-0">
                {groups.map((item, i) => <button key={item.name} type="button" onClick={() => setGroup(i)} aria-pressed={group === i} className={`pointer-events-auto min-h-11 border-b-2 text-[14px] font-medium transition-colors duration-300 lg:text-base ${group === i ? "border-[#24508f] text-[#22211e]" : "border-[#22211e]/20 text-[#5f5a50] hover:border-[#22211e]/60"}`}>{item.name}</button>)}
              </div>
            </div>
            <div><p data-line className={`${copy} text-[#5a554b] lg:!mt-0`}>{words.excel.text}</p><p data-line className={`${note} text-[#686257] [@media(max-height:519px)_and_(orientation:landscape)]:!mt-1`}>{words.excel.note}</p></div>
          </div>
        </div>

        {/* 8. The conclusion */}
        <div data-step="8" className="absolute inset-0">
          <div className="absolute inset-x-5 bottom-[112px] top-[92px] flex flex-col justify-between sm:inset-x-8 lg:inset-x-[5vw] lg:bottom-[124px] lg:top-[116px] [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[58px] [@media(max-height:519px)_and_(orientation:landscape)]:top-[80px]">
            <div className="lg:flex lg:items-start lg:justify-between lg:gap-[5vw]">
              <h4 data-line className="text-balance text-[clamp(2.6rem,12.6vw,5rem)] font-semibold leading-[.92] tracking-[-.06em] lg:max-w-[9.5ch] lg:text-[clamp(3.6rem,min(8vw,15svh),10rem)] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.9rem]">{words.end.title}</h4>
              <img data-line src={media.logo} alt="Momentum International" width={480} height={102} loading="lazy" className="mt-4 h-7 w-auto lg:mt-3 lg:h-11 [@media(max-height:519px)_and_(orientation:landscape)]:hidden" />
            </div>
            <ol data-line className="grid grid-cols-2 gap-x-5 text-[13px] leading-5 sm:grid-cols-4 lg:grid-cols-7 lg:gap-x-6 lg:border-t lg:border-[#22211e]/50 lg:text-[15px] [@media(max-height:519px)_and_(orientation:landscape)]:grid-cols-4">
              {workflow.map((item, i) => <li key={item} className="flex gap-2.5 border-t border-[#22211e]/20 py-1.5 lg:block lg:border-0 lg:py-0 lg:pt-4 [@media(max-height:519px)_and_(orientation:landscape)]:py-0.5"><span className="font-mono text-[11px] leading-5 text-[#24508f]">{i + 1}</span><span className="lg:mt-1 lg:block lg:max-w-[11ch]">{item}</span></li>)}
            </ol>
            <div className="lg:flex lg:items-end lg:justify-between lg:gap-[5vw]">
              <div>
                <p data-line className="max-w-[52ch] text-pretty text-[13px] leading-5 lg:text-lg lg:leading-7">{words.end.text}</p>
                <p data-line className="mt-2 text-[13px] leading-5 text-[#5a554b] lg:mt-4 lg:text-[15px] [@media(max-height:519px)_and_(orientation:landscape)]:mt-0.5">Built with {project.technologies.join(" · ")}</p>
              </div>
              <div data-line className="mt-4 shrink-0 lg:mt-0 [@media(max-height:519px)_and_(orientation:landscape)]:mt-2"><button type="button" onClick={onExplore} aria-haspopup="dialog" aria-label={`Explore project: ${project.name}`} className={button}>Explore project<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span></button></div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
