"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Keeps the 3D scenes from holding up the page. Nearly all of a scene's start-up time is the
 * browser compiling its shaders, which blocks everything if the scene is simply drawn. Here the
 * shaders are compiled in the background first, for one scene at a time, and drawing starts after.
 */
export type SceneId = "page" | "home" | "begin" | "services" | "process" | "about" | "work" | "contact";

/** The scene a visitor has chosen and is travelling to. The others wait for it. */
let wanted: SceneId | null = null;
/** How far each mounted scene has got: 1 is ready to draw. */
const progress = new Map<SceneId, number>();
/** Milliseconds without scrolling, pointing or typing that count as a quiet moment. */
const QUIET = 500;
/** Scenes on screen now. */
const seen = new Set<SceneId>();
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

export function subscribePreparation(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function wantScene(id: SceneId | null) {
  if (wanted === id) return;
  wanted = id;
  changed();
}
export const getSceneProgress = (id: SceneId) => progress.get(id) ?? 0;

export function reportScene(id: SceneId, amount: number | null) {
  if (amount === null ? !progress.has(id) : progress.get(id) === amount) return;
  if (amount === null) progress.delete(id);
  else progress.set(id, amount);
  changed();
}

export function markSeen(id: SceneId, visible: boolean) {
  if (visible) seen.add(id);
  else seen.delete(id);
}
/** Someone is waiting for this scene. Any other is prepared gently, so that it never slows what is on screen. */
export const isUrgent = (id: SceneId) => wanted === id || seen.has(id);

/** Another scene is chosen, or still being prepared. */
function isHeld(id: SceneId) {
  if (wanted && wanted !== id) return true;
  for (const [other, amount] of progress) if (other !== id && amount < 1) return true;
  return false;
}

/** Calls `start` in the visitor's next quiet moment, if no other scene is being prepared by then. Returns a cancel function. */
export function whenQuiet(id: SceneId, start: () => void) {
  let timer = 0;
  const begin = () => {
    if (isHeld(id)) return;
    // Claimed at once, so that two neighbours never start together.
    if (!progress.has(id)) reportScene(id, 0);
    start();
  };
  const settle = () => { window.clearTimeout(timer); timer = window.setTimeout(begin, QUIET); };
  const signs = ["scroll", "pointermove", "pointerdown", "keydown"] as const;
  signs.forEach((sign) => window.addEventListener(sign, settle, { passive: true }));
  settle();
  return () => {
    window.clearTimeout(timer);
    signs.forEach((sign) => window.removeEventListener(sign, settle));
  };
}

/** Whether a scene is the chosen one, and whether it should wait because another is being prepared. */
export function usePreparationTurn(id: SceneId) {
  const chosen = useSyncExternalStore(subscribePreparation, () => wanted === id, () => false);
  const waiting = useSyncExternalStore(subscribePreparation, () => isHeld(id), () => false);
  return { chosen, waiting };
}

/** Follows one scene's progress, for the arrival screen. */
export function useSceneProgress(id: SceneId | null) {
  return useSyncExternalStore(subscribePreparation, useCallback(() => (id ? getSceneProgress(id) : 0), [id]), () => 0);
}
