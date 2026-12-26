/** Shared by the hero's glow and the glass orb inside it. Lengths are fractions of the glow's radius. */

/** Distance from which the orb is seen. */
export const CAMERA_DISTANCE = 3.4;
/** How large a sphere looks from that distance: slightly more than its real radius. */
const outline = (radius: number) => (CAMERA_DISTANCE * radius) / Math.sqrt(CAMERA_DISTANCE ** 2 - radius ** 2);

/** The size of the orb. */
export const GLASS_RADIUS = 0.93;
export const GLASS_OUTLINE = outline(GLASS_RADIUS);

export type GlassLink = {
  /** True once the glass has been drawn. */
  live: boolean;
  /** Asks the glass for a new frame. */
  invalidate: (() => void) | null;
  /** Asks the glow for a new frame, for when it is not animating. */
  redraw: (() => void) | null;
};
