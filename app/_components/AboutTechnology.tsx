"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useStillness } from "./useStillness";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { about, opi, philosophy, technology, vision } from "./onexContent";
import { beats, LENGTH, presenceAt, restAt, TECHNOLOGY_AT } from "./onexTimeline";
import { hasWebGL, SceneGuard } from "./webgl";
import { useSceneVisibility } from "./useSceneVisibility";

const OneXWorld = dynamic(() => import("./OneXWorld"), { ssr: false });

const TECHNOLOGY = beats.length - 1;

/** Where the drawing sits at each step on wide screens, clear of the text. */
const STATIC_X = [0, 22, -22, 24, -22, 18, 0, 18, 22];

/** A drawn version of each stage for browsers without WebGL. */
function StaticStage({ beat }: { beat: number }) {
  const turn = (count: number, draw: (angle: number, i: number) => ReactNode) => Array.from({ length: count }, (_, i) => draw((i / count) * 360, i));
  const stage = beat < 5 ? "orb" : beat < 7 ? "network" : "architecture";
  return (
    <div aria-hidden="true" className="absolute inset-0 flex items-start justify-center pt-24 opacity-45 lg:items-center lg:pt-0">
      {beat === 0 && <p className="absolute inset-x-0 top-[12%] text-center text-[26vw] font-semibold leading-none tracking-[-.04em] text-[var(--cool-steel)] lg:top-[84px] lg:text-[min(27vw,50svh)]">ABOUT</p>}
      <svg viewBox="-110 -110 220 220" className="relative h-[42%] lg:h-[68%] lg:translate-x-[var(--stage-x)]" style={{ "--stage-x": `${STATIC_X[beat]}vw` } as CSSProperties} fill="none" stroke="#8995A8" strokeWidth=".8">
        {stage === "orb" && <><circle r="72" stroke="#E5EAF3" strokeWidth="1.5" />{turn(9, (a, i) => <ellipse key={a} rx="68" ry={18 + i * 5} stroke={i % 3 ? "#8995A8" : "#1677FF"} transform={`rotate(${a / 2})`} />)}</>}
        {stage === "network" && turn(14, (a, i) => <g key={a} transform={`rotate(${a})`}><path d={`M0 0Q${20 - i * 3} -40 ${i % 2 ? 24 : 6} ${-62 - (i % 4) * 11}`} /><circle cx={i % 2 ? 24 : 6} cy={-62 - (i % 4) * 11} r="2.4" fill="#1677FF" stroke="none" /></g>)}
        {stage === "architecture" && <><circle r="38" stroke="#E5EAF3" strokeWidth="1.5" /><ellipse rx="34" ry="14" /><ellipse rx="14" ry="34" />{turn(5, (a) => <g key={a} transform={`rotate(${a}) translate(0 -76) rotate(${-a})`}><rect x="-18" y="-18" width="36" height="36" stroke="#E5EAF3" /><rect x="-12" y="-24" width="36" height="36" /><path d="M-18-18l6-6M18-18l6-6M18 18l6-6" /></g>)}{turn(5, (a) => <path key={a} d="M0-38V-52" stroke="#1677FF" strokeWidth="2" transform={`rotate(${a})`} />)}</>}
      </svg>
    </div>
  );
}

const body = "text-[15px] leading-6 text-[#aab5c7] lg:text-base lg:leading-7";
const wash = "from-[var(--midnight-black)] to-transparent";

/**
 * About Us and Technology share one stage that stays in view while the page scrolls past it.
 * The scroll position alone decides how far the glass orb has become the architecture.
 */
