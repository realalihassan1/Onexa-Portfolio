"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLenis } from "lenis/react";

const links = [
  ["Home", "home"],
  ["About", "about"],
  ["Capabilities", "services"],
  ["Projects", "work"],
  ["Contact", "contact"],
] as const;

type Place = (typeof links)[number][1];

/** Parts of the page, by element id, and the link each belongs to. */
const places: Record<string, Place> = { home: "home", begin: "home", services: "services", process: "services", "about-technology": "about", work: "work", contact: "contact" };

/** Where the links lead from every other page. Each of those pages ends with its own contact section. */
const pages: Record<Place, string> = { home: "/", about: "/about", services: "/services", work: "/projects", contact: "#contact" };

/** Scrolling faster than this, in pixels per millisecond, counts as travelling between scenes. */
const TRAVEL = 2.5;

export default function Navigation() {
  const lenis = useLenis();
  const path = usePathname();
  const onHome = path === "/";
  const [introPassed, setIntroPassed] = useState(false);
  const [open, setOpen] = useState(false);
  const [chosen, setActive] = useState<Place>("home");
  const active = onHome ? chosen : path === "/founders" ? "about" : (Object.keys(pages) as Place[]).find((place) => place !== "home" && path.startsWith(pages[place]));
  const shown = introPassed || !onHome;
  const bar = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  /** Where the page is, and where a chosen link is taking it. */
  const here = useRef<Place>("home");
  const goal = useRef<Place | null>(null);

  useEffect(() => {
    let last = window.scrollY, time = performance.now(), timer = 0;
    const update = () => {
      const y = window.scrollY, now = performance.now();
      setIntroPassed(y >= window.innerHeight * 0.58);
      if (Math.abs(y - last) / Math.max(now - time, 8) > TRAVEL) {
        bar.current?.setAttribute("data-quiet", "");
        window.clearTimeout(timer);
        timer = window.setTimeout(() => bar.current?.removeAttribute("data-quiet"), 260);
      }
      last = y;
      time = now;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.clearTimeout(timer);
    };
  }, []);

  // The active place is whichever part of the page crosses the middle of the screen.
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) here.current = places[entry.target.id];
      if (goal.current === here.current) goal.current = null;
      setActive(goal.current ?? here.current);
    }, { rootMargin: "-50% 0px -49.9% 0px" });
    for (const id of Object.keys(places)) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    // A visitor who takes over the scrolling is no longer on the way to the chosen link.
    const release = () => {
      if (!goal.current) return;
      goal.current = null;
      setActive(here.current);
    };
    const inputs = ["wheel", "touchmove", "keydown"] as const;
    inputs.forEach((name) => window.addEventListener(name, release, { passive: true }));
    return () => {
      observer.disconnect();
      inputs.forEach((name) => window.removeEventListener(name, release));
    };
  }, []);

  // The page underneath stays still and out of reach while the menu covers it.
  useEffect(() => {
    if (!open) return;
    const behind = [...(bar.current?.parentElement?.children ?? [])].filter((element): element is HTMLElement => element instanceof HTMLElement && element !== bar.current && element.id !== "site-menu" && !element.inert);
    const wide = window.matchMedia("(min-width: 64rem)");
    const close = () => setOpen(false);
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
      toggle.current?.focus();
    };
    lenis?.stop();
    behind.forEach((element) => { element.inert = true; });
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", close);
    return () => {
      lenis?.start();
      behind.forEach((element) => { element.inert = false; });
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", close);
    };
  }, [open, lenis]);

  // A scroll still under way must not carry on into the next page.
  useEffect(() => {
    if (onHome) return;
    lenis?.stop();
    lenis?.start();
  }, [path, onHome, lenis]);

  /** The indicator goes straight to the chosen place instead of flickering past everything between. */
  const choose = (place: Place) => {
    if (!onHome) {
      if (open) lenis?.start();
      setOpen(false);
      return;
    }
    goal.current = place === here.current ? null : place;
    setActive(place);
    // Scrolling must be running again before Lenis handles this same click.
    if (open) lenis?.start();
    setOpen(false);
  };

  // The home page always loads afresh, as its scenes expect.
  const inner = (id: Place) => !onHome && id !== "home" && id !== "contact";
  const to = (id: Place) => ({ href: onHome ? `#${id}` : pages[id], onClick: () => choose(id) });
  const current = active && (onHome ? "location" : "page");

  return (
    <>
      <header ref={bar} inert={!shown} aria-hidden={!shown} data-open={open || undefined}
        className={`site-nav fixed inset-x-3 top-[max(.75rem,env(safe-area-inset-top))] mx-auto max-w-[1440px] rounded-[3px] border sm:inset-x-5 lg:inset-x-8 ${shown ? "" : "pointer-events-none -translate-y-3 opacity-0"}`}>
        <nav aria-label="Main navigation" className="flex h-[52px] items-stretch justify-between lg:grid lg:h-[54px] lg:grid-cols-[1fr_auto_1fr]">
          <a {...to("home")} className="flex items-center justify-self-start px-4 lg:px-6" aria-label="ONEXA home">
            {/* eslint-disable-next-line @next/next/no-img-element -- small static brand file, no resizing needed */}
            <img src="/onexa-logo.webp" alt="" width={992} height={303} className="h-6 w-auto" />
          </a>

          {/* Equal columns, so the indicator can travel by whole steps without measuring anything. */}
          <div className="relative hidden grid-cols-5 lg:grid">
            {links.map(([label, id]) => {
              const Item = inner(id) ? Link : "a";
              return <Item key={id} {...to(id)} aria-current={active === id ? current : undefined} className="site-nav-link relative flex w-[108px] items-center justify-center text-[13px] xl:w-[120px]">
                <span className="transition-transform duration-300">{label}</span>
              </Item>;
            })}
            {active && <span aria-hidden="true" className="site-nav-mark pointer-events-none absolute -bottom-px left-0 flex w-1/5 justify-center" style={{ transform: `translateX(${links.findIndex(([, id]) => id === active) * 100}%)` }}><span className="h-[2px] w-11" /></span>}
          </div>

          <a {...to("contact")} className="site-nav-cta group hidden items-center gap-3 justify-self-end border-l px-6 text-[13px] font-medium lg:flex">
            Get in Touch<span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span>
          </a>

          <button ref={toggle} type="button" className="site-nav-cta flex items-center gap-3 border-l px-5 text-[13px] font-medium lg:hidden" aria-expanded={open} aria-controls="site-menu" aria-label={open ? "Close navigation menu" : "Open navigation menu"} onClick={() => setOpen(!open)}>
            <span aria-hidden="true" className="w-[5ch] text-left">{open ? "Close" : "Menu"}</span>
            <span aria-hidden="true" className="flex w-5 flex-col gap-[6px]">
              <span className={`h-px w-full bg-current transition-transform duration-500 ${open ? "translate-y-[3.5px] rotate-45" : ""}`} />
              <span className={`h-px w-full bg-current transition-transform duration-500 ${open ? "-translate-y-[3.5px] -rotate-45" : ""}`} />
            </span>
          </button>
        </nav>
      </header>

      <div id="site-menu" inert={!open} data-open={open || undefined} className="site-menu fixed inset-0 overflow-y-auto overscroll-contain lg:hidden">
        <nav aria-label="Menu" className="flex min-h-full flex-col justify-between gap-6 px-7 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-[92px] sm:px-10 sm:pb-10 [@media(max-height:519px)]:flex-row [@media(max-height:519px)]:items-end [@media(max-height:519px)]:pb-5 [@media(max-height:519px)]:pt-[76px]">
          <ul className="my-auto [@media(max-height:519px)]:my-0">
            {links.map(([label, id], i) => {
              const Item = inner(id) ? Link : "a";
              return <li key={id} className="overflow-hidden">
                <Item {...to(id)} aria-current={active === id ? current : undefined} style={{ "--order": i } as React.CSSProperties}
                  className="site-menu-line flex min-h-11 items-center gap-5 py-[.12em] text-[min(13vw,8.6svh,5.5rem)] font-medium leading-[1.12] tracking-[-.045em]">
                  {label}{active === id && <span aria-hidden="true" className="h-[2px] w-[.9em] bg-[var(--nav-mark)]" />}
                </Item>
              </li>;
            })}
          </ul>
          <div className="shrink-0 overflow-hidden">
            <a {...to("contact")} style={{ "--order": links.length } as React.CSSProperties} className="site-menu-line site-menu-cta flex min-h-16 items-center justify-between gap-10 border-t text-lg font-medium [@media(max-height:519px)]:min-h-12 [@media(max-height:519px)]:text-base">
              Get in Touch<span aria-hidden="true">↗</span>
            </a>
          </div>
        </nav>
      </div>
    </>
  );
}
