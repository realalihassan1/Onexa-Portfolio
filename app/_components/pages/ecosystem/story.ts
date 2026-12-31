/** How the ecosystem stands while one chapter is read. Between two chapters every value moves from one to the other. */
export type View = {
  /** The turntable, in radians, and how far the camera looks down. */
  turn: number;
  tilt: number;
  distance: number;
  /** Middle of the picture, from -1 (left) to 1 (right). */
  side: number;
  /** How far the four machines stand from the core: 0 is docked. */
  spread: number;
  /** How far the core's layers are drawn apart. */
  open: number;
};

export const views: View[] = [
  // Who ONEXA is: one core, four machines, everything connected.
  { turn: 0.5, tilt: 0.42, distance: 14.6, side: 0.49, spread: 0.92, open: 0 },
  // "We start inside your process": down to its level and close, with the core opened.
  { turn: 1.32, tilt: 0.17, distance: 12.6, side: -0.48, spread: 1.1, open: 1 },
  // "AI reads. Code checks. People decide.": from above, where the separate parts are easiest to tell apart.
  { turn: 2.36, tilt: 0.9, distance: 15.2, side: 0.52, spread: 1.05, open: 0 },
  // "How a project runs": closer together, one machine working after another.
  { turn: 3.5, tilt: 0.34, distance: 12, side: -0.5, spread: 0.62, open: 0 },
  // "One Vision": five parts, one block.
  { turn: 5.35, tilt: 0.4, distance: 10.6, side: 0.5, spread: 0, open: 0 },
];

/** Phones show it over the words and nearly square: seen from higher up, with the parts closer together. */
export const phoneViews: View[] = views.map((view, i) => ({
  ...view, side: 0, tilt: [0.62, 0.34, 1.08, 0.56, 0.5][i], distance: [15.4, 12.8, 17.4, 13.8, 11][i], spread: view.spread * 0.82,
}));

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function viewAt(list: View[], position: number): View {
  const from = list[Math.min(Math.floor(position), list.length - 1)], to = list[Math.min(Math.floor(position) + 1, list.length - 1)];
  const t = position % 1;
  return Object.fromEntries((Object.keys(from) as (keyof View)[]).map((key) => [key, mix(from[key], to[key], t)])) as View;
}

const ease = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * x * (x * (x * 6 - 15) + 10); };
/** 0 before `from`, 1 once `length` seconds have passed, and smooth in between. */
export const during = (time: number, from: number, length: number) => ease((time - from) / length);

/** When it begins and how long it takes, in seconds. */
type Span = [number, number];

/** Seconds from the first frame. Each part waits until the one before it has nearly arrived. */
export const assembly = {
  light: [0, 2.2], core: [0.2, 2.2], machine: (i: number): Span => [1.7 + i * 0.5, 1.7], tracks: (i: number): Span => [3.5 + i * 0.22, 1.1], links: (i: number): Span => [4.1 + i * 0.22, 0.9], seam: [5.2, 1.2], done: 6.6,
} as const;

/** Afterwards the parts work one at a time, with rests between them. Every second round takes each back to where it was. */
const ROUND = 23;
export function work(time: number) {
  const since = Math.max(0, time - assembly.done), round = Math.floor(since / ROUND), t = since % ROUND;
  /** From 0 to 1 in one round and back to 0 in the next. */
  const swing = (from: number, length: number) => { const x = during(t, from, length); return round % 2 ? 1 - x : x; };
  return {
    /** Quarter turns of two layers. A cross looks the same after each. */
    layers: [round + during(t, 0.4, 2), -(round + during(t, 0.9, 2))],
    carriage: swing(4.4, 3.2),
    selector: (i: number) => swing(9 + i * 0.32, 1.5),
    louvre: (i: number) => swing(13.4 + i * 0.09, 1.6),
    /** Out and back within the same round. */
    cell: (i: number) => during(t, 17.4 + i * 0.35, 1) - during(t, 19.6 + i * 0.35, 1),
  };
}
