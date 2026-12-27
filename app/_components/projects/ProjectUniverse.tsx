"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "framer-motion";
import { useLenis } from "lenis/react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { hasWebGL, SceneBoundary } from "../Services";
import { useSceneVisibility } from "../useSceneVisibility";
import AlayaStory, { type AlayaHandle } from "./alaya/AlayaStory";
import { LAST as LAST_STEP, steps, toStep } from "./alaya/story";
import CuibexStory, { type CuibexHandle } from "./cuibex/CuibexStory";
import { LAST as LAST_CHAPTER, steps as chapters, toStep as toChapter } from "./cuibex/story";
import { compositions } from "./compositions";
import FaceStory, { type FaceHandle } from "./face/FaceStory";
import { LAST as LAST_STAGE, steps as stages, toStep as toStage } from "./face/story";
import MediaSlot from "./MediaSlot";
import ProjectDialog, { type View } from "./ProjectDialog";
import ProjectMotif from "./ProjectMotif";
import { projects, universe } from "./projectsData";
import { clamp, smooth } from "./shapes";
import VisionaryStory from "./visionary/VisionaryStory";

const ProjectWorld = dynamic(() => import("./ProjectWorld"), { ssr: false });

const COUNT = projects.length;
/** Extra screen of scrolling in which the last project rests before the section moves on. */
const REST = 0.3;

/** Further screens that ONEXA Visionary, the first project, takes to tell its story. */
const STORY = 2;
/** Alaya Eye Care, the second project, and its further screens. */
const ALAYA = 2;
const ALAYA_STORY = steps[LAST_STEP];
/** CUIBEX CRM, the third project, and its further screens. */
const CUIBEX = 3;
const CUIBEX_STORY = chapters[LAST_CHAPTER];
/** Face Recognition, the fourth project, and its further screens. */
const FACE = 4;
const FACE_STORY = stages[LAST_STAGE];
/** Extra screens at each stop: the opening, then the projects. */
const extra = (stop: number) => (stop === 1 ? STORY : stop === ALAYA ? ALAYA_STORY : stop === CUIBEX ? CUIBEX_STORY : stop === FACE ? FACE_STORY : 0);

/** Rests at each whole number before travelling on to the next. */
function dwell(raw: number) {
  const index = Math.floor(raw);
  const t = clamp((raw - index - 0.2) / 0.6);
  return index + t * t * t * (t * (t * 6 - 15) + 10);
}
/** Screens scrolled, as a place in the journey and a beat of the first project's story. */
const toPosition = (screens: number) => {
  let stop = 0;
  while (stop < COUNT && screens >= screenOf(stop + 1)) stop++;
  return dwell(clamp(stop + Math.max(0, screens - screenOf(stop) - extra(stop)), 0, COUNT));
};
const toBeat = (screens: number) => dwell(clamp(screens - 1, 0, STORY));
/** The screen at which a stop begins. */
const screenOf = (stop: number) => stop + (stop > 1 ? STORY : 0) + (stop > ALAYA ? ALAYA_STORY : 0) + (stop > CUIBEX ? CUIBEX_STORY : 0) + (stop > FACE ? FACE_STORY : 0);

/** Moves the words and media of one layer for its distance from the centre of attention. */
function settle(layer: HTMLElement, offset: number) {
  const shown = Math.abs(offset) < 0.5;
  layer.style.visibility = shown ? "visible" : "hidden";
  if (!shown) return;
  const direction = offset < 0 ? 1 : -1;
  // Lines leave one after another; the media travels further, so it reads as nearer.
  layer.querySelectorAll<HTMLElement>("[data-line]").forEach((line, n) => {
    const hidden = smooth((Math.abs(offset) - 0.03 - n * 0.022) / 0.3);
    line.style.opacity = String(1 - hidden);
    line.style.transform = hidden ? `translate3d(0, ${direction * hidden * 40}px, 0)` : "none";
  });
  const media = layer.querySelector<HTMLElement>("[data-media]");
  if (media) {
    const hidden = smooth((Math.abs(offset) - 0.02) / 0.42);
    media.style.opacity = String(1 - hidden);
    media.style.transform = hidden ? `translate3d(0, ${direction * hidden * 130}px, 0) scale(${1 - hidden * 0.07})` : "none";
  }
  // Interface panels swing in from behind the face, one after another.
  layer.querySelectorAll<HTMLElement>("[data-panel]").forEach((panel) => {
    const side = Number(panel.dataset.panel);
    const hidden = smooth((Math.abs(offset) - 0.02 - Number(panel.dataset.order) * 0.07) / 0.36);
    panel.style.opacity = String(1 - hidden);
    panel.style.transform = hidden ? `translate3d(${-side * hidden * 46}%, 0, ${-hidden * 620}px) rotateY(${-side * hidden * 38}deg)` : "none";
  });
}

