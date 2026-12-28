import { floorOf } from "../floor";
import { clamp } from "../maths";
import { ANSWER, fields, FORM, NARROW, thumbnail, WIDE, type Box } from "./story";

/** Works out where the sheet, the thirteen answers and the screens lie at each step, in pixels. */
export type Pose = { x: number; y: number; width: number; turn: number };
export type Cell = {
  box: Box;
  /** Label, handwriting and typed value: left, top and size (the handwriting's as a scale), and how visible they are. */
  label: [x: number, y: number, size: number, shown: number, width: number];
  hand: [x: number, y: number, scale: number, shown: number];
  typed: [x: number, y: number, size: number, shown: number];
  /** Outline while being read, and the rule under a row of the ledger. */
  outline: number; rule: number;
};
export type Layout = { wide: boolean; sheet: Pose[]; upload: Box; review: Box; ledger: Box; row: number; record: Box; head: number; cells: Record<3 | 4 | 5 | 6, Cell[]>; travel: number };

const SHARES = fields.reduce((sum, item) => sum + item.share, 0);
const place = (screen: Box, inside: Box, size: readonly [number, number]): Box => {
  const k = screen[2] / size[0];
  return [screen[0] + inside[0] * k, screen[1] + inside[1] * k, inside[2] * k, inside[3] * k];
};
/** Where an answer lies on the sheet. */
export const onSheet = (sheet: Pose, i: number): Box => {
  const s = sheet.width / FORM[0], [x, y, width] = fields[i].on;
  return [sheet.x + x * s, sheet.y + y * s, width * s, ANSWER * s];
};

export function arrange(W: number, H: number): Layout {
  const wide = W >= 1024, low = !wide && H < 520 && W > H;
  const m = wide ? W * 0.05 : W >= 640 ? 32 : 20;
  const top = wide ? 104 : 88, bottom = H - (wide ? 124 : low ? 58 : floorOf(H));
  // The part of a small screen kept for pictures: above the words, or to their right on a phone held sideways.
  const art: Box = low ? [W * 0.5, 80, W * 0.5 - m, bottom - 80] : [m, top, W - 2 * m, H * (H < 700 ? 0.36 : 0.42)];
  const size = wide ? WIDE : NARROW, shape = size[0] / size[1];
  const fit = (area: Box, right: boolean): Box => {
    const width = Math.min(area[2], area[3] * shape), height = width / shape;
    return [right ? area[0] + area[2] - width : area[0] + (area[2] - width) / 2, area[1] + (area[3] - height) / 2, width, height];
  };
  const upload = wide ? fit([W * 0.38, top, W * 0.57, bottom - top], true) : fit(art, false);
  // On small screens the review keeps its full width, so that it stays readable, and is cut off below.
  const shot = Math.min(art[2], 520), cropped: Box = [art[0] + (art[2] - shot) / 2, art[1], shot, Math.min(low ? art[3] : H * (H < 700 ? 0.31 : 0.38), shot / shape)];
  const reviewWidth = Math.min(W * 0.58, (bottom - top) * shape);
  const review: Box = wide ? [m, top + (bottom - top - reviewWidth / shape) / 2, reviewWidth, reviewWidth / shape] : cropped;
  const thumb = place(upload, wide ? thumbnail.wide : thumbnail.narrow, size);

  // Large enough to read, with all thirteen answers in view.
  const s = wide ? Math.min((W * 0.5) / FORM[0], (bottom - 78) / 1266) : low ? Math.min(art[2] / FORM[0], art[3] / 960) : Math.min(art[2] / FORM[0], (art[3] + 24) / 960);
  const reading: Pose = { x: wide ? m : art[0] + (art[2] - FORM[0] * s) / 2, y: (wide ? bottom : low ? art[1] + art[3] : art[1] + art[3] + 24) - 1266 * s, width: FORM[0] * s, turn: 0 };
  const pile = wide ? (bottom - H * 0.43) / 1.5 : low ? art[3] / 1.62 : Math.min(W * 0.27, art[3] / 2);
  const sheet: Pose[] = [
    wide ? { x: W * 0.6, y: H * 0.39, width: Math.min(W * 0.32, H * 0.62), turn: 5 } : low ? { x: W * 0.62, y: 92, width: W * 0.3, turn: 5 } : { x: W * 0.3, y: H * 0.31, width: Math.min(W * 0.62, H * 0.42), turn: 5 },
    { x: wide ? m + 12 : art[0] + 6, y: wide ? H * 0.43 : low ? art[1] + 8 : art[1] + art[3] * 0.18, width: pile, turn: -2.5 },
    { x: thumb[0], y: thumb[1], width: thumb[2], turn: 0 },
    reading,
    { ...reading, x: -reading.width - 60 },
  ];

  const ledger: Box = wide ? [W * 0.41, top, W * 0.95 - W * 0.41, bottom - top] : low ? [W * 0.46, 76, W * 0.54 - m, bottom - 76] : [m, top - 4, W - 2 * m, H * (H < 700 ? 0.45 : 0.47)];
  const row = ledger[3] / 14;
  const across = wide ? W - 2 * m : Math.max(W * 2.5, 1140), head = wide ? clamp(H * 0.075, 50, 72) : low ? 40 : 50;
  const record: Box = [m, wide ? H * 0.43 : low ? 84 : top + 6, across, wide ? bottom - H * 0.43 : low ? H * 0.42 : art[3]];
  const small = wide ? clamp(W * 0.0085, 11, 15) : 11, normal = wide ? clamp(W * 0.0098, 11, 18) : 13;

  let left = record[0];
  const cells: Layout["cells"] = { 3: [], 4: [], 5: [], 6: [] };
  fields.forEach((item, i) => {
    const area = onSheet(reading, i), k = area[3] / ANSWER;
    cells[3].push({ box: area, label: [0, -small * 1.7, small, 0, area[2]], hand: [0, 0, k, 1], typed: [12, area[3] / 2, normal, 0], outline: 1, rule: 0 });

    const size4 = clamp(row * 0.4, 9.5, 18), scale = Math.min((row * 0.84) / ANSWER, (ledger[2] * 0.31) / 460);
    cells[4].push({
      box: [ledger[0], ledger[1] + (i + 1) * row, ledger[2], row],
      label: [0, row / 2, size4, 1, ledger[2] * 0.42], hand: [ledger[2] * 0.4, (row - ANSWER * scale) / 2, scale, 1], typed: [ledger[2] * 0.73, row / 2, size4, 1], outline: 0, rule: 1,
    });

    const width = (record[2] * item.share) / SHARES;
    cells[5].push({ box: [left, record[1], width, head * 2], label: [9, head / 2, small, 1, width - 14], hand: [9, head, 0.2, 0], typed: [9, head * 1.5, normal, 1], outline: 0, rule: 0 });
    left += width;

    const input = place(review, wide ? item.wide : item.narrow, size), z = review[2] / size[0];
    const inside = input[1] + input[3] < review[1] + review[3] ? 1 : 0;
    cells[6].push({ box: input, label: [0, -14 * z, small, 0, width], hand: [0, 0, 0.2, 0], typed: [13 * z, input[3] / 2, 14 * z, inside], outline: 0, rule: 0 });
  });
  return { wide, sheet, upload, review, ledger, row, record, head, cells, travel: wide ? 0 : Math.max(0, record[2] - (W - 2 * m)) };
}
