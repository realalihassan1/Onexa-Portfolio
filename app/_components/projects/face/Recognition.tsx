"use client";

import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { compositions } from "../compositions";
import { clamp, smooth } from "../maths";
import { useBuilt } from "../shapes";
import { FACE } from "./faceData";
import { buildFace, buildStranger } from "./geometry";
import { LAST, ROW, rowAt, shots, states } from "./story";

/** This project's place in the journey. */
const STOP = 4;
const VIEW_HEIGHT = 2 * 10 * Math.tan(THREE.MathUtils.degToRad(35 / 2));
/** The face is about this tall, in its own units. */
const TALL = 4;
const ENROLLED = 8;
/** Height of the words on small upright screens, in pixels from the bottom, at the steps that show the whole face. */
const WORDS: Record<number, number | undefined> = { 0: 390, 2: 340, 7: 376 };
const WHITE = "#e9e6e0";

/** How far a place belongs to one of the `regions` in story.ts, from 1. */
const parts = /* glsl */ `
  float belongs(vec3 p, float rim, float region) {
    float side = abs(p.x);
    float eye = 1. - smoothstep(.85, 1.05, length(vec2(side - ${FACE.eye[0]}, p.y - ${FACE.eye[1]}) / vec2(.5, .27)));
    if (region < 1.5) return smoothstep(.95, 1.02, p.y) * (1. - smoothstep(1.3, 1.4, p.y)) * smoothstep(.1, .2, side) * smoothstep(.1, .25, rim);
    if (region < 2.5) return eye;
    if (region < 3.5) { float half_ = .14 + .4 * smoothstep(.7, -.1, p.y); return (1. - smoothstep(half_ - .04, half_ + .06, side)) * smoothstep(-.36, -.28, p.y) * (1. - smoothstep(.8, .95, p.y)); }
    if (region < 4.5) return 1. - smoothstep(.88, 1.05, length(vec2(p.x, p.y + .9) / vec2(.7, .34)));
    return (1. - smoothstep(.45, .6, rim)) * (1. - smoothstep(-.1, .1, p.y));
  }
`;

const lighting = /* glsl */ `
  uniform vec3 uKey;
  uniform float uLight;
  uniform float uRim;
  // One hard lamp, a trace of light from the room, and an edge of light from behind, as in a sculptor's studio.
  vec3 lit(vec3 n, vec3 view, float open) {
    float key = dot(n, normalize(uKey));
    float lamp = pow(max(key * .94 + .06, 0.), 1.35);
    float gloss = pow(max(dot(n, normalize(normalize(uKey) + view)), 0.), 26.) * .16;
    float facing = max(dot(n, view), 0.);
    float behind = pow(1. - facing, 2.6) * smoothstep(-.1, .8, dot(n, normalize(vec3(.72, .4, -.35))) + .25);
    vec3 plaster = vec3(.62, .59, .55);
    return plaster * (lamp * uLight * open + .012 * uLight) + vec3(1., .97, .92) * gloss * uLight * open + vec3(.62, .68, .78) * behind * uRim * .6;
  }
`;

const vertexShader = /* glsl */ `
  attribute vec3 shut;
  attribute vec3 shutNormal;
  attribute vec2 look;
  uniform float uShut;
  uniform float uLift;
  uniform float uSize;
  uniform float uMap;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec2 vLook;
  void main() {
    vec3 n = normalize(mix(normal, shutNormal, uShut));
    vPlace = mix(position, shut, uShut) + n * uLift;
    vLook = look;
    vNormal = normalize(normalMatrix * n);
    vec4 seen = modelViewMatrix * vec4(vPlace, 1.);
    vView = normalize(-seen.xyz);
    gl_Position = projectionMatrix * seen;
    // A point arrives a little large, then settles.
    float since = vPlace.z - mix(1.3, -1.35, uMap);
    gl_PointSize = uSize * (1. + 1.6 * exp(-max(since, 0.) * 9.));
  }
`;

