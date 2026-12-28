import { floorOf } from "../floor";
import { clamp } from "../maths";
import { LAST } from "./story";

/** A circle: its centre, its radius and how much of it is seen. */
export type Disc = [x: number, y: number, radius: number, shown: number];
export type Rect = [x: number, y: number, width: number, height: number];
export type Layout = {
  /** The four circles at each step, from the outermost inwards. */
  discs: Disc[][];
  sheet: Rect; product: Rect;
  /** The places along the edge of the circle, for the six parts and for the technologies. */
  edge: [number, number][]; rim: [number, number][];
  stations: [number, number][];
};

type Colour = readonly [number, number, number];
/** The sky's top and foot, then the four circles, at each step: a night that turns into morning. */
export const tones: Colour[][] = [
  [[17, 27, 43], [38, 62, 84], [30, 51, 72], [38, 64, 87], [47, 78, 101], [59, 94, 116]],
  [[15, 24, 39], [27, 45, 65], [44, 72, 94], [74, 110, 128], [131, 164, 174], [244, 234, 218]],
  [[17, 28, 45], [34, 57, 78], [28, 48, 68], [33, 56, 77], [38, 63, 85], [43, 71, 93]],
  [[20, 33, 51], [44, 71, 92], [36, 60, 81], [42, 69, 90], [48, 78, 99], [54, 87, 107]],
  [[24, 39, 58], [54, 84, 104], [33, 55, 76], [42, 69, 90], [53, 85, 105], [244, 234, 218]],
  [[222, 232, 234], [246, 238, 226], [206, 223, 226], [217, 230, 231], [228, 236, 235], [238, 241, 237]],
  [[230, 236, 235], [247, 240, 229], [214, 228, 229], [225, 235, 234], [237, 241, 237], [250, 247, 240]],
  [[232, 237, 235], [247, 239, 227], [31, 54, 76], [47, 95, 112], [47, 127, 134], [143, 190, 190]],
  [[226, 234, 234], [246, 238, 226], [209, 224, 226], [215, 228, 229], [221, 232, 232], [228, 236, 235]],
  [[224, 234, 236], [248, 239, 224], [201, 220, 223], [189, 212, 216], [177, 204, 209], [250, 246, 238]],
];

const around = (x: number, y: number, radii: number[], shown = 1): Disc[] => radii.map((radius) => [x, y, radius, shown]);

