"use client";

import { useImperativeHandle, useRef, useState, type Ref } from "react";
import type { Project } from "../projectsData";
import { clamp, smooth } from "../shapes";
import { A4, forms, holds, LAST, mark, parts, reports, strips, words, type Form } from "./story";

export type AlayaHandle = {
  /** `offset` runs from -1, not yet arrived, through 0 to 1, gone. */
  move: (offset: number, step: number, width: number, height: number) => void;
};
type Props = {
  ref: Ref<AlayaHandle>;
  project: Project;
  onStep: (step: number) => void;
  onExplore: () => void;
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Closes the room to the shape of an eyelid. The outline is an almond, wider than the screen while open. */
function eyelid(closed: number) {
  const half = mix(110, 26, closed);
  const lift = 80 * (1 - closed);
  const points: string[] = [];
  for (let i = -16; i <= 16; i++) points.push(`${50 + (half * i) / 16}% ${50 - lift * (1 - (i / 16) ** 2)}%`);
  for (let i = 15; i > -16; i--) points.push(`${50 + (half * i) / 16}% ${50 + lift * (1 - (i / 16) ** 2)}%`);
  return `polygon(${points.join(",")})`;
}

// Written out in full, because Tailwind only finds complete class names.
const block = "absolute inset-x-5 bottom-[112px] flex flex-col justify-end sm:inset-x-8 lg:inset-x-auto lg:left-[5vw] lg:top-[92px] lg:justify-center [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[56px] [@media(max-height:519px)_and_(orientation:landscape)]:right-[53%] [@media(max-height:519px)_and_(orientation:landscape)]:top-[80px] [@media(max-height:519px)_and_(orientation:landscape)]:justify-center";
const button = "pointer-events-auto group inline-flex min-h-12 items-center gap-5 self-start rounded-[3px] bg-[#17385a] px-6 text-[13px] font-semibold text-white transition-colors duration-300 hover:bg-[#0e2741]";
const label = "text-[13px] font-medium text-[#355d78] lg:text-[15px]";

/* eslint-disable @next/next/no-img-element -- the captures are supplied ready-sized */

/** The software's form. It is drawn over the printed page and uncovered from the top down. */
const FormImage = ({ form, className }: { form: Form; className: string }) => <img src={form.src} alt="" width={form.size[0]} height={form.size[1]} loading="lazy" decoding="async" className={`h-auto w-full ${className}`} />;

/** Alaya Eye Care: loose paperwork falls into register, becomes the real form, is read part by part, and leaves as a finished report. */
export default function AlayaStory({ ref, project, onStep, onExplore }: Props) {
  const room = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const app = useRef<HTMLDivElement>(null);
  const edge = useRef<HTMLDivElement>(null);
  const above = useRef<HTMLDivElement>(null);
  const below = useRef<HTMLDivElement>(null);
  const rule = useRef<HTMLDivElement>(null);
  const pages = useRef<HTMLDivElement>(null);
  const loose = useRef<(HTMLDivElement | null)[]>([]);
  const [current, setCurrent] = useState(0);
  const [report, setReport] = useState(0);

  useImperativeHandle(ref, () => ({
    move(offset, step, width, height) {
      if (!room.current || !sheet.current || !paper.current || !app.current || !edge.current || !above.current || !below.current || !rule.current || !pages.current) return;
      const closed = smooth((offset - 0.12) / 0.5);
      const shown = offset > -0.86 && closed < 1;
      room.current.style.visibility = shown ? "visible" : "hidden";
      if (!shown) return;
      setCurrent(Math.round(step));

      // Arrives like a sheet fed from below, and leaves like an eye closing.
      const arrived = smooth((offset + 0.85) / 0.5);
      room.current.style.transform = arrived < 1 ? `translate3d(0, ${(1 - arrived) * 100}%, 0)` : "none";
      room.current.style.clipPath = closed > 0 ? eyelid(closed) : "none";

      const form = width >= 1024 ? forms.wide : forms.narrow;
      const frames = holds(width, height, form);
      const k = Math.min(Math.floor(step), LAST - 1);
      const t = step - k;
      const [a, b] = [frames[k], frames[k + 1]];
      const base = sheet.current.offsetWidth;
      const size = mix(a.width, b.width, t);
      sheet.current.style.transform = `translate3d(${mix(a.x, b.x, t)}px, ${mix(a.y, b.y, t)}px, 0) rotateX(${mix(a.rx, b.rx, t)}deg) rotateY(${mix(a.ry, b.ry, t)}deg) rotateZ(${mix(a.rz, b.rz, t)}deg) scale(${size / base}) translate(${-base / 2}px, ${-mix(a.anchor, b.anchor, t) * base}px)`;
      sheet.current.style.visibility = step > LAST - 0.02 ? "hidden" : "inherit";

      // First the strips find their places; then the page turns into the software.
      const uncovered = clamp((step - 0.52) / 0.46);
      const formHeight = (base * form.size[1]) / form.size[0];
      const pageHeight = (base * A4.height) / A4.width;
      const scattered = smooth(-offset / 0.6);
      strips.forEach((strip, i) => {
        const element = loose.current[i];
        if (!element) return;
        element.style.visibility = uncovered >= 1 ? "hidden" : "inherit";
        if (uncovered >= 1) return;
        const away = 1 - smooth((step - 0.02 - i * 0.035) / 0.26) + scattered * (0.8 + i * 0.25);
        const [x, y, z, turn] = strip.loose;
        element.style.transform = `translate3d(${x * away * base}px, ${y * away * base}px, ${z * away + 1}px) rotateZ(${turn * away}deg)`;
        element.style.boxShadow = `0 ${26 * away}px ${50 * away}px ${-14 * away}px rgb(20 38 58 / ${0.34 * Math.min(1, away)}), 0 0 0 1px rgb(20 38 58 / ${0.07 * Math.min(1, away)})`;
      });
      paper.current.style.opacity = String(smooth((step - 0.24) / 0.24));
      paper.current.style.height = `${Math.max(pageHeight, uncovered * formHeight)}px`;
      app.current.style.clipPath = uncovered >= 1 ? "none" : `inset(0 0 ${(1 - uncovered) * 100}% 0)`;
      edge.current.style.opacity = uncovered > 0 && uncovered < 1 ? "1" : "0";
      edge.current.style.transform = `translate3d(0, ${uncovered * formHeight}px, 3px)`;

      // Everything but the part being read steps back.
      const read = smooth(step - 1) * (1 - smooth((step - LAST + 1) / 0.4));
      const place = clamp(step - 2, 0, parts.length - 1);
      const p = Math.min(Math.floor(place), parts.length - 2);
      const from = mix(form.parts[p][0], form.parts[p + 1][0], place - p) * base;
      const to = mix(form.parts[p][1], form.parts[p + 1][1], place - p) * base;
      above.current.style.opacity = below.current.style.opacity = String(read * 0.86);
      above.current.style.height = `${from}px`;
      below.current.style.height = `${Math.max(0, formHeight - to)}px`;
      rule.current.style.top = `${from}px`;
      rule.current.style.height = `${to - from}px`;
      rule.current.style.transform = `translateZ(3px) scaleY(${read})`;

      // The finished pages follow the form upwards.
      const out = smooth((step - LAST + 1) / 0.95);
      pages.current.style.visibility = out > 0 ? "inherit" : "hidden";
      pages.current.style.transform = `translate3d(0, ${(1 - out) * height}px, 0)`;

      // Words are written in line by line, from the left.
      room.current.querySelectorAll<HTMLElement>("[data-step]").forEach((element) => {
        const [first, last] = element.dataset.step!.split("-").map(Number);
        const away = first === 0 && offset < 0 ? offset : step < first ? step - first : step > last ? step - last : 0;
        const visible = Math.abs(away) < 0.5;
        element.style.visibility = visible ? "inherit" : "hidden";
        if (!visible) return;
        element.querySelectorAll<HTMLElement>("[data-line]").forEach((line, n) => {
          const hidden = smooth((Math.abs(away) - 0.05 - (away < 0 ? n * 0.03 : 0)) / 0.3);
          line.style.clipPath = hidden ? `inset(-20% ${hidden * 104}% -20% -4%)` : "none";
          line.style.opacity = String(1 - hidden * hidden);
        });
      });
    },
  }), []);

  const at = (value: number) => `${(value / A4.width) * 100}cqw`;

  return (
    <article aria-labelledby={`project-${project.id}-name`} className="pointer-events-none absolute inset-0 z-[12] overflow-hidden">
      <div ref={room} style={{ visibility: "hidden" }} className="absolute inset-0 overflow-hidden bg-[#e2e8ea] bg-[radial-gradient(120%_90%_at_72%_18%,#f8faf9_0%,#e9eeef_46%,#d3dcdf_100%)] text-[#14263a] shadow-[0_-30px_80px_rgb(0_0_0/.5)] will-change-transform">
        <div aria-hidden="true" className="absolute inset-0 [perspective:1700px]">
          <div ref={sheet} className="absolute left-0 top-0 w-[820px] origin-top-left [container-type:inline-size] [transform-style:preserve-3d] lg:w-[1300px]">
            <div ref={paper} className="absolute inset-x-0 top-0 bg-white opacity-0 shadow-[0_60px_120px_-40px_rgb(20_38_58/.45),0_0_0_1px_rgb(20_38_58/.08)]" />
            {strips.map((strip, i) => (
              <div key={strip.src} ref={(node) => { loose.current[i] = node; }} className="absolute inset-x-0 bg-white" style={{ top: at(strip.from), height: at(strip.to - strip.from) }}>
                <img src={strip.src} alt="" width={strip.size[0]} height={strip.size[1]} loading="lazy" decoding="async" className="absolute h-auto max-w-none" style={{ left: at(A4.margin), top: at(strip.at - strip.from), width: at(A4.content) }} />
              </div>
            ))}
            <div ref={app} className="relative [transform:translateZ(2px)]" style={{ clipPath: "inset(0 0 100% 0)" }}>
              <FormImage form={forms.wide} className="hidden lg:block" />
              <FormImage form={forms.narrow} className="lg:hidden" />
              <div ref={above} className="absolute inset-x-0 top-0 bg-[#e6ebed] opacity-0" />
              <div ref={below} className="absolute inset-x-0 bottom-0 bg-[#e6ebed] opacity-0" />
            </div>
            <div ref={edge} className="absolute inset-x-0 top-0 h-[3px] bg-[#355d78] opacity-0 shadow-[0_-14px_40px_4px_rgb(53_93_120/.35)]" />
            <div ref={rule} className="absolute left-0 w-[5px] origin-top bg-[#17385a]" style={{ transform: "scaleY(0)" }} />
          </div>
        </div>

        {/* Clear ground for the words on stacked layouts, and for the controls on every layout. */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-[#dde4e6] via-[#dfe6e8] via-75% to-transparent lg:h-[16%] lg:via-[#dde4e6]/85 lg:via-40% [@media(max-height:519px)_and_(orientation:landscape)]:h-[22%]" />

        {/* 0. The documentation challenge */}
        <div data-step="0-0" className={`${block} lg:w-[36%]`}>
          <p data-line className="flex items-center gap-3 text-xs text-[#435668]">
            <span className="font-mono text-[#17385a]">{project.number}</span>
            <span aria-hidden="true" className="h-px w-6 bg-[#14263a]/35" />
            <span>{project.classification}</span>
            <img src={mark} alt="" width={640} height={365} loading="lazy" className="ml-1 h-6 w-auto lg:h-8" />
          </p>
          <h3 id={`project-${project.id}-name`} className="mt-4 [@media(max-height:700px)_and_(orientation:portrait)]:mt-2 [@media(max-height:700px)_and_(orientation:portrait)]:text-[2.3rem] text-[clamp(2.7rem,13.5vw,5.5rem)] font-medium leading-[.94] tracking-[-.055em] lg:mt-7 lg:text-[clamp(4rem,min(7.2vw,13svh),9rem)] [@media(max-height:519px)_and_(orientation:landscape)]:mt-2 [@media(max-height:519px)_and_(orientation:landscape)]:text-[2.4rem]">
            {words.title.map((line, i) => <span key={line} data-line className="block">{line}{i < 1 && " "}</span>)}
          </h3>
          <p data-line className="[@media(max-height:700px)_and_(orientation:portrait)]:mt-2 mt-4 max-w-[34ch] text-[15px] font-medium leading-6 lg:mt-7 lg:text-xl lg:leading-8 [@media(max-height:519px)_and_(orientation:landscape)]:mt-2 [@media(max-height:519px)_and_(orientation:landscape)]:text-[13px] [@media(max-height:519px)_and_(orientation:landscape)]:leading-5">{project.category}</p>
          <div className="mt-4 max-w-[48ch] lg:mt-8 [@media(max-height:519px)_and_(orientation:landscape)]:hidden">
            <h4 data-line className={label}>The problem</h4>
            <p data-line className="mt-1.5 text-[13px] leading-5 text-[#435668] lg:text-[15px] lg:leading-7">{words.problem}</p>
          </div>
          <div data-line className="[@media(max-height:700px)_and_(orientation:portrait)]:hidden mt-5 lg:mt-8 [@media(max-height:519px)_and_(orientation:landscape)]:mt-3"><button type="button" onClick={() => onStep(1)} className={button}>See the software<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-y-0.5">↓</span></button></div>
        </div>

        {/* 1. The digital transformation */}
        <div data-step="1-1" className={`${block} lg:w-[35%]`}>
          <h4 data-line className={label}>The solution</h4>
          <p data-line className="mt-3 text-pretty text-[clamp(1.2rem,5.2vw,1.8rem)] font-medium leading-[1.24] tracking-[-.025em] lg:mt-5 lg:text-[clamp(1.6rem,2.35vw,2.8rem)] lg:leading-[1.2] [@media(max-height:519px)_and_(orientation:landscape)]:text-base">{words.solution}</p>
        </div>

        {/* 2 to 5. The documentation experience */}
        <div data-step="2-5" className={`${block} lg:w-[25%]`}>
          <h4 data-line className={`${label} max-lg:hidden`}>One form, four parts</h4>
          <ol data-line className="lg:mt-5 lg:border-b lg:border-[#14263a]/15">
            {parts.map((part, i) => {
              const on = current === i + 2;
              return (
                <li key={part.title} className="border-t border-[#14263a]/15">
                  <button type="button" onClick={() => onStep(i + 2)} aria-current={on ? "step" : undefined} className={`pointer-events-auto flex min-h-11 [@media(max-height:700px)_and_(orientation:portrait)]:min-h-9 w-full items-center gap-4 text-left text-[15px] font-medium tracking-[-.015em] transition-colors duration-300 lg:min-h-[52px] lg:text-[clamp(1.05rem,1.35vw,1.45rem)] [@media(max-height:519px)_and_(orientation:landscape)]:min-h-9 ${on ? "text-[#14263a]" : "text-[#566979] hover:text-[#14263a]"}`}>
                    <span className="font-mono text-[11px] font-normal">0{i + 1}</span>{part.title}
                  </button>
                  <div className={`grid transition-[grid-template-rows,opacity] duration-500 motion-reduce:transition-none ${on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                    <p aria-hidden={!on} className="overflow-hidden pl-[30px] text-[13px] leading-5 text-[#435668] lg:text-[15px] lg:leading-6"><span className="block pb-3 lg:pb-5">{part.text}</span></p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* 6. The finished report and the project's story */}
        <div ref={pages} style={{ visibility: "hidden" }} className="absolute inset-x-0 top-[88px] flex [@media(max-height:700px)_and_(orientation:portrait)]:h-[23svh] h-[36svh] justify-center [perspective:1600px] lg:inset-x-auto lg:bottom-[112px] lg:right-[5vw] lg:top-[100px] lg:h-auto lg:w-[46%] [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[60px] [@media(max-height:519px)_and_(orientation:landscape)]:left-1/2 [@media(max-height:519px)_and_(orientation:landscape)]:right-4 [@media(max-height:519px)_and_(orientation:landscape)]:h-auto">
          {reports.map((item, i) => {
            const front = i === report;
            return <button key={item.title} type="button" onClick={() => setReport(i)} aria-pressed={front} aria-label={`Show the ${item.title.toLowerCase()}`}
              style={{ transform: `translateX(-50%) translateX(${(i ? 1 : -1) * (front ? 13 : 34)}%) rotateY(${front ? 0 : i ? -20 : 20}deg) scale(${front ? 1 : 0.86})`, zIndex: front ? 2 : 1 }}
              className="pointer-events-auto absolute inset-y-0 left-1/2 my-auto aspect-[210/297] h-full lg:max-h-[46vw] transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none">
              <img src={item.src} alt={item.alt} width={1240} height={1754} loading="lazy" decoding="async" className={`h-full w-full bg-white shadow-[0_50px_90px_-36px_rgb(20_38_58/.5),0_0_0_1px_rgb(20_38_58/.08)] transition-[filter] duration-700 motion-reduce:transition-none ${front ? "" : "brightness-[.93]"}`} />
            </button>;
          })}
        </div>
        <div data-step="6-6" className={`${block} lg:w-[38%]`}>
          <p data-line className="max-w-[24ch] text-pretty [@media(max-height:700px)_and_(orientation:portrait)]:text-[1.2rem] text-[clamp(1.35rem,6vw,2rem)] font-medium leading-[1.12] tracking-[-.035em] lg:text-[clamp(2rem,min(3.3vw,6svh),4rem)] lg:leading-[1.06] [@media(max-height:519px)_and_(orientation:landscape)]:max-w-[34ch] [@media(max-height:519px)_and_(orientation:landscape)]:text-base">{words.story}</p>
          <div data-line className="mt-4 flex gap-7 border-t border-[#14263a]/15 lg:mt-9 [@media(max-height:519px)_and_(orientation:landscape)]:mt-2">
            {reports.map((item, i) => <button key={item.title} type="button" onClick={() => setReport(i)} aria-pressed={i === report} className={`pointer-events-auto -mt-px min-h-11 border-t text-[13px] font-medium transition-colors lg:text-[15px] ${i === report ? "border-[#17385a] text-[#14263a]" : "border-transparent text-[#566979] hover:text-[#14263a]"}`}>{item.title}</button>)}
          </div>
          <p data-line aria-live="polite" className="[@media(max-height:519px)_and_(orientation:landscape)]:hidden text-[13px] leading-5 text-[#435668] lg:text-[15px] lg:leading-6">{reports[report].text}</p>
          <dl data-line className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-[13px] leading-5 lg:mt-9 lg:gap-y-2.5 lg:text-[15px] lg:leading-6 [@media(max-height:519px)_and_(orientation:landscape)]:mt-2">
            <dt className="text-[#355d78]">Client</dt><dd>{words.client}</dd>
            <dt className="text-[#355d78]">Built with</dt><dd>{project.technologies.join(" · ")}</dd>
          </dl>
          <div data-line className="mt-5 lg:mt-9 [@media(max-height:519px)_and_(orientation:landscape)]:mt-3"><button type="button" onClick={onExplore} aria-haspopup="dialog" aria-label={`Explore project: ${project.name}`} className={button}>Explore project<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span></button></div>
        </div>
      </div>
    </article>
  );
}
