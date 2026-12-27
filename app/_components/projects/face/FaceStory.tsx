"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref, type RefObject } from "react";
import type { Project } from "../projectsData";
import { smooth } from "../shapes";
import { LAST, marks, media, regions, states, words } from "./story";

export type FaceHandle = {
  /** `offset` runs from -1, not yet arrived, through 0 to 1, gone. */
  move: (offset: number, step: number) => void;
};
type Props = {
  ref: Ref<FaceHandle>;
  project: Project;
  /** Shared with the scene: the chosen part of the face, the state on the recording, and the recognition frame. */
  region: RefObject<number>;
  status: RefObject<number>;
  frame: RefObject<HTMLDivElement | null>;
  /** Without WebGL the face is shown as a picture. */
  picture: boolean;
  /** False while the recording should rest. */
  playing: boolean;
  reducedMotion: boolean;
  onStep: (step: number) => void;
  onExplore: () => void;
};

// Written out in full, because Tailwind only finds complete class names.
const text = "absolute inset-x-5 bottom-[112px] sm:inset-x-8 lg:inset-x-auto [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[56px] [@media(max-height:519px)_and_(orientation:landscape)]:right-[54%]";
const middle = "lg:bottom-[92px] lg:top-[92px] lg:flex lg:flex-col lg:justify-center";
const title = "text-balance text-[clamp(1.8rem,8vw,2.9rem)] font-light leading-[1.02] tracking-[-.045em] text-[#f1eee8] lg:text-[clamp(2.6rem,min(4.6vw,8.4svh),5.8rem)] lg:leading-[.98] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.5rem]";
const copy = "mt-3 max-w-[44ch] text-pretty text-[13px] leading-5 text-[#b4b1ab] lg:mt-7 lg:text-[clamp(.95rem,1.1vw,1.15rem)] lg:leading-[1.7]";
const note = "text-[11px] leading-4 text-[#908d87]";
const primary = "pointer-events-auto group inline-flex min-h-12 items-center gap-5 rounded-none bg-[#ece8e0] px-6 text-[13px] font-semibold text-[#12110f] transition-colors duration-300 hover:bg-white";

