"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "framer-motion";
import { useLenis } from "lenis/react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { hasWebGL, SceneBoundary } from "./Services";
import { getSceneProgress, subscribePreparation, useSceneProgress, wantScene, type SceneId } from "./scenePreparation";
import { useSceneVisibility } from "./useSceneVisibility";

const GatewayWorld = dynamic(() => import("./GatewayWorld"), { ssr: false });

/** `focus` receives keyboard focus on arrival; `prepare` fetches the scene that is waiting there. */
const destinations: { target: SceneId; focus: string; title: string; text: string; prepare: () => Promise<unknown> }[] = [
  { target: "services", focus: "services", title: "Explore Our Capabilities", text: "Discover ONEXA's services, software development, AI solutions, and automation capabilities.", prepare: () => import("./ServicesWorld") },
  { target: "about", focus: "about-technology", title: "Get to Know ONEXA", text: "Explore the company's identity, vision, approach, and philosophy.", prepare: () => import("./OneXWorld") },
  { target: "work", focus: "work", title: "Explore Our Projects", text: "Enter the Project Universe and discover our work.", prepare: () => import("./projects/ProjectWorld") },
  { target: "contact", focus: "contact", title: "Get in Touch", text: "Go directly to the contact experience and start a conversation.", prepare: () => import("./ContactWorld") },
];

/** Milliseconds: to pass through the frames, for the next place to settle behind the dark, and the longest it may stay dark. */
const PASSAGE = 900;
const ARRIVAL = 240;
const PATIENCE = 6000;
/** The chosen scene starts here, when the dark has closed: creating it briefly occupies the browser. */
const CLOSED = 880;

/** The passage as a drawing, for browsers without WebGL. */
function StaticPassage() {
  const frames = [1, 0.78, 0.61, 0.48, 0.38, 0.3].map((size) => <path key={size} d="M-50 0V-124H50V0" transform={`translate(0 ${(1 - size) * -26}) scale(${size})`} stroke="#cfe0fb" strokeWidth="1.6" opacity={0.25 + size * 0.5} />);
  return (
    <svg aria-hidden="true" viewBox="-90 -130 180 190" className="mx-auto block h-[130%] max-w-full" fill="none">
      <g>{frames}</g><g transform="scale(1 -1)" opacity=".22">{frames}</g>
    </svg>
  );
}

/** Shown in the dark when the next scene needs a moment longer: where the visitor is going, and how far along it is. */
function Arriving({ id, title }: { id: SceneId; title: string }) {
  const progress = useSceneProgress(id);
  return (
    <div className="gateway-arriving absolute inset-x-5 top-1/2 mx-auto max-w-[20rem] -translate-y-1/2 text-center">
      <p className="text-[1.2rem] font-medium tracking-[-.025em] text-[var(--pure-white)]">{title}</p>
      <div className="mt-5 h-px bg-white/15"><div className="h-full origin-left bg-[#74bcff] transition-transform duration-300 ease-out" style={{ transform: `scaleX(${progress})` }} /></div>
    </div>
  );
}

