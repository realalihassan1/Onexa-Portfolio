import { clamp, seeded, smooth } from "../shapes";

/** Every piece of knowledge is a short line, from the first document to the last letter. A segment is x1, y1, x2, y2 and its thickness. */
type Segment = [number, number, number, number, number];
type Box = { x: number; y: number; w: number; h: number };
export type Areas = { scattered: Box; layer: Box; letters: Box };
type Line = { doc: number; u: number; v: number; w: number; record: boolean };
type Sheet = { kind: "text" | "table" | "record" | "ledger" | "notes"; at: [number, number]; size: number; lean: number; depth: number };

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: Segment, b: Segment, t: number) => a.map((value, i) => mix(value, b[i], t)) as Segment;

/** The separate places where knowledge lies, each drawn upright on its own plane. */
const sheets: Sheet[] = [
  { kind: "text", at: [0.2, 0.24], size: 0.25, lean: 0.4, depth: 0.9 },
  { kind: "table", at: [0.53, 0.17], size: 0.21, lean: -0.36, depth: 0.55 },
  { kind: "record", at: [0.86, 0.29], size: 0.25, lean: 0.34, depth: 0.8 },
  { kind: "ledger", at: [0.55, 0.52], size: 0.3, lean: 0.38, depth: 1 },
  { kind: "notes", at: [0.17, 0.67], size: 0.19, lean: -0.4, depth: 0.6 },
  { kind: "text", at: [0.9, 0.72], size: 0.24, lean: -0.38, depth: 0.95 },
  { kind: "record", at: [0.42, 0.86], size: 0.2, lean: -0.34, depth: 0.7 },
];
const TALL = 1.28;

function build() {
  const random = seeded(909), lines: Line[] = [];
  sheets.forEach(({ kind }, doc) => {
    const record = kind !== "text" && kind !== "notes";
    const add = (u: number, v: number, w: number) => lines.push({ doc, u, v, w, record });
    const sentence = (v: number, until: number) => { for (let u = 0.1; u < until;) { const w = Math.min(0.06 + random() * 0.15, until - u); if (w > 0.03) add(u, v, w); u += w + 0.03; } };
    if (kind === "text") { add(0.1, 0.1, 0.36); for (let i = 0; i < 15; i++) sentence(0.2 + i * 0.048, i % 5 === 4 ? 0.5 : 0.84 + random() * 0.06); }
    if (kind === "notes") for (let i = 0; i < 11; i++) { if (i % 4 !== 3) sentence(0.12 + i * 0.068, 0.6 + random() * 0.28); }
    if (kind === "table") for (let row = 0; row < 12; row++) for (let column = 0; column < 4; column++) add(0.1 + column * 0.21, 0.12 + row * 0.066, 0.07 + random() * 0.09);
    if (kind === "record") for (let row = 0; row < 11; row++) { add(0.1, 0.12 + row * 0.072, 0.14 + random() * 0.08); add(0.42, 0.12 + row * 0.072, 0.12 + random() * 0.2); if (row % 3 === 0) add(0.76, 0.12 + row * 0.072, 0.1); }
    if (kind === "ledger") for (let row = 0; row < 17; row++) { add(0.1, 0.1 + row * 0.049, 0.14 + random() * 0.2); add(0.5, 0.1 + row * 0.049, 0.06 + random() * 0.05); add(0.78, 0.1 + row * 0.049, 0.05 + random() * 0.07); }
  });
  return lines;
}
const lines = build();
const COUNT = lines.length;

/** The one layer: documents in the rows in front, records in the rows behind. */
const ROWS = 17;
const seats = (() => {
  const order = lines.map((_, i) => i).sort((a, b) => Number(lines[a].record) - Number(lines[b].record) || (a * 37) % 101 - ((b * 37) % 101));
  const total = lines.reduce((sum, line) => sum + line.w + 0.03, 0), seat: { x: number; w: number; z: number }[] = [];
  let run = 0;
  const filled: number[][] = Array.from({ length: ROWS }, () => []);
  for (const i of order) { filled[Math.min(ROWS - 1, Math.floor((run / total) * ROWS))].push(i); run += lines[i].w + 0.03; }
  filled.forEach((row, z) => {
    const width = row.reduce((sum, i) => sum + lines[i].w + 0.03, -0.03);
    let x = 0;
    row.forEach((i) => { seat[i] = { x: (x / width) * 2 - 1, w: (lines[i].w / width) * 2, z: z / (ROWS - 1) }; x += lines[i].w + 0.03; });
  });
  return seat;
})();

