"use client";

import { useState, type RefObject } from "react";
import type { Project } from "../projectsData";
import { media, panels, words, type Panel } from "./story";

type Props = {
  project: Project;
  /** One entry per beat, moved by the journey's scroll. */
  beats: RefObject<(HTMLElement | null)[]>;
  /** Where the face looks, shared with the scene. */
  gaze: RefObject<[number, number]>;
  /** Without WebGL the face is shown as a picture. */
  picture: boolean;
  onEnter: () => void;
  onExplore: () => void;
};

// Written out in full, because Tailwind only finds complete class names.
const primary = "pointer-events-auto group inline-flex min-h-12 items-center gap-5 rounded-full bg-[var(--electric-blue)] px-6 text-[13px] font-semibold text-[var(--midnight-black)] transition-colors duration-300 hover:bg-[var(--cyan-blue)]";
const beatClass = "absolute inset-x-5 bottom-[112px] top-[92px] flex flex-col justify-end sm:inset-x-8 lg:inset-x-[5vw] lg:block [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[52px] [@media(max-height:519px)_and_(orientation:landscape)]:left-[48%] [@media(max-height:519px)_and_(orientation:landscape)]:top-[80px] [@media(max-height:519px)_and_(orientation:landscape)]:justify-center";

/* eslint-disable @next/next/no-img-element -- the crops are supplied ready-sized */

