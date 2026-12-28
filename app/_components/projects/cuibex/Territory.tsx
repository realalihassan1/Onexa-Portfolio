"use client";

import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { clamp, seeded, smooth } from "../maths";
import { useBuilt } from "../shapes";
import { above, LAST, places, shots, type Shot } from "./story";

type Props = {
  /** The eased place in the journey; this project is stop 3. */
  journey: RefObject<number>;
  /** The eased step of the story, 0 to 9. */
  step: RefObject<number>;
  /** The outreach channel chosen, or -1. */
  channel: RefObject<number>;
  clock: RefObject<number>;
  /** Where the pointer rests, eased, -1 to 1. */
  sway: RefObject<{ sx: number; sy: number }>;
};

const STOP = 3;
/** Side of the great cube whose top face carries the city. */
const SIDE = 22;
const GREEN = "#2f9e52", YELLOW = "#f2c020", RED = "#dc3340";
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before `from`, 1 after `to`. */
const during = (step: number, from: number, to: number) => smooth((step - from) / (to - from));

const dummy = new THREE.Object3D();
const shade = new THREE.Color();
function put(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, sx: number, sy = sx, sz = sx, turn = 0) {
  dummy.position.set(x, y, z);
  dummy.rotation.set(0, turn, 0);
  dummy.scale.set(sx, sy, sz);
  dummy.updateMatrix();
  mesh.setMatrixAt(i, dummy.matrix);
}

/* The businesses. Thirteen are followed from the city to their first email. */
const COUNT = 13;
const REVIEW = [1, 6], REJECTED = 10;
/** The last four come out of a directory; the rest are found on the map. */
const LISTED = 9;
const outcome = (i: number) => (i === REJECTED ? 2 : REVIEW.includes(i) ? 1 : 0);
const greens = Array.from({ length: COUNT }, (_, i) => i).filter((i) => outcome(i) === 0);
const BLOCK = 0.62;
/** The five facts of a record, plus what its website adds. */
const PLATES = 6;
const PAGE = 1.55;

const DRAWERS = { across: 4, down: 7, width: 0.82, height: 0.4 };
const opened = [5, 11, 18, 24];
const drawer = (n: number) => ({
  x: places.directory[0] + ((n % DRAWERS.across) - (DRAWERS.across - 1) / 2) * DRAWERS.width,
  y: 0.3 + (DRAWERS.down - 1 - Math.floor(n / DRAWERS.across)) * DRAWERS.height,
  z: places.directory[1],
});

type Spot = { x: number; y: number; z: number; size: number };
/** Where every business stands at each step. */
function journeys(): Spot[][] {
  const random = seeded(41);
  const [dx, dz] = places.discover, [wx, wz] = places.website, [ex, ez] = places.extract, [qx, qz] = places.qualify, [ox, oz] = places.outreach;
  return Array.from({ length: COUNT }, (_, i) => {
    const angle = i * 2.4 + 0.5, reach = 0.75 + Math.sqrt(i) * 0.85;
    const home = { x: dx + Math.cos(angle) * reach, z: dz + Math.sin(angle) * reach };
    const pull = drawer(opened[Math.max(0, i - LISTED)]);
    const found: Spot = i < LISTED ? { ...home, y: 1 + random() * 1.1, size: BLOCK } : { ...pull, size: 0.001 };
    const wait = (i / COUNT) * Math.PI * 2;
    const row = Math.floor(i / 5), column = i % 5;
    const lot: Spot = { x: ex + (column - 2) * 1.12, y: 0.06, z: ez + (row - 1) * 1.3, size: BLOCK };
    if (row === 2) lot.x = ex + (column - 1) * 1.12;
    const place = outcome(i), at = greens.indexOf(i);
    const sorted: Spot = place === 0 ? { x: qx + ((at % 5) - 2) * 0.86, y: 1.24, z: qz - 1.55 + Math.floor(at / 5) * 0.9, size: BLOCK }
      : place === 1 ? { x: qx + (i === REVIEW[0] ? -0.5 : 0.5), y: 0.66, z: qz + 0.42, size: BLOCK }
        : { x: qx, y: 0.14, z: qz + 1.75, size: BLOCK };
    const write: Spot = place === 0 ? { x: ox + ((at % 5) - 2) * 1.15, y: 0.06, z: oz + (Math.floor(at / 5) - 0.5) * 1.7, size: BLOCK } : sorted;
    return [
      i < LISTED ? { ...home, y: 0, size: BLOCK * 0.86 } : found,
      found,
      i < LISTED ? found : { ...pull, y: pull.y + 0.06, z: pull.z + 1.02, size: 0.44 },
      i === 0 ? { x: wx, y: 0.3, z: wz, size: PAGE } : { x: wx + Math.cos(wait) * 3.1, y: 0.02, z: wz + Math.sin(wait) * 3.1, size: BLOCK * 0.8 },
      lot, lot, sorted, write, write, write,
    ];
  });
}