const surface = /* glsl */ `
  ${lighting}
  uniform float uMap;
  uniform float uLines;
  uniform float uRegion;
  uniform float uOnly;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec2 vLook;
  ${parts}
  float grain(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  void main() {
    vec3 n = normalize(vNormal);
    float hollow = clamp(1. - vLook.x * 1.7, .5, 1.12);
    vec3 color = lit(n, vView, hollow) * hollow;
    color *= 1. + (.06 * grain(vPlace * 70.) - .03) * (1. - uOnly);
    // The depth of the face, read from the tip of the nose backwards.
    float plane = mix(1.3, -1.35, uMap);
    float level = vPlace.z * 13.;
    float line = 1. - smoothstep(.6, 1.6, abs(fract(level) - .5) / max(fwidth(level), .0001));
    float read = smoothstep(plane, plane + .05, vPlace.z);
    float front = exp(-pow((vPlace.z - plane) / .018, 2.)) * step(.01, uMap) * step(uMap, .99);
    color += vec3(.5, .56, .66) * (line * read * .2 * (1. - uOnly) + front * .8) * uLines;
    float chosen = uRegion > .5 ? belongs(vPlace, vLook.y, uRegion) : 0.;
    color += vec3(.24, .27, .32) * chosen * uLines * (.35 + .65 * max(n.z, 0.));
    // Up close the lamp narrows to the eye that is being measured.
    color *= mix(1., 1. - smoothstep(.5, 1.12, length((vPlace.xy - vec2(${FACE.eye[0]}, ${FACE.eye[1]})) * vec2(1., .8))), uOnly);
    // The outline sinks into the dark, most of all at the brow, so that it never ends like a mask.
    color *= smoothstep(.0, mix(.5, 1.05, smoothstep(.6, 1.7, vPlace.y)), vLook.y);
    // Unlit, it is the darkness of the space itself.
    gl_FragColor = vec4(color + vec3(.0024, .0033, .007), 1.);
    #include <colorspace_fragment>
  }
`;

const marking = /* glsl */ `
  uniform float uMap;
  uniform float uLines;
  uniform float uRegion;
  uniform float uOnly;
  uniform float uAlpha;
  uniform vec3 uColor;
  uniform bool uRound;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec2 vLook;
  ${parts}
  void main() {
    if (uRound && length(gl_PointCoord - .5) > .5) discard;
    float read = smoothstep(0., .1, vPlace.z - mix(1.3, -1.35, uMap));
    float chosen = uRegion > .5 ? mix(.3, 1.5, belongs(vPlace, vLook.y, uRegion)) : 1.;
    // Up close, only the eye is still being measured.
    float eye = vPlace.x > 0. ? belongs(vPlace, vLook.y, 2.) : 0.;
    float alpha = read * uLines * chosen * mix(1., eye, uOnly) * uAlpha * smoothstep(-.05, .35, vNormal.z);
    gl_FragColor = vec4(uColor, alpha);
    #include <colorspace_fragment>
  }
`;

const eyeSurface = /* glsl */ `
  ${lighting}
  uniform float uOnly;
  uniform float uShut;
  uniform bool uOther;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec3 n = normalize(vNormal);
    // Inlaid like the eyes of a bronze: a dark stone iris, a darker pupil and one reflection of the lamp.
    float from = length(vPlace.xy - vec2(0., .012)) / ${FACE.eye[3].toFixed(3)};
    float iris = 1. - smoothstep(.41, .45, from);
    float angle = atan(vPlace.y - .012, vPlace.x);
    float fibres = .8 + .2 * sin(angle * 34. + sin(angle * 9.) * 2.);
    vec3 base = lit(n, vView, 1.);
    vec3 color = mix(base * .4, base * mix(.03, .26 * fibres, smoothstep(.15, .2, from)) * (1. - .55 * smoothstep(.33, .43, from)), iris);
    color += vec3(.9, .88, .84) * uLight * smoothstep(.03, .016, length(vPlace.xy - vec2(-.05, .062)));
    // The upper lid shades the eye, and the corners lie deeper.
    float lid = mix(.135, -.07, uShut);
    color *= mix(.12, 1., smoothstep(lid + .01, lid - .085, vPlace.y)) * smoothstep(.36, .12, abs(vPlace.x));
    if (uOther) color *= 1. - uOnly;
    gl_FragColor = vec4(color + vec3(.0024, .0033, .007), 1.);
    #include <colorspace_fragment>
  }
`;
const eyeVertex = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vPlace = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 seen = modelViewMatrix * vec4(position, 1.);
    vView = normalize(-seen.xyz);
    gl_Position = projectionMatrix * seen;
  }