/** The lines that answer: a question, the passages found for it, and what was said before. */
const taken = (count: number, from: number, to: number, not: number[]) => lines.map((_, i) => i).filter((i) => !not.includes(i) && seats[i].z >= from && seats[i].z <= to && Math.abs(seats[i].x) < 0.8).filter((_, n, all) => n % Math.floor(all.length / count) === 0).slice(0, count);
const question = taken(5, 0, 0.12, []);
const passages = taken(16, 0.15, 0.8, question);
const memory = taken(8, 0.8, 1, [...question, ...passages]);
const role = new Map<number, "question" | "passage" | "memory">([...question.map((i) => [i, "question"] as const), ...passages.map((i) => [i, "passage"] as const), ...memory.map((i) => [i, "memory"] as const)]);

/** Sets lines as a paragraph with even edges, except for its last row. */
function paragraph(into: Map<number, Segment>, ids: number[], box: Box, rows: number, right = false) {
  const each = Math.ceil(ids.length / rows), pitch = box.h / rows, gap = box.w * 0.028;
  for (let row = 0; row < rows; row++) {
    const here = ids.slice(row * each, (row + 1) * each);
    if (!here.length) continue;
    const width = (row === rows - 1 && rows > 1 ? 0.62 : 0.94 + ((row * 7) % 3) * 0.03) * box.w, natural = here.reduce((sum, i) => sum + lines[i].w, 0), scale = (width - gap * (here.length - 1)) / natural;
    let x = right ? box.x + box.w - width : box.x;
    here.forEach((i) => { const w = lines[i].w * scale, y = box.y + (row + 0.5) * pitch; into.set(i, [x, y, x + w, y, pitch * 0.42]); x += w + gap; });
  }
}

/** The spans of O, P and I at a height from 0 to 1, in units of the letters' height. */
const PEN = 0.225;
export const LETTERS = 2.28;
function spans(v: number): [number, number][] {
  const out: [number, number][] = [], y = v * 2 - 1;
  const outer = 0.49 * Math.pow(1 - Math.pow(Math.abs(y), 2.5), 1 / 2.5), t = Math.abs(y) / (1 - PEN * 2);
  const inner = t < 1 ? (0.49 - PEN) * Math.pow(1 - Math.pow(t, 2.5), 1 / 2.5) : 0;
  if (inner > 0.02) out.push([0.49 - outer, 0.49 - inner], [0.49 + inner, 0.49 + outer]); else out.push([0.49 - outer, 0.49 + outer]);
  const p = 1.14, bowl = v / 0.6;
  if (bowl >= 1) out.push([p, p + PEN]);
  else {
    const b = Math.abs(bowl * 2 - 1), reach = 0.42 + 0.36 * Math.sqrt(1 - b * b), hole = 1 - (PEN / 0.6) * 2 * 0.92;
    if (b < hole) out.push([p, p + PEN], [p + 0.42 + 0.36 * Math.sqrt(1 - (b / hole) ** 2) - PEN * 0.98 + (1 - Math.sqrt(1 - (b / hole) ** 2)) * 0.13, p + reach]); else out.push([p, p + reach]);
  }
  out.push([LETTERS - PEN, LETTERS]);
  return out;
}
const letters = (() => {
  const rows = 21, parts = Array.from({ length: rows }, (_, row) => spans((row + 0.5) / rows).map((span) => ({ span, v: (row + 0.5) / rows }))).flat();
  const total = parts.reduce((sum, { span }) => sum + span[1] - span[0], 0), out: [number, number, number][] = [];
  let left = COUNT, length = total;
  parts.forEach(({ span: [a, b], v }) => {
    const n = Math.max(1, Math.round(((b - a) / length) * left)), gap = 0.012;
    left -= n; length -= b - a;
    // Words of different lengths, set to the full width of the stroke.
    const sizes = Array.from({ length: n }, (_, i) => 0.6 + ((i * 53 + Math.round(v * 97)) % 10) / 10), sum = sizes.reduce((x, y) => x + y, 0), room = b - a - gap * (n - 1);
    let x = a;
    sizes.forEach((size) => { const w = Math.max(0.004, (size / sum) * room); out.push([x, v, w]); x += w + gap; });
  });
  return { out, rows };
})();

