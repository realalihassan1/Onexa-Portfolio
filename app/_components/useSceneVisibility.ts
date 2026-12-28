"use client";

import { useEffect, useRef, useState } from "react";
import { markSeen, reportScene, usePreparationTurn, whenQuiet, type SceneId } from "./scenePreparation";

/**
 * Keeps a scene ready while it is near the view, and stops its render loop offscreen.
 * Scenes start one at a time: the next one down the page waits for a quiet moment, and for any other being
 * prepared. One further up starts only when it is seen, since few visitors go back.
 */
export function useSceneVisibility<T extends HTMLElement>(id: SceneId) {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  const ahead = useRef(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const preloadObserver = new IntersectionObserver(([entry]) => {
      ahead.current = entry.boundingClientRect.top > 0;
      setNear(entry.isIntersecting);
    }, { rootMargin: "700px 0px" });

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      markSeen(id, entry.isIntersecting);
      setVisible(entry.isIntersecting);
    });

    preloadObserver.observe(element);
    visibilityObserver.observe(element);
    return () => {
      preloadObserver.disconnect();
      visibilityObserver.disconnect();
      markSeen(id, false);
    };
  }, [id]);

  const { chosen, waiting } = usePreparationTurn(id);
  useEffect(() => {
    if (visible || chosen) setShouldRender(true);
    else if (!near) {
      setShouldRender(false);
      reportScene(id, null);
    } else if (!shouldRender && ahead.current && !waiting) return whenQuiet(id, () => setShouldRender(true));
  }, [id, near, visible, chosen, waiting, shouldRender]);

  return { ref, shouldRender, visible };
}

/** Caps canvas resolution on constrained devices while retaining sharper desktop rendering. */
export function getAdaptiveDpr(): [number, number] {
  if (typeof navigator === "undefined") return [1, 1.35];

  const device = navigator as Navigator & { deviceMemory?: number };
  const lowPower = navigator.hardwareConcurrency <= 4 || (device.deviceMemory !== undefined && device.deviceMemory <= 4);
  return lowPower ? [0.8, 1.05] : [1, 1.35];
}
