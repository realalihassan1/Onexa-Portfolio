"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const subscribe = (changed: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/** Whether the visitor asked for less motion. Unlike framer-motion's own hook, the first render matches the server's HTML. */
export const useStillness = () => useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