/** Face Recognition: a face is lit, measured, asked to blink, found by the real software and entered in the register. */
export default function FaceStory({ ref, project, region, status, frame, picture, playing, reducedMotion, onStep, onExplore }: Props) {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [current, setCurrent] = useState(-1);
  const [part, setPart] = useState(0);
  const [state, setState] = useState<number>(states.length - 1);
  const [present, setPresent] = useState(2);
  /** The state the visitor has chosen to look at, or -1 while the recording simply plays. */
  const [held, setHeld] = useState(-1);
  const holding = useRef(-1);

  useImperativeHandle(ref, () => ({
    move(offset, step) {
      if (!root.current) return;
      const shown = Math.abs(offset) < 0.6;
      root.current.style.visibility = shown ? "visible" : "hidden";
      setCurrent(shown ? Math.round(step) : -1);
      if (!shown) return;
      root.current.querySelectorAll<HTMLElement>("[data-step]").forEach((element) => {
        const at = Number(element.dataset.step);
        const away = step - at + (at === 0 && offset < 0 ? offset : at === LAST && offset > 0 ? offset : 0);
        const visible = Math.abs(away) < 0.5 && (offset < 0 ? at === 0 || step > 0 : true);
        element.style.visibility = visible ? "inherit" : "hidden";
        if (!visible) return;
        // Everything here comes into focus, the way a lens finds its subject.
        element.querySelectorAll<HTMLElement>("[data-line]").forEach((line, n) => {
          const hidden = smooth((Math.abs(away) - 0.04 - (away < 0 ? n * 0.03 : 0)) / 0.3);
          line.style.opacity = String(1 - hidden);
          line.style.filter = hidden ? `blur(${(hidden * 14).toFixed(1)}px)` : "none";
        });
        element.querySelectorAll<HTMLElement>("[data-screen]").forEach((screen, n) => {
          const hidden = smooth((Math.abs(away) - 0.03 - (away < 0 ? n * 0.05 : 0)) / 0.36);
          screen.style.opacity = String(1 - hidden);
          screen.style.filter = hidden ? `blur(${(hidden * 18).toFixed(1)}px)` : "none";
          screen.style.transform = hidden ? `scale(${1 + hidden * (away < 0 ? 0.08 : -0.06)})` : "none";
        });
      });
    },
  }), []);

  const look = (time: number) => {
    const next = time < states[1].at - 0.03 ? 0 : time < marks[1] ? 1 : 2;
    status.current = next;
    setState(next);
    setPresent(marks.filter((mark) => time >= mark).length);
  };

  // The recording begins when it is reached, and starts over on the next visit.
  const watching = current === 4;
  useEffect(() => {
    const player = video.current;
    if (!player || !watching) return;
    if (!playing) { player.pause(); return; }
    if (reducedMotion || holding.current >= 0) return;
    player.play().catch(() => { /* Not allowed here: the picture and the three moments remain. */ });
    return () => player.pause();
  }, [watching, playing, reducedMotion]);
  useEffect(() => {
    if (watching) return;
    holding.current = -1;
    setHeld(-1);
    // Everywhere else, the outcome stands.
    status.current = 2;
    setState(2);
    setPresent(2);
    const player = video.current;
    if (player && player.currentTime > 0) player.currentTime = 0;
  }, [watching, status]);

  const hold = (index: number) => {
    const player = video.current;
    if (!player) return;
    holding.current = index;
    setHeld(index);
    player.pause();
    player.currentTime = states[index].hold;
    look(states[index].hold);
  };
  const replay = () => {
    const player = video.current;
    if (!player) return;
    holding.current = -1;
    setHeld(-1);
    player.currentTime = 0;
    player.play().catch(() => { /* As above. */ });
  };

  const choose = (index: number) => {
    const next = part === index ? 0 : index;
    region.current = next;
    setPart(next);
    // Still scenes are drawn again when the page moves.
    window.dispatchEvent(new Event("scroll"));
  };

  return <>
    <article ref={root} aria-labelledby={`project-${project.id}-name`} style={{ visibility: "hidden" }} className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {picture && (
        // eslint-disable-next-line @next/next/no-img-element -- supplied ready-sized
        <img src={media.portrait} alt="" loading="lazy" className={`absolute left-1/2 top-[11%] h-[42%] mix-blend-lighten max-lg:[@media(max-height:700px)]:h-[30%] w-auto max-w-none -translate-x-1/2 transition-opacity duration-500 lg:left-auto lg:right-[8vw] lg:top-[10%] lg:h-[78%] lg:translate-x-0 ${current === 0 || current === LAST ? "opacity-100" : current === 2 || current === 3 ? "opacity-60" : "opacity-0"} ${current === LAST ? "lg:left-[6vw] lg:right-auto" : ""}`} />
      )}

      {/* 0. The face */}
      <div data-step="0" className="absolute inset-0">
        <div className={`${text} lg:bottom-[104px] lg:left-[5vw] lg:top-[112px] lg:flex lg:w-[62%] lg:flex-col lg:justify-between`}>
          <p data-line className="flex items-center gap-3 text-xs text-[#b4b1ab]"><span className="font-mono">{project.number}</span><span aria-hidden="true" className="h-px w-6 bg-white/30" /><span>{project.classification}</span></p>
          <div>
            <h3 id={`project-${project.id}-name`} className="mt-3 text-[clamp(3.1rem,17vw,7rem)] font-light leading-[.84] tracking-[-.065em] text-[#f4f1eb] lg:mt-0 lg:text-[clamp(5rem,min(10.4vw,21svh),13rem)] [@media(max-height:519px)_and_(orientation:landscape)]:text-[3rem]">
              {words.title.map((line, i) => <span key={line} data-line className="block">{line}{i < 1 && " "}</span>)}
            </h3>
            <div data-line className="mt-5 flex flex-col items-start gap-5 lg:mt-8 lg:gap-6 xl:mt-10 xl:flex-row xl:items-center xl:gap-10 [@media(max-height:519px)_and_(orientation:landscape)]:mt-3 [@media(max-height:519px)_and_(orientation:landscape)]:gap-3">
              <p className="max-w-[34ch] text-[15px] leading-6 text-[#d9d5cd] lg:text-lg lg:leading-7 [@media(max-height:519px)_and_(orientation:landscape)]:text-[13px] [@media(max-height:519px)_and_(orientation:landscape)]:leading-5">{project.category}</p>
              <button type="button" onClick={() => onStep(1)} className={`${primary} shrink-0`}>See how it works<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-y-0.5">↓</span></button>
            </div>
          </div>
        </div>
      </div>

      {/* 1. The problem: a face in the dark, not yet known */}
      <div data-step="1" className="absolute inset-0">
        <div className={`${text} ${middle} lg:right-[5vw] lg:w-[40%]`}><h4 data-line className={title}>{words.problem.title}</h4><p data-line className={copy}>{words.problem.text}</p></div>
      </div>

      {/* 2. Structure */}
      <div data-step="2" className="absolute inset-0">
        <div className={`${text} ${middle} lg:left-[5vw] lg:w-[38%]`}>
          <h4 data-line className={title}>{words.structure.title}</h4><p data-line className={copy}>{words.structure.text}</p>
          <ul data-line aria-label="Parts of the face" className="mt-4 flex flex-wrap gap-x-6 lg:mt-9 lg:gap-x-8 [@media(max-height:519px)_and_(orientation:landscape)]:mt-1 [@media(max-height:519px)_and_(orientation:landscape)]:gap-x-4">
            {regions.map((name, i) => <li key={name}>
              <button type="button" aria-pressed={part === i + 1} onClick={() => choose(i + 1)} className={`pointer-events-auto min-h-11 border-b text-[14px] transition-colors duration-300 lg:text-base ${part === i + 1 ? "border-[#f1eee8] text-[#f1eee8]" : "border-white/20 text-[#a5a29c] hover:border-white/60 hover:text-[#f1eee8]"}`}>{name}</button>
            </li>)}
          </ul>
          <p data-line className={`${note} mt-4 max-w-[46ch] lg:mt-9 [@media(max-height:519px)_and_(orientation:landscape)]:mt-2`}>{words.structure.note}</p>
        </div>
      </div>

      {/* 3. The blink */}
      <div data-step="3" className="absolute inset-0">
        <div className={`${text} ${middle} lg:left-[5vw] lg:w-[31%]`}><h4 data-line className={title}>{words.blink.title}</h4><p data-line className={copy}>{words.blink.text}</p></div>
      </div>

      {/* 4. The software itself */}
      <div data-step="4" className="absolute inset-0 max-lg:[@media(orientation:portrait)]:flex max-lg:[@media(orientation:portrait)]:flex-col max-lg:[@media(orientation:portrait)]:justify-end max-lg:[@media(orientation:portrait)]:gap-6 max-lg:[@media(orientation:portrait)]:pb-[112px]">
        <div className="lg:absolute lg:bottom-[112px] lg:right-[5vw] lg:top-[104px] lg:flex lg:w-[62%] lg:items-center lg:justify-end [@media(max-height:519px)_and_(orientation:landscape)]:absolute [@media(max-height:519px)_and_(orientation:landscape)]:right-8 [@media(max-height:519px)_and_(orientation:landscape)]:top-[88px] [@media(max-height:519px)_and_(orientation:landscape)]:w-[min(54%,calc((100svh-150px)*1.78))]">
          <div data-screen data-seen="recording" className="relative w-full lg:w-[min(100%,calc((100svh-216px)*1.78))]">
            <video ref={video} src={watching || held >= 0 ? media.video : undefined} poster={media.poster} muted playsInline preload="none" width={1104} height={620} onTimeUpdate={(event) => { if (watching && holding.current < 0) look(event.currentTarget.currentTime); }}
              aria-label="Recording of the software recognising two people: each face is framed, a blink is asked for, and both are marked in green. Their names are covered." className="block aspect-[1104/620] w-full bg-black object-cover" />
          </div>
        </div>
        <div className="px-5 sm:px-8 lg:absolute lg:bottom-[112px] lg:left-[5vw] lg:top-[104px] lg:flex lg:w-[25%] lg:flex-col lg:justify-center lg:px-0 [@media(max-height:519px)_and_(orientation:landscape)]:absolute [@media(max-height:519px)_and_(orientation:landscape)]:left-0 [@media(max-height:519px)_and_(orientation:landscape)]:top-[88px] [@media(max-height:519px)_and_(orientation:landscape)]:w-[44%]">
          <h4 data-line className={`${title} lg:!text-[clamp(2.1rem,min(3.4vw,6.4svh),4.2rem)]`}>{words.recording.title}</h4>
          <ol data-line className="mt-4 lg:mt-8 [@media(max-height:519px)_and_(orientation:landscape)]:mt-1">
            {states.map((item, i) => <li key={item.name}>
              <button type="button" onClick={() => hold(i)} aria-current={state === i ? "step" : undefined} className="pointer-events-auto grid min-h-11 w-full grid-cols-[14px_1fr] items-baseline gap-x-3 py-1.5 text-left lg:py-2.5 [@media(max-height:519px)_and_(orientation:landscape)]:py-0.5">
                <span aria-hidden="true" className={`h-2.5 w-2.5 border transition-colors duration-300 ${state === i ? "" : "!bg-transparent"}`} style={{ borderColor: item.color, backgroundColor: item.color }} />
                <span className={`text-[14px] transition-colors duration-300 lg:text-base ${state === i ? "text-[#f1eee8]" : "text-[#8f8c86]"}`}>{item.name}<span className="mt-0.5 block text-[12px] leading-[1.45] text-[#a5a29c] lg:text-[13px] [@media(max-height:519px)_and_(orientation:landscape)]:hidden">{item.text}</span></span>
              </button>
            </li>)}
          </ol>
          <div data-line className="mt-2 flex flex-wrap items-center gap-x-6 lg:mt-5"><button type="button" onClick={replay} className="pointer-events-auto min-h-11 border-b border-white/30 text-[13px] text-[#f1eee8] transition-colors hover:border-white">Play the recording</button></div>
          <p data-line className={`${note} mt-2 lg:mt-5 [@media(max-height:519px)_and_(orientation:landscape)]:mt-0`}>{words.recording.note}</p>
        </div>
      </div>

      {/* 5. The enrolled */}
      <div data-step="5" className="absolute inset-0">
        <div className={`${text} ${middle} lg:left-[5vw] lg:w-[33%]`}><h4 data-line className={title}>{words.enrolled.title}</h4><p data-line className={copy}>{words.enrolled.text}</p></div>
      </div>

      {/* 6. The register */}
      <div data-step="6" className="absolute inset-0">
        <div className={`${text} ${middle} lg:left-[5vw] lg:w-[31%]`}>
          <h4 data-line className={title}>{words.register.title}</h4><p data-line className={copy}>{words.register.text}</p><p data-line className={`${note} mt-3 lg:mt-7`}>{words.register.note}</p>
        </div>
        {/* eslint-disable @next/next/no-img-element -- the captures are supplied ready-sized */}
        <div className="max-lg:absolute max-lg:inset-x-5 max-lg:top-[30svh] sm:max-lg:inset-x-[14%] lg:absolute lg:bottom-[112px] lg:right-[5vw] lg:top-[104px] lg:flex lg:w-[47%] lg:flex-col lg:items-end lg:justify-center lg:gap-4 [@media(max-height:519px)_and_(orientation:landscape)]:!left-[50%] [@media(max-height:519px)_and_(orientation:landscape)]:!right-8 [@media(max-height:519px)_and_(orientation:landscape)]:!top-[42svh]">
          <div className="flex w-full justify-end gap-4 lg:w-[min(100%,calc((100svh-350px)*1.593))]">
            <img data-screen src={media.session} alt="Start an attendance session: room, late after 15 minutes, and a button that starts the session and opens the camera" width={893} height={128} loading="lazy" decoding="async" className="h-auto min-w-0 flex-1 bg-white object-contain max-lg:hidden" />
            <img data-screen src={media.counts[present]} alt={`${present} of 8 present on the roster`} width={154} height={110} loading="lazy" decoding="async" className="h-auto w-[17%] bg-white object-cover max-lg:hidden" />
          </div>
          <img data-screen data-seen="roster" src={media.roster} alt="The roster: eight enrolled students, with their names and numbers covered" width={755} height={474} loading="lazy" decoding="async" className="h-auto w-full bg-white max-lg:max-w-[calc((100svh-520px)*1.593)] max-lg:min-w-[230px] max-lg:[@media(orientation:portrait)]:mx-auto lg:w-[min(100%,calc((100svh-350px)*1.593))]" />
        </div>
        {/* eslint-enable @next/next/no-img-element */}
      </div>

      {/* 7. The project */}
      <div data-step="7" className="absolute inset-0">
        <div className={`${text} ${middle} lg:right-[5vw] lg:w-[43%]`}>
          <p data-line className="text-pretty text-[clamp(1.15rem,5vw,1.7rem)] font-light leading-[1.24] tracking-[-.025em] text-[#f1eee8] lg:text-[clamp(1.6rem,min(2.5vw,4.6svh),3.1rem)] lg:leading-[1.18] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.05rem]">{words.solution}</p>
          <dl data-line className="mt-5 grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-[13px] leading-5 lg:mt-10 lg:text-[15px] lg:leading-6 [@media(max-height:519px)_and_(orientation:landscape)]:mt-3">
            <dt className="text-[#908d87]">Category</dt><dd className="text-[#e2ded6]">{project.classification}</dd>
            <dt className="text-[#908d87]">Built with</dt><dd className="text-[#e2ded6]">{project.technologies.join(" · ")}</dd>
          </dl>
          <div data-line className="mt-6 lg:mt-10 [@media(max-height:519px)_and_(orientation:landscape)]:mt-3"><button type="button" onClick={onExplore} aria-haspopup="dialog" aria-label={`Explore project: ${project.name}`} className={primary}>Explore project<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span></button></div>
        </div>
      </div>
    </article>

    {/* The recognition frame, drawn as the software draws it. The scene moves it, in Recognition.tsx. */}
    <div ref={frame} aria-hidden="true" style={{ visibility: "hidden" }} className="pointer-events-none absolute left-0 top-0 z-[11] border-2 border-[color:var(--ink)] will-change-transform">
      <span className="absolute -left-0.5 bottom-full whitespace-nowrap bg-[var(--ink)] px-2.5 py-1 text-[12px] font-semibold leading-4 text-white opacity-0 transition-opacity duration-300 lg:text-[13px]" />
    </div>
  </>;
}
