"use client";

import { useEffect, useRef, type Ref } from "react";
import { motion } from "framer-motion";
import type { Service } from "./servicesData";

type Props = { service: Service; reducedMotion: boolean; onClose: () => void; ref?: Ref<HTMLDivElement> };

/** Frosted glass details for one service, floating in front of its sculpture. */
export default function ServicePanel({ service, reducedMotion, onClose, ref }: Props) {
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => { closeButton.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const hidden = { opacity: 0, y: 26, scale: 0.98 };
  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-labelledby="service-panel-title"
      initial={reducedMotion ? false : hidden}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reducedMotion ? { opacity: 0 } : { ...hidden, transition: { duration: 0.25 } }}
      transition={{ duration: reducedMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="absolute inset-x-3 bottom-3 z-30 flex max-h-[54%] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[linear-gradient(145deg,rgba(229,234,243,.13),rgba(16,23,37,.42)_38%,rgba(8,11,20,.58))] shadow-[0_30px_90px_rgba(0,0,0,.5),inset_0_1px_0_rgba(255,255,255,.22)] backdrop-blur-xl md:inset-x-auto md:bottom-auto md:left-[45%] md:top-[calc(50%+38px)] md:max-h-[calc(100%-120px)] md:w-[min(460px,44%)] md:-translate-y-1/2 [@media(max-height:519px)_and_(orientation:landscape)]:bottom-3 [@media(max-height:519px)_and_(orientation:landscape)]:left-4 [@media(max-height:519px)_and_(orientation:landscape)]:right-auto [@media(max-height:519px)_and_(orientation:landscape)]:top-[84px] [@media(max-height:519px)_and_(orientation:landscape)]:max-h-none [@media(max-height:519px)_and_(orientation:landscape)]:w-[48%] [@media(max-height:519px)_and_(orientation:landscape)]:translate-y-0"
    >
      <div data-lenis-prevent className="overflow-y-auto overscroll-contain [scrollbar-color:rgb(255_255_255_/_25%)_transparent] [scrollbar-width:thin] p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <p className="flex items-center gap-3 pt-3 text-[10px] uppercase tracking-[.22em] text-white/65">
            <span className="font-mono" style={{ color: service.accent }}>{service.number}</span>
            <span className="h-px w-8 bg-white/25" />
            Service
          </p>
          <button ref={closeButton} type="button" onClick={onClose} aria-label="Close service details" className="relative -mr-1 -mt-1 h-11 w-11 shrink-0 rounded-full border border-white/15 bg-white/[.04] transition-colors hover:border-white/40 hover:bg-white/10">
            <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-px w-4 -translate-x-1/2 rotate-45 bg-current" />
            <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-px w-4 -translate-x-1/2 -rotate-45 bg-current" />
          </button>
        </div>
        <h3 id="service-panel-title" className="mt-3 text-2xl font-medium leading-[1.1] tracking-tight text-[var(--pure-white)] sm:text-3xl">{service.title}</h3>
        <p className="mt-4 text-sm leading-6 text-[var(--metallic-silver)]/85 sm:leading-7">{service.detail}</p>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {([["Capabilities", service.capabilities], ["What you receive", service.deliverables]] as const).map(([heading, items]) => (
            <div key={heading}>
              <h4 className="text-[10px] font-medium uppercase tracking-[.2em] text-white/60">{heading}</h4>
              <ul className="mt-3 space-y-2">
                {items.map((item) => <li key={item} className="flex gap-3 text-[13px] leading-5 text-[var(--metallic-silver)]"><span aria-hidden="true" className="mt-2.5 h-px w-3 shrink-0" style={{ backgroundColor: service.accent }} />{item}</li>)}
              </ul>
            </div>
          ))}
        </div>

        <a href="#contact" onClick={onClose} className="mt-7 inline-flex min-h-11 items-center gap-3 rounded-full bg-[var(--bright-blue)] px-6 text-xs font-medium text-white transition-colors hover:bg-[var(--electric-blue)]">Discuss your project <span aria-hidden="true">↗</span></a>
      </div>
    </motion.div>
  );
}
