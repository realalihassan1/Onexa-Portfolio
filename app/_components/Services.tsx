"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useStillness } from "./useStillness";
import { useLenis } from "lenis/react";
import { hasWebGL, SceneGuard } from "./webgl";
import ServicePanel from "./ServicePanel";
import { services } from "./servicesData";
import { useSceneVisibility } from "./useSceneVisibility";
import StaticCrystal from "./StaticCrystal";
import { positionOf, useStageProgress } from "./useStageProgress";

const ServicesWorld = dynamic(() => import("./ServicesWorld"), { ssr: false });

const LAST = services.length - 1;

/** Maps scroll progress to a service position, resting on each service before moving to the next. */
function toPosition(progress: number) {
  const raw = Math.min(LAST, Math.max(0, progress * services.length - 0.5));
  const index = Math.floor(raw);
  const t = Math.min(1, Math.max(0, (raw - index - 0.2) / 0.6));
  return index + t * t * t * (t * (t * 6 - 15) + 10);
}

export default function ServicesSection() {
  const [active, setActive] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const position = useRef(0);
  const activeRef = useRef(0);
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const exploreButton = useRef<HTMLButtonElement>(null);
  /** Whether the panel was already open when the current press began, so the click that opens it cannot also close it. */
  const pressedWhileOpen = useRef(false);
  const reducedMotion = useStillness();
  const scene = useSceneVisibility<HTMLDivElement>("services");
  const lenis = useLenis();

  useEffect(() => { setWebgl(hasWebGL()); }, []);

  useStageProgress(track, stage, (progress) => {
    position.current = toPosition(progress);
    const index = Math.round(position.current);
    if (index === activeRef.current) return;
    activeRef.current = index;
    setActive(index);
    setPanelOpen(false);
  });

  const goTo = useCallback((index: number) => {
    if (!track.current || !stage.current) return;
    const top = positionOf(track.current, stage.current, (index + 0.5) / services.length);
    if (lenis) lenis.scrollTo(top, { immediate: reducedMotion, duration: 1.4 });
    else window.scrollTo({ top });
  }, [lenis, reducedMotion]);

  const closePanel = useCallback(() => {
    setPanelOpen(false);
    // The button returns once the panel has started to leave.
    requestAnimationFrame(() => exploreButton.current?.focus({ preventScroll: true }));
  }, []);

  const onSelect = useCallback((index: number) => {
    if (index === activeRef.current) setPanelOpen(true);
    else goTo(index);
  }, [goTo]);

  const onStageClick = (event: MouseEvent) => {
    if (pressedWhileOpen.current && !panel.current?.contains(event.target as Node)) closePanel();
  };

  const onIndicatorKey = (event: KeyboardEvent<HTMLElement>) => {
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const buttons = [...event.currentTarget.querySelectorAll("button")];
    const next = Math.min(LAST, Math.max(0, buttons.indexOf(document.activeElement as HTMLButtonElement) + step));
    buttons[next].focus({ preventScroll: true });
    goTo(next);
  };

  const service = services[active];
  const fallback = <StaticCrystal accent={service.accent} />;

  return (
    // The negative margin cancels the page's scroll padding, so #services lands on the pinned stage.
    <section id="services" aria-labelledby="services-title" className="relative scroll-mt-[-5rem] overflow-x-clip bg-[var(--midnight-black)] text-[var(--metallic-silver)]">
      <div ref={track} style={{ height: `${(services.length + 1) * 100}svh` }}>
      <div ref={stage} onPointerDownCapture={() => { pressedWhileOpen.current = panelOpen; }} onClick={onStageClick} className="sticky top-0 isolate h-[100svh] min-h-[340px] w-full overflow-hidden bg-[var(--midnight-black)]">
        <div ref={scene.ref} className="absolute inset-0 z-0">
          {webgl === false && fallback}
          {webgl && scene.shouldRender && (
            <SceneGuard fallback={fallback}>
              <ServicesWorld position={position} reducedMotion={reducedMotion} panelOpen={panelOpen} onSelect={onSelect} active={scene.visible} />
            </SceneGuard>
          )}
          {/* Lets the stars and the blue light come up gradually out of the hero above. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[24%] bg-[linear-gradient(to_bottom,var(--midnight-black)_0%,rgb(8_11_20/.88)_16%,rgb(8_11_20/.58)_42%,rgb(8_11_20/.2)_72%,transparent)]" />
        </div>

        {/* The scene spells out the title itself, so it is only drawn here when there is no scene. */}
        <h2 id="services-title" className={webgl === false ? "pointer-events-none absolute left-5 top-24 z-10 text-3xl font-medium tracking-[-.03em] text-[var(--pure-white)] sm:left-8 lg:left-[5vw] lg:text-5xl [@media(max-height:519px)]:top-20 [@media(max-height:519px)]:text-xl" : "sr-only"}>Our services</h2>

        <div
          inert={panelOpen}
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex h-[248px] flex-col items-center px-6 text-center transition-[opacity,transform] duration-500 sm:h-[214px] [@media(max-height:519px)_and_(orientation:landscape)]:bottom-0 [@media(max-height:519px)_and_(orientation:landscape)]:right-[54%] [@media(max-height:519px)_and_(orientation:landscape)]:top-20 [@media(max-height:519px)_and_(orientation:landscape)]:h-auto [@media(max-height:519px)_and_(orientation:landscape)]:justify-center ${panelOpen ? "translate-y-4 opacity-0" : "opacity-100"}`}
        >
          <div aria-live="polite" aria-atomic="true" className="w-full max-w-xl">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={service.number}
                initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -10, transition: { duration: 0.18 } }}
                transition={{ duration: reducedMotion ? 0 : 0.42, ease: "easeOut" }}
              >
                <h3 className="text-[1.6rem] font-medium leading-[1.1] tracking-[-.03em] text-[var(--pure-white)] sm:text-4xl">{service.title}</h3>
                <p className="mx-auto mt-3 max-w-[46ch] text-pretty text-[15px] leading-6 text-[#aab5c7] [@media(max-height:519px)_and_(orientation:landscape)]:text-sm lg:mt-4 lg:text-base lg:leading-7">{service.summary}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          <button ref={exploreButton} type="button" onClick={() => setPanelOpen(true)} aria-haspopup="dialog" aria-label={`Explore service: ${service.title}`} className="button button-secondary pointer-events-auto mt-5 lg:mt-6">
            Explore service
          </button>
        </div>

        <nav aria-label="Services" onKeyDown={onIndicatorKey} className={`absolute right-0 top-[42%] z-20 -translate-y-1/2 transition-opacity duration-300 [@media(max-height:519px)_and_(orientation:landscape)]:top-[calc(50%+38px)] sm:right-4 lg:bottom-10 lg:right-10 lg:top-auto lg:translate-y-0 ${panelOpen ? "max-md:pointer-events-none max-md:opacity-0" : ""}`}>
          <ol>
            {services.map((item, index) => {
              const current = index === active;
              return (
                <li key={item.number}>
                  <button type="button" onClick={() => goTo(index)} aria-label={`${item.number}: ${item.title}`} aria-describedby={`service-${item.number}-summary`} aria-current={current ? "step" : undefined} className="group flex h-11 w-11 items-center justify-end gap-3 pr-3 lg:w-40">
                    <span className={`hidden text-[13px] transition-[opacity,transform] duration-300 lg:block ${panelOpen ? "opacity-0" : current ? "opacity-90" : "translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-60 group-focus-visible:translate-x-0 group-focus-visible:opacity-60"}`}>{item.label}</span>
                    <span aria-hidden="true" className={`relative block w-px overflow-hidden transition-[height,background-color] duration-500 ${current ? "h-9 bg-white/20" : "h-4 bg-white/35 group-hover:bg-white/70"}`}>
                      <span className={`absolute inset-0 origin-top transition-transform duration-500 ${current ? "scale-y-100" : "scale-y-0"}`} style={{ backgroundColor: item.accent }} />
                    </span>
                  </button>
                  {/* Describes the button, and keeps all five services on the page while one is shown. */}
                  <span hidden id={`service-${item.number}-summary`}>{item.title}: {item.summary} {item.detail}</span>
                </li>
              );
            })}
          </ol>
        </nav>

        <AnimatePresence>
          {panelOpen && <ServicePanel key={service.number} ref={panel} service={service} reducedMotion={reducedMotion} onClose={closePanel} />}
        </AnimatePresence>
      </div>
      </div>
      <div className="flex flex-col gap-2 border-t border-white/[.07] px-5 py-7 text-[15px] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-[5vw]">
        <p className="text-white/60">Ten services, each with its own example.</p>
        <Link href="/services" className="group inline-flex min-h-11 items-center gap-3 text-[var(--metallic-silver)] transition-colors hover:text-[var(--cyan-blue)]">See all services<span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></Link>
      </div>
    </section>
  );
}
