/** Shared by the filament globe and the glass core inside it. Lengths are fractions of the globe's radius. */

/** Distance of the viewer, used by both layers so they agree on perspective. */
export const CAMERA_DISTANCE = 3.4;
/** Clear of the innermost filaments, which start at about half the globe's radius. */
export const GLASS_RADIUS = 0.47;
/** How large the glass looks from the viewer's distance. */
export const GLASS_OUTLINE = (CAMERA_DISTANCE * GLASS_RADIUS) / Math.sqrt(CAMERA_DISTANCE ** 2 - GLASS_RADIUS ** 2);
/** Half the side of the square the glass is drawn in; just wider than the glass itself. */
export const VIEW_HALF = 0.54;
/** Side of the picture holding the filaments that pass behind the glass, in pixels. */
export const BEHIND_SIZE = 512;

export type GlassLink = {
  /** Filaments behind the glass, drawn by the globe and refracted by the glass. */
  behind: HTMLCanvasElement;
  /** True once the glass has been drawn. */
  live: boolean;
  /** Asks the glass for a new frame. */
  invalidate: (() => void) | null;
  /** Asks the globe for a new frame, for when it is not animating. */
  redraw: (() => void) | null;
};
