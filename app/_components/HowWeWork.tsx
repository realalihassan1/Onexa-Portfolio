"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "framer-motion";
import { useLenis } from "lenis/react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { processSteps } from "./processSteps";
import { hasWebGL, SceneBoundary } from "./Services";
import { useSceneVisibility } from "./useSceneVisibility";

const WorkflowWorld = dynamic(() => import("./WorkflowWorld"), { ssr: false });

const COUNT = processSteps.length;
const LAST = COUNT - 1;

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };

/** Maps scroll progress to a journey position, resting at each step before travelling on. */
function toPosition(progress: number) {
  const raw = clamp(progress * COUNT - 0.5, 0, LAST);
  const index = Math.floor(raw);
  const t = clamp((raw - index - 0.22) / 0.56);
  return index + t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Desktop composition of each step. Below `lg` every step shares one reading position under
 * the 3D scene; on short landscape screens the text sits beside it.
 */
const LAYOUTS = [
  { article: "lg:inset-y-0 lg:left-[6vw] lg:right-auto lg:w-[43vw] lg:justify-center", title: "lg:text-[clamp(2.75rem,5vw,6rem)]", body: "lg:mt-8 lg:max-w-md" },
  { article: "lg:inset-x-[6vw] lg:bottom-[132px] lg:flex-row lg:items-end lg:justify-between", title: "lg:max-w-[11ch] lg:text-[clamp(2.5rem,4.6vw,5.5rem)]", body: "lg:max-w-sm" },
  { article: "lg:inset-y-0 lg:left-[53vw] lg:right-[5vw] lg:justify-center", title: "lg:text-[clamp(2.75rem,4.9vw,6rem)]", body: "lg:mt-8 lg:max-w-md lg:self-end" },
  { article: "lg:inset-x-[6vw] lg:bottom-[132px] lg:top-[150px] lg:justify-between", title: "lg:max-w-[12ch] lg:text-[clamp(3.25rem,7.2vw,8.5rem)]", body: "lg:max-w-md" },
  { article: "lg:inset-x-[6vw] lg:bottom-[122px] lg:items-center lg:text-center", title: "lg:text-[clamp(2.5rem,4.8vw,5.75rem)]", body: "lg:mt-6 lg:max-w-lg" },
];

/** A drawn version of each installation for browsers without WebGL. */
function StaticInstallation({ index }: { index: number }) {
  const turn = (count: number, draw: (angle: number, i: number) => React.ReactNode) => Array.from({ length: count }, (_, i) => draw((i / count) * 360, i));
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-20 flex h-[42%] items-center justify-center opacity-70 lg:h-[78%] lg:opacity-40">
      <svg viewBox="-110 -110 220 220" className="h-full" fill="none" stroke="#8995A8" strokeWidth="1">
        {index === 0 && <><circle r="72" stroke="#E5EAF3" strokeWidth="5" /><circle r="86" />{turn(36, (a) => <path key={a} d="M0-86v-8" transform={`rotate(${a})`} />)}{turn(6, (a) => <circle key={a} cx="30" r="4" fill="#1677FF" stroke="none" transform={`rotate(${a})`} />)}</>}
        {index === 1 && <>{turn(49, (_, i) => <rect key={i} x={(i % 7) * 24 - 81} y={Math.floor(i / 7) * 24 - 81} width="17" height="17" fill={(i * 7) % 5 ? "none" : "#2c3546"} />)}<path d="M-100 60H-36V-12H36V-60H100" stroke="#1677FF" strokeWidth="3" /></>}
        {index === 2 && turn(18, (_, i) => <rect key={i} x="-60" y="-60" width="120" height="120" stroke={i ? "#8995A8" : "#1677FF"} transform={`rotate(${i * 5}) scale(${1.15 - i * 0.035})`} />)}
        {index === 3 && <>{turn(12, (a) => <path key={a} d="M-22-92A95 95 0 0 1 22-92L17-70A72 72 0 0 0-17-70Z" fill="#171E2C" transform={`rotate(${a})`} />)}{turn(8, (a) => <path key={a} d="M-22-60A64 64 0 0 1 22-60L14-40A42 42 0 0 0-14-40Z" stroke="#E5EAF3" transform={`rotate(${a})`} />)}<circle r="28" stroke="#1677FF" strokeWidth="3" /></>}
        {index === 4 && <>{turn(24, (a, i) => <path key={a} d="M0-20 8-62 0-100-8-62Z" stroke="#E5EAF3" transform={`rotate(${a}) scale(${i % 2 ? 1 : 0.75})`} />)}<circle r="13" fill="#fff1dc" stroke="none" /></>}
      </svg>
    </div>
  );
}

