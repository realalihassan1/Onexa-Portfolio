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

/** Phones held sideways: behind the media, which is always on the left there. */
export const sideways: Placement = { at: [-0.18, 0.2], scale: 0.8 };

export const opening: Pick<Composition, "desktop" | "stacked" | "from" | "to"> = {
  desktop: { at: [0.5, 0.0], scale: 0.86 },
  stacked: { at: [0, 0.3], scale: 0.86 },
  from: [0, 0, 0],
  to: [0, 0, 15],
};

export const compositions: Composition[] = [
  { // Visionary tells its story in three beats, framed in visionary/story.ts. Only its paths in and out are used here.
    desktop: { at: [0, 0], scale: 1 }, stacked: { at: [0, 0.3], scale: 1 },
    from: [0, 0, -13], to: [-9, 1.5, 3],
    text: "", title: "", media: "", mediaFirst: true,
  },
  { // Alaya is told on paper, in alaya/AlayaStory.tsx, and has no object in this space.
    desktop: { at: [0, 0], scale: 1 }, stacked: { at: [0, 0], scale: 1 }, from: [0, 0, 0], to: [0, 0, 0],
    text: "", title: "", media: "", mediaFirst: true,
  },
  { // CUIBEX is a city with a travelling view, framed in cuibex/story.ts.
    desktop: { at: [0, 0], scale: 1 }, stacked: { at: [0, 0], scale: 1 }, from: [0, 0, 0], to: [0, 0, 0],
    text: "", title: "", media: "", mediaFirst: true,
  },
  { // Face Recognition is a sculpted face with a travelling view, framed in face/story.ts.
    desktop: { at: [0, 0], scale: 1 }, stacked: { at: [0, 0], scale: 1 }, from: [0, 0, 0], to: [0, 0, 0],
    text: "", title: "", media: "", mediaFirst: true,
  },
  { // Momentum is told on a long table, in momentum/MomentumStory.tsx. Only the place where its first sheet lies is used here, by the frame that arrives from Face Recognition.
    desktop: { at: [0.52, -0.2], scale: 0.62 }, stacked: { at: [0.2, 0.1], scale: 0.4 }, from: [0, 0, 0], to: [0, 0, 0],
    text: "", title: "", media: "", mediaFirst: true,
  },
  { // Insight is told by eight records, in insight/InsightStory.tsx, and has no object in this space.
    desktop: { at: [0, 0], scale: 1 }, stacked: { at: [0, 0], scale: 1 }, from: [0, 0, 0], to: [0, 0, 0],
    text: "", title: "", media: "", mediaFirst: true,
  },
  { // MediGuide is told by one light, in mediguide/MediguideStory.tsx, and has no object in this space.
    desktop: { at: [0, 0], scale: 1 }, stacked: { at: [0, 0], scale: 1 }, from: [0, 0, 0], to: [0, 0, 0],
    text: "", title: "", media: "", mediaFirst: true,
  },
  { // FinWise is told by a register of number drums, in finwise/FinwiseStory.tsx, and has no object in this space.
    desktop: { at: [0, 0], scale: 1 }, stacked: { at: [0, 0], scale: 1 }, from: [0, 0, 0], to: [0, 0, 0],
    text: "", title: "", media: "", mediaFirst: true,
  },
  { // OPI is told by the lines of its documents, in opi/OpiStory.tsx, and has no object in this space.
    desktop: { at: [0, 0], scale: 1 }, stacked: { at: [0, 0], scale: 1 }, from: [0, 0, 0], to: [0, 0, 0],
    text: "", title: "", media: "", mediaFirst: true,
  },
];
