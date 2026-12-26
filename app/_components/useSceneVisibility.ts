"use client";

import { useEffect, useRef, useState } from "react";

/** Keeps a scene ready while it is near the view, and stops its render loop offscreen. */
export function useSceneVisibility<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [shouldRender, setShouldRender] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const preloadObserver = new IntersectionObserver(([entry]) => {
      setShouldRender(entry.isIntersecting);
    }, { rootMargin: "700px 0px" });

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setShouldRender(true);
    });

    preloadObserver.observe(element);
    visibilityObserver.observe(element);
    return () => {
      preloadObserver.disconnect();
      visibilityObserver.disconnect();
    };
  }, []);

  return { ref, shouldRender, visible };
}

/** Caps canvas resolution on constrained devices while retaining sharper desktop rendering. */
export function getAdaptiveDpr(): [number, number] {
  if (typeof navigator === "undefined") return [1, 1.35];

  const device = navigator as Navigator & { deviceMemory?: number };
  const lowPower = navigator.hardwareConcurrency <= 4 || (device.deviceMemory !== undefined && device.deviceMemory <= 4);
  return lowPower ? [0.8, 1.05] : [1, 1.35];
}
