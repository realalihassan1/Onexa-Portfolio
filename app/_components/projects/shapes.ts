import { useEffect, useMemo } from "react";
import * as THREE from "three";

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

/** Builds something once and frees its GPU memory when the scene goes away. */
export function useBuilt<T extends { dispose(): void }>(build: () => T): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- built once on purpose
  const value = useMemo(build, []);
  useEffect(() => () => value.dispose(), [value]);
  return value;
}

/** Separate line pieces: every two points make one. */
export function linePieces(points: number[], colors?: number[]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  if (colors) geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

/** Line pieces of a circle in the XY plane. */
export function circlePieces(radius: number, count = 128, from = 0, to = Math.PI * 2) {
  const points: number[] = [];
  for (let i = 0; i < count; i++) {
    const a = from + ((to - from) * i) / count;
    const b = from + ((to - from) * (i + 1)) / count;
    points.push(Math.cos(a) * radius, Math.sin(a) * radius, 0, Math.cos(b) * radius, Math.sin(b) * radius, 0);
  }
  return points;
}

/** Outline of a rectangle, as line pieces. */
export function framePieces(width: number, height: number, z = 0) {
  const x = width / 2, y = height / 2;
  return [-x, -y, z, x, -y, z, x, -y, z, x, y, z, x, y, z, -x, y, z, -x, y, z, -x, -y, z];
}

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
