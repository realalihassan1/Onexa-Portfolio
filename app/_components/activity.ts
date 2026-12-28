/** When the visitor last did anything. Scenes draw fully while the page is in use, and calm down when it is not. */
let last = 0;
let listening = false;
const wakers = new Set<() => void>();
const SIGNS = ["scroll", "wheel", "pointermove", "pointerdown", "touchmove", "keydown", "resize", "focus"] as const;

function note() {
  last = performance.now();
  wakers.forEach((wake) => wake());
}

function listen() {
  if (listening) return;
  listening = true;
  last = performance.now();
  SIGNS.forEach((sign) => window.addEventListener(sign, note, { passive: true, capture: true }));
  document.addEventListener("visibilitychange", note);
}

/** Calls `wake` on every sign of activity. Returns a function that stops it. */
export function onActivity(wake: () => void) {
  listen();
  wakers.add(wake);
  return () => { wakers.delete(wake); };
}

/** Milliseconds since the visitor last did anything. */
export function quietFor(now: number) {
  listen();
  return now - last;
}

/** After this long without any activity, moving scenes come gently to rest and stop drawing. */
export const REST = 30000;
