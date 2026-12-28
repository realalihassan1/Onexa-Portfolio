"use client";

import { useEffect, useRef, type RefObject } from "react";

type Element = RefObject<HTMLElement | null>;
/** Scroll distance over which the stage stays in place. */
const travel = (track: HTMLElement, stage: HTMLElement) => Math.max(1, track.offsetHeight - stage.offsetHeight);

/** Follows how far a sticky stage has travelled along its track, from 0 to 1. The heights are plain CSS, so nothing has to be measured first. */
export function useStageProgress(track: Element, stage: Element, onProgress: (progress: number) => void) {
  const latest = useRef(onProgress);
  useEffect(() => {
    latest.current = onProgress;
  });
  useEffect(() => {
    const update = () => {
      if (!track.current || !stage.current) return;
      const progress = -track.current.getBoundingClientRect().top / travel(track.current, stage.current);
      latest.current(Math.min(1, Math.max(0, progress)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [track, stage]);
}

/** The page position at which the stage has made this much progress. */
export const positionOf = (track: HTMLElement, stage: HTMLElement, progress: number) =>
  window.scrollY + track.getBoundingClientRect().top + progress * travel(track, stage);
