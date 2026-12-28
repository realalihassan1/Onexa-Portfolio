"use client";

import MediaSlot from "./MediaSlot";
import { projects } from "./projectsData";

/** All nine projects at once, as a ruled index. Each entry opens that project's full presentation. */
export default function ProjectGallery({ current, onOpen, onContact }: { current: number; onOpen: (index: number) => void; onContact: () => void }) {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-16 pt-6 sm:px-8 lg:px-14 lg:pb-24 lg:pt-10">
      <h2 id="project-view-title" tabIndex={-1} className="text-[clamp(2.4rem,7vw,6rem)] font-medium leading-[.95] tracking-[-.05em] text-[var(--pure-white)] outline-none">All projects</h2>
      <p className="mt-5 max-w-[46ch] text-pretty text-[15px] leading-6 lg:text-base lg:leading-7 text-[#aab5c7]">Nine projects. Open one to see the challenge, the solution and how it was built.</p>

      <ul className="mt-10 grid border-l border-t border-white/12 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3">
        {projects.map((project, index) => (
          <li key={project.id} className="group relative flex flex-col border-b border-r border-white/12 p-4 transition-colors duration-500 hover:bg-[var(--deep-navy)] sm:p-5 lg:p-6">
            <div className="flex items-center justify-between gap-4 text-[13px] text-[#aab5c7]">
              <span className="font-mono" style={{ color: project.accent }}>{project.number}</span>
              <span>{index === current ? <span className="mr-3 text-[var(--metallic-silver)]">You were here</span> : null}{project.classification}</span>
            </div>
            <MediaSlot name={project.media.main} project={index} className="mt-4 !shadow-none transition-[border-color] duration-500 group-hover:border-white/40" />
            <h3 className="mt-5 text-xl font-medium leading-tight tracking-[-.02em] text-[var(--pure-white)] lg:text-2xl">
              {/* The whole cell opens the project. */}
              <button type="button" onClick={() => onOpen(index)} className="text-left after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-[var(--cyan-blue)]">{project.name}</button>
            </h3>
            <p className="mt-2 text-sm leading-6 text-[#aab5c7]">{project.introduction}</p>
            <p aria-hidden="true" className="mt-auto flex items-center gap-2.5 pt-5 text-sm font-medium text-[var(--metallic-silver)]">Open project<span className="transition-transform duration-300 group-hover:translate-x-1">→</span></p>
          </li>
        ))}
      </ul>

      <p className="mt-10 text-[15px] text-[#aab5c7]">Have something in mind? <a href="#contact" onClick={(event) => { event.preventDefault(); onContact(); }} className="ml-1 inline-flex min-h-11 items-center text-[var(--pure-white)] underline decoration-white/30 underline-offset-4 hover:decoration-current">Talk to us</a></p>
    </div>
  );
}