export default function ProcessSection() {
  const reducedMotion = Boolean(useReducedMotion());
  const scene = useSceneVisibility<HTMLDivElement>();
  const lenis = useLenis();
  const position = useRef(0);
  const activeRef = useRef(0);
  const range = useRef<{ start: number; end: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const articles = useRef<(HTMLElement | null)[]>([]);
  const track = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const [webgl, setWebgl] = useState<boolean | null>(null);

  useEffect(() => { setWebgl(hasWebGL()); }, []);

  useEffect(() => {
    if (!stageRef.current) return;
    gsap.registerPlugin(ScrollTrigger);

    /** Moves the type with the camera: words rise into place on arrival and lift away on departure. */
    const compose = (journey: number) => {
      articles.current.forEach((article, i) => {
        if (!article) return;
        const offset = reducedMotion ? (Math.round(journey) === i ? 0 : 1) : journey - i;
        const near = Math.abs(offset) < 0.5;
        article.style.visibility = near ? "visible" : "hidden";
        if (!near) return;
        const direction = offset < 0 ? 1 : -1;
        article.querySelectorAll<HTMLElement>("[data-word]").forEach((word, w) => {
          const hidden = smooth((Math.abs(offset) - 0.05 - w * 0.025) / 0.27);
          word.style.transform = `translate3d(0, ${direction * hidden * 112}%, 0)`;
        });
        article.querySelectorAll<HTMLElement>("[data-fade]").forEach((line, l) => {
          const hidden = smooth((Math.abs(offset) - 0.04 - l * 0.02) / 0.24);
          line.style.opacity = String(1 - hidden);
          line.style.transform = `translate3d(0, ${direction * hidden * 22}px, 0)`;
        });
      });
      if (track.current) track.current.style.transform = `scaleX(${journey / LAST})`;
    };

    const update = (trigger: ScrollTrigger) => {
      range.current = { start: trigger.start, end: trigger.end };
      position.current = toPosition(trigger.progress);
      compose(position.current);
      const index = Math.round(position.current);
      if (index === activeRef.current) return;
      activeRef.current = index;
      setActive(index);
    };

    compose(position.current);
    const context = gsap.context(() => {
      ScrollTrigger.create({
        trigger: stageRef.current,
        start: "top top",
        end: () => `+=${window.innerHeight * COUNT}`,
        pin: stageRef.current,
        pinSpacing: true,
        refreshPriority: 1,
        invalidateOnRefresh: true,
        onUpdate: update,
        onRefresh: update,
      });
    }, stageRef);
    // Services is also pinned and lazy-loads its ScrollTrigger. Refresh after its
    // trigger is registered so this downstream pin measures the true document offset.
    const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 250);
    return () => {
      window.clearTimeout(refreshTimer);
      context.revert();
    };
  }, [reducedMotion]);

  const goTo = useCallback((index: number) => {
    if (!range.current) return;
    const { start, end } = range.current;
    const top = start + ((index + 0.5) / COUNT) * (end - start);
    if (lenis) lenis.scrollTo(top, { immediate: reducedMotion, duration: 1.6 });
    else window.scrollTo({ top });
  }, [lenis, reducedMotion]);

  const onIndicatorKey = (event: KeyboardEvent<HTMLElement>) => {
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const buttons = [...event.currentTarget.querySelectorAll("button")];
    const next = clamp(buttons.indexOf(document.activeElement as HTMLButtonElement) + step, 0, LAST);
    buttons[next].focus({ preventScroll: true });
    goTo(next);
  };

  const fallback = <StaticInstallation index={active} />;

  return (
    <section id="process" aria-labelledby="process-title" className="relative overflow-x-clip bg-[var(--midnight-black)] text-[var(--metallic-silver)]">
      <div ref={stageRef} className="relative isolate h-[100svh] min-h-[340px] w-full overflow-hidden bg-[var(--midnight-black)]">
        <div ref={scene.ref} className="pointer-events-none absolute inset-0 z-0">
          {webgl === false && fallback}
          {webgl && scene.shouldRender && (
            <SceneBoundary fallback={fallback}>
              <WorkflowWorld position={position} reducedMotion={reducedMotion} active={scene.visible} />
            </SceneBoundary>
          )}
          {/* Keeps the reading area calm on stacked layouts, and settles the hall into the page. */}
          <div className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[var(--midnight-black)] via-[var(--midnight-black)]/85 to-transparent lg:h-[34%] lg:via-[var(--midnight-black)]/45" />
        </div>

        <header className={`pointer-events-none absolute left-5 top-24 z-10 flex items-center gap-3 sm:left-8 lg:left-[6vw] [@media(max-height:519px)_and_(orientation:landscape)]:top-[84px]`}>
          <span aria-hidden="true" className="h-px w-9 bg-[var(--electric-blue)]" />
          <p className="text-[10px] font-semibold uppercase tracking-[.28em] text-[var(--electric-blue)]">Our Process / 03</p>
          <h2 id="process-title" className="text-[10px] font-semibold uppercase tracking-[.28em] text-white/75">How we work.</h2>
        </header>

        {processSteps.map((step, index) => {
          const layout = LAYOUTS[index];
          return (
            <article
              key={step.number}
              ref={(node) => { articles.current[index] = node; }}
              aria-hidden={active !== index}
              style={{ visibility: index === 0 ? "visible" : "hidden" }}
              className={`pointer-events-none absolute inset-x-5 bottom-[104px] z-10 flex flex-col sm:inset-x-8 ${layout.article} [@media(max-height:519px)_and_(orientation:landscape)]:inset-y-20 [@media(max-height:519px)_and_(orientation:landscape)]:left-8 [@media(max-height:519px)_and_(orientation:landscape)]:right-auto [@media(max-height:519px)_and_(orientation:landscape)]:w-[48%] [@media(max-height:519px)_and_(orientation:landscape)]:flex-col [@media(max-height:519px)_and_(orientation:landscape)]:items-start [@media(max-height:519px)_and_(orientation:landscape)]:justify-center [@media(max-height:519px)_and_(orientation:landscape)]:text-left`}
            >
              <div>
                <p data-fade className="mb-3 flex items-center gap-3 text-[10px] uppercase tracking-[.22em] text-white/65 lg:mb-5 lg:inline-flex">
                  <span className="font-mono text-[var(--cyan-blue)]">{step.number}</span>
                  <span aria-hidden="true" className="h-px w-8 bg-white/25" />
                  {step.phase}
                </p>
                <h3 className={`text-[clamp(2rem,9vw,3.5rem)] font-medium leading-[1] tracking-[-.035em] text-[var(--pure-white)] ${layout.title} [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.75rem]`}>
                  {step.title.split(" ").map((word, w) => (
                    <span key={w}>{w > 0 && " "}<span className="-mb-[.14em] inline-block overflow-hidden pb-[.14em] align-top"><span data-word className="inline-block will-change-transform">{word}</span></span></span>
                  ))}
                </h3>
              </div>
              <div className={`mt-5 max-w-md ${layout.body} [@media(max-height:519px)_and_(orientation:landscape)]:mt-3`}>
                <p data-fade className="text-sm leading-6 text-[#aab5c7] lg:text-base lg:leading-7">{step.description}</p>
                <p data-fade className="mt-4 text-[10px] uppercase leading-5 tracking-[.18em] text-white/55 lg:mt-6">{step.support}</p>
              </div>
            </article>
          );
        })}

        <nav aria-label="Process steps" onKeyDown={onIndicatorKey} className={`absolute inset-x-5 bottom-5 z-20 sm:inset-x-8 lg:inset-x-[6vw] lg:bottom-8 [@media(max-height:519px)_and_(orientation:landscape)]:bottom-1`}>
          <div aria-hidden="true" className="absolute inset-x-[10%] top-[22px] h-px bg-white/15">
            <span ref={track} className="block h-full origin-left scale-x-0 bg-[var(--electric-blue)]" />
          </div>
          <ol className="relative grid grid-cols-5">
            {processSteps.map((step, index) => {
              const current = index === active;
              return (
                <li key={step.number}>
                  <button type="button" onClick={() => goTo(index)} aria-label={`Step ${step.number}: ${step.phase}`} aria-current={current ? "step" : undefined} className="group flex w-full flex-col items-center">
                    <span aria-hidden="true" className="flex h-11 items-center justify-center">
                      <span className={`block rotate-45 border transition-all duration-500 ${current ? "h-3 w-3 border-[var(--cyan-blue)] bg-[var(--electric-blue)]" : index < active ? "h-1.5 w-1.5 border-[var(--electric-blue)] bg-[var(--electric-blue)]" : "h-1.5 w-1.5 border-white/50 bg-[var(--midnight-black)] group-hover:border-white"}`} />
                    </span>
                    <span aria-hidden="true" className={`-mt-1 whitespace-nowrap ${index === LAST ? "max-sm:self-end" : ""} text-[9px] uppercase tracking-[.16em] transition-opacity duration-500 sm:text-[10px] ${current ? "opacity-90" : "opacity-0 sm:opacity-45 sm:group-hover:opacity-80"} [@media(max-height:519px)_and_(orientation:landscape)]:hidden`}>{step.phase}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      <div className="border-t border-white/[.07] bg-[var(--midnight-black)] px-5 py-7 sm:px-8 lg:px-16">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-[9px] uppercase tracking-[.22em] text-[var(--electric-blue)]/70">The ONEXA approach</span>
          <span className="text-xs text-white/40">Built with purpose. Delivered with precision.</span>
        </div>
      </div>
    </section>
  );
}
