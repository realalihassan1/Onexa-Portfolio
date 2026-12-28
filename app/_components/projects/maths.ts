// Kept apart from shapes.ts, so that the pages which only need these do not bring the 3D library with them.

/** Repeatable random numbers, so every visit shows the same shapes. */
export function seeded(seed: number) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };

/** Depth of an abstract face at a point, or null outside its outline. Drawn from soft hills and hollows, not from a person. */
export function faceDepth(x: number, y: number) {
  const hill = (px: number, py: number, sx: number, sy: number) => Math.exp(-(((x - px) / sx) ** 2) - ((y - py) / sy) ** 2);
  const reach = Math.abs(y) / 1.85;
  if (reach >= 1) return null;
  const half = 1.24 * Math.pow(1 - Math.pow(reach, 2.4), 0.5) * (y < 0 ? 1 - 0.24 * reach : 1);
  const across = x / half;
  if (Math.abs(across) >= 1) return null;
  const skull = 1.05 * Math.pow(1 - across * across, 0.55) * Math.pow(1 - reach * reach, 0.35);
  const bridge = smooth((0.55 - y) / 0.85) * (1 - smooth((-0.34 - y) / 0.16));
  return skull
    + 0.44 * Math.exp(-((x / 0.17) ** 2)) * bridge
    + 0.1 * (hill(-0.17, -0.36, 0.1, 0.1) + hill(0.17, -0.36, 0.1, 0.1))
    - 0.2 * (hill(-0.46, 0.3, 0.26, 0.16) + hill(0.46, 0.3, 0.26, 0.16))
    + 0.09 * (hill(-0.45, 0.6, 0.38, 0.12) + hill(0.45, 0.6, 0.38, 0.12))
    + 0.13 * (hill(0, -0.8, 0.33, 0.07) + hill(0, -0.95, 0.28, 0.08))
    + 0.1 * hill(0, -1.4, 0.32, 0.17)
    + 0.07 * (hill(-0.68, -0.12, 0.24, 0.3) + hill(0.68, -0.12, 0.24, 0.3));
}
