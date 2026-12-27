"use client";

import { useImperativeHandle, useRef, useState, type Ref, type RefObject } from "react";
import type { Project } from "../projectsData";
import { smooth } from "../shapes";
import { channels, facts, LAST, outcomes, screens, stages, words, type Screen } from "./story";

export type CuibexHandle = {
  /** `offset` runs from -1, not yet arrived, through 0 to 1, gone. */
  move: (offset: number, step: number) => void;
};
type Props = {
  ref: Ref<CuibexHandle>;
  project: Project;
  /** The outreach channel lit on the map, or -1. */
  channel: RefObject<number>;
  /** Show the mark where there is no 3D. */
  picture: boolean;
  onStep: (step: number) => void;
  onExplore: () => void;
};

// Written out in full, because Tailwind only finds complete class names.
const text = "absolute inset-x-5 bottom-[112px] sm:inset-x-8 lg:inset-x-auto [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[56px] [@media(max-height:519px)_and_(orientation:landscape)]:right-[54%]";
const title = "text-balance text-[clamp(1.5rem,6.6vw,2.4rem)] font-medium leading-[1.04] tracking-[-.04em] text-white lg:text-[clamp(2.1rem,min(3.5vw,6.4svh),4.3rem)] lg:leading-[1] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.35rem]";
const copy = "mt-3 max-w-[46ch] text-pretty text-[13px] leading-5 text-[#b9c6d8] lg:mt-6 lg:text-[clamp(.95rem,1.1vw,1.15rem)] lg:leading-[1.65]";
const primary = "pointer-events-auto group inline-flex min-h-12 items-center gap-5 rounded-[6px] bg-[#f2c020] px-6 text-[13px] font-semibold text-[#0b1a30] transition-colors duration-300 hover:bg-[#ffd84a]";
const stacked = "max-lg:absolute max-lg:inset-x-5 max-lg:top-[142px] max-lg:flex max-lg:h-[calc(100svh-430px)] max-lg:min-h-[150px] max-lg:justify-end sm:max-lg:inset-x-8 [@media(max-height:519px)_and_(orientation:landscape)]:!left-[48%] [@media(max-height:519px)_and_(orientation:landscape)]:!top-[104px] [@media(max-height:519px)_and_(orientation:landscape)]:!h-[calc(100svh-168px)]";

/** How strongly each part of the screen is darkened at each step: all of the left, its upper part, the upper right, the bottom and the top. */
const shade = [[0.85, 0, 0, 0, 0], [0, 1, 0, 0, 1], [0, 0, 1, 0, 1], [0, 1, 0, 0, 1], [0, 0, 0, 1, 1], [0, 0, 0, 1, 1], [0, 0, 1, 0, 1], [0, 1, 0, 0, 1], [0.35, 1, 0, 0, 1], [0.5, 0, 0, 0, 0.6]];

/** The CUIBEX mark, as the CRM draws it. */
export function CuibexMark({ className = "" }: { className?: string }) {
  const face = (outer: string, inner: string, light: string, dark: string) => <>
    <polygon points={outer} fill={light} stroke={light} strokeWidth={7} strokeLinejoin="round" />
    <polygon points={inner} fill={dark} stroke={dark} strokeWidth={5} strokeLinejoin="round" />
  </>;
  return <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    {face("50,10 84,29 50,47 16,29", "50,17 74,30 50,43 26,30", "#4caf5f", "#1e7b3f")}
    {face("12,37 45,55 45,91 12,72", "18,45 45,59 45,84 18,69", "#e5434f", "#c42531")}
    {face("88,37 55,55 55,91 88,72", "82,45 55,59 55,84 82,69", "#f8db58", "#f2c20f")}
  </svg>;
}

