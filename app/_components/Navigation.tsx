"use client";

import { useEffect, useState } from "react";

const links = [
  ["Home", "home"],
  ["Services", "services"],
  ["About", "about"],
  ["Contact", "contact"],
] as const;

export default function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [introPassed, setIntroPassed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const update = () => {
      setScrolled(window.scrollY > 24);
      setIntroPassed(window.scrollY >= window.innerHeight * 0.58);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header aria-hidden={!introPassed} inert={!introPassed} className={`fixed inset-x-0 top-0 z-50 border-b transition-all duration-500 ${introPassed ? "translate-y-0 opacity-100" : "-translate-y-3 opacity-0 pointer-events-none"} ${scrolled ? "border-white/10 bg-[var(--midnight-black)]/85 shadow-lg shadow-black/10 backdrop-blur-xl" : "border-transparent bg-transparent"}`}>
      <nav aria-label="Main navigation" className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-14">
        <a href="#home" onClick={() => setOpen(false)} className="flex min-h-11 items-center" aria-label="ONEXA home">
          {/* eslint-disable-next-line @next/next/no-img-element -- small static brand file, no resizing needed */}
          <img src="/onexa-logo.png" alt="" width={992} height={303} className="h-7 w-auto" />
        </a>

        <div className="hidden items-center gap-8 md:flex">
          {links.map(([label, id]) => <a key={id} href={`#${id}`} className="text-xs text-white/60 transition-colors hover:text-[var(--electric-blue)]">{label}</a>)}
          <a href="#contact" className="rounded-full border border-[var(--electric-blue)]/40 bg-[var(--bright-blue)]/10 px-5 py-2.5 text-xs font-medium text-[var(--metallic-silver)] transition hover:border-[var(--electric-blue)] hover:bg-[var(--bright-blue)]/20">Let&apos;s Talk <span aria-hidden="true">↗</span></a>
        </div>

        <button type="button" className="flex h-11 w-11 flex-col items-center justify-center gap-1.5 rounded-full border border-white/15 text-white md:hidden" aria-expanded={open} aria-controls="mobile-navigation" aria-label={open ? "Close navigation menu" : "Open navigation menu"} onClick={() => setOpen(!open)}>
          <span className={`h-px w-4 bg-current transition-transform ${open ? "translate-y-[4px] rotate-45" : ""}`} />
          <span className={`h-px w-4 bg-current transition-transform ${open ? "-translate-y-[4px] -rotate-45" : ""}`} />
        </button>
      </nav>

      {open && <div id="mobile-navigation" className="border-t border-white/10 bg-[var(--midnight-black)]/95 px-5 pb-6 pt-3 backdrop-blur-xl md:hidden">
        {links.map(([label, id]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)} className="block border-b border-white/5 py-4 text-sm text-white/75">{label}</a>)}
        <a href="#contact" onClick={() => setOpen(false)} className="mt-5 inline-flex rounded-full bg-[var(--bright-blue)] px-5 py-3 text-sm font-medium text-white">Let&apos;s Talk <span className="ml-3" aria-hidden="true">↗</span></a>
      </div>}
    </header>
  );
}
