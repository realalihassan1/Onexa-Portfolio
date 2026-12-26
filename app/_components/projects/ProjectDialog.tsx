"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ProjectDetail from "./ProjectDetail";
import ProjectGallery from "./ProjectGallery";

/** What covers the journey: the overview of all projects, or one project in full. */
export type View = { kind: "gallery" } | { kind: "project"; index: number; fromGallery: boolean };

type Props = {
  view: View | null;
  /** The project the journey is resting on, counting from 0; -1 for none. */
  current: number;
  reducedMotion: boolean;
  onView: (view: View) => void;
  onClose: () => void;
  onContact: () => void;
};

export default function ProjectDialog({ view, current, reducedMotion, onView, onClose, onContact }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  /** How far down the overview the visitor was, for coming back to it. */
  const galleryTop = useRef(0);
  const open = view !== null;
  const key = !view ? "" : view.kind === "gallery" ? "gallery" : `project-${view.index}`;

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);

  useEffect(() => {
    if (!key || !scroller.current) return;
    scroller.current.scrollTop = key === "gallery" ? galleryTop.current : 0;
    scroller.current.querySelector<HTMLElement>("#project-view-title")?.focus({ preventScroll: true });
  }, [key]);

  const show = (next: View) => {
    if (view?.kind === "gallery") galleryTop.current = scroller.current?.scrollTop ?? 0;
    onView(next);
  };
  const openProject = (index: number) => show({ kind: "project", index, fromGallery: view?.kind === "gallery" || (view?.kind === "project" && view.fromGallery) });
  const link = "inline-flex min-h-11 items-center gap-3 text-[13px] text-[var(--metallic-silver)] transition-colors hover:text-[var(--pure-white)]";

  return (
    <dialog
      ref={dialog}
      aria-labelledby="project-view-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      // Browsers may close a dialog by themselves, for example when Escape is pressed twice.
      onClose={() => { if (view) onClose(); }}
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-[var(--metallic-silver)] backdrop:bg-transparent"
    >
      <AnimatePresence onExitComplete={() => { galleryTop.current = 0; dialog.current?.close(); }}>
        {view && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, clipPath: "inset(12% 6% 0% 6%)" }}
            animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ opacity: 0, transition: { duration: reducedMotion ? 0 : 0.28 } }}
            transition={{ duration: reducedMotion ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 bg-[var(--midnight-black)]"
          >
            <div ref={scroller} data-lenis-prevent className="h-full overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-color:rgb(255_255_255_/_25%)_transparent]">
              <div className="sticky top-0 z-20 border-b border-white/10 bg-[var(--midnight-black)]/90 backdrop-blur-xl">
                <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-14">
                  {view.kind === "project"
                    ? <button type="button" onClick={() => show({ kind: "gallery" })} className={link}><span aria-hidden="true">←</span>All projects</button>
                    : <span className="text-[13px] text-[#aab5c7]">Project Universe</span>}
                  <button type="button" onClick={onClose} className={link}>
                    <span className="max-sm:sr-only">Back to the journey</span>
                    <span aria-hidden="true" className="relative h-10 w-10 rounded-full border border-white/20"><span className="absolute left-1/2 top-1/2 h-px w-4 -translate-x-1/2 rotate-45 bg-current" /><span className="absolute left-1/2 top-1/2 h-px w-4 -translate-x-1/2 -rotate-45 bg-current" /></span>
                  </button>
                </div>
              </div>
              <motion.div key={key} initial={reducedMotion ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : 0.5, delay: reducedMotion ? 0 : 0.08, ease: [0.22, 1, 0.36, 1] }}>
                {view.kind === "gallery"
                  ? <ProjectGallery current={current} onOpen={openProject} onContact={onContact} />
                  : <ProjectDetail index={view.index} scroller={scroller} reducedMotion={reducedMotion} onOpen={openProject} onContact={onContact} />}
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </dialog>
  );
}
