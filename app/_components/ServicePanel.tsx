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
      className="absolute inset-x-3 bottom-3 z-30 flex max-h-[54%] flex-col overflow-hidden rounded-[6px] border border-white/15 bg-[linear-gradient(145deg,rgba(229,234,243,.13),rgba(16,23,37,.42)_38%,rgba(8,11,20,.58))] shadow-[0_30px_90px_rgba(0,0,0,.5),inset_0_1px_0_rgba(255,255,255,.22)] backdrop-blur-xl md:inset-x-auto md:bottom-auto md:left-[45%] md:top-[calc(50%+38px)] md:max-h-[calc(100%-120px)] md:w-[min(460px,44%)] md:-translate-y-1/2 [@media(max-height:519px)_and_(orientation:landscape)]:bottom-3 [@media(max-height:519px)_and_(orientation:landscape)]:left-4 [@media(max-height:519px)_and_(orientation:landscape)]:right-auto [@media(max-height:519px)_and_(orientation:landscape)]:top-[84px] [@media(max-height:519px)_and_(orientation:landscape)]:max-h-none [@media(max-height:519px)_and_(orientation:landscape)]:w-[48%] [@media(max-height:519px)_and_(orientation:landscape)]:translate-y-0"
    >
      <div data-lenis-prevent className="overflow-y-auto overscroll-contain [scrollbar-color:rgb(255_255_255_/_25%)_transparent] [scrollbar-width:thin] p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h3 id="service-panel-title" className="text-balance pt-1.5 text-2xl font-medium leading-[1.1] tracking-[-.03em] text-[var(--pure-white)] sm:text-[1.75rem]">{service.title}</h3>
          <button ref={closeButton} type="button" onClick={onClose} aria-label="Close service details" className="relative -mr-1 -mt-1 h-11 w-11 shrink-0 rounded-[3px] border border-white/15 bg-white/[.04] transition-colors hover:border-white/40 hover:bg-white/10">
            <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-px w-4 -translate-x-1/2 rotate-45 bg-current" />
            <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-px w-4 -translate-x-1/2 -rotate-45 bg-current" />
          </button>
        </div>
        <p className="mt-4 text-[15px] leading-6 text-[var(--metallic-silver)]/85">{service.detail}</p>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {([["Capabilities", service.capabilities], ["What you receive", service.deliverables]] as const).map(([heading, items]) => (
            <div key={heading}>
              <h4 className="text-[15px] font-medium text-[var(--pure-white)]">{heading}</h4>
              <ul className="mt-2.5 space-y-1.5">
                {items.map((item) => <li key={item} className="text-sm leading-5 text-[var(--metallic-silver)]/80">{item}</li>)}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
          <a href="#contact" onClick={onClose} className="button button-primary">Discuss your project <span aria-hidden="true">↗</span></a>
          <a href={service.page} className="inline-flex min-h-11 items-center text-sm text-[var(--pure-white)] underline decoration-white/30 underline-offset-[6px] transition-colors hover:decoration-current">{service.page === "/services" ? "See all services" : "More about this service"}</a>
        </div>
      </div>
    </motion.div>
  );
}