/** The route from the first stage to the last, and round again to the start. */
function buildRoute() {
  const stops = [places.discover, places.directory, places.website, places.extract, places.qualify, places.outreach].map(([x, z]) => new THREE.Vector3(x, 0.05, z));
  return new THREE.CatmullRomCurve3(stops, false, "catmullrom", 0.6);
}

const arc = (from: [number, number], to: [number, number], start: number, lift: number) =>
  new THREE.QuadraticBezierCurve3(new THREE.Vector3(from[0], start, from[1]), new THREE.Vector3((from[0] + to[0]) / 2, lift, (from[1] + to[1]) / 2), new THREE.Vector3(to[0], 0.55, to[1]));

/** Businesses that the emails travel to. */
const recipients: [number, number][] = [[-8.8, -7.6], [-3.4, -8.8], [3.6, -8.9], [8.8, -6.4], [9.2, -0.2], [9, 5.8], [5.4, 9], [-0.4, 9.4], [-9.2, 0.4], [-0.6, 0.2]];
const sources: [number, number][] = [places.discover, places.directory, places.website, [-9, 8.8]];

/** A page of the unfolded website, or a letter: bars where the words would be. */
function drawPage(kind: "page" | "letter", seed: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 256; canvas.height = kind === "page" ? 256 : 340;
  const pen = canvas.getContext("2d")!;
  const random = seeded(seed);
  pen.fillStyle = "#f3f6fa"; pen.fillRect(0, 0, canvas.width, canvas.height);
  const bar = (x: number, y: number, w: number, h: number, colour: string) => { pen.fillStyle = colour; pen.fillRect(x, y, w, h); };
  if (kind === "page") {
    bar(0, 0, 256, 26, "#16385f"); bar(16, 10, 44, 6, "#dfe8f3"); bar(176, 10, 64, 6, "#7f9bbd");
    bar(20, 48, 120 + random() * 60, 14, "#1d3d63");
    if (seed % 2) bar(20, 78, 216, 62, "#c8d4e2");
    for (let y = seed % 2 ? 158 : 84; y < 236; y += 17) bar(20, y, 110 + random() * 106, 7, "#a9b8ca");
    if (seed % 3 === 0) { bar(14, 184, 5, 24, GREEN); bar(24, 187, 190, 7, GREEN); bar(24, 201, 128, 7, GREEN); }
  } else {
    bar(24, 30, 140, 13, "#1d3d63"); bar(24, 58, 208, 2, "#c8d4e2");
    for (let y = 82, n = 0; y < 250; y += 17, n++) if (n % 4 !== 3) bar(24, y, 120 + random() * 88, 7, "#a9b8ca");
    bar(24, 276, 84, 8, "#6f87a5"); bar(24, 294, 62, 7, "#a9b8ca");
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** A square with round corners, like the faces of the CUIBEX mark. */
function buildFace(size: number, radius: number, depth: number) {
  const h = size / 2;
  const outline = new THREE.Shape();
  outline.moveTo(-h + radius, -h);
  outline.lineTo(h - radius, -h); outline.quadraticCurveTo(h, -h, h, -h + radius);
  outline.lineTo(h, h - radius); outline.quadraticCurveTo(h, h, h - radius, h);
  outline.lineTo(-h + radius, h); outline.quadraticCurveTo(-h, h, -h, h - radius);
  outline.lineTo(-h, -h + radius); outline.quadraticCurveTo(-h, -h, -h + radius, -h);
  const face = new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 10 });
  face.translate(0, 0, -depth - 0.12);
  return face;
}