/** ONEXA Visionary: the face wakes, the reason for it is told up close, and then its real interface assembles around it. */
export default function VisionaryStory({ project, beats, gaze, picture, onEnter, onExplore }: Props) {
  const [chosen, setChosen] = useState(0);
  const panel = panels[chosen];

  const choose = (index: number) => {
    setChosen(index);
    gaze.current = panels[index].gaze;
  };

  const explore = <button type="button" onClick={onExplore} aria-haspopup="dialog" aria-label={`Explore project: ${project.name}`} className={primary}>Explore project<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span></button>;

  /** A piece of the interface, standing in space on its own side of the face. */
  const standing = (item: Panel, side: 1 | -1, order: number) => {
    const index = panels.indexOf(item);
    const on = index === chosen;
    return (
      <div key={item.id} data-panel={side} data-order={order}>
        <button type="button" onClick={() => choose(index)} onFocus={() => choose(index)} onPointerEnter={(event) => { if (event.pointerType === "mouse") choose(index); }} aria-pressed={on}
          style={{ transform: `rotateY(${side * (on ? -5 : -15)}deg) translateZ(${on ? 36 : 0}px)`, transformOrigin: side < 0 ? "left" : "right" }}
          className={`pointer-events-auto relative block w-full transition-[transform,opacity] duration-700 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none ${on ? "opacity-100" : "opacity-[.62]"}`}>
          <img src={item.src} alt={item.alt} width={item.size[0]} height={item.size[1]} loading="lazy" decoding="async" className="block h-auto w-full shadow-[0_30px_60px_-20px_rgb(0_0_0/.8)]" />
          {/* A lead from the panel towards the face. */}
          <span aria-hidden="true" className={`absolute top-1/2 h-px w-[5vw] bg-[#d2a650]/60 transition-transform duration-700 motion-reduce:transition-none ${side < 0 ? "left-full origin-left" : "right-full origin-right"} ${on ? "scale-x-100" : "scale-x-0"}`} />
        </button>
      </div>
    );
  };
  const [voice, command, systems, status] = panels;

  return (
    <article aria-labelledby={`project-${project.id}-name`} className="pointer-events-none absolute inset-0 z-10">
      {/* 0. Awakening */}
      <div ref={(node) => { beats.current[0] = node; }} style={{ visibility: "hidden" }} className={beatClass}>
        {picture && <img src={media.cutout} alt="" className="absolute left-1/2 top-0 -z-10 h-[56%] w-auto max-w-none -translate-x-1/2 lg:h-full" />}
        <p data-line className="flex items-center gap-3 text-xs text-[#b7c1d2] lg:absolute lg:left-0 lg:top-4">
          <span className="font-mono text-[#d2a650]">{project.number}</span>
          <span aria-hidden="true" className="h-px w-6 bg-white/30" />
          <span className="rounded-full border border-white/20 px-3 py-1 text-[11px]">{project.classification}</span>
        </p>
        <h3 id={`project-${project.id}-name`} className={`mt-3 text-[clamp(2.7rem,14.5vw,5.5rem)] font-medium leading-[.92] tracking-[-.055em] text-[var(--pure-white)] lg:mt-0 lg:text-[7.3vw] lg:leading-none [@media(max-height:519px)_and_(orientation:landscape)]:text-[2.4rem]`}>
          <span data-line className="block lg:absolute lg:left-0 lg:top-[48%] lg:-translate-y-1/2">{words.first}{" "}</span>
          <span data-line className="block lg:absolute lg:right-0 lg:top-[48%] lg:-translate-y-1/2">{words.second}</span>
        </h3>
        <p data-line className="mt-4 max-w-[32ch] text-sm leading-6 text-[var(--metallic-silver)] lg:absolute lg:bottom-0 lg:left-0 lg:max-w-[24ch] lg:text-lg lg:leading-7">{project.category}</p>
        <div data-line className={`mt-5 flex flex-wrap items-center gap-x-7 gap-y-1 lg:absolute lg:bottom-0 lg:right-0 lg:mt-0 [@media(max-height:519px)_and_(orientation:landscape)]:mt-3`}>
          <button type="button" onClick={onEnter} className={primary}>Enter the command centre<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-y-0.5">↓</span></button>
        </div>
      </div>

      {/* 1. Purpose */}
      <div ref={(node) => { beats.current[1] = node; }} style={{ visibility: "hidden" }} className={beatClass}>
        {picture && <img src={media.cutout} alt="" className="absolute -right-[18%] top-[-10%] -z-10 h-[70%] w-auto max-w-none opacity-60 lg:-top-[20%] lg:h-[140%]" />}
        <div className="lg:absolute lg:left-0 lg:top-1/2 lg:w-[43%] lg:-translate-y-1/2">
          <h4 data-line className="text-[13px] text-[#d2a650] lg:text-[15px]">The problem</h4>
          <p data-line className={`mt-2 max-w-[46ch] text-sm leading-6 text-[#b7c1d2] lg:mt-3 lg:text-[clamp(1rem,1.25vw,1.3rem)] lg:leading-[1.6] [@media(max-height:519px)_and_(orientation:landscape)]:text-xs [@media(max-height:519px)_and_(orientation:landscape)]:leading-5`}>{words.problem}</p>
          <h4 data-line className={`mt-7 text-[13px] text-[#d2a650] lg:mt-14 lg:text-[15px] [@media(max-height:519px)_and_(orientation:landscape)]:mt-3`}>The solution</h4>
          <p data-line className={`mt-2 max-w-[30ch] text-balance text-[clamp(1.2rem,5.4vw,1.75rem)] font-medium leading-[1.22] tracking-[-.025em] text-[var(--pure-white)] lg:mt-3 lg:text-[clamp(1.6rem,2.3vw,2.6rem)] [@media(max-height:519px)_and_(orientation:landscape)]:max-w-none [@media(max-height:519px)_and_(orientation:landscape)]:text-base`}>{words.solution}</p>
        </div>
      </div>

      {/* 2. Command centre */}
      <div ref={(node) => { beats.current[2] = node; }} style={{ visibility: "hidden" }} className={beatClass}>
        {picture && <img src={media.cutout} alt="" className="absolute left-1/2 top-0 -z-10 h-[40%] w-auto max-w-none -translate-x-1/2 lg:h-[66%]" />}

        <div className="absolute inset-0 hidden [--panel:min(20vw,calc((100svh-250px)/1.94))] [perspective:1300px] lg:block">
          <div className="absolute left-0 top-1/2 flex w-[var(--panel)] -translate-y-1/2 flex-col gap-4 [transform-style:preserve-3d]">
            {standing(systems, -1, 0)}
            {standing(status, -1, 1)}
          </div>
          <div className="absolute right-0 top-1/2 flex w-[calc(var(--panel)*1.12)] -translate-y-1/2 flex-col gap-4 [transform-style:preserve-3d]">
            {standing(voice, 1, 0)}
            {standing(command, 1, 1)}
            <div data-line className="mt-4 text-right">
              <h4 className="text-[13px] text-[#d2a650]">Built with</h4>
              <ul className="mt-2 text-[13px] leading-6 text-[var(--metallic-silver)] xl:text-sm xl:leading-7">{project.technologies.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
          </div>
        </div>

        <div className="lg:absolute lg:bottom-0 lg:left-1/2 lg:w-[min(36vw,480px)] lg:-translate-x-1/2 lg:text-center">
          <div data-line className="lg:hidden">
            <div className={`flex h-[20svh] items-end [@media(max-height:519px)_and_(orientation:landscape)]:absolute [@media(max-height:519px)_and_(orientation:landscape)]:right-full [@media(max-height:519px)_and_(orientation:landscape)]:top-1/2 [@media(max-height:519px)_and_(orientation:landscape)]:mr-6 [@media(max-height:519px)_and_(orientation:landscape)]:h-[170px] [@media(max-height:519px)_and_(orientation:landscape)]:w-[24vw] [@media(max-height:519px)_and_(orientation:landscape)]:items-center [@media(max-height:519px)_and_(orientation:landscape)]:-translate-y-1/2`}>
              <img src={panel.src} alt={panel.alt} width={panel.size[0]} height={panel.size[1]} className="h-auto max-h-full w-auto max-w-full object-contain object-left-bottom" />
            </div>
            <div role="group" aria-label="Parts of the interface" className="pointer-events-auto mt-3 grid grid-cols-4 border-b border-white/15">
              {panels.map((item, i) => <button key={item.id} type="button" onClick={() => choose(i)} aria-pressed={i === chosen} className={`-mb-px min-h-11 border-b text-left text-[13px] transition-colors ${i === chosen ? "border-[#d2a650] text-[var(--pure-white)]" : "border-transparent text-[#98a4b8]"}`}>{item.tab}</button>)}
            </div>
          </div>
          <div data-line aria-live="polite" className={`mt-4 min-h-[74px] lg:mt-0 lg:min-h-[78px] [@media(max-height:519px)_and_(orientation:landscape)]:mt-2 [@media(max-height:519px)_and_(orientation:landscape)]:min-h-0`}>
            <h4 className="text-lg font-medium leading-tight tracking-[-.02em] text-[var(--pure-white)] lg:text-[22px]">{panel.title}</h4>
            <p className="mt-1.5 max-w-[46ch] text-balance text-[13px] leading-5 text-[#b7c1d2] lg:mx-auto lg:text-sm lg:leading-6">{panel.text}</p>
          </div>
          <div data-line className={`mt-4 flex flex-wrap items-center gap-x-6 lg:justify-center [@media(max-height:519px)_and_(orientation:landscape)]:mt-2`}>{explore}</div>
        </div>
        <p data-line className="absolute left-0 top-full mt-1 hidden text-[11px] text-[#98a4b8] lg:block">{words.source}</p>
      </div>
      <p className="sr-only">{project.introduction}</p>
    </article>
  );
}