/** `dot` is the end of the spoken sentence, where the light comes to rest. */
export function arrange(W: number, H: number, dot: [number, number, number]): Layout {
  const wide = W >= 1024, flat = !wide && H < 520 && W > H;
  const margin = wide ? W * 0.05 : W >= 640 ? 32 : 20;
  const top = wide ? 104 : flat ? 86 : 84, foot = H - (wide ? 132 : flat ? 62 : floorOf(H) + 38);
  const short = !wide && !flat && H <= 700;
  /** On a phone the picture has the upper part of the screen and the words the lower one. */
  const half = flat ? foot : top + (foot - top) * (short ? 0.5 : W >= 640 ? 0.64 : 0.54);

  const place = (x: number, y: number, radius: number, from: number, to: number, count: number): [number, number][] =>
    Array.from({ length: count }, (_, i) => { const angle = ((from + ((to - from) * i) / (count - 1)) * Math.PI) / 180; return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]; });

  const sheet: Rect = wide ? [W * 0.45, top, W * 0.5, foot - top] : flat ? [W * 0.5, top, W * 0.5 - margin, foot - top] : [margin, top, W - margin * 2, half - top];
  const productWidth = wide ? Math.min(W * 0.58, (foot - top) * 1.6) : flat ? (foot - top) * 0.8 : Math.min(W - margin * 2, (half + 24 - top) * 0.8);
  const product: Rect = wide ? [margin, top + (foot - top - productWidth / 1.6) / 2, productWidth, productWidth / 1.6] : flat ? [W - margin - productWidth, top, productWidth, foot - top] : [(W - productWidth) / 2, top, productWidth, productWidth * 1.25];

  // The rings of the fourth step, thick enough for words along each of them.
  const ring = wide ? Math.min((foot - top) / 2 + 14, W * 0.25) : flat ? (foot - top) / 2 + 8 : Math.min((half - top) / 2 - 12, W * 0.45);
  const heart: [number, number] = wide ? [W * 0.95 - ring, (top + foot) / 2] : flat ? [W - margin - ring, (top + foot) / 2] : [W / 2, top + ring - 4];

  // The fifth step: six parts along the edge of a large circle that enters from the left.
  const middle = wide || flat ? (top + foot) / 2 : (top + half) / 2;
  const reach = wide ? Math.max((foot - top) * 0.72, W * 0.3) : flat ? (foot - top) * 0.95 : (half - top) * 0.8;
  const centre: [number, number] = wide ? [W * 0.44 - reach, middle] : flat ? [W * 0.6 - reach, middle] : [W * 0.34 - reach, middle];
  const spread = (Math.asin(clamp(((wide || flat ? foot - top : half - top) / 2 - 32) / reach)) * 180) / Math.PI;

  const guide: [number, number] = [W / 2, wide ? (top + foot) / 2 - 6 : flat ? H / 2 : (top + foot) / 2 - 20];
  const guided = wide ? (foot - top) * 0.5 : flat ? H * 0.5 : Math.min(W * 0.62, (foot - top) * 0.52);

  const stations: [number, number][] = wide
    ? [0.14, 0.38, 0.62, 0.86].map((x, i) => [W * x, foot - 152 - (foot - top - 330) * Math.sin((i / 3) * Math.PI * 0.5) * 0.76])
    : flat ? [0.12, 0.37, 0.62, 0.87].map((x, i) => [W * x, top + 54 - i * 9]) : [0, 1, 2, 3].map((i) => [margin + 34 + Math.sin((i / 3) * Math.PI * 0.5) * W * 0.24, top + 34 + ((half - top - 60) * (3 - i)) / 3]);
  const size = wide ? Math.min(H * 0.062, 56) : flat ? 22 : short ? 20 : 26;

  // The last step: the circle stands to the right and carries the technologies on its left edge.
  const sun = wide ? (foot - top) * 0.62 : flat ? (foot - top) * 0.6 : (half - top) * 0.62;
  const rise: [number, number] = wide ? [W * 0.86, (top + foot) / 2] : flat ? [W * 0.95, (top + foot) / 2] : [W * 0.86, (top + half) / 2];
  const lean = (Math.asin(clamp(((wide || flat ? foot - top : half - top) / 2 - 22) / sun)) * 180) / Math.PI;

  const discs: Disc[][] = [
    around(W / 2, H * (wide ? 1.16 : 1.04), [1, 0.78, 0.57, 0.37].map((r) => r * Math.max(W * 0.56, H * 0.78))),
    around(dot[0], dot[1], [3.4, 2.4, 1.6, 1].map((r) => r * dot[2])),
    around(wide || flat ? W * 0.7 : W * 0.5, wide || flat ? H * 0.5 : (top + half) / 2, [1.35, 1.05, 0.76, 0.48].map((r) => r * (wide || flat ? H * 0.52 : W * 0.6))),
    around(sheet[0] + sheet[2] / 2, sheet[1] + sheet[3] / 2, [1.25, 1.02, 0.8, 0.58].map((r) => r * Math.max(sheet[2], sheet[3]) * 0.62)),
    around(heart[0], heart[1], [ring, ring * 0.74, ring * 0.48, ring * 0.2]),
    around(centre[0], centre[1], [reach, reach * 0.8, reach * 0.6, reach * 0.4]),
    around(guide[0], guide[1], [guided * 1.42, guided * 1.26, guided * 1.12, guided]),
    // Each circle now stands for one stage.
    stations.map(([x, y], i) => [x, y, size * (1 + i * 0.09), 1]),
    around(product[0] + product[2] * 0.62, product[1] + product[3] / 2, [1.3, 1.08, 0.86, 0.64].map((r) => r * product[2] * 0.66)),
    around(rise[0], rise[1], [sun * 1.36, sun * 1.17, sun, sun * 0.8]),
  ];
  if (discs.length !== LAST + 1) throw new Error("Every step needs its circles.");
  return { discs, sheet, product, edge: place(centre[0], centre[1], reach, -spread, spread, 6), rim: place(rise[0], rise[1], sun, 180 + lean, 180 - lean, 5), stations };
}
