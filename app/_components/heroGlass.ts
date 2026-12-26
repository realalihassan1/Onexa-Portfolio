/** Shared by the filament globe and the glass orb inside it. Lengths are fractions of the globe's radius. */

/** Distance from which the globe is seen. */
export const CAMERA_DISTANCE = 3.4;
/** How large a sphere looks from that distance: slightly more than its real radius. */
const outline = (radius: number) => (CAMERA_DISTANCE * radius) / Math.sqrt(CAMERA_DISTANCE ** 2 - radius ** 2);

/** The orb fills about nine tenths of the globe. */
export const GLASS_RADIUS = 0.93;
export const GLASS_OUTLINE = outline(GLASS_RADIUS);

/** With the glass in place every filament wraps around it, in the thin space between these radii. */
const NEAREST = 0.958;
const FURTHEST = 1.032;
/** Moves a filament from its own distance (about 0.5 to 1.02) into that space, keeping the order of the layers. */
export const wrapRadius = (radius: number) => NEAREST + (FURTHEST - NEAREST) * Math.min(1, Math.max(0, (radius - 0.5) / 0.52));

export type GlassLink = {
  /** True once the glass has been drawn. */
  live: boolean;
  /** Asks the glass for a new frame. */
  invalidate: (() => void) | null;
  /** Asks the globe for a new frame, for when it is not animating. */
  redraw: (() => void) | null;
};
