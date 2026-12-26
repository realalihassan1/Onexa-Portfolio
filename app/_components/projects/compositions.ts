/** Where each project's words, media and 3D object sit. One entry per project, in order. */

export type Placement = {
  /** Centre on the screen: -1 to 1 from left to right and bottom to top. */
  at: [number, number];
  scale: number;
};

export type Composition = {
  desktop: Placement;
  /** Stacked layouts, below 1024px. */
  stacked: Placement;
  /** Where the object comes from and leaves to, in scene units. */
  from: [number, number, number];
  to: [number, number, number];
  text: string;
  title: string;
  media: string;
  /** Media above the words on stacked layouts. */
  mediaFirst: boolean;
};

const MEDIA = "lg:absolute lg:w-[min(var(--media),calc((100svh-210px)*1.42))]";
const large = "lg:text-[clamp(2.6rem,4.6vw,5.4rem)]";

/** Phones held sideways: behind the media, which is always on the left there. */
export const sideways: Placement = { at: [-0.18, 0.2], scale: 0.8 };

export const opening: Pick<Composition, "desktop" | "stacked" | "from" | "to"> = {
  desktop: { at: [0.5, 0.0], scale: 0.86 },
  stacked: { at: [0, 0.3], scale: 0.86 },
  from: [0, 0, 0],
  to: [0, 0, 15],
};

export const compositions: Composition[] = [
  { // Visionary: the sound ring rises behind the media.
    desktop: { at: [0.5, 0.2], scale: 1.12 }, stacked: { at: [0.1, 0.5], scale: 0.62 },
    from: [3, -1, -20], to: [-11, 3, 2],
    text: "lg:left-0 lg:top-1/2 lg:w-[38%] lg:-translate-y-1/2", title: large,
    media: `${MEDIA} lg:[--media:40vw] lg:right-0 lg:bottom-0`, mediaFirst: true,
  },
  { // Alaya: sheets on the right, above the words.
    desktop: { at: [0.44, 0.4], scale: 0.74 }, stacked: { at: [0, 0.54], scale: 0.5 },
    from: [12, 2, -4], to: [4, -10, 0],
    text: "lg:bottom-0 lg:right-0 lg:w-[36%]", title: large,
    media: `${MEDIA} lg:[--media:46vw] lg:left-0 lg:top-1/2 lg:-translate-y-1/2`, mediaFirst: true,
  },
  { // CUIBEX: the network fills the middle; words and media sit low on either side.
    desktop: { at: [-0.08, 0.2], scale: 1.04 }, stacked: { at: [0.1, -0.44], scale: 0.48 },
    from: [-3, 11, -8], to: [11, 1, 3],
    text: "lg:bottom-0 lg:left-0 lg:w-[34%]", title: "lg:text-[clamp(3rem,5.4vw,6.4rem)]",
    media: `${MEDIA} lg:[--media:36vw] lg:bottom-0 lg:right-0`, mediaFirst: false,
  },
  { // Face Recognition: a tall portrait on the right.
    desktop: { at: [0.6, -0.03], scale: 1.1 }, stacked: { at: [0.42, -0.42], scale: 0.54 },
    from: [6, 0, -20], to: [-2, 12, 0],
    text: "lg:left-0 lg:top-0 lg:w-[44%]", title: "lg:text-[clamp(2.4rem,4.2vw,5rem)]",
    media: `${MEDIA} lg:[--media:min(34vw,44svh)] lg:bottom-0 lg:left-[20%]`, mediaFirst: false,
  },
  { // Momentum: one wide band from paper to table, with everything else below it.
    desktop: { at: [-0.36, 0.4], scale: 0.76 }, stacked: { at: [0, 0.56], scale: 0.42 },
    from: [-14, 0, -2], to: [13, 0, -2],
    text: "lg:bottom-0 lg:left-0 lg:w-[46%]", title: large,
    media: `${MEDIA} lg:[--media:40vw] lg:right-0 lg:top-1/2 lg:-translate-y-1/2`, mediaFirst: true,
  },
  { // Insight: terrain along the bottom, words above it.
    desktop: { at: [-0.36, -0.56], scale: 0.92 }, stacked: { at: [0, -0.4], scale: 0.46 },
    from: [0, -9, -10], to: [-6, -9, 2],
    text: "lg:left-0 lg:top-0 lg:w-[42%]", title: "lg:text-[clamp(2.4rem,4vw,4.8rem)]",
    media: `${MEDIA} lg:[--media:44vw] lg:bottom-0 lg:right-0`, mediaFirst: false,
  },
  { // MediGuide: calm and symmetrical, with the object between words and media.
    desktop: { at: [0.0, 0.05], scale: 0.86 }, stacked: { at: [0, 0.52], scale: 0.5 },
    from: [0, 0, -24], to: [0, 9, -6],
    text: "lg:right-0 lg:top-1/2 lg:w-[31%] lg:-translate-y-1/2", title: "lg:text-[clamp(2.4rem,4vw,4.8rem)]",
    media: `${MEDIA} lg:[--media:36vw] lg:left-0 lg:top-1/2 lg:-translate-y-1/2`, mediaFirst: true,
  },
  { // FinWise: ridges run low across the right, under the words.
    desktop: { at: [0.48, -0.26], scale: 0.98 }, stacked: { at: [0, -0.4], scale: 0.48 },
    from: [9, -5, -8], to: [-12, -2, 0],
    text: "lg:right-0 lg:top-0 lg:w-[40%]", title: large,
    media: `${MEDIA} lg:[--media:46vw] lg:bottom-0 lg:left-0`, mediaFirst: false,
  },
  { // OneGPT: language wraps around a centred screen.
    desktop: { at: [0, 0.3], scale: 1.12 }, stacked: { at: [0, 0.46], scale: 0.66 },
    from: [0, 0, -24], to: [0, 10, -4],
    text: "lg:bottom-0 lg:left-[9%] lg:right-[9%] lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-x-14", title: "lg:text-[clamp(3rem,5.6vw,6.6rem)]",
    media: `${MEDIA} lg:[--media:min(38vw,64svh)] lg:left-1/2 lg:top-0 lg:-translate-x-1/2`, mediaFirst: true,
  },
];