/** A capture of the CRM. It lies on the city's ground until it is needed, then stands up to face the visitor. */
function Shown({ screen, className, note = true }: { screen: Screen; className: string; note?: boolean }) {
  const { phone } = screen;
  return (
    <figure data-screen className={`max-lg:h-full will-change-transform ${className}`}>
      <div className={`overflow-hidden rounded-[10px] bg-white shadow-[0_50px_90px_-30px_rgb(1_6_16/.85)] ${phone ? "max-lg:max-h-full" : ""}`}>
        {phone
          ? <picture>
            <source media="(min-width: 1024px)" srcSet={screen.src} width={screen.size[0]} height={screen.size[1]} />
            {/* eslint-disable-next-line @next/next/no-img-element -- the captures are supplied ready-sized */}
            <img src={phone.src} alt={screen.alt} width={phone.size[0]} height={phone.size[1]} loading="lazy" decoding="async" className="h-auto w-full" />
          </picture>
          // eslint-disable-next-line @next/next/no-img-element -- the captures are supplied ready-sized
          : <img src={screen.src} alt={screen.alt} width={screen.size[0]} height={screen.size[1]} loading="lazy" decoding="async" className="h-auto w-full" />}
      </div>
      {note && <figcaption className="mt-2.5 text-[11px] leading-4 text-[#93a5bd] max-lg:hidden">{words.sample}</figcaption>}
    </figure>
  );
}

