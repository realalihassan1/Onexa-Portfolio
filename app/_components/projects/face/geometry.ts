import * as THREE from "three";
import { seeded } from "../shapes";
import { FACE } from "./faceData";

const bytes = (text: string) => Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0)).buffer;

type Mesh = { open: Float32Array; shut: Float32Array; triangles: number[]; /** Straight lines of the landmark net, bent along the surface. */ net: number[] };

function landmarks(): Mesh {
  const open = Float32Array.from(new Int16Array(bytes(FACE.open)), (value) => value / 10000);
  const shut = open.slice();
  const moved = new Int16Array(bytes(FACE.shut));
  new Uint16Array(bytes(FACE.lids)).forEach((point, i) => { for (let k = 0; k < 3; k++) shut[point * 3 + k] = moved[i * 3 + k] / 10000; });
  const triangles = [...new Uint16Array(bytes(FACE.triangles))];
  const seen = new Set<number>(), net: number[] = [];
  eachEdge(triangles, (a, b) => { const key = Math.min(a, b) * 65536 + Math.max(a, b); if (!seen.has(key)) { seen.add(key); net.push(a, b); } });
  return { open, shut, triangles, net };
}

function eachEdge(triangles: number[], visit: (a: number, b: number, opposite: number) => void) {
  for (let i = 0; i < triangles.length; i += 3) for (let k = 0; k < 3; k++) visit(triangles[i + k], triangles[i + ((k + 1) % 3)], triangles[i + ((k + 2) % 3)]);
}

/** One round of Loop subdivision: four triangles for each, on a smoother surface. The original points keep their numbers. */
function refine({ open, shut, triangles, net }: Mesh): Mesh {
  const count = open.length / 3;
  const edges = new Map<number, { a: number; b: number; far: number[]; id: number }>();
  const key = (a: number, b: number) => Math.min(a, b) * 65536 + Math.max(a, b);
  eachEdge(triangles, (a, b, far) => {
    const edge = edges.get(key(a, b));
    if (edge) edge.far.push(far); else edges.set(key(a, b), { a, b, far: [far], id: count + edges.size });
  });
  const near: number[][] = Array.from({ length: count }, () => []), rim: number[][] = Array.from({ length: count }, () => []);
  edges.forEach(({ a, b, far }) => { near[a].push(b); near[b].push(a); if (far.length === 1) { rim[a].push(b); rim[b].push(a); } });

  const smoothed = (from: Float32Array) => {
    const to = new Float32Array((count + edges.size) * 3);
    for (let k = 0; k < 3; k++) {
      const at = (i: number) => from[i * 3 + k];
      for (let i = 0; i < count; i++) {
        const n = near[i].length;
        if (rim[i].length) to[i * 3 + k] = rim[i].length === 2 ? at(i) * 0.75 + (at(rim[i][0]) + at(rim[i][1])) / 8 : at(i);
        else {
          const beta = (0.625 - (0.375 + Math.cos((2 * Math.PI) / n) / 4) ** 2) / n;
          to[i * 3 + k] = at(i) * (1 - n * beta) + near[i].reduce((sum, j) => sum + at(j), 0) * beta;
        }
      }
      edges.forEach(({ a, b, far, id }) => { to[id * 3 + k] = far.length === 2 ? (at(a) + at(b)) * 0.375 + (at(far[0]) + at(far[1])) / 8 : (at(a) + at(b)) / 2; });
    }
    return to;
  };
  const middle = (a: number, b: number) => edges.get(key(a, b))!.id;
  const finer: number[] = [];
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = triangles.slice(i, i + 3), ab = middle(a, b), bc = middle(b, c), ca = middle(c, a);
    finer.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
  }
  const lines: number[] = [];
  for (let i = 0; i < net.length; i += 2) { const m = middle(net[i], net[i + 1]); lines.push(net[i], m, m, net[i + 1]); }
  return { open: smoothed(open), shut: smoothed(shut), triangles: finer, net: lines };
}

const EY = FACE.eye[1];