// Written out in full, because Tailwind only finds complete class names.
const beside = "[@media(max-height:519px)_and_(orientation:landscape)]:!flex-row [@media(max-height:519px)_and_(orientation:landscape)]:items-center [@media(max-height:519px)_and_(orientation:landscape)]:justify-between [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[52px]";
const primary = "pointer-events-auto group inline-flex min-h-12 items-center gap-5 rounded-full bg-[var(--electric-blue)] px-6 text-[13px] font-semibold text-[var(--midnight-black)] transition duration-300 hover:bg-[var(--cyan-blue)]";
const secondary = "pointer-events-auto inline-flex min-h-12 items-center gap-3 rounded-full border border-white/20 px-6 text-[13px] font-medium text-[var(--metallic-silver)] transition-colors hover:border-white/50 hover:text-[var(--pure-white)]";

const Grid = () => <svg aria-hidden="true" viewBox="0 0 13 13" className="h-[13px] w-[13px] fill-current">{[0, 5, 10].flatMap((y) => [0, 5, 10].map((x) => <rect key={`${x}${y}`} x={x} y={y} width="3" height="3" />))}</svg>;

/** The controls in ink instead of light, for the project told on a bright ground. */
const onPaper = { "--color-white": "#14263a", "--pure-white": "#14263a", "--metallic-silver": "#243b52", "--cool-steel": "#4c6072", "--deep-navy": "#f6f8f8", "--electric-blue": "#17385a" } as CSSProperties;