function build() {
  const route = buildRoute();
  const lanes = route.getSpacedPoints(220);
  const random = seeded(7);
  const clearings: [[number, number], number][] = [[places.directory, 2.5], [places.website, 3.5], [places.extract, 3.3], [places.qualify, 3], [places.outreach, 3.3]];
  const homes = journeys().slice(0, LISTED).map((spots) => spots[0]);
  const city: { x: number; z: number; height: number; tone: number }[] = [];
  for (let row = 0; row < 29; row++) for (let column = 0; column < 29; column++) {
    const x = (column - 14) * 0.7, z = (row - 14) * 0.7;
    const height = 0.12 + random() ** 2.4 * 0.95, tone = 0.72 + random() * 0.5, kept = random() > 0.07;
    // Streets, open ground for each stage, and the round corners of the face.
    if (!kept || clearings.some(([[px, pz], reach]) => Math.hypot(x - px, z - pz) < reach)) continue;
    if (lanes.some((point) => Math.hypot(x - point.x, z - point.z) < 0.55) || homes.some((home) => Math.hypot(x - home.x, z - home.z) < 0.62)) continue;
    if (Math.hypot(Math.max(0, Math.abs(x) - 7.6), Math.max(0, Math.abs(z) - 7.6)) > 2.5) continue;
    city.push({ x, z, height, tone });
  }
  const block = new RoundedBoxGeometry(1, 1, 1, 1, 0.06);
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const plate = new RoundedBoxGeometry(1, 1, 1, 1, 0.1);
  const face = buildFace(SIDE - 1.2, 3, 0.5);
  const inset = buildFace(SIDE - 4.6, 2.6, 0.3);
  const road = new THREE.TubeGeometry(route, 260, 0.055, 5);
  const outward = recipients.map((to) => new THREE.TubeGeometry(arc(places.outreach, to, 0.8, 3.2 + Math.hypot(to[0] - places.outreach[0], to[1] - places.outreach[1]) * 0.24), 72, 0.022, 5));
  const inward = sources.map((from) => new THREE.TubeGeometry(arc(from, places.outreach, 0.6, 1.8), 60, 0.045, 5));
  const pages = [3, 5, 8, 9, 11, 14].map((seed) => drawPage("page", seed));
  const letter = drawPage("letter", 2);
  const solid = (color: string, roughness = 0.62, metalness = 0.1) => new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.7 });
  /** The mark's own colours, which the shading may not dull. */
  const brand = (color: string) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.42, roughness: 0.75, envMapIntensity: 0.35 });
  const materials = {
    city: solid("#33496b", 0.6, 0.25), ground: solid("#0c1a30", 0.8), field: solid("#0a1528", 0.85),
    plates: solid("#ffffff", 0.42, 0.05), rack: solid("#1b3050", 0.6, 0.3), drawers: solid("#ffffff", 0.5, 0.1), stalks: solid("#8fa9cc", 0.5),
    red: brand("#e5434f"), redDark: brand("#c42531"), yellow: brand("#f8db58"), yellowDark: brand("#f2c20f"), core: solid("#050b16", 0.95),
    terraces: [solid("#1d5a35", 0.7), solid("#7a6420", 0.7), solid("#6d2430", 0.7)],
    road: new THREE.MeshBasicMaterial({ color: "#27405f" }), lit: new THREE.MeshBasicMaterial({ color: "#e8eef7" }),
    outward: new THREE.MeshBasicMaterial({ color: "#58c079", transparent: true, opacity: 0.75 }),
    inward: sources.map(() => new THREE.MeshBasicMaterial({ color: "#6d86a8" })),
    letters: solid("#ffffff", 0.75, 0), markers: solid(GREEN, 0.5), cover: solid("#dfe6ef", 0.5),
    pages: pages.map((map) => new THREE.MeshStandardMaterial({ map, roughness: 0.8, envMapIntensity: 0.5 })),
  };
  materials.letters.map = letter;
  return {
    route, city, unit, block, plate, face, inset, road, outward, inward, materials, spots: journeys(),
    flights: recipients.map((to) => arc(places.outreach, to, 0.8, 3.2 + Math.hypot(to[0] - places.outreach[0], to[1] - places.outreach[1]) * 0.24)),
    dispose() {
      [unit, block, plate, face, inset, road, ...outward, ...inward, ...pages, letter].forEach((item) => item.dispose());
      Object.values(materials).flat().forEach((item) => item.dispose());
    },
  };
}

