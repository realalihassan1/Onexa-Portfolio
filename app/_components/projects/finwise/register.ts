import { clamp, smooth } from "../shapes";
import { stops } from "./story";

export const DRUMS = 10;
export type Frame = { x: number; y: number; w: number; h: number; middle: number; row: number };

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** The figure on a drum where nothing is meant to be read. Always the same, so the wall never flickers. */
const filler = (drum: number, row: number) => String((Math.imul(row * 31 + drum * 17 + 7, 2654435761) >>> 0) % 10);
/** Where each drum comes to rest at each stop: always a few turns further, and never all alike. */
const rest = stops.map((_, stop) => Array.from({ length: DRUMS }, (__, drum) => stop * 16 + ((drum * 7) % 5)));
const written = new Map<string, string>();
stops.forEach((rows, stop) => rows.forEach((cells, line) => cells.forEach((cell, drum) => written.set(`${drum}/${rest[stop][drum] + line - 1}`, cell))));

/** Between two stops the drums turn and lock one after another. */
export function turn(from: number, to: number, t: number, drum: number) {
  const delay = (drum / DRUMS) * 0.34;
  return mix(rest[from][drum], rest[to][drum], smooth((t - delay) / 0.66));
}
export const start = (drum: number, open: number) => rest[0][drum] - (1 - smooth(open * 1.3 - (drum / DRUMS) * 0.3)) * (9 + ((drum * 3) % 4));

/** Paints a register of ten number drums, each a cylinder seen from the front. */
export function createRegister(canvas: HTMLCanvasElement, family: string) {
  const context = canvas.getContext("2d")!;
  let scale = 1, size = 0;
  const glyphs = new Map<string, HTMLCanvasElement>();

  const glyph = (text: string, bright: boolean) => {
    const key = `${bright ? 1 : 0}${text}`;
    let image = glyphs.get(key);
    if (image) return image;
    image = document.createElement("canvas");
    image.width = Math.ceil(size * 1.5);
    image.height = Math.ceil(size * 1.3);
    const pen = image.getContext("2d")!;
    pen.font = `500 ${size}px ${family}`;
    pen.textAlign = "center";
    pen.textBaseline = "alphabetic";
    if (bright) {
      // Struck metal: light from above, a dark line across the middle.
      const metal = pen.createLinearGradient(0, size * 0.28, 0, size * 1.02);
      ([[0, "#fffdf4"], [0.46, "#d9d3bd"], [0.54, "#a9a792"], [1, "#f1ecd9"]] as const).forEach(([at, colour]) => metal.addColorStop(at, colour));
      pen.fillStyle = metal;
    } else pen.fillStyle = "#9fc0b3";
    pen.fillText(text, image.width / 2, size * 1.0);
    glyphs.set(key, image);
    return image;
  };

  return {
    fit(W: number, H: number, largest: number) {
      scale = Math.min(window.devicePixelRatio || 1, W < 1024 ? 2 : 1.5);
      canvas.width = Math.round(W * scale);
      canvas.height = Math.round(H * scale);
      size = largest * scale;
      glyphs.clear();
    },
    /** `open` moves each drum into place, `gone` lets it fall; `glow` is the place of a passing light, or null. */
    paint(frame: Frame, turned: number[], look: { open: number; gone: number; dim: number; lit: number; wall: number; glow: number | null; window: number }) {
      const { x, y, w, h, middle, row } = frame, H = canvas.height / scale, column = w / DRUMS;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, canvas.width / scale, H);
      const radius = Math.max(h * 0.62, row * 2.1), type = Math.min(row * 0.86, column * 0.98);
      const shade = context.createLinearGradient(0, y, 0, y + h);
      const centre = clamp((middle - y) / h, 0.1, 0.9);
      ([[0, "#04080a"], [centre * 0.5, "#0a1417"], [centre, "#14262a"], [centre + (1 - centre) * 0.5, "#0a1417"], [1, "#04080a"]] as const).forEach(([at, colour]) => shade.addColorStop(at, colour));
      for (let drum = 0; drum < DRUMS; drum++) {
        const entering = smooth(look.open * 1.5 - (drum / DRUMS) * 0.5), falling = smooth(look.gone * 1.5 - (drum / DRUMS) * 0.5);
        if (!entering || falling === 1) continue;
        const left = x + drum * column, shift = (entering - 1) * (y + h) + falling * (H - y);
        context.save();
        context.beginPath();
        context.rect(left, y + shift, column + 0.6, h);
        context.clip();
        context.translate(0, shift);
        context.fillStyle = shade;
        context.fillRect(left, y, column + 0.6, h);
        // The gap between two drums, and the lit rim beside it.
        context.fillStyle = "rgb(0 0 0 / .55)";
        context.fillRect(left, y, 1.5, h);
        context.fillStyle = "rgb(190 222 208 / .08)";
        context.fillRect(left + 1.5, y, 1, h);
        const place = turned[drum], reach = Math.ceil((radius * 1.25) / row);
        for (let n = Math.floor(place) - reach; n <= Math.ceil(place) + reach; n++) {
          const angle = ((n - place) * row) / radius;
          if (Math.abs(angle) > 1.45) continue;
          const at = middle + Math.sin(angle) * radius, depth = Math.cos(angle);
          if (at < y - row || at > y + h + row) continue;
          const text = written.get(`${drum}/${n}`), bright = Boolean(text);
          if (text === "" || text === " ") continue;
          // On the narrow register only the right half carries figures; the left half carries their names.
          const wall = drum < DRUMS / 2 ? look.wall : mix(0.55, 1, look.wall);
          const light = look.glow === null ? 0 : Math.exp(-(((drum + (n - place) * 0.55 - look.glow) / 1.5) ** 2)) * 0.34;
          context.globalAlpha = bright ? look.lit * (0.25 + 0.75 * depth * depth) : (look.dim + light) * depth * depth * wall;
          if (context.globalAlpha < 0.008) continue;
          const image = glyph(text ?? filler(drum, n), bright), width = (image.width / size) * type, height = (image.height / size) * type * depth;
          context.drawImage(image, left + column / 2 - width / 2, at - height * 0.505, width, height);
        }
        context.restore();
      }
      if (look.window > 0.01) {
        // The reading window: two fine lines with a scale between the drums.
        context.globalAlpha = look.window;
        context.fillStyle = "#63c29b";
        const half = row * 0.56;
        for (const edge of [middle - half, middle + half]) context.fillRect(x, edge, w, 1);
        for (let tick = 0; tick <= DRUMS * 5; tick++) {
          const long = tick % 5 ? 3 : 8;
          context.fillRect(x + (tick * column) / 5, middle - half - long, 1, long);
          context.fillRect(x + (tick * column) / 5, middle + half, 1, long);
        }
        context.globalAlpha = 1;
      }
    },
  };
}