/** CUIBEX CRM: a city of businesses, followed from the first search to the first email. */
export default function CuibexStory({ ref, project, channel, picture, onStep, onExplore }: Props) {
  const root = useRef<HTMLElement>(null);
  const spine = useRef<HTMLElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [route, setRoute] = useState(-1);

  useImperativeHandle(ref, () => ({
    move(offset, step) {
      if (!root.current || !spine.current) return;
      const shown = Math.abs(offset) < 0.6;
      root.current.style.visibility = shown ? "visible" : "hidden";
      if (!shown) return;
      setCurrent(Math.round(step));
      const staged = Math.min(smooth((step - 0.5) / 0.35), 1 - smooth((Math.abs(offset) - 0.05) / 0.35));
      spine.current.style.opacity = String(staged);
      spine.current.style.visibility = staged > 0 ? "inherit" : "hidden";
      if (scrim.current) {
        const k = Math.min(Math.floor(step), LAST - 1);
        const here = 1 - smooth((Math.abs(offset) - 0.05) / 0.4);
        [...scrim.current.children].forEach((side, i) => { (side as HTMLElement).style.opacity = String(here * (shade[k][i] + (shade[k + 1][i] - shade[k][i]) * (step - k))); });
      }
      if (mark.current) mark.current.style.opacity = String(1 - smooth((Math.abs(offset) - 0.05) / 0.4));

      root.current.querySelectorAll<HTMLElement>("[data-step]").forEach((element) => {
        const at = Number(element.dataset.step);
        const away = step - at + (at === 0 && offset < 0 ? offset : at === LAST && offset > 0 ? offset : 0);
        const visible = Math.abs(away) < 0.5 && (offset < 0 ? at === 0 || step > 0 : true);
        element.style.visibility = visible ? "inherit" : "hidden";
        if (!visible) return;
        // Lines rise into place like blocks out of the ground.
        element.querySelectorAll<HTMLElement>("[data-line]").forEach((line, n) => {
          const hidden = smooth((Math.abs(away) - 0.04 - (away < 0 ? n * 0.025 : 0)) / 0.32);
          line.style.opacity = String(1 - hidden);
          line.style.transform = hidden ? `translate3d(0, ${hidden * (away < 0 ? 56 : -28)}px, 0)` : "none";
        });
        const screen = element.querySelector<HTMLElement>("[data-screen]");
        if (!screen) return;
        const flat = smooth((Math.abs(away) - 0.02) / 0.42);
        screen.style.opacity = String(1 - smooth((flat - 0.35) / 0.6));
        screen.style.transform = flat ? `perspective(1800px) translate3d(0, ${flat * 34}%, ${-flat * 260}px) rotateX(${flat * 55}deg) rotateZ(${(away < 0 ? -1 : 1) * flat * 38}deg) scale(${1 - flat * 0.3})` : "none";
      });
    },
  }), []);

  const choose = (index: number) => {
    const next = route === index ? -1 : index;
    channel.current = next;
    setRoute(next);
    // Still scenes are drawn again when the page moves.
    window.dispatchEvent(new Event("scroll"));
  };

  return (
    <article ref={root} aria-labelledby={`project-${project.id}-name`} style={{ visibility: "hidden" }} className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {picture && <div ref={mark} className="absolute inset-0"><CuibexMark className={`absolute left-1/2 top-[12%] h-[34%] -translate-x-1/2 transition-opacity duration-500 lg:left-auto lg:right-[6vw] lg:top-[16%] lg:h-[64%] lg:translate-x-0 ${current === 0 || current === LAST ? "opacity-100" : "opacity-[.14]"}`} /></div>}

      {/* Quieter ground behind the words. */}
      <div ref={scrim} aria-hidden="true" className="absolute inset-0 max-lg:hidden">
        <div className="absolute inset-y-0 left-0 w-[58%] bg-gradient-to-r from-[#080b14]/90 via-[#080b14]/60 via-55% to-transparent" />
        <div className="absolute left-0 top-0 h-[64%] w-[60%] bg-[radial-gradient(100%_100%_at_0%_30%,rgb(8_11_20/.94)_0%,rgb(8_11_20/.8)_45%,transparent_100%)]" />
        <div className="absolute right-0 top-0 h-[72%] w-[62%] bg-[radial-gradient(100%_100%_at_100%_30%,rgb(8_11_20/.94)_0%,rgb(8_11_20/.8)_50%,transparent_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-[#080b14] via-[#080b14]/70 to-transparent" />
        <div className="absolute inset-x-0 top-0 h-[210px] bg-gradient-to-b from-[#080b14] via-[#080b14]/75 to-transparent" />
      </div>

      {/* The backbone: seven stages, always in view and always reachable. */}
      <nav ref={spine} aria-label="Stages of CUIBEX CRM" className="absolute inset-x-5 top-[92px] sm:inset-x-8 lg:inset-x-[5vw] lg:top-[104px] [@media(max-height:519px)_and_(orientation:landscape)]:top-[74px]">
        <ol className="flex items-center gap-1.5 lg:gap-4">
          {stages.map((stage, i) => {
            const next = stages[i + 1];
            const until = stages.find((other) => other.step > stage.step)?.step ?? LAST;
            const on = current === LAST || (current >= stage.step && current < until);
            const passed = current > stage.step;
            const named = on && current !== LAST;
            return (
              <li key={stage.name} className={`flex items-center gap-1.5 transition-[flex-grow] duration-500 motion-reduce:transition-none lg:flex-none lg:gap-4 ${named ? "grow-0 max-lg:px-1" : "grow"}`}>
                <button type="button" onClick={() => onStep(stage.step)} aria-label={stage.name} aria-current={on ? "step" : undefined} className={`pointer-events-auto flex min-h-11 w-full items-center text-[13px] transition-colors duration-300 lg:min-h-9 lg:text-sm [@media(max-height:519px)_and_(orientation:landscape)]:min-h-8 ${on ? "font-semibold text-white" : passed ? "text-[#a8b8cd] hover:text-white" : "text-[#8194ae] hover:text-white"}`}>
                  <span className={named ? "" : "max-lg:hidden"}>{stage.name}</span>
                  <span aria-hidden="true" className={`h-[3px] w-full rounded-full lg:hidden ${named ? "hidden" : ""} ${passed ? "bg-[#a8b8cd]" : "bg-white/20"}`} />
                </button>
                {next && <span aria-hidden="true" className={`hidden h-px w-[clamp(12px,2.4vw,44px)] lg:block ${passed ? "bg-[#a8b8cd]" : "bg-white/25"}`} />}
              </li>
            );
          })}
        </ol>
      </nav>

      {/* 0. The city, and the problem it stands for */}
      <div data-step="0" className="absolute inset-0">
        <div className={`${text} lg:left-[5vw] lg:w-[44%]`}>
          <p data-line className="flex items-center gap-3 text-xs text-[#b9c6d8]">
            <CuibexMark className="h-7 w-7 lg:h-9 lg:w-9" />
            <span className="font-mono">{project.number}</span><span aria-hidden="true" className="h-px w-6 bg-white/30" /><span>{project.classification}</span>
          </p>
          <h3 id={`project-${project.id}-name`} className="mt-3 text-[clamp(3rem,16vw,6rem)] font-semibold leading-[.86] tracking-[-.055em] text-white lg:mt-6 lg:text-[clamp(5rem,min(10vw,19svh),12rem)] [@media(max-height:519px)_and_(orientation:landscape)]:text-[2.8rem]">
            {words.title.map((line, i) => <span key={line} data-line className="block">{line}{i < 1 && " "}</span>)}
          </h3>
          <p data-line className="mt-4 max-w-[30ch] text-[15px] font-medium leading-6 text-white lg:mt-8 lg:text-xl lg:leading-7 [@media(max-height:519px)_and_(orientation:landscape)]:text-[13px] [@media(max-height:519px)_and_(orientation:landscape)]:leading-5">{project.category}</p>
          <p data-line className={`${copy} lg:!mt-4 lg:max-w-[54ch] [@media(max-height:640px)]:hidden`}>{words.problem}</p>
          <div data-line className="mt-5 lg:mt-8 [@media(max-height:519px)_and_(orientation:landscape)]:mt-3"><button type="button" onClick={() => onStep(1)} className={primary}>Follow a business<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-y-0.5">↓</span></button></div>
        </div>
      </div>

      {/* 1. Discover */}
      <div data-step="1" className="absolute inset-0">
        <div className={`${text} lg:left-[5vw] lg:top-[176px] lg:w-[32%]`}>
          <h4 data-line className={title}>{words.discover.title}</h4><p data-line className={copy}>{words.discover.text}</p>
        </div>
        <div className={`${stacked} lg:absolute lg:bottom-[112px] lg:right-[5vw] lg:top-[164px] lg:flex lg:w-[53%] lg:items-center lg:justify-end`}><Shown screen={screens.map} className="w-[min(82%,360px)] lg:w-[min(100%,calc((100svh-310px)*1.279))]" /></div>
      </div>

      {/* 2. Research: directories */}
      <div data-step="2" className="absolute inset-0">
        <div className={`${text} lg:right-[5vw] lg:top-[176px] lg:w-[43%]`}>
          <h4 data-line className={title}>{words.directory.title}</h4><p data-line className={copy}>{words.directory.text}</p>
        </div>
        <div className={`${stacked} lg:absolute lg:bottom-[112px] lg:right-[5vw] lg:w-[43%]`}><Shown screen={screens.directory} className="w-[min(78%,340px)] lg:w-[min(100%,calc((100svh-520px)*2.1))]" /></div>
      </div>

      {/* 3. Research: websites */}
      <div data-step="3" className="absolute inset-0">
        <div className={`${text} lg:left-[5vw] lg:top-[176px] lg:w-[43%]`}>
          <h4 data-line className={title}>{words.website.title}</h4><p data-line className={copy}>{words.website.text}</p>
        </div>
        <div className={`${stacked} lg:absolute lg:bottom-[112px] lg:left-[5vw] lg:w-[43%]`}><Shown screen={screens.evidence} className="w-[min(78%,340px)] lg:w-[min(100%,calc((100svh-520px)*1.84))]" /></div>
      </div>

      {/* 4. Extract */}
      <div data-step="4" className="absolute inset-0">
        <div className={`${text} lg:!inset-x-[5vw] lg:flex lg:items-end lg:justify-between lg:gap-16`}>
          <div className="lg:w-[46%]"><h4 data-line className={title}>{words.extract.title}</h4><p data-line className={copy}>{words.extract.text}</p></div>
          <ul data-line className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-white lg:mt-0 lg:block lg:w-[24%] lg:text-lg [@media(max-height:519px)_and_(orientation:landscape)]:text-[13px]">
            {facts.map((fact) => <li key={fact} className="lg:border-t lg:border-white/20 lg:py-2">{fact}</li>)}
          </ul>
        </div>
      </div>

      {/* 5. Validate and enrich */}
      <div data-step="5" className="absolute inset-0">
        <div className={`${text} grid gap-5 lg:!inset-x-[5vw] lg:grid-cols-2 lg:gap-[24vw]`}>
          {[words.validate, words.enrich].map((part) => <div key={part.title}><h4 data-line className={title}>{part.title}</h4><p data-line className={`${copy} max-lg:!mt-1.5 lg:!mt-4`}>{part.text}</p></div>)}
        </div>
      </div>

      {/* 6. Qualify */}
      <div data-step="6" className="absolute inset-0">
        <div className={`${text} lg:right-[5vw] lg:top-[176px] lg:w-[41%]`}>
          <h4 data-line className={title}>{words.qualify.title}</h4><p data-line className={copy}>{words.qualify.text}</p>
          <ul data-line className="mt-4 grid grid-cols-3 gap-3 lg:mt-7 lg:gap-6">
            {outcomes.map((item) => <li key={item.name} className="border-t-[3px] pt-2 text-[13px] leading-5 lg:text-[15px]" style={{ borderColor: item.colour }}><strong className="block font-semibold text-white">{item.name}</strong><span className="text-[#b9c6d8]">{item.text}</span></li>)}
          </ul>
        </div>
        <div className="hidden lg:absolute lg:bottom-[112px] lg:right-[5vw] lg:block lg:w-[41%] [@media(max-height:800px)]:!hidden"><Shown screen={screens.results} className="lg:w-[min(100%,calc((100svh-610px)*1.65))]" /></div>
      </div>

      {/* 7. One email */}
      <div data-step="7" className="absolute inset-0">
        <div className={`${text} lg:left-[5vw] lg:top-[176px] lg:w-[36%]`}>
          <h4 data-line className={title}>{words.email.title}</h4><p data-line className={copy}>{words.email.text}</p>
        </div>
        <div className={`${stacked} lg:absolute lg:bottom-[112px] lg:right-[5vw] lg:top-[164px] lg:flex lg:w-[50%] lg:items-center lg:justify-end`}><Shown screen={screens.email} className="w-[min(82%,360px)] lg:w-[min(100%,calc((100svh-310px)*1.038))]" /></div>
      </div>

      {/* 8. The outreach network */}
      <div data-step="8" className="absolute inset-0">
        <div className={`${text} lg:left-[5vw] lg:top-[176px] lg:w-[30%]`}>
          <h4 data-line className={title}>{words.network.title}</h4><p data-line className={copy}>{words.network.text}</p>
          <div data-line className="mt-4 grid grid-cols-2 gap-x-5 lg:mt-8 lg:block">
            {channels.map((item, i) => <button key={item} type="button" onClick={() => choose(i)} aria-pressed={route === i} className={`pointer-events-auto flex min-h-11 w-full items-center gap-3 border-t border-white/20 text-left text-[14px] font-medium transition-colors duration-300 lg:text-base [@media(max-height:519px)_and_(orientation:landscape)]:min-h-9 ${route === i ? "text-[#f8d34a]" : "text-white hover:text-[#f8d34a]"}`}>
              <span aria-hidden="true" className={`h-[3px] rounded-full bg-current transition-[width] duration-300 motion-reduce:transition-none ${route === i ? "w-7" : "w-3"}`} />{item}
            </button>)}
          </div>
        </div>
        <div className="hidden lg:absolute lg:bottom-[112px] lg:right-[5vw] lg:block lg:w-[34%]"><Shown screen={screens.campaign} className="w-full" /></div>
      </div>

      {/* 9. The whole platform */}
      <div data-step="9" className="absolute inset-0">
        <div className={`${text} lg:left-[5vw] lg:w-[41%]`}>
          <p data-line className="text-pretty text-[clamp(1.05rem,4.7vw,1.6rem)] font-medium leading-[1.24] tracking-[-.025em] text-white lg:text-[clamp(1.5rem,min(2.35vw,4.4svh),2.9rem)] lg:leading-[1.18] [@media(max-height:519px)_and_(orientation:landscape)]:text-[13px]">{words.solution}</p>
          <dl data-line className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-[13px] leading-5 text-white lg:mt-9 lg:gap-y-2.5 lg:text-[15px] lg:leading-6 [@media(max-height:519px)_and_(orientation:landscape)]:mt-2 [@media(max-height:519px)_and_(orientation:landscape)]:text-[11px] [@media(max-height:519px)_and_(orientation:landscape)]:leading-4">
            <dt className="text-[#93a5bd]">Category</dt><dd>{project.classification}</dd>
            <dt className="text-[#93a5bd]">Built with</dt><dd>{project.technologies.join(" · ")}</dd>
          </dl>
          <div data-line className="mt-5 lg:mt-9 [@media(max-height:519px)_and_(orientation:landscape)]:mt-3"><button type="button" onClick={onExplore} aria-haspopup="dialog" aria-label={`Explore project: ${project.name}`} className={primary}>Explore project<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span></button></div>
        </div>
      </div>
    </article>
  );
}