`;

const wallFragment = /* glsl */ `
  uniform vec2 uAt;
  uniform float uGlow;
  varying vec3 vPlace;
  void main() {
    float d = length((vPlace.xy - uAt) / vec2(5.2, 4.2));
    gl_FragColor = vec4(vec3(.03, .0285, .027) * pow(max(1. - d, 0.), 1.6) * uGlow, 1.);
    #include <colorspace_fragment>
  }
`;

type Look = { key: THREE.Vector3; light: { value: number }; rim: { value: number }; shut: { value: number } };
function createLook(): Look { return { key: new THREE.Vector3(-1, 0.5, 0.5), light: { value: 0 }, rim: { value: 0 }, shut: { value: 0 } }; }

function createMaterials(look: Look, marks: boolean) {
  const shared = { uKey: { value: look.key }, uLight: look.light, uRim: look.rim, uShut: look.shut, uMap: { value: 0 }, uLines: { value: 0 }, uRegion: { value: 0 }, uOnly: { value: 0 } };
  const skin = new THREE.ShaderMaterial({ vertexShader, fragmentShader: surface, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2, uniforms: { ...shared, uLift: { value: 0 }, uSize: { value: 1 } } });
  const [left, right] = [true, false].map((other) => new THREE.ShaderMaterial({ vertexShader: eyeVertex, fragmentShader: eyeSurface, uniforms: { ...shared, uOther: { value: other } } }));
  const mark = (alpha: number, round: boolean) => new THREE.ShaderMaterial({ vertexShader, fragmentShader: marking, transparent: true, depthWrite: false, uniforms: { ...shared, uLift: { value: 0.006 }, uSize: { value: 4 }, uAlpha: { value: alpha }, uColor: { value: new THREE.Color(round ? "#ffffff" : "#b9c4d6") }, uRound: { value: round } } });
  const net = marks ? mark(0.34, false) : null, dots = marks ? mark(0.95, true) : null;
  return { shared, skin, eyes: [left, right], net, dots, dispose() { [skin, left, right, net, dots].forEach((item) => item?.dispose()); } };
}

type Props = {
  journey: RefObject<number>;
  /** The eased step, 0 to 7. */
  step: RefObject<number>;
  /** The chosen part of the face, from 1, or 0. */
  region: RefObject<number>;
  /** What the recording shows at the moment, as an index of `states`. */
  status: RefObject<number>;
  /** The recognition frame: an element that is laid over whatever the software would be looking at. */
  frame: RefObject<HTMLDivElement | null>;
  clock: RefObject<number>;
  sway: RefObject<{ sx: number; sy: number }>;
  reducedMotion: boolean;
};

type Box = [left: number, top: number, width: number, height: number];
const between = (a: number, b: number, t: number) => a + (b - a) * t;
const point = new THREE.Vector3();
const from = new THREE.Vector3(), to = new THREE.Vector3();
const ink = new THREE.Color(), next = new THREE.Color();
/** Where the face looks when a part of it is chosen. */
const turns: [number, number][] = [[0, 0], [0, 0.24], [0.2, 0.08], [-0.75, 0], [0.12, -0.12], [-0.5, -0.24]];
const eyes = [-1, 1].map((side) => [side * FACE.eye[0], FACE.eye[1], FACE.eye[2]] as [number, number, number]);

/** Face Recognition: a sculpted face that is lit, measured, asked to blink, and then found again among the others. */
export default function Recognition({ journey, step, region, status, frame, clock, sway, reducedMotion }: Props) {
  const root = useRef<THREE.Group>(null);
  const strangers = useRef<(THREE.Group | null)[]>([]);
  const wall = useRef<THREE.ShaderMaterial>(null);
  const turn = useRef<[number, number]>([0, 0]);
  const chosen = useRef(0);
  const shown = useRef("");
  const face = useBuilt(buildFace);
  const look = useMemo(createLook, []);
  const materials = useBuilt(() => createMaterials(look, true));
  const others = useBuilt(() => {
    const list = Array.from({ length: ENROLLED }, (_, i) => {
      if (i === ROW) return null;
      const own = createLook();
      return { look: own, shape: buildStranger(i + 1), materials: createMaterials(own, false) };
    });
    return { list, dispose() { list.forEach((item) => { item?.shape.dispose(); item?.materials.dispose(); }); } };
  });
  const wallUniforms = useMemo(() => ({ uAt: { value: new THREE.Vector2() }, uGlow: { value: 0 } }), []);
  /** Some of the landmarks: enough to know how much of the screen the face covers. */
  const sample = useMemo(() => {
    const position = face.face.getAttribute("position");
    return Array.from({ length: 117 }, (_, i) => new THREE.Vector3().fromBufferAttribute(position, i * 4));
  }, [face]);

  useFrame(({ size, camera, gl }, delta) => {
    const group = root.current, cover = frame.current;
    if (!group) return;
    const offset = journey.current - STOP;
    if (Math.abs(offset) >= 0.97) { if (cover) cover.style.visibility = "hidden"; return; }
    const wide = size.width >= 1024;
    const low = !wide && size.height < 520 && size.width > size.height;
    const set = shots[wide ? "desktop" : low ? "sideways" : "stacked"];
    const now = clamp(step.current, 0, LAST);
    const k = Math.min(Math.floor(now), LAST - 1), t = now - k;
    const width = (VIEW_HEIGHT * size.width) / size.height;
    const pace = reducedMotion ? 1 : 1 - Math.exp(-4 * Math.min(delta, 0.05));
    const time = clock.current;
    const stage = cover?.offsetParent?.getBoundingClientRect();
    /** A marked element of the page, in pixels of the stage. */
    const element = (name: string): Box | null => {
      const box = cover?.parentElement?.querySelector(`[data-seen="${name}"]`)?.getBoundingClientRect();
      return box && stage && box.width ? [box.left - stage.left, box.top - stage.top, box.width, box.height] : null;
    };
    const list = now > 4.4 ? element("roster") : null;

    /** Where each enrolled face stands: on the wall at step 5, at its own row of the register at step 6. */
    const slot = (i: number, at: number): [number, number, number] => {
      const column = i % 4, row = Math.floor(i / 4);
      if (at < 6) {
        const cell = wide ? Math.min(width * 0.125, 1.5) : low ? width * 0.1 : Math.min(width * 0.22, 1.35);
        const x = wide ? width * 0.21 : low ? width * 0.23 : 0, y = wide ? 0.02 : low ? -VIEW_HEIGHT * 0.09 : VIEW_HEIGHT * 0.15;
        return [x + (column - 1.5) * cell, y + (0.5 - row) * cell * 1.42, (cell * 1.14) / TALL];
      }
      if (wide && list) {
        const unit = VIEW_HEIGHT / size.height, high = (list[3] * 46.8) / 474;
        return [(list[0] - high * 0.95 - size.width / 2) * unit, (size.height / 2 - list[1] - rowAt(i) * list[3]) * unit, (high * 0.86 * unit) / TALL];
      }
      const cell = Math.min(low ? width * 0.05 : width * 0.112, 0.6);
      return [(low ? width * 0.23 : 0) + (i - 3.5) * cell, low ? VIEW_HEIGHT * 0.215 : VIEW_HEIGHT * 0.255, (cell * 1.05) / TALL];
    };
    const fit = wide ? Math.min(1, width / 9.6) : low ? 1 : Math.min(1.25, width / 2.95);
    const pose = (at: number) => {
      const shot = set[at];
      const [x, y, scale] = at === 5 || at === 6 ? slot(ROW, at) : [(shot.at[0] * width) / 2, (shot.at[1] * VIEW_HEIGHT) / 2, shot.size * fit];
      // On upright small screens the face fills whatever the words leave free above them.
      const taken = !wide && !low ? WORDS[at] : undefined;
      if (taken) {
        const room = Math.max(size.height - taken - (size.width >= 640 ? 160 : 104), 110);
        return { shot, x, y: (0.5 - (88 + room / 2) / size.height) * VIEW_HEIGHT, scale: Math.min(scale, ((room / size.height) * VIEW_HEIGHT) / (TALL * 1.06)) };
      }
      return { shot, x, y, scale };
    };
    const a = pose(k), b = pose(k + 1);
    const mix = (read: (item: typeof a) => number) => between(read(a), read(b), t);

    // A chosen part is turned towards the visitor.
    const mapped = smooth(1 - Math.abs(now - 2) * 2.2);
    const part = turns[region.current] ?? turns[0];
    turn.current[0] += (part[0] * mapped - turn.current[0]) * pace;
    turn.current[1] += (part[1] * mapped - turn.current[1]) * pace;
    chosen.current = region.current;

    const scale = Math.exp(between(Math.log(a.scale), Math.log(b.scale), t));
    const calm = clamp(1.6 - scale * 0.32, 0.15, 1);
    const yaw = mix((item) => item.shot.turn) + turn.current[0] + sway.current.sx * 0.16 * calm + Math.sin(time * 0.32) * 0.045 * calm + offset * 0.35;
    const pitch = mix((item) => item.shot.tilt) + turn.current[1] + sway.current.sy * 0.07 * calm;
    group.rotation.set(pitch, yaw, 0);
    group.scale.setScalar(scale);
    point.set(mix((item) => item.shot.on[0]), mix((item) => item.shot.on[1]), mix((item) => item.shot.on[2])).applyEuler(group.rotation).multiplyScalar(scale);
    group.position.set(mix((item) => item.x) - point.x, mix((item) => item.y) - point.y, -point.z);

    // Out of the dark: first an edge of light, then the lamp comes round to the front.
    const edge = smooth((offset + 0.62) / 0.3), lamp = smooth((offset + 0.42) / 0.4), leave = 1 - smooth((offset - 0.04) / 0.42);
    from.fromArray(a.shot.key); to.fromArray(b.shot.key);
    look.key.copy(from.lerp(to, t)).lerp(to.set(0.9, 0.5, -0.7), 1 - lamp).normalize();
    look.light.value = mix((item) => item.shot.light) * lamp * leave * 1.15;
    look.rim.value = mix((item) => item.shot.rim) * edge * leave;
    // Awake once lit. It blinks now and then, and plainly when asked to.
    const asked = smooth(1 - Math.abs(now - 3) * 2);
    const cycle = time % (asked > 0.5 ? 2.8 : 4.6), hold = asked > 0.5 ? 0.62 : 0.24;
    const blink = reducedMotion || cycle > hold ? 0 : smooth(1 - Math.abs(cycle / hold - 0.5) * 2.6 + 0.35);
    const rest = [0.3, 0.3, 0.3, 0.02, 0.3, 1, 1, 0.3];
    look.shut.value = Math.max(blink, between(rest[k], rest[k + 1], t), 1 - smooth((offset + 0.3) / 0.22), smooth((offset - 0.05) / 0.2));

    const { shared, dots } = materials;
    shared.uMap.value = smooth((now - 1.35) / 0.62);
    shared.uLines.value = smooth((now - 1.3) / 0.2) * (1 - smooth((now - 3.3) / 0.3));
    shared.uOnly.value = smooth((now - 2.2) / 0.6) * (1 - smooth((now - 3.8) / 0.2));
    shared.uRegion.value = mapped > 0.3 ? chosen.current : 0;
    if (dots) dots.uniforms.uSize.value = gl.getPixelRatio() * between(wide ? 3.6 : 3, 6.5, smooth(now - 2));
    group.visible = look.light.value + look.rim.value > 0.004;

    wallUniforms.uAt.value.set(mix((item) => item.x), mix((item) => item.y));
    wallUniforms.uGlow.value = edge * leave * (now > 3 && now < 5 ? Math.abs(now - 4) : 1);

    // The others: present, but not recognised.
    const together = smooth((now - 4.45) / 0.5) * (1 - smooth((now - 6.12) / 0.4)) * leave;
    others.list.forEach((other, i) => {
      const person = strangers.current[i];
      if (!person || !other) return;
      person.visible = together > 0.004;
      if (!person.visible) return;
      const [x, y, s] = slot(i, 5), [x2, y2, s2] = slot(i, 6), way = smooth((now - 5.06) / 0.88);
      person.position.set(between(x, x2, way), between(y, y2, way), 0);
      person.scale.setScalar(between(s, s2, way));
      person.rotation.set(sway.current.sy * 0.05, sway.current.sx * 0.12 + Math.sin(time * 0.3 + i) * 0.05, 0);
      other.look.key.set(-0.6, 0.55, 0.6).normalize();
      other.look.light.value = together * between(0.13, 0.4, way);
      other.look.rim.value = together * 0.34;
      other.look.shut.value = 1;
    });

    if (!cover || !stage) return;
    group.updateMatrixWorld(true);
    const bounds = (points: THREE.Vector3[], pad: number): Box => {
      let left = 1e6, top = 1e6, right = -1e6, bottom = -1e6;
      for (const item of points) {
        point.copy(item).applyMatrix4(group.matrixWorld).project(camera);
        const x = (point.x / 2 + 0.5) * size.width, y = (0.5 - point.y / 2) * size.height;
        left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
      const extra = (bottom - top) * pad;
      return [left - extra, top - extra, right - left + extra * 2, bottom - top + extra * 2];
    };
    const whole = bounds(sample, 0.02);
    const target = (at: number): Box => {
      if (at === 3) return bounds([new THREE.Vector3(0.3, 0.98, 0.35), new THREE.Vector3(1.18, 0.98, 0.2), new THREE.Vector3(0.3, 0.46, 0.35), new THREE.Vector3(1.18, 0.46, 0.2)], 0.1);
      if (at === 4) return element("recording") ?? whole;
      if (at === 6 && list) { const high = (list[3] * 46.8) / 474; return [list[0] + list[2] * 0.014, list[1] + rowAt(ROW) * list[3] - high / 2, list[2] * 0.972, high]; }
      return whole;
    };
    // At rest the frame is on its subject; on the way it travels.
    let box = target(k).map((value, i) => between(value, target(k + 1)[i], t)) as Box;
    if (offset < 0) {
      const wideOpen: Box = [size.width * 0.04, size.height * 0.13, size.width * 0.92, size.height * 0.72], close = smooth((offset + 0.7) / 0.62);
      box = wideOpen.map((value, i) => between(value, box[i], close)) as Box;
    } else if (offset > 0) {
      // It lets go of the face, and goes to find the next project.
      const { at, scale: s } = compositions[STOP][wide ? "desktop" : "stacked"], high = (size.height * 2.9 * s) / VIEW_HEIGHT, across = high * 2.15, go = smooth((offset - 0.06) / 0.5);
      const ahead: Box = [size.width * (0.5 + at[0] / 2) - across / 2, size.height * (0.5 - at[1] / 2) - high / 2, across, high];
      box = box.map((value, i) => between(value, ahead[i], go)) as Box;
    }
    const strength = [0.75, 0, 1, 1, 1, 1, 1, 0.75];
    const colors = [WHITE, WHITE, states[0].color, states[1].color, states[status.current].color, states[2].color, states[2].color, WHITE];
    const alpha = (offset < 0 ? smooth((offset + 0.66) / 0.2) : 1 - smooth((offset - 0.68) / 0.2)) * between(strength[k], strength[k + 1], smooth(t));
    ink.set(colors[k]).lerp(next.set(colors[k + 1]), smooth((t - 0.3) / 0.4));
    cover.style.visibility = alpha > 0.01 ? "visible" : "hidden";
    cover.style.opacity = String(alpha);
    cover.style.transform = `translate3d(${box[0]}px, ${box[1]}px, 0)`;
    cover.style.width = `${box[2]}px`;
    cover.style.height = `${box[3]}px`;
    cover.style.setProperty("--ink", `#${ink.getHexString()}`);
    // The label belongs to a frame that has settled.
    const at = Math.round(now), label = offset > 0.08 || offset < -0.08 || Math.abs(now - at) > 0.16 ? "" : at === 2 ? states[0].name : at === 3 ? states[1].name : at === 5 ? states[2].name : "";
    if (label !== shown.current) {
      shown.current = label;
      const tag = cover.firstElementChild as HTMLElement;
      if (label) tag.textContent = label;
      tag.style.opacity = label ? "1" : "0";
    }
  });

  return <>
    <mesh position={[0, 0, -2.6]} renderOrder={-1}>
      <planeGeometry args={[26, 14]} />
      <shaderMaterial ref={wall} vertexShader={eyeVertex} fragmentShader={wallFragment} uniforms={wallUniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
    <group ref={root}>
      <mesh geometry={face.face} material={materials.skin} frustumCulled={false} />
      {eyes.map((at, i) => <mesh key={at[0]} position={at} material={materials.eyes[i]}><sphereGeometry args={[FACE.eye[3] * 0.985, 40, 28]} /></mesh>)}
      {materials.net && <lineSegments geometry={face.lines} material={materials.net} frustumCulled={false} renderOrder={1} />}
      {materials.dots && <points geometry={face.dots} material={materials.dots} frustumCulled={false} renderOrder={2} />}
    </group>
    {others.list.map((other, i) => other && <group key={i} ref={(node) => { strangers.current[i] = node; }} visible={false}>
      <mesh geometry={other.shape.face} material={other.materials.skin} frustumCulled={false} />
      {eyes.map((at, side) => <mesh key={at[0]} position={at} material={other.materials.eyes[side]}><sphereGeometry args={[FACE.eye[3] * 0.97, 20, 14]} /></mesh>)}
    </group>)}
  </>;
}
