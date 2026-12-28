import { useEffect, useMemo } from "react";
import * as THREE from "three";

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