export default function ProjectUniverse() {
  const reducedMotion = Boolean(useReducedMotion());
  const scene = useSceneVisibility<HTMLDivElement>();
  const lenis = useLenis();
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLElement | null)[]>([]);
  const position = useRef(0);
  const beat = useRef(0);
  const screens = useRef(0);
  const beats = useRef<(HTMLElement | null)[]>([]);
  const gaze = useRef<[number, number]>([0.24, 0.1]);
  const cut = useRef(false);
  const alaya = useRef<AlayaHandle>(null);
  const cuibex = useRef<CuibexHandle>(null);
  const chapter = useRef(0);
  const channel = useRef(-1);
  const face = useRef<FaceHandle>(null);
  const stageOf = useRef(0);
  const region = useRef(0);
  const status = useRef(2);
  const seen = useRef<HTMLDivElement>(null);
  /** True while Alaya's bright room hides the space behind it, which then need not be drawn. */
  const walledNow = useRef(false);
  const [walled, setWalled] = useState(false);
  /** True while that room is behind the controls. */
  const [paper, setPaper] = useState(false);
  const cutTimer = useRef(0);
  /** 0 is the opening; 1 to 9 are the projects. */
  const [active, setActive] = useState(0);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [view, setView] = useState<View | null>(null);

  useEffect(() => { setWebgl(hasWebGL()); }, []);

  useEffect(() => {
    const update = () => {
      if (!track.current || !stage.current) return;
      screens.current = -track.current.getBoundingClientRect().top / stage.current.clientHeight;
      position.current = toPosition(screens.current);
      beat.current = toBeat(screens.current);
      const nearest = Math.round(position.current);
      const read = reducedMotion ? nearest : position.current;
      setActive(nearest);
      layers.current.forEach((layer, i) => { if (layer) settle(layer, read - i); });
      const part = reducedMotion ? Math.round(beat.current) : beat.current;
      beats.current.forEach((layer, i) => { if (layer) settle(layer, read - 1 + part - i); });
      const step = toStep(clamp(screens.current - screenOf(ALAYA), 0, ALAYA_STORY));
      const offset = read - ALAYA;
      alaya.current?.move(offset, reducedMotion ? Math.round(step) : step, stage.current.clientWidth, stage.current.clientHeight);
      const told = toChapter(clamp(screens.current - screenOf(CUIBEX), 0, CUIBEX_STORY));
      chapter.current = told;
      cuibex.current?.move(read - CUIBEX, reducedMotion ? Math.round(told) : told);
      const reached = toStage(clamp(screens.current - screenOf(FACE), 0, FACE_STORY));
      stageOf.current = reached;
      face.current?.move(read - FACE, reducedMotion ? Math.round(reached) : reached);
      const hidden = offset > -0.34 && offset < 0.12;
      // The space has not moved meanwhile, so it picks up at the right place.
      if (!hidden && walledNow.current) cut.current = true;
      walledNow.current = hidden;
      setWalled(hidden);
      setPaper(offset > -0.74 && offset < 0.36);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [reducedMotion]);

  // The page underneath stays still while a view covers it.
  const covered = view !== null;
  useEffect(() => {
    if (!covered || !lenis) return;
    lenis.stop();
    return () => lenis.start();
  }, [covered, lenis]);

  useEffect(() => () => window.clearTimeout(cutTimer.current), []);

  const land = useCallback((screen: number, immediate: boolean) => {
    if (!track.current || !stage.current) return;
    const top = window.scrollY + track.current.getBoundingClientRect().top + screen * stage.current.clientHeight;
    if (immediate) cut.current = true;
    if (lenis) lenis.scrollTo(top, { immediate, force: true, duration: 1.3 });
    else window.scrollTo({ top, behavior: immediate ? "instant" : "auto" });
  }, [lenis]);

  /** Neighbours are reached by travelling; anything further is a short dissolve, not a rush past every project between. */
  const goTo = useCallback((stop: number) => {
    const goal = screenOf(clamp(stop, 0, COUNT));
    if (reducedMotion) { land(goal, true); return; }
    if (Math.abs(goal - screens.current) <= 1.2) { land(goal, false); return; }
    window.clearTimeout(cutTimer.current);
    if (veil.current) veil.current.style.opacity = "1";
    cutTimer.current = window.setTimeout(() => {
      land(goal, true);
      cutTimer.current = window.setTimeout(() => { if (veil.current) veil.current.style.opacity = "0"; }, 90);
    }, 260);
  }, [land, reducedMotion]);

  /** The journey follows whichever project is opened, so closing it leaves the visitor in the right place. */
  const show = useCallback((next: View) => {
    if (next.kind === "project" && Math.round(position.current) !== next.index + 1) land(screenOf(next.index + 1), true);
    setView(next);
  }, [land]);
  const close = useCallback(() => setView(null), []);
  const contact = useCallback(() => {
    setView(null);
    // After the closing view has given the page back.
    window.setTimeout(() => {
      const target = document.getElementById("contact");
      if (!target) return;
      if (lenis) { lenis.start(); lenis.scrollTo(target, { immediate: reducedMotion, force: true, duration: 1.2 }); }
      else target.scrollIntoView();
    }, 320);
  }, [lenis, reducedMotion]);

  const onRailKey = (event: KeyboardEvent<HTMLElement>) => {
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const buttons = [...event.currentTarget.querySelectorAll("button")];
    const next = clamp(buttons.indexOf(document.activeElement as HTMLButtonElement) + step, 0, COUNT - 1);
    buttons[next].focus({ preventScroll: true });
    goTo(next + 1);
  };

  const still = active > 0 ? compositions[active - 1] : null;
  const fallback = still && active > FACE && <div aria-hidden="true" className="absolute inset-0">
    <ProjectMotif index={active - 1} className="absolute left-1/2 top-[25%] h-[34%] -translate-x-1/2 -translate-y-1/2 text-[#9fb4d6] opacity-50 lg:left-[var(--x)] lg:top-[var(--y)] lg:h-[66%]" style={{ "--x": `${50 + still.desktop.at[0] * 50}%`, "--y": `${50 - still.desktop.at[1] * 50}%` } as CSSProperties} />
  </div>;

  return (
    <section id="work" aria-labelledby="projects-title" className="relative scroll-mt-[-5rem] bg-[var(--midnight-black)] text-[var(--metallic-silver)]">
      <div ref={track} className="relative" style={{ height: `${(COUNT + 1 + STORY + ALAYA_STORY + CUIBEX_STORY + FACE_STORY + REST) * 100}svh` }}>
        {/* Link targets, such as /#project-onegpt. They cancel the page's scroll padding because the stage fills the screen. */}
        {projects.map((project, i) => <span key={project.id} id={`project-${project.id}`} aria-hidden="true" className="absolute scroll-mt-[-5rem]" style={{ top: `${screenOf(i + 1) * 100}svh` }} />)}

        <div ref={stage} className="sticky top-0 isolate h-[100svh] min-h-[340px] w-full overflow-hidden">
          <div ref={scene.ref} className="pointer-events-none absolute inset-0 z-0">
            {webgl === false && fallback}
            {webgl && scene.shouldRender && (
              <SceneBoundary fallback={fallback}>
                <ProjectWorld position={position} beat={beat} chapter={chapter} channel={channel} stage={stageOf} region={region} status={status} seen={seen} gaze={gaze} cut={cut} reducedMotion={reducedMotion} active={scene.visible && !covered && !walled} />
              </SceneBoundary>
            )}
            {/* Settles the space into the page above and the controls below. */}
            <div className="absolute inset-x-0 top-0 h-[18%] bg-gradient-to-b from-[var(--midnight-black)] to-transparent" />
            <div className={`absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[var(--midnight-black)] via-[var(--midnight-black)]/80 to-transparent transition-opacity duration-500 lg:h-[20%] lg:via-[var(--midnight-black)]/50 lg:opacity-100 ${still && !still.mediaFirst ? "opacity-0" : ""}`} />
            <div className="absolute inset-x-0 bottom-0 h-[17%] bg-gradient-to-t from-[var(--midnight-black)] via-[var(--midnight-black)]/85 to-transparent lg:hidden" />
          </div>

          <header ref={(node) => { layers.current[0] = node; }} className={`[@media(max-height:519px)_and_(orientation:landscape)]:bottom-[60px] pointer-events-none absolute inset-x-5 bottom-[118px] top-[92px] z-10 flex flex-col justify-end sm:inset-x-8 lg:inset-x-[5vw] lg:bottom-[92px] lg:justify-center`}>
            <p data-line className="mb-5 [@media(max-height:519px)_and_(orientation:landscape)]:mb-3 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[.24em] text-[var(--electric-blue)] lg:mb-8"><span aria-hidden="true" className="h-px w-9 bg-current max-sm:hidden" />{universe.label}</p>
            <h2 id="projects-title" className="text-[clamp(3.1rem,15vw,6rem)] font-medium leading-[.92] tracking-[-.055em] text-[var(--pure-white)] lg:text-[clamp(4.5rem,8.6vw,10.5rem)] [@media(max-height:519px)_and_(orientation:landscape)]:text-[2.6rem]">
              {universe.title.map((line, i) => <span key={line} data-line className="block">{line}{i < universe.title.length - 1 && " "}</span>)}
            </h2>
            <div data-line className="mt-6 flex flex-col gap-6 lg:mt-10 lg:flex-row lg:items-end lg:gap-12 [@media(max-height:519px)_and_(orientation:landscape)]:mt-4 [@media(max-height:519px)_and_(orientation:landscape)]:flex-row [@media(max-height:519px)_and_(orientation:landscape)]:items-center">
              <p className="max-w-[38ch] text-sm leading-6 text-[#b7c1d2] lg:text-base lg:leading-7">{universe.introduction}</p>
              <button type="button" onClick={() => goTo(1)} className={`${primary} shrink-0 self-start lg:self-auto`}>Start exploring<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-y-0.5">↓</span></button>
            </div>
          </header>

          <VisionaryStory project={projects[0]} beats={beats} gaze={gaze} picture={webgl === false} onEnter={() => land(screenOf(1) + STORY, reducedMotion)} onExplore={() => show({ kind: "project", index: 0, fromGallery: false })} />

          <AlayaStory ref={alaya} project={projects[ALAYA - 1]} onStep={(step) => land(screenOf(ALAYA) + steps[step], reducedMotion)} onExplore={() => show({ kind: "project", index: ALAYA - 1, fromGallery: false })} />

          <CuibexStory ref={cuibex} project={projects[CUIBEX - 1]} channel={channel} picture={webgl === false} onStep={(step) => land(screenOf(CUIBEX) + chapters[step], reducedMotion)} onExplore={() => show({ kind: "project", index: CUIBEX - 1, fromGallery: false })} />

          <FaceStory ref={face} project={projects[FACE - 1]} region={region} status={status} frame={seen} picture={webgl === false} playing={scene.visible && !covered} reducedMotion={reducedMotion} onStep={(step) => land(screenOf(FACE) + stages[step], reducedMotion)} onExplore={() => show({ kind: "project", index: FACE - 1, fromGallery: false })} />

          {projects.map((project, i) => {
            if (i < FACE) return null;
            const composition = compositions[i];
            return (
              <article key={project.id} ref={(node) => { layers.current[i + 1] = node; }} aria-labelledby={`project-${project.id}-name`} style={{ visibility: "hidden" }}
                className={`pointer-events-none absolute inset-x-5 bottom-[112px] top-[92px] z-10 flex justify-end gap-5 max-lg:[@media(max-height:700px)]:gap-4 sm:inset-x-8 lg:inset-x-[5vw] lg:bottom-[112px] lg:block ${composition.mediaFirst ? "flex-col" : "flex-col-reverse"} ${beside}`}>
                <div data-media className={`w-[min(100%,46svh)] shrink-0 max-lg:[@media(max-height:700px)_and_(orientation:portrait)]:w-[33svh] sm:w-[min(100%,58svh)] ${i % 2 ? "self-end" : ""} ${composition.media} [@media(max-height:519px)_and_(orientation:landscape)]:w-[44%] [@media(max-height:519px)_and_(orientation:landscape)]:self-center`}>
                  <MediaSlot name={project.media.main} project={i} video="ambient" playing={active === i + 1 && scene.visible && !covered && !reducedMotion} />
                </div>
                <div className={`lg:absolute ${composition.text} [@media(max-height:519px)_and_(orientation:landscape)]:w-[50%]`}>
                  <div>
                    <p data-line className="flex items-center gap-3 text-xs text-[#b7c1d2]">
                      <span className="font-mono" style={{ color: project.accent }}>{project.number}</span>
                      <span aria-hidden="true" className="h-px w-6 bg-white/30" />
                      <span className="rounded-full border border-white/20 px-3 py-1 text-[11px]">{project.classification}</span>
                    </p>
                    <h3 id={`project-${project.id}-name`} data-line className={`mt-3 text-balance text-[clamp(2rem,9.6vw,3.6rem)] font-medium leading-[.98] tracking-[-.045em] text-[var(--pure-white)] lg:mt-5 ${composition.title} [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.7rem]`}>{project.name}</h3>
                  </div>
                  <div>
                    <p data-line className="mt-3 max-w-[40ch] text-[13px] leading-5 text-[var(--metallic-silver)] lg:mt-5 lg:text-[15px] lg:leading-6">{project.category}</p>
                    <p data-line className="mt-2 max-w-[46ch] text-[13px] leading-5 text-[#aab5c7] lg:mt-3 lg:text-[15px] lg:leading-7 [@media(max-height:519px)_and_(orientation:landscape)]:hidden">{project.introduction}</p>
                    <div data-line className="mt-5 lg:mt-7 [@media(max-height:519px)_and_(orientation:landscape)]:mt-3">
                      <button type="button" onClick={() => show({ kind: "project", index: i, fromGallery: false })} aria-haspopup="dialog" aria-label={`Explore project: ${project.name}`} className={primary}>Explore project<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span></button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}

          {/* Covers the space between two distant projects. */}
          <div ref={veil} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[15] bg-[var(--midnight-black)] opacity-0 transition-opacity duration-[260ms]" />

          <div style={paper ? onPaper : undefined} className="text-[var(--metallic-silver)] absolute inset-x-5 bottom-2 z-20 flex flex-wrap items-center justify-between gap-x-6 sm:inset-x-8 lg:inset-x-[5vw] lg:bottom-5 lg:flex-nowrap [@media(max-height:519px)_and_(orientation:landscape)]:bottom-0 [@media(max-height:519px)_and_(orientation:landscape)]:flex-nowrap">
            <nav aria-label="Projects" onKeyDown={onRailKey} className="order-1 w-full lg:order-2 lg:w-auto lg:flex-1 lg:px-6">
              <ol className="mx-auto flex max-w-[640px]">
                {projects.map((project, i) => {
                  const current = active === i + 1;
                  return (
                    <li key={project.id} className="relative flex-1">
                      <button type="button" onClick={() => goTo(i + 1)} aria-label={`${project.number}: ${project.name}`} aria-current={current ? "step" : undefined} className="peer group flex h-11 w-full flex-col justify-center gap-2 px-[3px]">
                        <span aria-hidden="true" className={`font-mono text-[10px] leading-none transition-colors duration-300 ${current ? "text-[var(--pure-white)]" : "text-[var(--cool-steel)] group-hover:text-[var(--metallic-silver)]"}`}>{project.number}</span>
                        <span aria-hidden="true" className="relative block h-px w-full overflow-hidden bg-white/20 transition-colors group-hover:bg-white/50"><span className={`absolute inset-0 origin-left bg-[var(--electric-blue)] transition-transform duration-500 ${current ? "scale-x-100" : "scale-x-0"}`} /></span>
                      </button>
                      <span aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-[3px] border border-white/15 bg-[var(--deep-navy)] px-3 py-1.5 text-xs opacity-0 transition-opacity duration-200 peer-hover:opacity-100 peer-focus-visible:opacity-100 lg:block">{project.name}</span>
                    </li>
                  );
                })}
              </ol>
            </nav>
            <button type="button" onClick={() => show({ kind: "gallery" })} aria-haspopup="dialog" className={`order-2 whitespace-nowrap lg:order-1 ${secondary} !min-h-11 !px-5 max-lg:!border-0 max-lg:!px-0`}><Grid />View all projects</button>
            <div className="order-3 flex gap-2">
              {([[-1, "Previous project", "M8 2 3 7l5 5"], [1, "Next project", "M4 2l5 5-5 5"]] as const).map(([step, label, path]) => (
                <button key={label} type="button" onClick={() => goTo(active + step)} disabled={step < 0 ? active <= 1 : active >= COUNT} aria-label={label} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 transition-colors enabled:hover:border-white/50 enabled:hover:text-[var(--pure-white)] disabled:opacity-35">
                  <svg aria-hidden="true" viewBox="0 0 12 14" className="h-3.5 w-3" fill="none" stroke="currentColor" strokeWidth="1.4"><path d={path} /></svg>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/[.07] px-5 py-7 sm:px-8 lg:px-[5vw]">
        <div className="flex flex-col gap-4 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-white/60">Have a project of your own?</p>
          <a href="#contact" className="group inline-flex min-h-11 items-center gap-3 text-[var(--metallic-silver)] transition-colors hover:text-[var(--cyan-blue)]">Continue to Contact<span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></a>
        </div>
      </div>

      <ProjectDialog view={view} current={active - 1} reducedMotion={reducedMotion} onView={show} onClose={close} onContact={contact} />
    </section>
  );
}
