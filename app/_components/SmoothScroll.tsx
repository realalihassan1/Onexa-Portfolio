"use client";

import { ReactLenis } from "lenis/react";
import { useStillness } from "./useStillness";

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  const reducedMotion = useStillness();
  return <ReactLenis root options={{
    autoRaf: true,
    // The global scroll-padding-top already accounts for the fixed navigation.
    anchors: { offset: 0 },
    smoothWheel: !reducedMotion,
    lerp: reducedMotion ? 1 : 0.085,
  }}>
    {children}
  </ReactLenis>;
}