const navy = { city: new THREE.Color("#33496b"), ground: new THREE.Color("#0c1a30"), field: new THREE.Color("#0a1528") };
const leaf = { city: new THREE.Color("#3c9a58"), ground: new THREE.Color("#3f9d57"), field: new THREE.Color("#1a6b38") };
const tones = { blank: new THREE.Color("#d5deea"), fact: new THREE.Color("#8aa1c0"), email: new THREE.Color("#ffffff"), extra: new THREE.Color("#4f8fd0"), closed: new THREE.Color("#55729c"), open: new THREE.Color("#e6edf6") };
const verdicts = [GREEN, YELLOW, RED].map((colour) => new THREE.Color(colour));
const idle = new THREE.Color("#6d86a8"), chosen = new THREE.Color(YELLOW);

/** A city of businesses on the top face of the CUIBEX cube. The view travels its route, one stage at a time, then draws back. */
export default function Territory({ journey, step: eased, channel, clock, sway }: Props) {
  const size = useThree((state) => state.size);
  const world = useBuilt(build);
  const { materials } = world;
  const root = useRef<THREE.Group>(null);
  const city = useRef<THREE.InstancedMesh>(null);
  const plates = useRef<THREE.InstancedMesh>(null);
  const stalks = useRef<THREE.InstancedMesh>(null);
  const drawers = useRef<THREE.InstancedMesh>(null);
  const markers = useRef<THREE.InstancedMesh>(null);
  const letters = useRef<THREE.InstancedMesh>(null);
  const website = useRef<THREE.Group>(null);
  const flaps = useRef<(THREE.Group | null)[]>([]);
  const lid = useRef<THREE.Group>(null);
  const terraces = useRef<(THREE.Mesh | null)[]>([]);
  const boundary = useRef<THREE.Group>(null);
  const lit = useRef<THREE.Mesh>(null);
  const drawn = useRef(false);
  const order = useMemo(() => Array.from({ length: COUNT }, (_, i) => ((i * 5) % COUNT) / COUNT), []);

  useLayoutEffect(() => {
    const mesh = city.current;
    if (!mesh) return;
    world.city.forEach(({ x, z, height, tone }, i) => { put(mesh, i, x, height / 2, z, 0.5, height, 0.5); mesh.setColorAt(i, shade.setScalar(tone)); });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [world]);

  useFrame(() => {
    if (!root.current || (drawn.current && !root.current.parent?.visible)) return;
    drawn.current = true;
    const step = eased.current;
    const offset = journey.current - STOP;
    const time = clock.current;

    /* The view */
    const height = 2 * 10 * Math.tan(THREE.MathUtils.degToRad(17.5));
    const width = (height * size.width) / size.height;
    const wide = size.width >= 1024;
    const layout = wide ? "desktop" : size.height < 520 && size.width > size.height ? "sideways" : "stacked";
    const k = Math.min(Math.floor(step), LAST - 1);
    const [a, b, t] = [shots[layout][k], shots[layout][k + 1], step - k];
    const from: Shot = above[layout === "stacked" ? "stacked" : "desktop"];
    const arriving = smooth((-offset - 0.06) / 0.78);
    const view = (pick: (shot: Shot) => number) => mix(mix(pick(a), pick(b), t), pick(from), arriving);
    // On stacked layouts the whole cube is fitted between the stages and the words, whose height hardly changes.
    const closing = layout === "stacked" && k === LAST - 1 ? t : 0;
    const room = Math.max(0.3, (size.height - 542) / size.height / 0.46);
    const fit = wide ? Math.min(1, width / 9.6) : mix(Math.min(1.5, width / 2.9), Math.min(1.3, room), closing);
    const scale = Math.exp(view((shot) => Math.log(shot.size))) * fit;
    const leaving = smooth(offset / 0.9);
    const turn = THREE.MathUtils.degToRad(view((shot) => shot.turn) + leaving * 70 + sway.current.sx * 2.4);
    const tilt = THREE.MathUtils.degToRad(view((shot) => shot.tilt) + sway.current.sy * 1.6);
    root.current.rotation.set(tilt, turn, 0);
    root.current.scale.setScalar(scale);
    dummy.position.set(view((shot) => shot.on[0]), view((shot) => shot.on[1]), view((shot) => shot.on[2])).multiplyScalar(-scale).applyEuler(root.current.rotation);
    root.current.position.copy(dummy.position);
    root.current.position.x += (view((shot) => shot.at[0]) * width) / 2 - leaving * 11;
    root.current.position.y += (mix(view((shot) => shot.at[1]), 282 / size.height, closing) * height) / 2 + leaving * 2.5;
    root.current.position.z -= leaving * 5;

    /* The city takes the cube's green as the view draws back. */
    const whole = during(step, LAST - 0.75, LAST);
    materials.city.color.lerpColors(navy.city, leaf.city, whole);
    materials.ground.color.lerpColors(navy.ground, leaf.ground, whole);
    materials.field.color.lerpColors(navy.field, leaf.field, whole);

    /* The businesses, each a record of five facts. */
    const apart = during(step, 3.3, 3.9) * (1 - during(step, 4.12, 4.85));
    const checked = during(step, 4.3, 4.9);
    const enriched = during(step, 4.55, 5);
    const judged = during(step, 5.45, 5.95);
    const unfolded = during(step, 2.62, 2.98) * (1 - during(step, 3.02, 3.4));
    const body = plates.current, posts = stalks.current;
    if (body && posts) {
      for (let i = 0; i < COUNT; i++) {
        const lead = i === 0 && k === 2 ? 0 : order[i] * 0.3;
        const moved = smooth((t - lead) / 0.7);
        const here = world.spots[i][k], next = world.spots[i][k + 1];
        const x = mix(here.x, next.x, moved), z = mix(here.z, next.z, moved), wideness = mix(here.size, next.size, moved);
        const hop = Math.min(1.8, Math.hypot(next.x - here.x, next.z - here.z) * 0.3) * Math.sin(moved * Math.PI);
        const base = mix(here.y, next.y, moved) + hop;
        const hidden = i === 0 && unfolded > 0.01;
        for (let j = 0; j < PLATES; j++) {
          const extra = j === PLATES - 1;
          const missing = j === 2 && outcome(i) !== 0 ? 1 - checked : 1;
          const present = hidden ? 0 : extra ? enriched : missing;
          const thick = (wideness / 5) * 0.93;
          // While apart, the facts hang loosely above one another.
          const loose = apart * wideness;
          const drift = Math.sin(i * 1.7 + j * 2.1) * loose * 0.13, slide = Math.cos(i * 2.3 + j * 1.3) * loose * 0.13;
          const lift = extra ? (1 - enriched) * 1.2 : 0;
          put(body, i * PLATES + j, x + drift, base + (j + 0.5) * (wideness / 5) + j * loose * 0.4 + lift, z + slide, Math.max(0.0001, wideness * present), Math.max(0.0001, thick * present * (extra ? 0.6 : 1)), Math.max(0.0001, wideness * present));
          const facts = Math.max(apart, during(step, 4, 4.4));
          shade.copy(tones.blank).lerp(extra ? tones.extra : j === 2 ? tones.email : tones.fact, extra ? 1 : facts).lerp(verdicts[outcome(i)], judged);
          body.setColorAt(i * PLATES + j, shade);
        }
        const standing = clamp(step) * (1 - during(step, 2, 2.4)) * (i < LISTED ? 1 : 0);
        put(posts, i, x, (base * standing) / 2, z, Math.max(0.0001, 0.035 * standing), Math.max(0.0001, base * standing), Math.max(0.0001, 0.035 * standing));
      }
      body.instanceMatrix.needsUpdate = true;
      posts.instanceMatrix.needsUpdate = true;
      if (body.instanceColor) body.instanceColor.needsUpdate = true;
    }
    if (boundary.current) {
      const searched = during(step, 0.15, 0.85);
      boundary.current.visible = searched > 0.01 && step < 2.4;
      boundary.current.scale.set(searched, 1, searched);
    }

    /* The directory opens only the drawers that hold a business website. */
    if (drawers.current) {
      const out = during(step, 1.35, 1.9) * (1 - during(step, 2.5, 3));
      for (let n = 0; n < DRAWERS.across * DRAWERS.down; n++) {
        const { x, y, z } = drawer(n);
        const pulled = opened.includes(n) ? out : 0;
        put(drawers.current, n, x, y, z + 0.16 + pulled * 0.92, DRAWERS.width - 0.07, DRAWERS.height - 0.07, 0.8);
        drawers.current.setColorAt(n, shade.copy(tones.closed).lerp(tones.open, pulled));
      }
      drawers.current.instanceMatrix.needsUpdate = true;
      if (drawers.current.instanceColor) drawers.current.instanceColor.needsUpdate = true;
    }

    /* One business opens into the pages of its website. */
    if (website.current) {
      website.current.visible = unfolded > 0.01;
      const fold = (1 - unfolded) * (Math.PI / 2);
      flaps.current.forEach((flap) => { if (flap) flap.rotation.z = fold; });
      if (lid.current) lid.current.rotation.z = fold;
    }

    /* Three levels for three outcomes. */
    [1.18, 0.6, 0.08].forEach((level, i) => {
      const terrace = terraces.current[i];
      if (!terrace) return;
      // The highest level sinks again once its businesses have gone to be written to.
      const raised = during(step, 5.2 + i * 0.08, 5.8 + i * 0.05) * (i === 0 ? 1 - during(step, 6.45, 6.95) : 1);
      terrace.visible = raised > 0.01;
      terrace.scale.y = Math.max(0.001, level * raised);
      terrace.position.y = (level * raised) / 2;
    });

    /* Letters rise from the qualified businesses, then travel. */
    const written = during(step, 6.45, 6.95), sent = during(step, 7.35, 7.9);
    const sheets = letters.current;
    if (sheets) {
      sheets.visible = written > 0.01;
      greens.forEach((company, n) => {
        const { x, z } = world.spots[company][7];
        const way = (time * 0.075 + n * 0.37) % 1;
        const flight = world.flights[n].getPoint(clamp(way));
        const grown = written * mix(1, 0.62 * Math.min(1, Math.sin(way * Math.PI) * 5), sent);
        const [w, h] = [mix(0.62, 0.95, sent) * grown, mix(0.84, 0.66, sent) * grown];
        put(sheets, n, mix(x, flight.x, sent), mix(BLOCK * 1.1 + 0.5 * written, flight.y, sent), mix(z, flight.z, sent), Math.max(0.0001, w), Math.max(0.0001, h), 0.02, 0.78);
      });
      sheets.instanceMatrix.needsUpdate = true;
    }
    if (markers.current) markers.current.visible = sent > 0.01;
    const count = world.outward[0].index!.count;
    world.outward.forEach((tube, n) => tube.setDrawRange(0, Math.floor((count / 30) * smooth((sent - n * 0.03) / 0.7)) * 30));
    world.inward.forEach((tube, n) => {
      const total = tube.index!.count;
      tube.setDrawRange(0, Math.floor((total / 30) * smooth((during(step, 7.1, 7.7) - n * 0.06) / 0.8)) * 30);
      materials.inward[n].color.lerpColors(idle, chosen, channel.current === n && step > 7.5 && step < 8.5 ? 1 : 0);
    });

    /* The route behind the visitor stays lit. */
    if (lit.current) {
      const reached = [0, 0, 0.2, 0.4, 0.6, 0.6, 0.8, 1, 1, 1];
      lit.current.geometry.setDrawRange(0, Math.floor(260 * mix(reached[k], reached[k + 1], t)) * 30);
    }
  });

  const [dx, dz] = places.discover, [rx, rz] = places.directory, [wx, wz] = places.website, [qx, qz] = places.qualify;
  const cover = (page: number) => [materials.cover, materials.cover, materials.pages[page], materials.cover, materials.cover, materials.cover];
  return <group ref={root}>
    {/* The cube, with the round faces and gaps of the mark. */}
    <mesh geometry={world.unit} material={materials.core} position={[0, -SIDE / 2 - 0.7, 0]} scale={SIDE - 1.6} />
    <mesh geometry={world.face} material={materials.ground} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.09, 0]} />
    <mesh geometry={world.inset} material={materials.field} rotation={[-Math.PI / 2, 0, 0]} position={[1.4, -0.02, 1.4]} />
    <group position={[0, -SIDE / 2, SIDE / 2]}>
      <mesh geometry={world.face} material={materials.red} /><mesh geometry={world.inset} material={materials.redDark} position={[1.7, 1.7, 0.16]} />
    </group>
    <group position={[SIDE / 2, -SIDE / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
      <mesh geometry={world.face} material={materials.yellow} /><mesh geometry={world.inset} material={materials.yellowDark} position={[-1.7, 1.7, 0.16]} />
    </group>

    <instancedMesh ref={city} args={[world.block, materials.city, world.city.length]} frustumCulled={false} />
    <mesh geometry={world.road} material={materials.road} scale={[1, 0.4, 1]} />
    <mesh ref={lit} material={materials.lit} scale={[1, 0.55, 1]}><tubeGeometry args={[world.route, 260, 0.06, 5]} /></mesh>

    {/* The area searched */}
    <group ref={boundary} position={[dx, 1.14, dz]}>
      {([[0, -3.1, 6.2, 0.05], [0, 3.1, 6.2, 0.05], [-3.1, 0, 0.05, 6.2], [3.1, 0, 0.05, 6.2]] as const).map(([x, z, w, d]) => <mesh key={`${x}${z}`} geometry={world.unit} material={materials.lit} position={[x, 0, z]} scale={[w, 0.05, d]} />)}
    </group>
    <instancedMesh ref={stalks} args={[world.unit, materials.stalks, COUNT]} frustumCulled={false} />
    <instancedMesh ref={plates} args={[world.plate, materials.plates, COUNT * PLATES]} frustumCulled={false} />

    {/* The directory */}
    <mesh geometry={world.block} material={materials.rack} position={[rx, 1.52, rz - 0.06]} scale={[3.62, 3.1, 0.95]} />
    <instancedMesh ref={drawers} args={[world.block, materials.drawers, DRAWERS.across * DRAWERS.down]} frustumCulled={false} />

    {/* The website */}
    <group ref={website} position={[wx, 0.3, wz]}>
      <mesh geometry={world.unit} material={cover(0)} scale={[PAGE, 0.04, PAGE]} />
      {[0, 1, 2, 3].map((side) => <group key={side} rotation={[0, (side * Math.PI) / 2, 0]}>
        <group ref={(node) => { flaps.current[side] = node; }} position={[PAGE / 2 + 0.03, 0, 0]}>
          <mesh geometry={world.unit} material={cover(side + 1)} position={[PAGE / 2, 0, 0]} scale={[PAGE, 0.04, PAGE]} />
          {side === 0 && <group ref={lid} position={[PAGE + 0.03, 0, 0]}><mesh geometry={world.unit} material={cover(5)} position={[PAGE / 2, 0, 0]} scale={[PAGE, 0.04, PAGE]} /></group>}
        </group>
      </group>)}
    </group>

    {/* The outcomes */}
    {([[-1.1, 4.7, 2.1], [0.42, 2.4, 0.95], [1.75, 1.4, 1]] as const).map(([z, w, d], i) => <mesh key={z} ref={(node) => { terraces.current[i] = node; }} geometry={world.block} material={materials.terraces[i]} position={[qx, 0, qz + z]} scale={[w, 1, d]} />)}

    {/* Outreach */}
    <instancedMesh ref={letters} args={[world.unit, materials.letters, greens.length]} frustumCulled={false} />
    <instancedMesh ref={(mesh) => { markers.current = mesh; if (mesh) { recipients.forEach(([x, z], i) => put(mesh, i, x, 0.3, z, 0.52)); mesh.instanceMatrix.needsUpdate = true; } }} args={[world.block, materials.markers, recipients.length]} frustumCulled={false} />
    {world.outward.map((tube, i) => <mesh key={i} geometry={tube} material={materials.outward} frustumCulled={false} />)}
    {world.inward.map((tube, i) => <mesh key={i} geometry={tube} material={materials.inward[i]} frustumCulled={false} />)}
  </group>;
}
