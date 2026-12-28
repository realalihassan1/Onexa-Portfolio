"use client";

import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";

let supported: boolean | undefined;

/** Whether 3D scenes can be shown. Asked once: every test costs a graphics context, and browsers allow few of them. */
export function hasWebGL() {
  if (supported === undefined) {
    try {
      const context = document.createElement("canvas").getContext("webgl2");
      context?.getExtension("WEBGL_lose_context")?.loseContext();
      supported = Boolean(context);
    } catch {
      supported = false;
    }
  }
  return supported;
}

class Boundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Waits before each new attempt, in milliseconds. After the last one the still picture stays. */
const RETRIES = [250, 1500, 5000];
/** A scene that has run this long is healthy again, so a later failure starts from the first wait. */
const HEALTHY = 60000;

/**
 * Keeps the page usable when a 3D scene fails. The browser can take a scene's graphics context away at any
 * time (a driver reset, a sleeping laptop, too many tabs), and its canvas then paints solid white over the
 * page. The dead canvas is removed at once and the scene is built again; if that keeps failing, `fallback` stays.
 */
export function SceneGuard({ fallback, onFail, children }: { fallback: ReactNode; onFail?: () => void; children: ReactNode }) {
  const holder = useRef<HTMLDivElement>(null);
  const attempts = useRef(0);
  const startedAt = useRef(0);
  const timer = useRef(0);
  const [attempt, setAttempt] = useState(0);
  const [down, setDown] = useState(false);

  const fail = useCallback(() => {
    setDown(true);
    window.clearTimeout(timer.current);
    if (performance.now() - startedAt.current > HEALTHY) attempts.current = 0;
    if (attempts.current >= RETRIES.length) { onFail?.(); return; }
    timer.current = window.setTimeout(() => {
      startedAt.current = performance.now();
      setAttempt((count) => count + 1);
      setDown(false);
    }, RETRIES[attempts.current++]);
  }, [onFail]);

  useEffect(() => {
    const element = holder.current;
    if (!element) return;
    startedAt.current = performance.now();
    // This event does not bubble, but it can be caught on its way down. A canvas that is already removed never reaches here.
    element.addEventListener("webglcontextlost", fail, true);
    return () => { element.removeEventListener("webglcontextlost", fail, true); window.clearTimeout(timer.current); };
  }, [fail]);

  return <div ref={holder} className="contents">
    {down ? fallback : <Boundary key={attempt} onError={fail}>{children}</Boundary>}
  </div>;
}