const colours = {
  pale: { ground: "#d3d6d3", sheet: "#e0e2df", text: "#1b1f26", record: "#59616b", accent: "#1f5fd0" },
  deep: { ground: "#0a0c11", text: "#d9dce2", record: "#7f8b9e", accent: "#6aa5ff" },
};

export function createLines(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d")!;
  let scale = 1, W = 1, H = 1, areas: Areas, family = "sans-serif", unit = 1;
  let layer: Segment[] = [], end: Segment[] = [], lifted: Map<number, Segment>[] = [], tags: { text: string; x: number; y: number; right?: boolean }[][] = [], horizon = 0, frame: Box;

  const plane = (x: number, z: number) => {
    const { layer: box } = areas, near = 1 / (1 + z * 1.5), far = 1 / 2.5, floor = box.y + box.h, top = box.y + box.h * 0.64;
    return [box.x + box.w / 2 + x * (box.w / 2) * near, mix(top, floor, (near - far) / (1 - far)), near] as const;
  };

  return {
    fit(width: number, height: number, next: Areas, font: string) {
      W = width; H = height; areas = next; family = font;
      scale = Math.min(window.devicePixelRatio || 1, W < 1024 ? 2 : 1.75);
      canvas.width = Math.round(W * scale);
      canvas.height = Math.round(H * scale);
      unit = Math.min(next.scattered.w, next.scattered.h * 1.12);
      const box = next.layer, pitch = (box.h * 0.36) / ROWS;
      layer = seats.map(({ x, w, z }) => { const [x1, y, near] = plane(x, z), [x2] = plane(x + w, z); return [x1, y, x2, y, Math.max(1, pitch * 0.85 * near * near * 1.3)]; });
      horizon = plane(0, 1)[1];
      const part = (x: number, y: number, w: number, h: number): Box => ({ x: box.x + x * box.w, y: box.y + y * box.h, w: w * box.w, h: h * box.h });
      const set = (fill: (into: Map<number, Segment>) => void) => { const map = new Map<number, Segment>(); fill(map); return map; };
      frame = part(0.33, 0.1, 0.34, 0.42);
      const inside = { x: frame.x + frame.w * 0.1, w: frame.w * 0.8 };
      lifted = [
        set(() => undefined),
        set((into) => { paragraph(into, question, part(0.33, 0.07, 0.4, 0.045), 1); paragraph(into, passages, part(0.33, 0.24, 0.62, 0.25), 4); }),
        set((into) => { paragraph(into, question, part(0.33, 0.07, 0.4, 0.045), 1); paragraph(into, passages, part(0.33, 0.24, 0.62, 0.25), 4); paragraph(into, memory, part(0.02, 0.24, 0.23, 0.19), 3); }),
        set((into) => {
          paragraph(into, question, { ...inside, y: frame.y + frame.h * 0.1, h: frame.h * 0.11 }, 1);
          paragraph(into, passages, { ...inside, y: frame.y + frame.h * 0.27, h: frame.h * 0.42 }, 4);
          paragraph(into, memory, { ...inside, y: frame.y + frame.h * 0.74, h: frame.h * 0.2 }, 2);
        }),
        set((into) => { paragraph(into, question, part(0.5, 0.07, 0.46, 0.05), 1, true); paragraph(into, [...passages, ...memory], part(0.04, 0.24, 0.74, 0.3), 5); }),
      ];
      const tag = (text: string, x: number, y: number, right = false) => ({ text, x: box.x + x * box.w, y: box.y + y * box.h - 7, right });
      tags = [
        [],
        [tag("Question", 0.33, 0.07), tag("Passages found", 0.33, 0.24)],
        [tag("Question", 0.33, 0.07), tag("Passages found", 0.33, 0.24), tag("Earlier", 0.02, 0.24)],
        [tag("Language model", 0.33, 0.1)],
        [tag("Question", 0.96, 0.07, true), tag("Answer", 0.04, 0.24)],
      ];
      const name = next.letters, height2 = Math.min(name.h, name.w / LETTERS), top = name.y + (name.h - height2) / 2;
      // The letters stand apart until they fill the width.
      const spare = Math.max(0, name.w - LETTERS * height2) / 2, apart = (x: number) => (x > 2 ? spare * 2 : x > 1.05 ? spare : 0);
      end = letters.out.map(([x, v, w]) => [name.x + apart(x) + x * height2, top + v * height2, name.x + apart(x) + (x + w) * height2, top + v * height2, (height2 / letters.rows) * 0.62]);
      while (end.length < COUNT) end.push(end[end.length % letters.out.length]);
    },

    paint({ step, phase, arrived, time, lean }: { step: number; phase: number; arrived: number; time: number; lean: number[] }) {
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.fillStyle = colours.pale.ground;
      context.fillRect(0, 0, W, H);
      const join = clamp(step), close = clamp(step - 1), { scattered } = areas;

      // Where each sheet stands. They drift by themselves, never together.
      const apart = 1 - smooth(join * 2.6), placed = sheets.map(({ at, size, lean: tilt, depth }, i) => {
        const entry = 1 - smooth(arrived * 1.5 - i * 0.07), w = size * unit, dx = at[0] - 0.5, dy = at[1] - 0.5;
        const x = scattered.x + at[0] * scattered.w + dx * entry * W * 0.5 + Math.sin(time * 0.23 + i * 1.9) * 7 * depth - lean[0] * 16 * depth;
        const y = scattered.y + at[1] * scattered.h + (dy * 0.4 + 0.24) * entry * H + Math.cos(time * 0.19 + i * 2.6) * 6 * depth - lean[1] * 9 * depth;
        const ex = [Math.cos(tilt) * w, Math.sin(tilt) * w * 0.62];
        return { x: x - ex[0] / 2, y: y - ex[1] / 2 - (w * TALL) / 2, ex, tall: w * TALL, w, depth };
      });
      if (apart > 0.01) placed.forEach((sheet, i) => {
        const { x, y, ex, tall, depth } = sheet;
        context.globalAlpha = apart * depth;
        context.beginPath();
        context.moveTo(x, y); context.lineTo(x + ex[0], y + ex[1]); context.lineTo(x + ex[0], y + ex[1] + tall); context.lineTo(x, y + tall); context.closePath();
        context.fillStyle = colours.pale.sheet;
        context.fill();
        context.strokeStyle = "rgb(27 31 38 / .38)";
        context.lineWidth = 1;
        context.stroke();
        // A connection that reaches nothing.
        const side = i % 2 ? -1 : 1, from = side > 0 ? x + ex[0] : x, level = y + (side > 0 ? ex[1] : 0) + tall * 0.4;
        context.beginPath();
        context.moveTo(from, level); context.lineTo(from + side * sheet.w * 0.2, level);
        context.stroke();
        context.strokeRect(from + side * sheet.w * 0.2 + (side > 0 ? 0 : -5), level - 2.5, 5, 5);
      });
      context.globalAlpha = 1;

      // The layer opens from its own horizon until it is the whole room.
      const open = smooth((join - 0.2) / 0.56), above = mix(horizon, 0, open), below = mix(horizon, H, open);
      if (open > 0) { context.fillStyle = colours.deep.ground; context.fillRect(0, above, W, below - above); }

      const held = Math.min(Math.floor(phase), lifted.length - 2), between = phase - held, up = smooth((join - 0.8) * 5) * (1 - smooth(close * 5));
      const answering = clamp(phase) * up;
      if (answering > 0.01) {
        // Retrieval: each passage keeps a fine line to the place it came from.
        const traced = (phase < 1 ? smooth(phase * 2 - 1) : 1 - smooth(phase - 2)) * up;
        context.strokeStyle = colours.deep.accent;
        context.lineWidth = 1;
        context.globalAlpha = traced * 0.3;
        if (traced > 0.01) { context.beginPath(); passages.forEach((i) => { const a = layer[i], b = lifted[1].get(i)!; context.moveTo((a[0] + a[2]) / 2, a[1]); context.lineTo((b[0] + b[2]) / 2, b[1] + 5); }); context.stroke(); }
        const reading = (1 - smooth(Math.abs(phase - 3) * 2.2)) * up;
        if (reading > 0.01) {
          context.globalAlpha = reading * 0.8;
          const { x, y, w, h } = frame, c = 14;
          context.beginPath();
          [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([px, py, sx, sy]) => { context.moveTo(px + sx * c, py); context.lineTo(px, py); context.lineTo(px, py + sy * c); });
          context.stroke();
        }
      }

      const wave = ((time * 0.16) % 1.6) - 0.3;
      for (let i = 0; i < COUNT; i++) {
        const line = lines[i], part = role.get(i), sheet = placed[line.doc];
        const order = (seats[i].x + 1) * 0.12 + seats[i].z * 0.14;
        let rested = layer[i];
        if (part && phase > 0) {
          const t = smooth(between * 1.35 - ((i * 13) % 10) * 0.035);
          rested = blend(lifted[held].get(i) ?? layer[i], lifted[held + 1].get(i) ?? layer[i], t);
        }
        const raised = part ? clamp((layer[i][1] - rested[1]) / 40) : 0;
        let segment: Segment = rested;
        if (join < 1) {
          const { ex, x, y, tall, w } = sheet, x1 = x + ex[0] * line.u, y1 = y + ex[1] * line.u + tall * line.v, u2 = line.u + line.w;
          const t = smooth((join - 0.08 - order) / 0.62);
          segment = blend([x1, y1, x + ex[0] * u2, y + ex[1] * u2 + tall * line.v, Math.max(1.1, w * 0.013)], rested, t);
          const arc = Math.sin(t * Math.PI) * H * 0.07 * ((i % 7) / 3 - 1);
          segment[1] -= arc; segment[3] -= arc;
        } else if (close > 0) segment = blend(rested, end[i], smooth((close - 0.04 - ((i * 29) % 100) * 0.0022) / 0.72));
        const [x1, y1, x2, y2, width] = segment, middle = (y1 + y2) / 2, deep = open > 0 && middle > above && middle < below;
        const tone = deep ? colours.deep : colours.pale, chosen = raised * up;
        // At the end every line has the same weight: the difference between the sources is gone.
        const level = !deep ? mix(0.4, 1, sheet.depth) * (join > 0 ? 1 : clamp(arrived * 3)) : mix(chosen > 0.1 ? 1 : mix(mix(0.95, 0.36, seats[i].z), 0.2, answering * 0.55), 0.94, close);
        const lit = deep ? Math.exp(-((((x1 / W) - wave) / 0.09) ** 2)) * (1 - chosen) * 0.5 : 0;
        context.globalAlpha = clamp(level + lit * (1 - level));
        context.strokeStyle = deep && chosen > 0.3 && close < 0.4 && (part === "question" || (part === "passage" && phase < 3.6)) ? tone.accent : line.record && close < 0.7 ? tone.record : tone.text;
        context.lineWidth = width;
        context.beginPath(); context.moveTo(x1, y1); context.lineTo(x2, y2); context.stroke();
      }

      const nearest = Math.round(phase), said = (1 - smooth(Math.abs(phase - nearest) * 5)) * up;
      if (said > 0.01) {
        context.globalAlpha = said * 0.9;
        context.fillStyle = "#aab4c4";
        context.font = `400 ${W < 1024 ? 11 : 13}px ${family}`;
        tags[nearest].forEach(({ text, x, y, right }) => { context.textAlign = right ? "right" : "left"; context.fillText(text, x, y); });
      }
      context.globalAlpha = 1;
    },
  };
}