export default function AboutTechnology() {
  const reducedMotion = useStillness();
  const scene = useSceneVisibility<HTMLDivElement>("about");
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLElement | null)[]>([]);
  const tags = useRef<(HTMLElement | null)[]>([]);
  const scroll = useRef(0);
  const [beat, setBeat] = useState(0);
  const [selected, setSelected] = useState(0);
  const [webgl, setWebgl] = useState<boolean | null>(null);

  useEffect(() => { setWebgl(hasWebGL()); }, []);

  useEffect(() => {
    const update = () => {
      if (!trackRef.current || !stageRef.current) return;
      const position = Math.min(LENGTH, Math.max(0, -trackRef.current.getBoundingClientRect().top / stageRef.current.clientHeight));
      scroll.current = position;
      const rest = restAt(position);
      setBeat(beats.findIndex((item) => item.at === rest));
      const read = reducedMotion ? rest : position;
      layers.current.forEach((layer, i) => {
        if (!layer) return;
        const presence = presenceAt(i, read);
        // Transparent rather than hidden: every step stays readable to assistive technology.
        layer.style.opacity = presence > 0 ? "1" : "0";
        if (i === TECHNOLOGY) layer.style.pointerEvents = presence > 0.5 ? "auto" : "none";
        if (presence <= 0) return;
        const direction = read < beats[i].at ? 1 : -1;
        const lines = layer.querySelectorAll<HTMLElement>("[data-line]");
        lines.forEach((line, n) => {
          // Lines follow one another in and out.
          const shown = Math.min(1, Math.max(0, presence * (1 + n * 0.12) - n * 0.12));
          line.style.opacity = String(shown);
          line.style.transform = shown < 1 ? `translate3d(0, ${direction * (1 - shown) * 34}px, 0)` : "none";
        });
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [reducedMotion]);

  const layer = (index: number) => ({ ref: (node: HTMLElement | null) => { layers.current[index] = node; }, style: { opacity: index ? 0 : 1 } });
  /** Tabbing to a category from elsewhere on the page brings the Technology view with it. */
  const revealTechnology = () => {
    const reveal = () => { if (presenceAt(TECHNOLOGY, scroll.current) < 1) document.getElementById("technology")?.scrollIntoView({ behavior: "instant" }); };
    if (presenceAt(TECHNOLOGY, scroll.current) === 1) return;
    // The browser may first scroll to the focused button by itself, so check again when that ends.
    window.addEventListener("scrollend", reveal, { once: true });
    requestAnimationFrame(reveal);
  };
  const category = technology.categories[selected];
  const fallback = <StaticStage beat={beat} />;

  /** Below `lg` the text sits under the scene; on short landscape screens it sits beside it. */
  const reading = "pointer-events-none absolute inset-x-5 bottom-10 z-10 flex flex-col sm:inset-x-8 [@media(max-height:519px)_and_(orientation:landscape)]:inset-y-20 [@media(max-height:519px)_and_(orientation:landscape)]:left-8 [@media(max-height:519px)_and_(orientation:landscape)]:right-auto [@media(max-height:519px)_and_(orientation:landscape)]:w-[48%] [@media(max-height:519px)_and_(orientation:landscape)]:justify-center";
  const shortTitle = "[@media(max-height:519px)_and_(orientation:landscape)]:text-[1.75rem]";

  return (
    <div id="about-technology" className="relative bg-[var(--midnight-black)] text-[var(--metallic-silver)]">
      <div ref={trackRef} className="relative" style={{ height: `${(LENGTH + 1) * 100}svh` }}>
        {/* Menu targets: these cancel the page's scroll padding because the stage fills the screen. */}
        <span id="about" aria-hidden="true" className="absolute top-0 scroll-mt-[-5rem]" />
        <span id="technology" aria-hidden="true" className="absolute scroll-mt-[-5rem]" style={{ top: `${TECHNOLOGY_AT * 100}svh` }} />

        <div ref={stageRef} className="sticky top-0 isolate h-[100svh] min-h-[340px] w-full overflow-hidden">
          <div ref={scene.ref} className="absolute inset-0 z-0">
            {webgl === false && fallback}
            {webgl && scene.shouldRender && (
              <SceneGuard fallback={fallback}>
                <OneXWorld scroll={scroll} reducedMotion={reducedMotion} active={scene.visible} selected={selected} onSelect={setSelected} tags={tags} />
              </SceneGuard>
            )}
            {/* Keeps the reading area calm where text sits below the scene. */}
            <div className={`pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t via-[var(--midnight-black)]/80 lg:h-[36%] lg:via-[var(--midnight-black)]/40 ${wash}`} />
          </div>

          <section aria-labelledby="about-title">
            <h2 id="about-title" className="sr-only">About Us</h2>

            <article {...layer(0)} className={`${reading} lg:inset-x-[5vw] lg:bottom-14 lg:flex-row lg:items-end lg:justify-between`}>
              <div>
                <h3 data-line className={`text-[clamp(1.9rem,8.4vw,3.25rem)] font-medium leading-[1.02] tracking-[-.035em] text-[var(--pure-white)] lg:text-[clamp(2.25rem,min(4.2vw,8svh),5.25rem)] ${shortTitle}`}>{about.title[0]}<br />{about.title[1].split(" ")[0]} <br className="hidden lg:inline" />{about.title[1].split(" ")[1]}</h3>
              </div>
              <div data-line className="mt-4 max-w-md lg:mt-0 lg:w-[25vw] lg:max-w-[25rem]">
                <p className={body}>{about.introduction}</p>
                <p className={`mt-3 hidden sm:block lg:hidden xl:block [@media(max-height:719px)]:hidden ${body}`}>{about.approach}</p>
              </div>
            </article>

            {philosophy.principles.map((principle, i) => (
              <article key={principle.number} {...layer(i + 1)} className={`${reading} ${["lg:inset-y-0 lg:left-[5vw] lg:right-auto lg:w-[44vw] lg:justify-center", "lg:inset-y-0 lg:left-[52vw] lg:right-[5vw] lg:justify-center", "lg:inset-y-0 lg:left-[5vw] lg:right-auto lg:w-[60vw] lg:justify-end lg:pb-[12vh]"][i]}`}>
                {i === 0 && <div className="mb-7 short:mb-4 lg:mb-14 [@media(max-height:519px)_and_(orientation:landscape)]:hidden">
                  <h3 data-line className="text-[1.375rem] font-medium leading-tight tracking-[-.025em] text-[var(--pure-white)] lg:text-[clamp(1.5rem,2vw,2.25rem)]">{philosophy.title}</h3>
                  <p data-line className={`mt-2 max-w-[46ch] lg:mt-3 lg:max-w-[40ch] ${body}`}>{philosophy.introduction}</p>
                </div>}
                <h4 data-line className={`text-[clamp(2.4rem,11vw,4.5rem)] font-medium leading-[.98] tracking-[-.045em] text-[var(--pure-white)] ${i === 2 ? "lg:text-[clamp(4.5rem,9vw,10.5rem)]" : "lg:text-[clamp(3.25rem,5.9vw,7rem)]"} ${shortTitle}`}>{principle.title}</h4>
                <p data-line className={`mt-4 max-w-[42ch] text-pretty lg:mt-6 ${body}`}>{principle.description}</p>
              </article>
            ))}

            <article {...layer(4)} className={`${reading} lg:inset-y-0 lg:left-[52vw] lg:right-[5vw] lg:justify-center`}>
              <h3 data-line className="text-[clamp(4.5rem,24vw,8rem)] font-semibold leading-[.82] tracking-[-.06em] text-[var(--pure-white)] lg:text-[clamp(7rem,15vw,17rem)] [@media(max-height:519px)_and_(orientation:landscape)]:text-[4rem]"><abbr title={opi.fullName} className="no-underline">{opi.name}</abbr></h3>
              <p data-line className="mt-5 text-lg font-medium leading-tight tracking-[-.02em] text-[var(--pure-white)] lg:mt-9 lg:text-[clamp(1.4rem,1.8vw,2rem)]">{opi.fullName}</p>
              <p data-line className={`mt-3 max-w-md lg:mt-4 ${body}`}>{opi.description}</p>
            </article>

            {vision.map((sentence, i) => (
              <article key={sentence} {...layer(i + 5)} className={`${reading} ${["lg:inset-x-auto lg:bottom-[14vh] lg:left-[5vw] lg:w-[35vw]", "lg:inset-x-[20vw] lg:bottom-14 lg:text-center", "lg:inset-x-auto lg:bottom-[14vh] lg:left-[5vw] lg:w-[34vw]"][i]}`}>
                <p data-line className={`text-[clamp(1.4rem,6.2vw,2.25rem)] font-medium leading-[1.16] tracking-[-.025em] text-[var(--pure-white)] lg:text-[clamp(1.75rem,2.7vw,3.25rem)] ${shortTitle}`}>{sentence}</p>
              </article>
            ))}
          </section>

          <section aria-labelledby="technology-title">
            {technology.categories.map((item, i) => (
              <span key={item.number} ref={(node) => { tags.current[i] = node; }} aria-hidden="true" className={`pointer-events-none absolute left-0 top-0 z-10 whitespace-nowrap font-mono text-xs opacity-0 ${i === selected ? "text-[var(--pure-white)]" : "text-[var(--cool-steel)]"} [@media(max-height:519px)]:hidden`}>{item.number}<span className="hidden font-sans tracking-normal lg:inline">{i === selected ? `  ${item.title}` : ""}</span></span>
            ))}

            <div {...layer(TECHNOLOGY)} className="pointer-events-none absolute inset-x-5 bottom-6 z-10 flex flex-col sm:inset-x-8 lg:inset-y-0 lg:left-[5vw] lg:right-auto lg:w-[38vw] lg:justify-center lg:pt-[76px] [@media(max-height:519px)_and_(orientation:landscape)]:inset-y-0 [@media(max-height:519px)_and_(orientation:landscape)]:left-8 [@media(max-height:519px)_and_(orientation:landscape)]:right-auto [@media(max-height:519px)_and_(orientation:landscape)]:w-[52%] [@media(max-height:519px)_and_(orientation:landscape)]:justify-center [@media(max-height:519px)_and_(orientation:landscape)]:pt-[76px]">
              <h2 id="technology-title" data-line className="text-[clamp(1.6rem,7vw,2.75rem)] font-medium leading-[1.04] tracking-[-.035em] text-[var(--pure-white)] lg:text-[clamp(2.25rem,3.6vw,4.25rem)] [@media(max-height:519px)_and_(orientation:landscape)]:text-[1.35rem]">{technology.title[0]}<br />{technology.title[1]}</h2>
              <p data-line className={`mt-3 hidden max-w-sm sm:block lg:mt-4 ${body} [@media(max-height:719px)]:hidden`}>{technology.introduction}</p>

              <div data-line className="mt-4 lg:mt-7">
                <div role="group" aria-label="Technology categories" onFocus={revealTechnology} className="grid grid-cols-2 gap-x-4 border-t border-white/12 sm:grid-cols-3 lg:grid-cols-2">
                  {technology.categories.map((item, i) => (
                    <button key={item.number} type="button" aria-pressed={i === selected} aria-controls="technology-detail" aria-describedby={`technology-${item.number}`} onClick={() => setSelected(i)}
                      className={`group relative flex min-h-11 items-center gap-3 border-b border-white/12 text-left text-sm transition-colors duration-300 lg:text-[15px] ${i === selected ? "text-[var(--pure-white)]" : "text-[var(--cool-steel)] hover:text-[var(--metallic-silver)]"}`}>
                      <span aria-hidden="true" className={`absolute inset-x-0 -bottom-px h-px origin-left bg-[var(--electric-blue)] transition-transform duration-500 ${i === selected ? "scale-x-100" : "scale-x-0"}`} />
                      <span aria-hidden="true" className={`font-mono text-xs ${i === selected ? "text-[var(--cyan-blue)]" : ""}`}>{item.number}</span>
                      {item.title}
                      <span hidden id={`technology-${item.number}`}>{item.description} {item.tools.join(", ")}</span>
                    </button>
                  ))}
                </div>
                <div id="technology-detail" aria-live="polite" className="mt-4 min-h-[118px] lg:mt-6 lg:min-h-[132px] [@media(max-height:519px)_and_(orientation:landscape)]:mt-2 [@media(max-height:519px)_and_(orientation:landscape)]:min-h-0">
                  <h3 className="sr-only">{category.title}</h3>
                  <p className="max-w-md text-sm leading-5 text-[#aab5c7] lg:text-[15px] lg:leading-6">{category.description}</p>
                  <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-medium text-[var(--metallic-silver)] lg:mt-4 lg:text-[15px]">
                    {category.tools.map((tool) => <li key={tool}>{tool}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="border-t border-white/[.07] px-5 py-7 sm:px-8 lg:px-[5vw]">
        <div className="flex flex-col gap-2 text-[15px] sm:flex-row sm:items-center sm:justify-between">
          <p className="text-white/60">{technology.statement[0]} <span className="text-[var(--metallic-silver)]">{technology.statement[1]}</span></p>
          <div className="flex flex-wrap gap-x-9">
            {[["More about ONEXA", "/about"], ["Meet the founders", "/founders"]].map(([name, page]) => <Link key={page} href={page} className="group inline-flex min-h-11 items-center gap-3 text-[var(--metallic-silver)] transition-colors hover:text-[var(--cyan-blue)]">{name}<span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></Link>)}
          </div>
        </div>
      </div>
    </div>
  );
}
