"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLenis } from "lenis/react";
import ServicePanel from "./ServicePanel";
import { services } from "./servicesData";
import { useSceneVisibility } from "./useSceneVisibility";

const ServicesWorld = dynamic(() => import("./ServicesWorld"), { ssr: false });

const LAST = services.length - 1;

/** Maps scroll progress to a service position, resting on each service before moving to the next. */
function toPosition(progress: number) {
  const raw = Math.min(LAST, Math.max(0, progress * services.length - 0.5));
  const index = Math.floor(raw);
  const t = Math.min(1, Math.max(0, (raw - index - 0.2) / 0.6));
  return index + t * t * t * (t * (t * 6 - 15) + 10);
}

export function hasWebGL() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}

/** Keeps the section usable if the 3D scene fails while running. */
export class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** A still, drawn crystal for browsers without WebGL. */
function StaticCrystal({ accent }: { accent: string }) {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 bottom-[262px] top-20 flex items-center justify-center">
      <svg viewBox="0 0 200 320" className="h-full max-h-[440px]">
        <defs><linearGradient id="service-crystal" x1="0" y1="0" x2="1" y2="1"><stop stopColor={accent} /><stop offset=".55" stopColor="#1677FF" /><stop offset="1" stopColor="#101725" /></linearGradient></defs>
        <path d="M82 0 24 84 0 176 26 184Z" fill="#E5EAF3" />
        <path d="M82 0 26 184 38 270 132 270 170 240 134 66Z" fill="#04060b" />
        <path d="M82 0 134 66 152 54 104 8Z" fill="#3a4356" />
        <path d="M152 54 134 66 118 160 176 218 198 150Z" fill="url(#service-crystal)" />
        <path d="M0 176 26 184 38 270Z" fill="#49546a" />
        <path d="M118 160 176 218 170 240 132 270Z" fill="#0c1220" />
        <path d="M38 270 132 270 100 320Z" fill="#171E2C" />
      </svg>
    </div>
  );
}