/** Turns the points into something that can be drawn, with what the light needs to know about each. */
function finish({ open, shut, triangles, net }: Mesh, points: number) {
  const count = open.length / 3;
  const face = new THREE.BufferGeometry();
  const normals = (values: Float32Array) => {
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.BufferAttribute(values, 3));
    shape.setIndex(triangles);
    shape.computeVertexNormals();
    const result = shape.getAttribute("normal") as THREE.BufferAttribute;
    shape.dispose();
    return result;
  };
  const normal = normals(open);
  // How deep each point lies in a hollow, from the slope of its neighbours; and how near the rim it is.
  const hollow = new Float32Array(count), weight = new Float32Array(count), uses = new Map<number, number>();
  eachEdge(triangles, (a, b) => {
    const dx = open[b * 3] - open[a * 3], dy = open[b * 3 + 1] - open[a * 3 + 1], dz = open[b * 3 + 2] - open[a * 3 + 2], length = Math.hypot(dx, dy, dz) || 1;
    hollow[a] += (dx * normal.getX(a) + dy * normal.getY(a) + dz * normal.getZ(a)) / length; weight[a]++;
    hollow[b] -= (dx * normal.getX(b) + dy * normal.getY(b) + dz * normal.getZ(b)) / length; weight[b]++;
    const key = Math.min(a, b) * 65536 + Math.max(a, b); uses.set(key, (uses.get(key) ?? 0) + 1);
  });
  let shade: Float32Array = hollow.map((value, i) => value / (weight[i] || 1));
  for (let round = 0; round < 4; round++) {
    const next = new Float32Array(count), n = new Float32Array(count);
    eachEdge(triangles, (a, b) => { next[a] += shade[b]; next[b] += shade[a]; n[a]++; n[b]++; });
    shade = shade.map((value, i) => (value + next[i] / (n[i] || 1)) / 2);
  }
  const outline: number[] = [];
  uses.forEach((n, key) => {
    const a = Math.floor(key / 65536), b = key % 65536;
    // The eyes and the closed lips have edges too, but only the outline fades into the dark.
    if (n === 1 && Math.hypot(open[a * 3] / 1.3, open[a * 3 + 1] / 1.7) > 0.9) outline.push(a, b);
  });
  const look = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const [x, y, z] = open.subarray(i * 3, i * 3 + 3);
    let rim = 9;
    for (let j = 0; j < outline.length; j += 2) {
      // The distance to a piece of the outline.
      const p = outline[j] * 3, q = outline[j + 1] * 3, dx = open[q] - open[p], dy = open[q + 1] - open[p + 1], dz = open[q + 2] - open[p + 2];
      const along = THREE.MathUtils.clamp(((x - open[p]) * dx + (y - open[p + 1]) * dy + (z - open[p + 2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
      rim = Math.min(rim, Math.hypot(x - open[p] - dx * along, y - open[p + 1] - dy * along, z - open[p + 2] - dz * along));
    }
    look[i * 2] = shade[i]; look[i * 2 + 1] = rim;
  }
  const share = (geometry: THREE.BufferGeometry) => {
    geometry.setAttribute("position", new THREE.BufferAttribute(open, 3));
    geometry.setAttribute("normal", normal);
    geometry.setAttribute("shut", new THREE.BufferAttribute(shut, 3));
    geometry.setAttribute("shutNormal", normals(shut));
    geometry.setAttribute("look", new THREE.BufferAttribute(look, 2));
    return geometry;
  };
  share(face).setIndex(triangles);
  const lines = share(new THREE.BufferGeometry()).setIndex(net);
  const dots = share(new THREE.BufferGeometry()).setIndex(Array.from({ length: points }, (_, i) => i));
  return { face, lines, dots, dispose() { face.dispose(); lines.dispose(); dots.dispose(); } };
}

export function buildFace() {
  const base = landmarks();
  return finish(refine(refine(base)), base.open.length / 3);
}

/** Another invented face for the register: the same landmarks in other proportions. */
export function buildStranger(seed: number) {
  const random = seeded(seed * 97 + 13);
  const r = () => random() * 2 - 1;
  const width = 1 + r() * 0.07, jaw = r() * 0.12, nose = r() * 0.24, depth = 1 + r() * 0.16, tall = r() * 0.07, lips = r() * 0.2, brow = r() * 0.07, cheek = r() * 0.07;
  const base = landmarks();
  for (const points of [base.open, base.shut]) for (let i = 0; i < points.length; i += 3) {
    const x = points[i], y = points[i + 1], z = points[i + 2];
    const near = (cx: number, cy: number, sx: number, sy: number) => Math.exp(-(((Math.abs(x) - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
    points[i] = x * (width + jaw * THREE.MathUtils.smoothstep(-y, 0.2, 1.8) + nose * near(0, -0.1, 0.45, 0.3) + lips * 0.6 * near(0, -0.9, 0.6, 0.25));
    points[i + 1] = y * (1 + tall) + lips * 0.12 * near(0, -0.9, 0.6, 0.2) * Math.sign(y + 0.88);
    points[i + 2] = z * depth + nose * 0.35 * near(0, 0.1, 0.25, 0.4) + brow * near(0.6, EY + 0.35, 0.5, 0.2) + cheek * near(0.95, 0, 0.35, 0.4);
  }
  return finish(refine(base), 0);
}
