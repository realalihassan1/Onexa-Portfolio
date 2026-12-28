"use client";

import { motion } from "framer-motion";
import { useStillness } from "./useStillness";

export default function Hero() {
  const reducedMotion = useStillness();

  return <section id="home" className="relative isolate scroll-mt-[-5rem] flex min-h-[100svh] w-full items-center overflow-hidden bg-[var(--midnight-black)] text-[var(--metallic-silver)]">
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_48%,rgba(65,115,180,0.09),transparent_38%),radial-gradient(ellipse_at_8%_90%,rgba(22,119,255,0.07),transparent_35%)] [mask-image:linear-gradient(to_bottom,black_50%,transparent)]" />
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-[0.075] [background-image:linear-gradient(rgba(255,255,255,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:90px_90px] [mask-image:linear-gradient(to_bottom,black,transparent_90%)]" />

    <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-2 px-5 pb-20 pt-28 sm:px-8 md:pt-32 flat:grid-cols-[1.1fr_.9fr] flat:pb-6 flat:pt-[84px] lg:grid-cols-[0.92fr_1.08fr] lg:gap-0 lg:px-[5vw] lg:pb-12">
      <motion.div initial={reducedMotion ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="relative z-10 text-center flat:text-left lg:text-left">
        <h1 className="whitespace-nowrap text-[clamp(3.25rem,min(16.5vw,17svh),6.5rem)] font-normal leading-[0.98] tracking-[-0.045em] text-[var(--pure-white)] lg:-ml-[0.045em] lg:text-[clamp(4.75rem,7.5vw,6.75rem)]">
          Build<br /><span className="text-[#a8c7ec]">around</span> you.
        </h1>
        <p className="mx-auto mt-6 max-w-[42ch] text-balance flat:mx-0 flat:mt-3 flat:text-[15px] flat:leading-6 text-base leading-7 text-[#aab5c7] lg:mx-0 lg:mt-7 lg:text-lg lg:leading-8">
          We build intelligent systems, powerful software and <span className="whitespace-nowrap">next-generation</span> digital experiences.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 flat:mt-4 flat:justify-start lg:justify-start">
          <a href="#services" className="button button-primary group">
            Explore Our Universe <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">↗</span>
          </a>
          <a href="#contact" className="button button-secondary group">
            Let&apos;s Build Together <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
          </a>
        </div>
      </motion.div>

      <div data-onexa-globe-target aria-hidden="true" className="relative mx-auto mt-2 aspect-square w-full max-w-[680px] flat:mt-0 flat:max-w-[calc(100svh-110px)] lg:mt-0">
      </div>
    </div>

    <a href="#begin" aria-label="Scroll to choose where to begin" className="absolute bottom-6 left-1/2 flex flat:hidden -translate-x-1/2 items-center gap-2.5 whitespace-nowrap text-[13px] text-white/60 transition-colors hover:text-[var(--pure-white)]">
      Scroll to explore <span aria-hidden="true">↓</span>
    </a>
  </section>;
}