export default function ServicesSection() {
  const [active, setActive] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const position = useRef(0);
  const activeRef = useRef(0);
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const exploreButton = useRef<HTMLButtonElement>(null);
  /** Whether the panel was already open when the current press began, so the click that opens it cannot also close it. */
  const pressedWhileOpen = useRef(false);
  const range = useRef<{ start: number; end: number } | null>(null);
  const reducedMotion = Boolean(useReducedMotion());
  const scene = useSceneVisibility<HTMLDivElement>();
  const lenis = useLenis();

  useEffect(() => { setWebgl(hasWebGL()); }, []);

  useEffect(() => {
    let ctx: { revert: () => void } | undefined;
    let cancelled = false;
    void (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled || !stage.current) return;
      gsap.registerPlugin(ScrollTrigger);
      const update = (trigger: { progress: number; start: number; end: number }) => {
        range.current = { start: trigger.start, end: trigger.end };
        position.current = toPosition(trigger.progress);
        const index = Math.round(position.current);
        if (index === activeRef.current) return;
        activeRef.current = index;
        setActive(index);
        setPanelOpen(false);
      };
      ctx = gsap.context(() => {
        ScrollTrigger.create({
          trigger: stage.current,
          start: "top top",
          end: () => `+=${window.innerHeight * services.length}`,
          pin: stage.current,
          pinSpacing: true,
          // Refresh pinned sections in document order so their spacer heights
          // are included when downstream sections measure their start points.
          refreshPriority: 2,
          invalidateOnRefresh: true,
          onUpdate: update,
          onRefresh: update,
        });
      }, stage);
      ScrollTrigger.refresh();
    })();
    return () => { cancelled = true; ctx?.revert(); };
  }, []);

  const goTo = useCallback((index: number) => {
    if (!range.current) return;
    const { start, end } = range.current;
    const top = start + ((index + 0.5) / services.length) * (end - start);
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
      <div ref={stage} onPointerDownCapture={() => { pressedWhileOpen.current = panelOpen; }} onClick={onStageClick} className="relative isolate h-[100svh] min-h-[340px] w-full overflow-hidden bg-[var(--midnight-black)]">
        <div ref={scene.ref} className="absolute inset-0 z-0">
          {webgl === false && fallback}
          {webgl && scene.shouldRender && (
            <SceneBoundary fallback={fallback}>
              <ServicesWorld position={position} reducedMotion={reducedMotion} panelOpen={panelOpen} onSelect={onSelect} active={scene.visible} />
            </SceneBoundary>
          )}
          {/* Lets the stars and the blue light come up gradually out of the hero above. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[24%] bg-[linear-gradient(to_bottom,var(--midnight-black)_0%,rgb(8_11_20/.88)_16%,rgb(8_11_20/.58)_42%,rgb(8_11_20/.2)_72%,transparent)]" />
        </div>

        <h2 id="services-title" className="pointer-events-none absolute left-5 top-24 z-10 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[.28em] text-[var(--electric-blue)] sm:left-8 lg:left-14 [@media(max-height:519px)]:top-20">
          <span aria-hidden="true" className="h-px w-9 bg-[var(--electric-blue)]" />
          <span aria-hidden="true">02 / What we do</span>
          <span className="sr-only">Our services</span>
        </h2>

        <div
          inert={panelOpen}
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex h-[268px] flex-col items-center px-6 text-center transition-[opacity,transform] duration-500 sm:h-[262px] [@media(max-height:519px)_and_(orientation:landscape)]:bottom-0 [@media(max-height:519px)_and_(orientation:landscape)]:right-[54%] [@media(max-height:519px)_and_(orientation:landscape)]:top-20 [@media(max-height:519px)_and_(orientation:landscape)]:h-auto [@media(max-height:519px)_and_(orientation:landscape)]:justify-center ${panelOpen ? "translate-y-4 opacity-0" : "opacity-100"}`}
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
                <p className="font-mono text-[11px] tracking-[.2em] text-white/60"><span style={{ color: service.accent }}>{service.number}</span> / 0{services.length}</p>
                <h3 className="mt-3 text-[1.6rem] font-medium leading-[1.1] tracking-tight text-[var(--pure-white)] sm:text-4xl">{service.title}</h3>
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#a9b4c6]">{service.summary}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          <button ref={exploreButton} type="button" onClick={() => setPanelOpen(true)} aria-haspopup="dialog" aria-label={`Explore service: ${service.title}`} className="group pointer-events-auto mt-3 inline-flex min-h-11 items-center gap-3 text-[11px] uppercase tracking-[.18em] text-[var(--metallic-silver)] transition-colors hover:text-white">
            Explore service
            <span aria-hidden="true" className="h-px w-8 origin-left bg-[var(--electric-blue)] transition-transform duration-300 group-hover:scale-x-150" />
          </button>
        </div>

        <nav aria-label="Services" onKeyDown={onIndicatorKey} className={`absolute right-0 top-[42%] z-20 -translate-y-1/2 transition-opacity duration-300 [@media(max-height:519px)_and_(orientation:landscape)]:top-[calc(50%+38px)] sm:right-4 lg:bottom-10 lg:right-10 lg:top-auto lg:translate-y-0 ${panelOpen ? "max-md:pointer-events-none max-md:opacity-0" : ""}`}>
          <ol>
            {services.map((item, index) => {
              const current = index === active;
              return (
                <li key={item.number}>
                  <button type="button" onClick={() => goTo(index)} aria-label={`${item.number}: ${item.title}`} aria-current={current ? "step" : undefined} className="group flex h-11 w-11 items-center justify-end gap-3 pr-3 lg:w-40">
                    <span className={`hidden text-[10px] uppercase tracking-[.16em] transition-[opacity,transform] duration-300 lg:block ${panelOpen ? "opacity-0" : current ? "opacity-90" : "translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-60 group-focus-visible:translate-x-0 group-focus-visible:opacity-60"}`}>{item.label}</span>
                    <span aria-hidden="true" className={`relative block w-px overflow-hidden transition-[height,background-color] duration-500 ${current ? "h-9 bg-white/20" : "h-4 bg-white/35 group-hover:bg-white/70"}`}>
                      <span className={`absolute inset-0 origin-top transition-transform duration-500 ${current ? "scale-y-100" : "scale-y-0"}`} style={{ backgroundColor: item.accent }} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <AnimatePresence>
          {panelOpen && <ServicePanel key={service.number} ref={panel} service={service} reducedMotion={reducedMotion} onClose={closePanel} />}
        </AnimatePresence>
      </div>
    </section>
  );
}