/** Lets visitors choose where to go next, instead of scrolling through everything in order. */
export default function Gateway() {
  const reducedMotion = Boolean(useReducedMotion());
  const scene = useSceneVisibility<HTMLDivElement>("begin");
  const lenis = useLenis();
  const zone = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const stopWaiting = useRef<(() => void) | null>(null);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [choice, setChoice] = useState(-1);
  const [leaving, setLeaving] = useState(false);
  const [landed, setLanded] = useState(false);

  useEffect(() => { setWebgl(hasWebGL()); }, []);
  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    stopWaiting.current?.();
    wantScene(null);
  }, []);

  const consider = (index: number) => {
    if (leaving) return;
    setChoice(index);
    // Arriving is smoother when the next scene is already here. It loads by itself if this fails.
    if (index >= 0) destinations[index].prepare().catch(() => undefined);
  };

  const enter = (event: MouseEvent, index: number) => {
    // Opening in a new tab still works as for any link.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // Lenis would otherwise scroll past everything in between.
    event.stopPropagation();
    if (leaving) return;
    const { target, focus } = destinations[index];
    const byKeyboard = event.detail === 0;
    consider(index);
    const land = () => {
      const place = document.getElementById(target);
      if (!place) return;
      window.history.pushState(null, "", `#${target}`);
      if (lenis) { lenis.resize(); lenis.scrollTo(place, { immediate: true, force: true }); }
      else place.scrollIntoView({ behavior: "instant" });
      if (!byKeyboard) return;
      const section = document.getElementById(focus);
      section?.setAttribute("tabindex", "-1");
      section?.focus({ preventScroll: true });
    };
    if (reducedMotion) { land(); setChoice(-1); return; }
    setLeaving(true);
    const reveal = () => {
      stopWaiting.current?.();
      stopWaiting.current = null;
      timers.current.forEach((timer) => window.clearTimeout(timer));
      wantScene(null);
      setLeaving(false);
      setLanded(false);
      setChoice(-1);
    };
    const arrive = () => {
      land();
      setLanded(true);
      const check = () => {
        if (webgl && getSceneProgress(target) < 1) return;
        stopWaiting.current?.();
        stopWaiting.current = null;
        timers.current.push(window.setTimeout(reveal, ARRIVAL));
      };
      stopWaiting.current = subscribePreparation(check);
      timers.current.push(window.setTimeout(reveal, PATIENCE));
      check();
    };
    timers.current = [window.setTimeout(() => { if (webgl) wantScene(target); }, CLOSED), window.setTimeout(arrive, PASSAGE)];
  };

  return (
    <section id="begin" aria-labelledby="begin-title" className="relative scroll-mt-[-5rem] bg-[var(--midnight-black)] text-[var(--metallic-silver)]">
      <div className="relative isolate flex min-h-[100svh] flex-col overflow-hidden px-5 pb-6 pt-24 sm:px-8 sm:pb-10 lg:h-[100svh] lg:min-h-[620px] lg:px-[5vw] lg:pb-0 lg:pt-[clamp(104px,14svh,150px)] [@media(max-height:519px)_and_(orientation:landscape)]:pb-3 [@media(max-height:519px)_and_(orientation:landscape)]:pr-[50%] [@media(max-height:519px)_and_(orientation:landscape)]:pt-[78px]">
        <div ref={scene.ref} className="absolute inset-0 -z-10">
          {webgl && scene.shouldRender && (
            <SceneBoundary fallback={null}>
              <GatewayWorld choice={choice} leaving={leaving} zone={zone} reducedMotion={reducedMotion} active={scene.visible} />
            </SceneBoundary>
          )}
          {/* Joins the water to the dark above and below it. */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[22%] bg-gradient-to-b from-[var(--midnight-black)] to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-[var(--midnight-black)] via-[var(--midnight-black)]/90 to-transparent lg:h-[24%] lg:via-[var(--midnight-black)]/40" />
        </div>

        <header className={`lg:text-center transition-opacity duration-500 ${leaving ? "opacity-0" : ""}`}>
          <h2 id="begin-title" className="text-balance text-[clamp(2.3rem,10.4vw,4rem)] font-medium leading-[1] tracking-[-.045em] text-[var(--pure-white)] lg:text-[clamp(2.75rem,min(5vw,9svh),6.5rem)] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.6rem]">Where Would You Like to Begin?</h2>
          <p className="mt-4 text-pretty text-[15px] leading-6 text-[#aab5c7] lg:mt-5 lg:text-lg lg:leading-8 [@media(max-height:519px)_and_(orientation:landscape)]:mt-1.5 [@media(max-height:519px)_and_(orientation:landscape)]:text-[13px] [@media(max-height:519px)_and_(orientation:landscape)]:leading-5">Explore what matters to you. We&apos;ll take you there.</p>
        </header>

        {/* The frames stand here. */}
        <div ref={zone} aria-hidden="true" className="pointer-events-none mb-8 mt-5 min-h-[170px] flex-1 lg:absolute lg:inset-x-[30%] lg:bottom-[21%] lg:top-[34%] lg:m-0 lg:min-h-0 [@media(max-height:519px)_and_(orientation:landscape)]:absolute [@media(max-height:519px)_and_(orientation:landscape)]:bottom-[24%] [@media(max-height:519px)_and_(orientation:landscape)]:left-[52%] [@media(max-height:519px)_and_(orientation:landscape)]:right-[4%] [@media(max-height:519px)_and_(orientation:landscape)]:top-[78px] [@media(max-height:519px)_and_(orientation:landscape)]:m-0 [@media(max-height:519px)_and_(orientation:landscape)]:min-h-0">
          {webgl === false && <StaticPassage />}
        </div>

        <ul onPointerLeave={(event) => { if (event.pointerType === "mouse") consider(-1); }}
          className={`grid sm:grid-cols-2 sm:gap-x-8 lg:absolute lg:inset-x-[5vw] lg:bottom-[13%] lg:top-[40%] lg:grid-flow-col lg:grid-cols-[23vw_23vw] lg:grid-rows-2 lg:justify-between lg:gap-x-0 [@media(max-height:519px)_and_(orientation:landscape)]:mt-auto [@media(max-height:519px)_and_(orientation:landscape)]:block transition-opacity duration-500 ${leaving ? "opacity-0" : ""}`}>
          {destinations.map(({ target, title, text }, i) => {
            const chosen = choice === i;
            return (
              <li key={target} className={i > 1 ? "lg:text-right" : ""}>
                <a href={`#${target}`} data-chosen={chosen || undefined}
                  onPointerEnter={(event) => { if (event.pointerType === "mouse") consider(i); }}
                  onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) consider(i); }}
                  onBlur={() => { if (!leaving) setChoice((current) => (current === i ? -1 : current)); }}
                  onClick={(event) => enter(event, i)}
                  className={`gateway-choice group relative block border-t border-white/15 py-3 sm:pb-6 lg:pb-8 lg:pt-5 [@media(max-height:519px)_and_(orientation:landscape)]:py-2 ${choice >= 0 && !chosen ? "opacity-50" : ""}`}>
                  <span aria-hidden="true" className={`gateway-mark absolute inset-x-0 -top-px h-[2px] bg-[#74bcff] ${i > 1 ? "origin-left lg:origin-right" : "origin-left"}`} />
                  <span className={`flex items-baseline justify-between gap-3 text-[1.2rem] font-medium leading-tight tracking-[-.025em] text-[var(--pure-white)] sm:text-[1.4rem] lg:text-[clamp(1.15rem,1.85vw,2.3rem)] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.05rem] ${i > 1 ? "lg:justify-end" : "lg:justify-start"}`}>{title}<span aria-hidden="true" className={`gateway-arrow text-[.8em] text-[#9fd0ff] ${i > 1 ? "lg:order-first" : ""}`}>→</span></span>
                  <span className={`mt-1 block max-w-[44ch] text-pretty text-sm leading-5 text-[#aab5c7] lg:mt-2.5 lg:max-w-[34ch] xl:text-base xl:leading-6 [@media(max-height:519px)_and_(orientation:landscape)]:hidden ${i > 1 ? "lg:ml-auto" : ""}`}>{text}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      {/* The dark between the last frame and the next place. The navigation stays above it. */}
      <div aria-hidden="true" className={`pointer-events-none fixed inset-0 z-40 bg-[var(--midnight-black)] transition-opacity ${leaving ? "opacity-100 delay-[380ms] duration-500 ease-in" : "opacity-0 duration-700 ease-out"}`}>
        {landed && choice >= 0 && <Arriving id={destinations[choice].target} title={destinations[choice].title} />}
      </div>
    </section>
  );
}
