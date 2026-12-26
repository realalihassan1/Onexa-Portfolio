"use client";

import { useEffect } from "react";
import { ReactLenis, useLenis } from "lenis/react";
import { useReducedMotion } from "framer-motion";
import { ScrollTrigger } from "gsap/ScrollTrigger";

function ScrollTriggerSync() {
  useLenis(() => ScrollTrigger.update());
  return null;
}

const POSITION_KEY = "onexa-scroll";

/**
 * The pinned sections make the page longer just after it loads, so the browser's own landing is off, both for
 * links such as /#contact and when reloading. Land again each time the page has been measured.
 */
function Landing() {
  const lenis = useLenis();

  useEffect(() => {
    const save = () => { try { sessionStorage.setItem(POSITION_KEY, String(window.scrollY)); } catch { /* Storage can be blocked. */ } };
    window.addEventListener("pagehide", save);
    return () => window.removeEventListener("pagehide", save);
  }, []);

  useEffect(() => {
    if (!lenis) return;
    const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    let target: HTMLElement | number | null = null;
    if (entry?.type === "navigate") target = document.getElementById(window.location.hash.slice(1));
    else try { target = Number(sessionStorage.getItem(POSITION_KEY)); } catch { /* Leave it to the browser. */ }
    if (!target) return;

    const destination = target;
    const land = () => { lenis.resize(); lenis.scrollTo(destination, { immediate: true, force: true }); };
    // Never move a visitor who has started using the page.
    const inputs = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    const stop = () => {
      window.clearTimeout(timer);
      ScrollTrigger.removeEventListener("refresh", land);
      inputs.forEach((name) => window.removeEventListener(name, stop));
    };
    const timer = window.setTimeout(stop, 4000);
    ScrollTrigger.addEventListener("refresh", land);
    inputs.forEach((name) => window.addEventListener(name, stop, { passive: true }));
    return stop;
  }, [lenis]);
  return null;
}

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  const reducedMotion = useReducedMotion();
  return <ReactLenis root options={{
    autoRaf: true,
    // The global scroll-padding-top already accounts for the fixed navigation.
    anchors: { offset: 0 },
    smoothWheel: !reducedMotion,
    lerp: reducedMotion ? 1 : 0.085,
  }}>
    <ScrollTriggerSync />
    <Landing />
    {children}
  </ReactLenis>;
}
