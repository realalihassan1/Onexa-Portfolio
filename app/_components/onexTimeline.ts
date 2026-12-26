/** Shared by the 3D stage and the text, so both read the same scroll position. Units are screen heights scrolled. */

export type Beat = "opening" | "think" | "build" | "move" | "opi" | "dissolve" | "network" | "structure" | "technology";

/** Scroll position at which each beat rests. */
export const beats: { id: Beat; at: number }[] = [
  { id: "opening", at: 0 }, { id: "think", at: 1.1 }, { id: "build", at: 2.1 }, { id: "move", at: 3.1 }, { id: "opi", at: 4.1 },
  { id: "dissolve", at: 5.2 }, { id: "network", at: 6.2 }, { id: "structure", at: 7.2 }, { id: "technology", at: 8.4 },
];
export const TECHNOLOGY_AT = 8.4;
/** Total scroll distance; the last part holds on the finished architecture. */
export const LENGTH = 9.3;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };

/** 0 orb, 1 dispersed, 2 network, 3 architecture. Follows the scroll directly, with no resting points. */
export function morphAt(scroll: number) {
  return clamp((scroll - 4.55) / 0.95) + clamp((scroll - 5.5) / 1) + clamp((scroll - 6.5) / 1.25);
}

/** The nearest resting position, used when motion is reduced. */
export function restAt(scroll: number) {
  return beats.reduce((best, beat) => (Math.abs(beat.at - scroll) < Math.abs(best - scroll) ? beat.at : best), 0);
}

/** 1 while a beat is being read, falling to 0 as it is left. */
export function presenceAt(index: number, scroll: number) {
  const offset = scroll - beats[index].at;
  if (index === beats.length - 1 && offset > 0) return 1;
  return 1 - smooth((Math.abs(offset) - 0.24) / 0.24);
}
