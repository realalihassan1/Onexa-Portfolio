"use client";

import dynamic from "next/dynamic";
import { useStillness } from "../useStillness";
import { useLenis } from "lenis/react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { hasWebGL, SceneGuard } from "../webgl";
import { useSceneVisibility } from "../useSceneVisibility";
import AlayaStory, { type AlayaHandle } from "./alaya/AlayaStory";
import { LAST as LAST_STEP, steps, toStep } from "./alaya/story";
import CuibexStory, { type CuibexHandle } from "./cuibex/CuibexStory";
import { LAST as LAST_CHAPTER, steps as chapters, toStep as toChapter } from "./cuibex/story";
import FaceStory, { type FaceHandle } from "./face/FaceStory";
import { LAST as LAST_STAGE, steps as stages, toStep as toStage } from "./face/story";
import FinwiseStory, { type FinwiseHandle } from "./finwise/FinwiseStory";
import { LAST as LAST_SCENE, steps as scenes, toStep as toScene } from "./finwise/story";
import InsightStory, { type InsightHandle } from "./insight/InsightStory";
import { LAST as LAST_ACT, steps as acts, toStep as toAct } from "./insight/story";
import MediguideStory, { type MediguideHandle } from "./mediguide/MediguideStory";
import { LAST as LAST_HOUR, light, steps as hours, toStep as toHour } from "./mediguide/story";
import MomentumStory, { type MomentumHandle } from "./momentum/MomentumStory";
import { alongRecord, dark, LAST as LAST_PAGE, steps as pages, toStep as toPage } from "./momentum/story";
import OpiStory, { type OpiHandle } from "./opi/OpiStory";
import { LAST as LAST_LAYER, pale, steps as strata, toStep as toLayer } from "./opi/story";
import ProjectDialog, { type View } from "./ProjectDialog";
import { projects, universe } from "./projectsData";
import { clamp, smooth } from "./maths";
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
/** Momentum International, the fifth project, and its further screens. */
const MOMENTUM = 5;
const MOMENTUM_STORY = pages[LAST_PAGE];
/** Insight, the sixth project, and its further screens. */
const INSIGHT = 6;
const INSIGHT_STORY = acts[LAST_ACT];
/** MediGuide AI, the seventh project, and its further screens. */
const MEDIGUIDE = 7;
const MEDIGUIDE_STORY = hours[LAST_HOUR];
/** FinWise AI, the eighth project, and its further screens. */
const FINWISE = 8;
const FINWISE_STORY = scenes[LAST_SCENE];
/** OPI, the ninth and last project, and its further screens. */
const OPI = 9;
const OPI_STORY = strata[LAST_LAYER];
/** Extra screens at each stop: the opening, then the projects. */
const extra = (stop: number) => (stop === 1 ? STORY : stop === ALAYA ? ALAYA_STORY : stop === CUIBEX ? CUIBEX_STORY : stop === FACE ? FACE_STORY : stop === MOMENTUM ? MOMENTUM_STORY : stop === INSIGHT ? INSIGHT_STORY : stop === MEDIGUIDE ? MEDIGUIDE_STORY : stop === FINWISE ? FINWISE_STORY : stop === OPI ? OPI_STORY : 0);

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
const screenOf = (stop: number) => stop + (stop > 1 ? STORY : 0) + (stop > ALAYA ? ALAYA_STORY : 0) + (stop > CUIBEX ? CUIBEX_STORY : 0) + (stop > FACE ? FACE_STORY : 0) + (stop > MOMENTUM ? MOMENTUM_STORY : 0) + (stop > INSIGHT ? INSIGHT_STORY : 0) + (stop > MEDIGUIDE ? MEDIGUIDE_STORY : 0) + (stop > FINWISE ? FINWISE_STORY : 0);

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
const primary = "button button-primary pointer-events-auto group";
const secondary = "pointer-events-auto inline-flex min-h-11 items-center gap-2.5 rounded-[3px] border border-white/20 px-4 text-sm font-medium text-[var(--metallic-silver)] transition-colors hover:border-white/50 hover:text-[var(--pure-white)]";

