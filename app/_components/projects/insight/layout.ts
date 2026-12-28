import { floorOf } from "../floor";
import { businesses, CHOSEN, FINDINGS, LAST, NARROW, WIDE, type Box } from "./story";

/** Works out where the eight records lie at each step, in pixels, and the areas around them. */
export type Plate = {
  x: number; y: number; w: number; h: number;
  /** How visible the plate is, how far it has turned to the accent colour, and its name and second line. */
  shown: number; lit: number; name: number; sub: number;
};
type Areas = {
  word: Box; field: Box; page: Box; ticks: Box; shot: Box; split: Box; letter: Box; grid: Box; beam: Box; track: Box; lines: Box; product: Box; tech: Box;
};
export type Layout = { wide: boolean; low: boolean; m: number; top: number; bottom: number; plates: Plate[][]; tilt: [number, number][]; cells: [Box[], Box[]]; areas: Areas; row: number };

const ORDER = businesses.map((_, i) => i);

export function arrange(W: number, H: number): Layout {
  const wide = W >= 1024, low = !wide && H < 520 && W > H, small = !wide && !low;
  const m = wide ? W * 0.05 : W >= 640 ? 32 : 20, full = W - 2 * m;
  const top = wide ? 104 : low ? 76 : 86, foot = floorOf(H) + 38, bottom = H - (wide ? 132 : low ? 62 : foot);
  const tall = bottom - top;
  // The part of a small screen kept for pictures: above the words, or to their right on a phone held sideways.
  const art: Box = low ? [W * 0.5, top, W * 0.5 - m, tall] : [m, top, full, H * (H < 700 ? 0.37 : 0.43)];
  // Steps with few words leave more room.
  const roomy = (words: number): Box => (small ? [art[0], art[1], art[2], Math.min(H * 0.55, H - 96 - foot - words)] : art);
  const plate = (box: Box, extra: Partial<Plate> = {}): Plate => ({ x: box[0], y: box[1], w: box[2], h: box[3], shown: 1, lit: 0, name: 1, sub: 0, ...extra });
  const hidden = { name: 0, sub: 0 };
  const plates: Plate[][] = [];

  // 0. Together, the eight records spell the name.
  const word: Box = [0, wide ? top + 4 : low ? top : top + 6, W, wide ? Math.min(H * 0.48, W * 0.27) : low ? H * 0.2 : H * (H < 620 ? 0.21 : H < 700 ? 0.25 : 0.31)];
  const slat = word[3] / 8;
  plates.push(ORDER.map((i) => plate([0, word[1] + slat * i, W, slat - Math.max(1.5, slat * 0.09)], hidden)));

  // 1. Spread over the search area.
  const field: Box = wide ? [W * 0.42, top + 10, W * 0.47, tall - 70] : [art[0], art[1] + 4, art[2] - 6, art[3] - 10];
  const card = wide ? [Math.max(190, Math.min(W * 0.17, 300)), Math.min(74, H * 0.085)] : [field[2] * 0.47, Math.min(field[3] / 4.6, 52)];
  plates.push(ORDER.map((i) => {
    const [u, v] = wide ? businesses[i].on : [i % 2, Math.floor(i / 2) / 3 + (i % 2 ? 0.035 : 0)];
    return plate([field[0] + u * (field[2] - card[0]) * (wide ? 1.22 : 1), field[1] + v * (field[3] - card[1]) * (wide ? 1 : 0.96), card[0], card[1]], { sub: 1 });
  }));

  // 2. One of them opens into its website; the others wait.
  const page: Box = wide ? [W * 0.41, top, W * 0.54, tall - 34] : [art[0], art[1], art[2], art[3] - (low ? 0 : 14)];
  const bar = wide ? 46 : 34;
  const ticks: Box = [page[0], page[1] + page[3] + (wide ? 18 : 8), page[2], wide ? 5 : 4];
  const tick = ticks[2] / 7;
  plates.push(ORDER.map((i) => i === 0 ? plate([page[0], page[1], page[2], bar]) : plate([ticks[0] + (i - 1) * tick, ticks[1], tick - 6, ticks[3]], { ...hidden, shown: i === 7 ? 0.25 : 1 })));

  // 3. Its record, researched; the others lie beneath.
  const shape = FINDINGS.wide[0] / FINDINGS.wide[1];
  const width = Math.min(W * 0.57, (tall - bar - 28) * shape);
  const shot: Box = wide ? [W - m - width, top + bar, width, width / shape] : [art[0], art[1] + bar, art[2], art[3] - bar - (low ? 0 : 12)];
  plates.push(ORDER.map((i) => i === 0 ? plate([shot[0], shot[1] - bar, shot[2], bar]) : plate([shot[0] + i * (wide ? 9 : 5), shot[1] + shot[3] + (i - 1) * (wide ? 4 : 2) + 1, shot[2] - i * (wide ? 18 : 10), wide ? 3 : 1.5], { ...hidden, shown: 1 - i * 0.1 })));

  // 4. Sorted: five to contact, three kept.
  const split: Box = wide ? [W * 0.47, top, W * 0.48, tall] : roomy(140);
  const gap = wide ? 10 : 4;
  const five = wide ? (tall - 34) / CHOSEN : 0, line = (split[3] - 6) / 8;
  plates.push(ORDER.map((i) => {
    if (!wide) return plate([art[0] + (i < CHOSEN ? art[2] * 0.12 : 0), split[1] + i * line + (i < CHOSEN ? 0 : 6), art[2] * 0.88, line - gap], { sub: 1, shown: i < CHOSEN ? 1 : 0.72 });
    if (i < CHOSEN) return plate([split[0], top + 34 + i * five, split[2], five - gap], { sub: 1 });
    const rest = Math.min(62, H * 0.075);
    return plate([m, bottom - (8 - i) * (rest + gap) + gap, W * 0.35, rest], { sub: 1, shown: 0.72 });
  }));

  // 5. The five become a list; the chosen one is lit by its button.
  const item = Math.min(50, H * 0.056);
  const letter: Box = wide ? [W * 0.42, top, W * 0.53, tall] : [art[0], art[1] + 46, art[2], roomy(W < 360 ? 118 : H < 700 ? 104 : 140)[3] - 46];
  const aside = (i: number, y: number) => plate([wide ? m : art[0], y, wide ? W * 0.28 : art[2] * 0.4, wide ? item - gap : 6], { ...hidden, shown: 0 });
  plates.push(ORDER.map((i) => {
    if (i >= CHOSEN) return aside(i, bottom + (i - CHOSEN) * 12);
    if (!wide) return plate([art[0] + i * (art[2] / CHOSEN), art[1], art[2] / CHOSEN - 3, 40]);
    return plate([m, bottom - (CHOSEN - i) * item + gap, W * 0.28, item - gap]);
  }));

  // 6. The same five, each with its four jobs.
  const grid: Box = wide ? [m, top + tall * 0.42, full, tall * 0.58] : roomy(186);
  const row = grid[3] / CHOSEN, head = wide ? W * 0.19 : grid[2] * 0.21;
  const job = (grid[2] - head + (wide ? 10 : 4)) / 4;
  plates.push(ORDER.map((i) => i >= CHOSEN ? aside(i, bottom + 20) : plate([grid[0], grid[1] + i * row, head - (wide ? 10 : 4), row - (wide ? 8 : 4)])));
  const before: Box[] = Array.from({ length: 20 }, (_, n) => [grid[0] + head + (n % 4) * job, grid[1] + Math.floor(n / 4) * row, job - (wide ? 10 : 4), row - (wide ? 8 : 4)]);

  // 7. Laminated into one.
  const beam: Box = wide ? [0, top + tall * 0.5, W, tall * 0.42] : low ? [W * 0.5, top + 10, W * 0.5, tall - 20] : [0, art[1] + 10, W, roomy(186)[3] - 20];
  const layer = beam[3] / CHOSEN;
  plates.push(ORDER.map((i) => i >= CHOSEN ? aside(i, bottom + 20) : plate([beam[0], beam[1] + i * layer, beam[2], layer + 0.6], { ...hidden, lit: 1 })));
  const inner = wide ? m : low ? beam[0] : m, span = wide ? full : low ? beam[2] - m : full;
  const after: Box[] = Array.from({ length: 20 }, (_, n) => [inner + (n % 4) * (span / 4), beam[1] + Math.floor(n / 4) * layer, span / 4 - (wide ? 28 : 6), layer]);

  // 8. The queue. Each one crosses from left to right by itself, in InsightStory.
  const track: Box = wide ? [m, top + tall * 0.47, full, tall * 0.53] : art;
  const lane = track[3] / CHOSEN;
  plates.push(ORDER.map((i) => i >= CHOSEN ? aside(i, bottom + 20) : plate([track[0], track[1] + i * lane, track[2] * (wide ? 0.3 : 0.4), lane - (wide ? 10 : 5)], { sub: 1 })));

  // 9. Records as lines, as long as their way through the workflow. They run downwards on small screens.
  const lines: Box = !wide ? roomy(120) : [m, top + tall * 0.42, full, tall * 0.58];
  const stage = (wide ? lines[2] : lines[3]) / 7;
  plates.push(ORDER.map((i) => {
    const { until } = businesses[i], lit = i < CHOSEN ? 1 : 0;
    if (!wide) return plate([lines[0] + lines[2] * 0.56 + i * (lines[2] * 0.44 / 8), lines[1], 4, until * stage], { ...hidden, lit, shown: 1 });
    return plate([lines[0], lines[1] + 78 + i * ((lines[3] - 92) / 8), until * stage, 4], { ...hidden, lit });
  }));

  // 10. The software, lying on the records.
  const ratio = WIDE[0] / WIDE[1], big = Math.min(W * 0.62, (tall - 30) * ratio);
  const product: Box = wide ? [W - m - big, top, big, big / ratio] : [art[0], art[1], art[2], Math.min(art[3] - (small && H < 700 ? 34 : 12), art[2] * NARROW[1] / NARROW[0])];
  plates.push(ORDER.map((i) => plate([product[0] + (i + 1) * (wide ? 9 : 4), product[1] + product[3] + i * (wide ? 4 : 1.5) + 1, product[2] - (i + 1) * (wide ? 18 : 8), wide ? 3 : 1], { ...hidden, shown: 1 - i * 0.1 })));

  // 11. One technology on each.
  const tech: Box = wide ? [W * 0.52, top, W * 0.48, tall] : low ? [W * 0.52, top, W * 0.48, tall] : [m, top, W - m, art[3] - 4];
  plates.push(ORDER.map((i) => plate([tech[0], tech[1] + i * (tech[3] / 8), tech[2], tech[3] / 8 - (wide ? 5 : 3)], { ...hidden, lit: i === 7 ? 1 : 0 })));

  const tilt: [number, number][] = Array.from({ length: LAST + 1 }, () => [0, 0]);
  if (wide) tilt[1] = [38, -13];
  return { wide, low, m, top, bottom, plates, tilt, cells: [before, after], areas: { word, field, page, ticks, shot, split, letter, grid, beam, track, lines, product, tech }, row: lane };
}
