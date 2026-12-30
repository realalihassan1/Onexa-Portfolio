"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import MediaSlot from "./MediaSlot";
import ProjectMotif from "./ProjectMotif";
import { projectMedia } from "./projectMedia";
import { projects } from "./projectsData";

const CHAPTERS = [
  ["overview", "Overview"], ["challenge", "The challenge"], ["solution", "The solution"], ["showcase", "Product showcase"],
  ["capabilities", "Key capabilities"], ["technology", "Technology stack"], ["links", "Project links"],
] as const;

const heading = "text-[clamp(1.5rem,2.4vw,2.25rem)] font-medium leading-tight tracking-[-.03em] text-[var(--pure-white)]";
const copy = "max-w-[62ch] text-[15px] leading-7 text-[#b7c1d2] lg:text-base lg:leading-8";

type Props = { index: number; scroller: RefObject<HTMLDivElement | null>; reducedMotion: boolean; onOpen: (index: number) => void; onContact: () => void };

/** One project in full. The order of the chapters is the same for all nine. */
export default function ProjectDetail({ index, scroller, reducedMotion, onOpen, onContact }: Props) {
  const project = projects[index];
  const chapters = useRef<(HTMLElement | null)[]>([]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const update = () => {
      const line = root.getBoundingClientRect().top + root.clientHeight * 0.4;
      const atEnd = root.scrollTop + root.clientHeight >= root.scrollHeight - 4;
      const reached = chapters.current.reduce((last, chapter, i) => chapter && chapter.getBoundingClientRect().top <= line ? i : last, 0);
      setCurrent(atEnd ? CHAPTERS.length - 1 : reached);
    };
    update();
    root.addEventListener("scroll", update, { passive: true });
    return () => root.removeEventListener("scroll", update);
  }, [scroller]);

  const goTo = (chapter: number) => chapters.current[chapter]?.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth", block: "start" });

  const chapter = (at: number, children: ReactNode, wide = false) => {
    const [id, title] = CHAPTERS[at];
    return (
      <section ref={(node) => { chapters.current[at] = node; }} aria-labelledby={`project-${id}`} className={`scroll-mt-24 border-t border-white/12 py-10 lg:py-14 ${wide ? "" : "xl:grid xl:grid-cols-[minmax(200px,1fr)_2.4fr] xl:gap-10"}`}>
        <h3 id={`project-${id}`} className={heading}>{title}</h3>
        <div className={wide ? "mt-8" : "mt-5 xl:mt-1"}>{children}</div>
      </section>
    );
  };

  const neighbour = (at: number, label: string, align: string) => {
    const other = projects[(at + projects.length) % projects.length];
    return (
      <button type="button" onClick={() => onOpen((at + projects.length) % projects.length)} className={`group flex flex-1 flex-col gap-2 py-8 transition-colors hover:bg-[var(--deep-navy)] sm:px-6 lg:py-12 ${align}`}>
        <span className="text-sm text-[#aab5c7]">{label}</span>
        <span className="text-[clamp(1.25rem,3vw,2.5rem)] font-medium leading-tight tracking-[-.03em] text-[var(--pure-white)]">{other.name}</span>
      </button>
    );
  };

  return (
    <article className="mx-auto max-w-[1440px] overflow-x-clip px-5 pb-8 sm:px-8 lg:px-14">
      <header className="relative isolate pb-10 pt-6 lg:pb-14 lg:pt-10">
        {/* The drawing stands in only until there is real media below. */}
        {!projectMedia[project.media.main] && <ProjectMotif index={index} className="pointer-events-none absolute -right-[12%] -top-10 -z-10 h-[340px] opacity-[.13] sm:right-0 lg:h-[520px] lg:opacity-20" />}
        <h2 id="project-view-title" tabIndex={-1} className="max-w-[14ch] text-[clamp(2.6rem,8vw,7.5rem)] font-medium leading-[.94] tracking-[-.05em] text-[var(--pure-white)] outline-none">{project.name}</h2>
        <p className="mt-6 max-w-[42ch] text-base leading-7 text-[var(--metallic-silver)] lg:text-lg">{project.category}<span className="block text-[#aab5c7]">{project.classification}</span></p>
        <a href={`/projects/${project.slug}`} className="group mt-4 inline-flex min-h-11 items-center gap-2.5 text-[15px] text-[var(--pure-white)] underline decoration-white/30 underline-offset-[6px] transition-colors hover:decoration-[var(--electric-blue)]">Read the case study<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span></a>
      </header>

      <MediaSlot name={project.media.main} project={index} drawing={false} className="lg:mx-auto lg:max-w-[calc(80svh*1.6)]" />

      <div className="mt-10 lg:mt-16 lg:grid lg:grid-cols-[180px_1fr] lg:gap-14">
        <nav aria-label="Sections of this project" className="hidden lg:block">
          <ol className="sticky top-24">
            {CHAPTERS.map(([id, title], i) => (
              <li key={id}>
                <button type="button" onClick={() => goTo(i)} aria-current={i === current ? "true" : undefined} className={`flex min-h-9 w-full items-center gap-3 text-left text-sm transition-colors ${i === current ? "text-[var(--pure-white)]" : "text-[var(--cool-steel)] hover:text-[var(--metallic-silver)]"}`}>
                  <span aria-hidden="true" className={`h-px transition-[width,background-color] duration-500 ${i === current ? "w-6" : "w-2 bg-white/30"}`} style={i === current ? { backgroundColor: project.accent } : undefined} />{title}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="min-w-0">
          {chapter(0, <p className={copy}>{project.description}</p>)}
          {chapter(1, <p className={copy}>{project.problem}</p>)}
          {chapter(2, <p className={copy}>{project.solution}</p>)}
          {chapter(3, <div className="grid gap-4 sm:grid-cols-2 lg:gap-6">{project.media.details.map((name) => <MediaSlot key={name} name={name} project={index} />)}</div>, true)}
          {chapter(4, <>
            <ul className="border-t border-white/12">
              {project.capabilities.map((capability) => <li key={capability} className="border-b border-white/12 py-3.5 text-[15px] leading-6 text-[var(--metallic-silver)] lg:text-lg">{capability}</li>)}
            </ul>
            {project.note && <p className="mt-5 text-[13px] leading-6 text-[#aab5c7]">{project.note}</p>}
          </>)}
          {chapter(5, <ul className="flex flex-wrap gap-x-8 gap-y-2 xl:gap-x-10">{project.technologies.map((technology) => <li key={technology} className="text-[15px] leading-7 text-[var(--metallic-silver)] lg:text-lg">{technology}</li>)}</ul>)}
          {chapter(6, project.links.length > 0
            ? <ul>{project.links.map((link) => <li key={link.href}><a href={link.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-3 text-lg text-[var(--pure-white)] underline decoration-white/30 underline-offset-8 transition-colors hover:decoration-[var(--electric-blue)]">{link.label}<span aria-hidden="true">↗</span><span className="sr-only">(opens in a new tab)</span></a></li>)}</ul>
            : <p className={copy}>There is no public link for this project yet. <a href="#contact" onClick={(event) => { event.preventDefault(); onContact(); }} className="text-[var(--pure-white)] underline decoration-white/30 underline-offset-4 hover:decoration-current">Ask us about it</a>.</p>)}
        </div>
      </div>

      <nav aria-label="Other projects" className="mt-6 flex divide-x divide-white/12 border-y border-white/12">
        {neighbour(index - 1, "Previous project", "items-start pr-4 text-left")}
        {neighbour(index + 1, "Next project", "items-end pl-4 text-right")}
      </nav>
    </article>
  );
}