const Grid = () => <svg aria-hidden="true" viewBox="0 0 13 13" className="h-[13px] w-[13px] fill-current">{[0, 5, 10].flatMap((y) => [0, 5, 10].map((x) => <rect key={`${x}${y}`} x={x} y={y} width="3" height="3" />))}</svg>;

/** The controls in ink instead of light, for the projects told on a bright ground. */
const onPaper = { "--color-white": "#14263a", "--pure-white": "#14263a", "--metallic-silver": "#243b52", "--cool-steel": "#4c6072", "--deep-navy": "#f6f8f8", "--electric-blue": "#17385a" } as CSSProperties;

export default function ProjectUniverse() {
  const reducedMotion = useStillness();
  const scene = useSceneVisibility<HTMLDivElement>("work");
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
  const momentum = useRef<MomentumHandle>(null);
  const insight = useRef<InsightHandle>(null);
  const mediguide = useRef<MediguideHandle>(null);
  const finwise = useRef<FinwiseHandle>(null);
  const opi = useRef<OpiHandle>(null);
  const stageOf = useRef(0);
  const region = useRef(0);
  const status = useRef(2);
  const seen = useRef<HTMLDivElement>(null);
  /** True while the room of Alaya, Momentum, Insight, MediGuide, FinWise or OPI hides the space behind it, which then need not be drawn. */
  const walledNow = useRef(false);
  const [walled, setWalled] = useState(false);
  /** True while a bright room is behind the controls. */
  const [paper, setPaper] = useState(false);
  const cutTimer = useRef(0);
  /** 0 is the opening; 1 to 9 are the projects. */
  const [active, setActive] = useState(0);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [view, setView] = useState<View | null>(null);

  useEffect(() => { setWebgl(hasWebGL()); }, []);

  useEffect(() => {
    const stories = projects.map((project) => document.getElementById(`project-${project.id}-name`)?.closest("article"));
    const update = () => {
      if (!track.current || !stage.current) return;
      screens.current = -track.current.getBoundingClientRect().top / stage.current.clientHeight;
      position.current = toPosition(screens.current);
      beat.current = toBeat(screens.current);
      const nearest = Math.round(position.current);
      // All nine share one stage, so to the browser they are all on screen. Those further than one project away are left out: not laid out, and their pictures not fetched.
      stories.forEach((story, i) => {
        const away = Math.abs(position.current - i - 1) > 1.5 ? "hidden" : "";
        if (story && story.style.contentVisibility !== away) story.style.contentVisibility = away;
      });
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
      const into = clamp(screens.current - screenOf(MOMENTUM), 0, MOMENTUM_STORY);
      const page = reducedMotion ? Math.round(toPage(into)) : toPage(into);
      const past = read - MOMENTUM;
      momentum.current?.move(past, page, reducedMotion ? 0 : alongRecord(into), stage.current.clientWidth, stage.current.clientHeight);
      const act = toAct(clamp(screens.current - screenOf(INSIGHT), 0, INSIGHT_STORY));
      const since = read - INSIGHT;
      insight.current?.move(since, reducedMotion ? Math.round(act) : act, stage.current.clientWidth, stage.current.clientHeight);
      const hour = toHour(clamp(screens.current - screenOf(MEDIGUIDE), 0, MEDIGUIDE_STORY));
      const lit = reducedMotion ? Math.round(hour) : hour;
      const after = read - MEDIGUIDE;
      mediguide.current?.move(after, lit, stage.current.clientWidth, stage.current.clientHeight);
      const scened = toScene(clamp(screens.current - screenOf(FINWISE), 0, FINWISE_STORY));
      const beyond = read - FINWISE;
      finwise.current?.move(beyond, reducedMotion ? Math.round(scened) : scened, stage.current.clientWidth, stage.current.clientHeight);
      const joined = toLayer(clamp(screens.current - screenOf(OPI), 0, OPI_STORY));
      const layered = reducedMotion ? Math.round(joined) : joined;
      const until = read - OPI;
      opi.current?.move(until, layered, stage.current.clientWidth, stage.current.clientHeight);
      const hidden = (offset > -0.34 && offset < 0.12) || (past > -0.34 && past < 0.12) || (since > -0.34 && since < 0.12) || (after > -0.34 && after < 0.12) || (beyond > -0.34 && beyond < 0.12) || until > -0.88;
      // The space has not moved meanwhile, so it picks up at the right place.
      if (!hidden && walledNow.current) cut.current = true;
      walledNow.current = hidden;
      setWalled(hidden);
      setPaper((offset > -0.74 && offset < 0.36) || (past > -0.6 && past < 0.36 && !dark(page)) || (after > -0.6 && after < 0.3 && light(lit)) || (until > -0.6 && pale(layered)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [reducedMotion]);

  // The site navigation adapts to the brightness of the room beneath it.
  useEffect(() => {
    if (!paper) return;
    document.documentElement.dataset.environment = "light";
    return () => { delete document.documentElement.dataset.environment; };
  }, [paper]);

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

  return (
    <section id="work" aria-labelledby="projects-title" className="relative scroll-mt-[-5rem] bg-[var(--midnight-black)] text-[var(--metallic-silver)]">
      <div ref={track} className="relative" style={{ height: `${(COUNT + 1 + STORY + ALAYA_STORY + CUIBEX_STORY + FACE_STORY + MOMENTUM_STORY + INSIGHT_STORY + MEDIGUIDE_STORY + FINWISE_STORY + OPI_STORY + REST) * 100}svh` }}>
        {/* Link targets, such as /#project-opi. They cancel the page's scroll padding because the stage fills the screen. */}
        {projects.map((project, i) => <span key={project.id} id={`project-${project.id}`} aria-hidden="true" className="absolute scroll-mt-[-5rem]" style={{ top: `${screenOf(i + 1) * 100}svh` }} />)}

        <div ref={stage} className="[--floor:112px] short:[--floor:62px] sticky top-0 isolate h-[100svh] min-h-[340px] w-full overflow-hidden">
          <div ref={scene.ref} className="pointer-events-none absolute inset-0 z-0">
            {webgl && scene.shouldRender && (
              <SceneGuard fallback={null}>
                <ProjectWorld position={position} beat={beat} chapter={chapter} channel={channel} stage={stageOf} region={region} status={status} seen={seen} gaze={gaze} cut={cut} reducedMotion={reducedMotion} active={scene.visible && !covered && !walled} />
              </SceneGuard>
            )}
            {/* Settles the space into the page above and the controls below. */}
            <div className="absolute inset-x-0 top-0 h-[18%] bg-gradient-to-b from-[var(--midnight-black)] to-transparent" />
            <div className={`absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[var(--midnight-black)] via-[var(--midnight-black)]/80 to-transparent transition-opacity duration-500 lg:h-[20%] lg:via-[var(--midnight-black)]/50 lg:opacity-100`} />
            <div className="absolute inset-x-0 bottom-0 h-[17%] bg-gradient-to-t from-[var(--midnight-black)] via-[var(--midnight-black)]/85 to-transparent lg:hidden" />
          </div>

          <header ref={(node) => { layers.current[0] = node; }} className={`[@media(max-height:519px)_and_(orientation:landscape)]:bottom-[60px] pointer-events-none absolute inset-x-5 bottom-[calc(var(--floor)+6px)] top-[92px] z-10 flex flex-col justify-end sm:inset-x-8 lg:inset-x-[5vw] lg:bottom-[92px] lg:justify-center`}>
            <h2 id="projects-title" className="text-[clamp(3.1rem,15vw,6rem)] font-medium leading-[.92] tracking-[-.055em] text-[var(--pure-white)] lg:text-[clamp(4.5rem,8.6vw,10.5rem)] [@media(max-height:519px)_and_(orientation:landscape)]:text-[2.6rem]">
              {universe.title.map((line, i) => <span key={line} data-line className="block">{line}{i < universe.title.length - 1 && " "}</span>)}
            </h2>
            <div data-line className="mt-6 flex flex-col gap-6 lg:mt-10 lg:flex-row lg:items-center lg:gap-12 [@media(max-height:519px)_and_(orientation:landscape)]:mt-4 [@media(max-height:519px)_and_(orientation:landscape)]:flex-row [@media(max-height:519px)_and_(orientation:landscape)]:items-center">
              <p className="max-w-[38ch] text-pretty text-[15px] leading-6 text-[#b7c1d2] lg:text-lg lg:leading-8">{universe.introduction}</p>
              <button type="button" onClick={() => goTo(1)} className={`${primary} shrink-0 self-start lg:self-auto`}>Start exploring<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-y-0.5">↓</span></button>
            </div>
          </header>

          <VisionaryStory project={projects[0]} beats={beats} gaze={gaze} picture={webgl === false} onEnter={() => land(screenOf(1) + STORY, reducedMotion)} onExplore={() => show({ kind: "project", index: 0, fromGallery: false })} />

          <AlayaStory ref={alaya} project={projects[ALAYA - 1]} onStep={(step) => land(screenOf(ALAYA) + steps[step], reducedMotion)} onExplore={() => show({ kind: "project", index: ALAYA - 1, fromGallery: false })} />

          <CuibexStory ref={cuibex} project={projects[CUIBEX - 1]} channel={channel} picture={webgl === false} onStep={(step) => land(screenOf(CUIBEX) + chapters[step], reducedMotion)} onExplore={() => show({ kind: "project", index: CUIBEX - 1, fromGallery: false })} />

          <FaceStory ref={face} project={projects[FACE - 1]} region={region} status={status} frame={seen} picture={webgl === false} playing={scene.visible && !covered} reducedMotion={reducedMotion} onStep={(step) => land(screenOf(FACE) + stages[step], reducedMotion)} onExplore={() => show({ kind: "project", index: FACE - 1, fromGallery: false })} />

          <MomentumStory ref={momentum} project={projects[MOMENTUM - 1]} playing={scene.visible && !covered} reducedMotion={reducedMotion} onStep={(step) => land(screenOf(MOMENTUM) + pages[step], reducedMotion)} onExplore={() => show({ kind: "project", index: MOMENTUM - 1, fromGallery: false })} />

          <InsightStory ref={insight} project={projects[INSIGHT - 1]} playing={scene.visible && !covered} reducedMotion={reducedMotion} onStep={(step) => land(screenOf(INSIGHT) + acts[step], reducedMotion)} onExplore={() => show({ kind: "project", index: INSIGHT - 1, fromGallery: false })} />

          <MediguideStory ref={mediguide} project={projects[MEDIGUIDE - 1]} playing={scene.visible && !covered} reducedMotion={reducedMotion} onStep={(step) => land(screenOf(MEDIGUIDE) + hours[step], reducedMotion)} onExplore={() => show({ kind: "project", index: MEDIGUIDE - 1, fromGallery: false })} />

          {/* Before FinWise, so that its falling drums uncover this room. */}
          <OpiStory ref={opi} project={projects[OPI - 1]} index={OPI - 1} playing={scene.visible && !covered} reducedMotion={reducedMotion} onStep={(step) => land(screenOf(OPI) + strata[step], reducedMotion)} onExplore={() => show({ kind: "project", index: OPI - 1, fromGallery: false })} />

          <FinwiseStory ref={finwise} project={projects[FINWISE - 1]} playing={scene.visible && !covered} reducedMotion={reducedMotion} onStep={(step) => land(screenOf(FINWISE) + scenes[step], reducedMotion)} onExplore={() => show({ kind: "project", index: FINWISE - 1, fromGallery: false })} />

          {/* Covers the space between two distant projects. */}
          <div ref={veil} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[15] bg-[var(--midnight-black)] opacity-0 transition-opacity duration-[260ms]" />

          <div style={paper ? onPaper : undefined} className="text-[var(--metallic-silver)] absolute inset-x-5 bottom-2 z-20 flex flex-wrap items-center justify-between gap-x-6 sm:inset-x-8 lg:inset-x-[5vw] lg:bottom-5 lg:flex-nowrap [@media(max-height:519px)_and_(orientation:landscape)]:bottom-0 [@media(max-height:519px)_and_(orientation:landscape)]:flex-nowrap">
            <nav aria-label="Projects" onKeyDown={onRailKey} className="short:hidden order-1 w-full lg:order-2 lg:w-auto lg:flex-1 lg:px-6">
              <ol className="mx-auto flex max-w-[640px]">
                {projects.map((project, i) => {
                  const current = active === i + 1;
                  return (
                    <li key={project.id} className="relative flex-1">
                      <button type="button" onClick={() => goTo(i + 1)} aria-label={`${project.number}: ${project.name}`} aria-current={current ? "step" : undefined} className="peer group flex h-11 w-full flex-col justify-center gap-2 px-[3px]">
                        <span aria-hidden="true" className={`font-mono text-xs leading-none transition-colors duration-300 ${current ? "text-[var(--pure-white)]" : "text-[var(--cool-steel)] group-hover:text-[var(--metallic-silver)]"}`}>{project.number}</span>
                        <span aria-hidden="true" className="relative block h-px w-full overflow-hidden bg-white/20 transition-colors group-hover:bg-white/50"><span className={`absolute inset-0 origin-left bg-[var(--electric-blue)] transition-transform duration-500 ${current ? "scale-x-100" : "scale-x-0"}`} /></span>
                      </button>
                      <span aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-[3px] border border-white/15 bg-[var(--deep-navy)] px-3 py-1.5 text-xs opacity-0 transition-opacity duration-200 peer-hover:opacity-100 peer-focus-visible:opacity-100 lg:block">{project.name}</span>
                    </li>
                  );
                })}
              </ol>
            </nav>
            <button type="button" onClick={() => show({ kind: "gallery" })} aria-haspopup="dialog" className={`order-2 whitespace-nowrap lg:order-1 ${secondary} max-lg:!border-0 max-lg:!px-0`}><Grid />View all projects</button>
            <div className="order-3 flex gap-2">
              {([[-1, "Previous project", "M8 2 3 7l5 5"], [1, "Next project", "M4 2l5 5-5 5"]] as const).map(([step, label, path]) => (
                <button key={label} type="button" onClick={() => goTo(active + step)} disabled={step < 0 ? active <= 1 : active >= COUNT} aria-label={label} className="flex h-11 w-11 items-center justify-center rounded-[3px] border border-white/20 transition-colors enabled:hover:border-white/50 enabled:hover:text-[var(--pure-white)] disabled:opacity-35">
                  <svg aria-hidden="true" viewBox="0 0 12 14" className="h-3.5 w-3" fill="none" stroke="currentColor" strokeWidth="1.4"><path d={path} /></svg>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/[.07] px-5 py-7 sm:px-8 lg:px-[5vw]">
        <div className="flex flex-col gap-2 text-[15px] sm:flex-row sm:items-center sm:justify-between">
          <a href="/projects" className="inline-flex min-h-11 items-center text-[var(--metallic-silver)] underline decoration-white/30 underline-offset-[6px] transition-colors hover:decoration-[var(--cyan-blue)] sm:order-2">Read the case studies</a>
          <p className="text-white/60">Have a project of your own?</p>
          <a href="#contact" className="group inline-flex min-h-11 items-center gap-3 text-[var(--metallic-silver)] transition-colors sm:order-3 hover:text-[var(--cyan-blue)]">Continue to Contact<span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></a>
        </div>
      </div>

      <ProjectDialog view={view} current={active - 1} reducedMotion={reducedMotion} onView={show} onClose={close} onContact={contact} />
    </section>
  );
}
