"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import {
  ARCHITECTURE_RADIUS, coreRings, createRibbons, createShell, createSparks, createStructure, FILAMENTS, moduleCentres, moduleDirections, MODULES, POINTS, type Structure,
} from "./onexShapes";
import { beats, morphAt, presenceAt, restAt, smooth } from "./onexTimeline";
import { useSceneWarmup } from "./useSceneWarmup";
import { getAdaptiveDpr } from "./useSceneVisibility";
import { useStudioReflections, type StudioPanel } from "./useStudioReflections";

type SceneProps = {
  /** Every shader is compiled: the scene can be drawn without a pause. */
  onReady: () => void;
  /** Screen heights scrolled through the stage. */
  scroll: RefObject<number>;
  reducedMotion: boolean;
  selected: number;
  onSelect: (index: number) => void;
  /** Number tags kept beside each module. */
  tags: RefObject<(HTMLElement | null)[]>;
};
type Props = Omit<SceneProps, "onReady"> & { active: boolean };

export const BACKGROUND = "#080B14";
const FOV = 35;
export const CAMERA_Z = 10;
const HALF_HEIGHT = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAMERA_Z;
export const TITLE_Z = -2.2;

/** Quiet studio: white softboxes for the highlights, one blue edge, a dark room between them. */
export const STUDIO: StudioPanel[] = [
  ["#ffffff", 13, [-4, 5, 4], [3.2, 1.3]],
  ["#dbe7fb", 6, [6, 1, 3], [0.5, 6]],
  ["#ffffff", 5, [-6, -1, 1], [0.4, 5]],
  ["#1677ff", 5, [4, -4, -3], [4, 2]],
  ["#00a8ff", 2.2, [-3, -5, 2], [4, 1]],
];

/**
 * One pose per beat: position as fractions of half the view (x right, y up) and size as a
 * fraction of the view height. The text layouts leave these areas free.
 */
type Pose = { x: number; y: number; size: number };
const WIDE: Pose[] = [
  { x: 0, y: 0.14, size: 0.24 }, { x: 0.44, y: 0, size: 0.29 }, { x: -0.44, y: -0.02, size: 0.29 }, { x: 0.52, y: -0.12, size: 0.46 }, { x: -0.4, y: 0.02, size: 0.3 },
  { x: 0.32, y: 0, size: 0.3 }, { x: 0, y: 0.18, size: 0.36 }, { x: 0.34, y: -0.04, size: 0.34 }, { x: 0.43, y: -0.02, size: 0.325 },
];
const STACKED: Pose[] = [
  { x: 0, y: 0.22, size: 0.2 }, { x: 0.2, y: 0.32, size: 0.21 }, { x: -0.2, y: 0.32, size: 0.21 }, { x: 0.35, y: 0.3, size: 0.3 }, { x: 0, y: 0.32, size: 0.21 },
  { x: 0, y: 0.22, size: 0.25 }, { x: 0, y: 0.24, size: 0.28 }, { x: 0, y: 0.28, size: 0.25 }, { x: 0, y: 0.36, size: 0.2 },
];
/** Height of the text under the scene at each beat, in pixels, on stacked layouts. */
const TEXT_BELOW = [250, 262, 200, 200, 290, 140, 140, 170, 400];
/** Largest radius of the shape at each beat, in orb radii: it grows as it unfolds. */
const EXTENT = [1.08, 1.08, 1.08, 1.08, 1.08, 1.9, 2.6, ARCHITECTURE_RADIUS, ARCHITECTURE_RADIUS];

function getPoses(width: number, height: number) {
  const aspect = width / height;
  const beside = height < 520 && aspect > 1;
  // The CSS breakpoint counts the scrollbar, while the canvas width does not.
  const stacked = window.innerWidth < 1024 && !beside;
  return (stacked ? STACKED : WIDE).map((pose, i) => {
    const place = beside ? { x: 0.5, y: -0.12, size: 0.34 } : pose;
    let size = Math.min(place.size, (stacked ? (i === 3 ? 0.6 : 0.43) : 0.27) * aspect);
    if (stacked && i !== 3) {
      // Keep clear of the navigation above and the text below, however short the screen is.
      const [top, bottom] = [100 / height, 1 - TEXT_BELOW[i] / height];
      size = Math.max(0.09, Math.min(size, (bottom - top) / 2));
      const centre = THREE.MathUtils.clamp((1 - place.y) / 2, top + size, Math.max(top + size, bottom - size));
      return { x: place.x * HALF_HEIGHT * aspect, y: (1 - centre * 2) * HALF_HEIGHT, scale: (size * 2 * HALF_HEIGHT) / EXTENT[i] };
    }
    return { x: place.x * HALF_HEIGHT * aspect, y: place.y * HALF_HEIGHT, scale: (size * 2 * HALF_HEIGHT) / EXTENT[i] };
  });
}

function circle(radius: number) {
  return new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => new THREE.Vector3(Math.cos((i / 48) * Math.PI * 2) * radius, Math.sin((i / 48) * Math.PI * 2) * radius, 0)), true);
}

const ease = (value: number) => { const t = THREE.MathUtils.clamp(value, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };

/* ---------- shaders ---------- */

/** Position of any point on any filament, blended through the four stages. */
const filamentPoint = /* glsl */ `
  uniform highp sampler2D uShape;
  uniform float uMorph, uTime, uYaw, uReach, uOrder, uFocus;
  uniform float uActive[${MODULES}];
  float ease(float t) { t = clamp(t, 0.0, 1.0); return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
  vec4 stageAt(int stage, int x, int f) { return texelFetch(uShape, ivec2(x, stage * ${FILAMENTS} + f), 0); }
  vec3 spinOrb(vec3 p) {
    float c = cos(uYaw), s = sin(uYaw);
    p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
    return vec3(p.x, p.y * 0.9394 + p.z * 0.3429, -p.y * 0.3429 + p.z * 0.9394);
  }
  float lit, dim;
  vec3 pointAt(float i, float f, float seed) {
    int x = int(mod(i, ${POINTS}.0));
    int y = int(f + 0.5);
    vec3 orb = stageAt(0, x, y).xyz;
    // Build With Purpose: the loose strands fall into measured levels.
    float r = length(orb);
    float level = orb.y / r;
    float snapped = mix(level, (floor(level * 4.0) + 0.5) / 4.0, uOrder * 0.92);
    orb = vec3(orb.xz * sqrt(max(0.0, 1.0 - snapped * snapped) / max(0.02, 1.0 - level * level)), snapped * r).xzy;
    // Think Beyond: strands reach out past the glass.
    orb *= 1.0 + uReach * 0.62 * pow(0.5 + 0.5 * sin(i / ${POINTS}.0 * 12.5664 + seed * 40.0 + uTime * 0.25), 7.0);
    vec3 p = spinOrb(orb);
    float toStrand = ease((uMorph - seed * 0.35) / 0.65);
    float toNetwork = ease((uMorph - 1.0 - seed * 0.35) / 0.65);
    float toFrame = ease((uMorph - 2.0 - seed * 0.35) / 0.65);
    vec4 network = stageAt(2, x, y);
    vec4 frame = stageAt(3, x, y);
    p = mix(p, spinOrb(stageAt(1, x, y).xyz), toStrand);
    p = mix(p, network.xyz, toNetwork);
    p = mix(p, frame.xyz, toFrame);
    float loose = toStrand * (1.0 - toFrame);
    p += loose * 0.075 * vec3(sin(uTime * 0.6 + p.y * 1.7), cos(uTime * 0.5 + p.z * 1.9), sin(uTime * 0.55 + p.x * 1.6));
    lit = frame.w < 0.0 ? 0.0 : uActive[int(frame.w + 0.5)] * network.w * toFrame;
    // While one category is open, the others step back.
    dim = frame.w < 0.0 ? 1.0 : 1.0 - 0.6 * uFocus * network.w * (1.0 - uActive[int(frame.w + 0.5)]);
    p.z += lit * 0.32;
    return p;
  }`;

const ribbonVertex = /* glsl */ `
  attribute vec4 aLook;
  attribute vec2 aExtra;
  uniform vec2 uScreen;
  uniform float uWidth;
  varying float vSide, vAlpha, vLit;
  ${filamentPoint}
  void main() {
    float i = position.x;
    vec3 before = pointAt(i + ${POINTS}.0 - 1.0, position.y, aExtra.y);
    vec3 after = pointAt(i + 1.0, position.y, aExtra.y);
    vec3 here = pointAt(i, position.y, aExtra.y);
    vec4 view = modelViewMatrix * vec4(here, 1.0);
    vec4 origin = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float unit = length(modelViewMatrix[0].xyz);
    vec4 clip = projectionMatrix * (view + vec4(0.0, 0.0, 0.03 * unit, 0.0));
    vec4 a = projectionMatrix * modelViewMatrix * vec4(before, 1.0);
    vec4 b = projectionMatrix * modelViewMatrix * vec4(after, 1.0);
    vec2 along = (b.xy / b.w - a.xy / a.w) * uScreen;
    along = dot(along, along) > 1e-6 ? normalize(along) : vec2(1.0, 0.0);
    float frame = ease((uMorph - 2.0) / 1.0);
    float width = max(0.72, mix(aLook.x, 0.62, frame * 0.8) * uWidth * (1.0 - 0.3 * clamp(uMorph, 0.0, 1.0)));
    clip.xy += vec2(-along.y, along.x) * position.z * width * 2.6 / uScreen * 2.0 * clip.w;
    gl_Position = clip;

    // The orb's own light: brighter in front, with slow pulses running along each strand.
    float depth = clamp((view.z - origin.z) / unit * 0.5 / (1.0 + uMorph * 0.6) + 0.5, 0.0, 1.0);
    float pulse = 0.5 + 0.5 * sin(aLook.z + i / ${POINTS}.0 * 6.2832 * aExtra.x + uTime * aLook.w * 2.0);
    pulse = pow(pulse, mix(4.0, 16.0, clamp(uMorph, 0.0, 1.0)));
    float base = mix(aLook.y, 0.55, clamp(uMorph, 0.0, 1.0));
    vAlpha = min(1.0, base * (0.2 + 0.8 * pow(depth, 1.2)) * (0.3 + 1.1 * pulse) * (1.0 + lit * 1.4)) * dim;
    vLit = lit;
    vSide = position.z;
  }`;

const ribbonFragment = /* glsl */ `
  varying float vSide, vAlpha, vLit;
  void main() {
    float d = abs(vSide);
    float core = 1.0 - smoothstep(0.1, 0.36, d);
    float halo = pow(1.0 - d, 2.0) * 0.26;
    vec3 color = vec3(0.84, 0.9, 1.0) * core + mix(vec3(0.05, 0.36, 1.0), vec3(0.05, 0.5, 1.0), vLit) * halo;
    gl_FragColor = vec4(color * vAlpha, 1.0);
    #include <colorspace_fragment>
  }`;

const sparkVertex = /* glsl */ `
  attribute vec2 aSpark;
  attribute vec3 aDust;
  uniform float uPixel, uNodes;
  varying float vAlpha, vWarm;
  ${filamentPoint}
  void main() {
    float seed = aSpark.y;
    float kind = position.z;
    float open = clamp(uMorph, 0.0, 1.0);
    float settled = ease(uMorph - 2.0);
    vec3 p;
    float size;
    lit = 0.0;
    dim = 1.0;
    if (kind < 0.5) {
      p = pointAt(position.x, position.y, aSpark.x);
      size = 0.05 + seed * 0.05;
      vAlpha = max(uNodes * 0.7, open) * (0.45 + 0.55 * pow(0.5 + 0.5 * sin(uTime * (0.6 + seed) + seed * 40.0), 2.0)) * (1.0 - settled * 0.35) * (1.0 + lit);
    } else if (kind < 1.5) {
      float at = mod(position.x + uTime * (6.0 + seed * 10.0), ${POINTS}.0);
      p = mix(pointAt(floor(at), position.y, aSpark.x), pointAt(floor(at) + 1.0, position.y, aSpark.x), fract(at));
      size = 0.045 + seed * 0.03;
      vAlpha = (0.25 + 0.75 * open) * (0.8 + lit);
    } else {
      p = spinOrb(aDust) * (1.0 + ease(uMorph) * (1.2 + seed * 2.6));
      p += open * 0.12 * vec3(sin(uTime * 0.3 + seed * 60.0), cos(uTime * 0.25 + seed * 30.0), 0.0);
      size = 0.02 + seed * seed * 0.035;
      vAlpha = (0.2 + 0.8 * (0.5 + 0.5 * sin(uTime * (0.8 + seed * 2.4) + seed * 50.0))) * mix(0.8, 0.35, open);
    }
    vAlpha *= dim;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    view.z += 0.04;
    gl_Position = projectionMatrix * view;
    gl_PointSize = max(1.5, size * length(modelViewMatrix[0].xyz) * uPixel / -view.z * (1.0 + 0.5 * open));
  }`;

const sparkFragment = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float core = 1.0 - smoothstep(0.12, 0.34, d);
    float halo = pow(max(0.0, 1.0 - d), 2.5) * 0.4;
    gl_FragColor = vec4((vec3(0.86, 0.93, 1.0) * core + vec3(0.04, 0.38, 1.0) * halo) * vAlpha, 1.0);
    #include <colorspace_fragment>
  }`;

/** Moves each piece of the shell: fitted sphere, drifting fragment, then a flat panel in its frame. */
const shellMotion = /* glsl */ `
  attribute vec3 aFlat, aFlatNormal, aCentre, aTarget, aPiece;
  uniform float uMorph, uTime, uYaw, uCrack, uShake, uFocus;
  uniform float uActive[${MODULES}];
  varying float vEdge, vGlow, vRim;
  float shellEase(float t) { t = clamp(t, 0.0, 1.0); return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
  vec3 shellSpin(vec3 p) {
    float c = cos(uYaw), s = sin(uYaw);
    p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
    return vec3(p.x, p.y * 0.9394 + p.z * 0.3429, -p.y * 0.3429 + p.z * 0.9394);
  }
  vec3 turnAround(vec3 p, vec3 axis, float angle) {
    float c = cos(angle), s = sin(angle);
    return p * c + cross(axis, p) * s + axis * dot(axis, p) * (1.0 - c);
  }`;

const shellPlacement = /* glsl */ `
  float seed = aPiece.x;
  float away = shellEase((uMorph - seed * 0.3) / 0.7);
  float gather = shellEase((uMorph - 1.0 - seed * 0.3) / 0.7);
  float settle = shellEase((uMorph - 2.0 - seed * 0.35) / 0.65);
  float flatten = shellEase((uMorph - 1.6 - seed * 0.3) / 1.0);
  float looseness = away * (1.0 - settle);
  vec3 axis = normalize(vec3(sin(seed * 71.0), cos(seed * 53.0), sin(seed * 37.0)));
  float tumble = looseness * (0.9 + seed * 2.4 + uTime * 0.12) + uCrack * (1.0 - away) * 0.1 * sin(seed * 90.0);
  vec3 centre = shellSpin(aCentre);
  vec3 outward = normalize(centre);
  // Thin gaps open first, with a fine tremor; only then do the pieces leave.
  centre += outward * uCrack * (0.02 + seed * 0.07);
  centre += uShake * 0.007 * vec3(sin(uTime * 41.0 + seed * 90.0), sin(uTime * 37.0 + seed * 50.0), sin(uTime * 43.0 + seed * 20.0));
  vec3 drift = outward * (1.7 + seed * 1.9) + 0.28 * vec3(sin(seed * 60.0), cos(seed * 45.0), sin(seed * 85.0));
  vec3 near = aTarget * 1.2 + 0.7 * vec3(sin(seed * 33.0), cos(seed * 77.0), sin(seed * 59.0));
  vec3 placed = mix(mix(mix(centre, drift, away), near, gather), aTarget, settle);
  placed += looseness * 0.07 * vec3(sin(uTime * 0.4 + seed * 20.0), cos(uTime * 0.36 + seed * 40.0), sin(uTime * 0.3 + seed * 60.0));
  float chosen = aPiece.y < -0.5 ? 0.0 : uActive[int(aPiece.y + 0.5)] * settle;
  placed.z += chosen * 0.32;
  float shrink = mix(1.0, 0.5 + seed * 0.3, looseness);
  vec3 localPoint = mix(shellSpin(position), aFlat, flatten) * shrink;
  vec3 objectNormal = normalize(turnAround(mix(shellSpin(normal), aFlatNormal, flatten), axis, tumble));
  vec3 shellPoint = placed + turnAround(localPoint, axis, tumble);
  vEdge = aPiece.z;
  // The cut sides of loose fragments stay quiet, so they read as glass rather than light.
  vRim = 1.0 - 0.6 * looseness;
  vGlow = uCrack * 0.35 + looseness * 0.2 + settle * 0.38 + chosen * 1.7;
  if (aPiece.y > -0.5) vGlow *= 1.0 - 0.55 * uFocus * (1.0 - uActive[int(aPiece.y + 0.5)]);`;

/* ---------- scene ---------- */

/** "ABOUT US" as light on the back wall, so the glass in front of it really refracts the letters. */
export function useTitle(stacked: boolean) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = stacked ? 1024 : 2048;
    canvas.height = stacked ? 1024 : 512;
    const map = new THREE.CanvasTexture(canvas);
    map.anisotropy = 4;
    return map;
  }, [stacked]);
  useEffect(() => {
    let cancelled = false;
    const canvas = texture.image as HTMLCanvasElement;
    const font = `600 100px ${getComputedStyle(document.body).fontFamily}`;
    const draw = () => {
      const context = canvas.getContext("2d");
      if (cancelled || !context) return;
      context.fillStyle = "#000";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#fff";
      context.textAlign = "center";
      context.textBaseline = "alphabetic";
      const lines = stacked ? ["ABOUT", "US"] : ["ABOUT US"];
      lines.forEach((line, i) => {
        context.font = font;
        context.letterSpacing = "-4px";
        const size = Math.min((canvas.width * 0.97) / context.measureText(line).width, stacked ? 3.4 : 9) * 100;
        context.font = font.replace("100px", `${size}px`);
        context.letterSpacing = `${-size * 0.04}px`;
        context.fillText(line, canvas.width / 2 - size * 0.02, stacked ? (i ? 960 : 300) : 256 + size * 0.36);
      });
      texture.needsUpdate = true;
    };
    document.fonts.load(font).then(draw, draw);
    return () => { cancelled = true; };
  }, [texture, stacked]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

const titleVertex = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const titleFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    float ink = texture2D(uMap, vUv).r;
    gl_FragColor = vec4(vec3(0.5, 0.58, 0.74) * ink * uAlpha * mix(0.22, 1.0, smoothstep(0.1, 0.95, vUv.y)), 1.0);
    #include <colorspace_fragment>
  }`;

export function createOrbUniforms(structure: Structure) {
  return {
    uShape: { value: structure.texture }, uMorph: { value: 0 }, uTime: { value: 0 }, uYaw: { value: 0.6 }, uReach: { value: 0 }, uOrder: { value: 0 },
    uCrack: { value: 0 }, uShake: { value: 0 }, uFocus: { value: 0 }, uNodes: { value: 0 }, uActive: { value: new Array<number>(MODULES).fill(0) },
    uScreen: { value: new THREE.Vector2(1, 1) }, uWidth: { value: 1 }, uPixel: { value: 1 },
  };
}

/** Glass, metal and light of the orb. Also used by the orb inside the hero globe. */
export function createOrbMaterials(rich: boolean, uniforms: ReturnType<typeof createOrbUniforms>, titleUniforms: Record<string, THREE.IUniform>) {
  const glass = new THREE.MeshPhysicalMaterial(rich
    ? { color: "#f2f7ff", roughness: 0, transmission: 1, thickness: 1, ior: 1.24, dispersion: 0.6, clearcoat: 1, clearcoatRoughness: 0.02, attenuationColor: "#6fa6ff", attenuationDistance: 3.5 }
    : { color: "#2c4a7c", roughness: 0.04, metalness: 0.2, transparent: true, depthWrite: false, clearcoat: 1 });
  glass.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${shellMotion}`)
      .replace("#include <beginnormal_vertex>", shellPlacement)
      .replace("#include <begin_vertex>", "vec3 transformed = shellPoint;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vEdge, vGlow, vRim;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.1, 0.42, 1.0) * smoothstep(0.93, 1.0, vEdge) * vGlow;\nfloat facing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);\ntotalEmissiveRadiance += vec3(0.09, 0.22, 0.52) * pow(1.0 - facing, 4.5) * vRim + vec3(0.003, 0.007, 0.019) * (0.6 + vGlow * 2.0);");
    // Without refraction, glass is told by its edges and highlights: keep the middle clear.
    if (!rich) shader.fragmentShader = shader.fragmentShader.replace("#include <tonemapping_fragment>", `
      gl_FragColor.a = clamp(0.1 + 0.55 * pow(1.0 - facing, 2.5) + smoothstep(0.93, 1.0, vEdge) * vGlow * 1.4 + dot(gl_FragColor.rgb, vec3(0.5)), 0.0, 0.92);
      #include <tonemapping_fragment>`);
  };
  const metal = new THREE.MeshStandardMaterial({ color: "#b4bfd0", metalness: 0.85, roughness: 0.3 });
  // Built here rather than in JSX, where the shared uniforms would be copied and stop updating.
  // Opaque on purpose: only opaque objects are seen, and refracted, through the glass.
  const light = (vertexShader: string, fragmentShader: string, own: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms: own, transparent: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  return { glass, metal, ribbons: light(ribbonVertex, ribbonFragment, uniforms), sparks: light(sparkVertex, sparkFragment, uniforms), wall: light(titleVertex, titleFragment, titleUniforms) };
}

function Universe({ scroll, reducedMotion, selected, onSelect, tags, onReady }: SceneProps) {
  const { size, gl } = useThree();
  const compact = window.innerWidth < 768;
  const beside = size.height < 520 && size.width > size.height;
  const stacked = window.innerWidth < 1024 && !beside;
  // Real refraction needs a second pass over the scene, so small or weak devices get simpler glass.
  const rich = !compact && getAdaptiveDpr()[0] === 1;
  const poses = useMemo(() => getPoses(size.width, size.height), [size.width, size.height]);
  const studio = useStudioReflections(STUDIO, "#060911");
  const title = useTitle(stacked);

  const structure = useMemo(() => createStructure(), []);
  const geometry = useMemo(() => ({
    ribbons: createRibbons(structure), sparks: createSparks(structure, compact), shell: createShell(),
    member: new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0), joint: new THREE.OctahedronGeometry(1),
    rings: coreRings.slice(0, 3).map(({ radius }) => new THREE.TubeGeometry(circle(radius + 0.035), 160, 0.018, 8, true)),
  }), [structure, compact]);
  const uniforms = useMemo(() => createOrbUniforms(structure), [structure]);
  const titleUniforms = useMemo(() => ({ uMap: { value: title }, uAlpha: { value: 0 } }), [title]);

  const material = useMemo(() => createOrbMaterials(rich, uniforms, titleUniforms), [rich, uniforms, titleUniforms]);

  useEffect(() => {
    [material.glass, material.metal].forEach((item) => { item.envMap = studio; item.needsUpdate = true; });
  }, [material, studio]);
  useEffect(() => () => Object.values(material).forEach((item) => item.dispose()), [material]);
  useEffect(() => () => { Object.values(geometry).flat().forEach((item) => item.dispose()); }, [geometry]);
  useEffect(() => () => structure.texture.dispose(), [structure]);
  useSceneWarmup("about", studio !== null, onReady);

  const root = useRef<THREE.Group>(null);
  const wall = useRef<THREE.Mesh>(null);
  const members = useRef<THREE.InstancedMesh>(null);
  const joints = useRef<THREE.InstancedMesh>(null);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const targets = useRef<(THREE.Mesh | null)[]>([]);
  const shown = useRef(scroll.current);
  const drift = useRef(new THREE.Vector2());
  const scratch = useMemo(() => ({ part: new THREE.Object3D(), a: new THREE.Vector3(), b: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) }), []);

  useFrame((state, rawDelta) => {
    if (!root.current) return;
    const delta = Math.min(rawDelta, 0.05);
    shown.current = reducedMotion ? restAt(scroll.current) : THREE.MathUtils.damp(shown.current, scroll.current, 9, delta);
    const s = Math.max(0, shown.current);
    const morph = morphAt(s);
    const time = reducedMotion ? 0 : state.clock.elapsedTime;
    const framed = smooth(morph - 2);

    // Travel between the poses, resting briefly at each one.
    let from = beats.length - 2;
    while (from > 0 && s < beats[from].at) from--;
    const step = smooth(((s - beats[from].at) / (beats[from + 1].at - beats[from].at) - 0.12) / 0.76);
    const [a, b] = [poses[from], poses[from + 1]];
    if (!reducedMotion) {
      drift.current.x = THREE.MathUtils.damp(drift.current.x, state.pointer.x, 2, delta);
      drift.current.y = THREE.MathUtils.damp(drift.current.y, state.pointer.y, 2, delta);
      uniforms.uYaw.value += delta * (0.16 + presenceAt(3, s) * 0.3) * (1 - smooth(morph - 1));
    }
    root.current.position.set(THREE.MathUtils.lerp(a.x, b.x, step), THREE.MathUtils.lerp(a.y, b.y, step), 0);
    root.current.scale.setScalar(THREE.MathUtils.lerp(a.scale, b.scale, step));
    root.current.rotation.set(
      framed * 0.12 - drift.current.y * 0.05,
      framed * (-0.42 + Math.sin(time * 0.16) * 0.1) + (1 - framed) * smooth(morph) * Math.sin(time * 0.14) * 0.25 + drift.current.x * 0.08, 0);

    uniforms.uMorph.value = morph;
    uniforms.uTime.value = time;
    uniforms.uReach.value = presenceAt(1, s);
    uniforms.uOrder.value = presenceAt(2, s);
    uniforms.uNodes.value = presenceAt(4, s);
    uniforms.uCrack.value = smooth((s - 4.3) / 0.5);
    uniforms.uShake.value = reducedMotion ? 0 : smooth((s - 4.25) / 0.25) * (1 - smooth(morph / 0.5));
    const explore = presenceAt(beats.length - 1, s);
    uniforms.uFocus.value = explore;
    for (let i = 0; i < MODULES; i++) uniforms.uActive.value[i] = reducedMotion ? (i === selected ? explore : 0) : THREE.MathUtils.damp(uniforms.uActive.value[i], i === selected ? explore : 0, 5, delta);
    uniforms.uScreen.value.set(size.width, size.height);
    uniforms.uWidth.value = THREE.MathUtils.clamp((root.current.scale.x / (2 * HALF_HEIGHT)) * size.height / 120, 0.7, 1.5) * (compact ? 0.75 : 1);
    uniforms.uPixel.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    // Thick glass while it is one body, thin sheets once it is panels.
    if (rich) material.glass.thickness = THREE.MathUtils.lerp(1, 0.12, smooth(morph / 1.2)) * root.current.scale.x;

    if (wall.current) {
      const left = smooth((s - 0.18) / 0.6);
      wall.current.visible = left < 1;
      wall.current.position.set(0, (poses[0].y / HALF_HEIGHT) * HALF_HEIGHT * (1 - TITLE_Z / CAMERA_Z) + left * 0.5, TITLE_Z - left * 3);
      titleUniforms.uAlpha.value = (1 - left) * (beside ? 0.14 : 1);
    }

    // Metal grows along the finished connections, from one joint to the next.
    const building = morph > 2.2;
    if (members.current && joints.current) {
      members.current.visible = joints.current.visible = building;
      if (building) {
        const settle = ease((morph - 2.175) / 0.65);
        const place = (node: (typeof structure.graph.nodes)[number], out: THREE.Vector3) => {
          out.lerpVectors(node.organic, node.precise, settle);
          out.z += uniforms.uActive.value[node.module] * node.weight * settle * 0.32;
        };
        const { part, a: start, b: end, up } = scratch;
        structure.graph.members.forEach(([one, two], i) => {
          const grown = ease((morph - 2.3 - ((i * 37) % 60) / 60 * 0.3) / 0.4);
          place(structure.graph.nodes[one], start);
          place(structure.graph.nodes[two], end);
          part.position.copy(start);
          end.sub(start);
          const length = end.length();
          part.quaternion.setFromUnitVectors(up, end.normalize());
          const thickness = 0.013 * Math.min(1, grown * 4);
          part.scale.set(thickness, length * grown, thickness);
          part.updateMatrix();
          members.current?.setMatrixAt(i, part.matrix);
        });
        part.quaternion.identity();
        structure.graph.nodes.forEach((node, i) => {
          place(node, part.position);
          part.scale.setScalar(0.04 * ease((morph - 2.25 - (i % 9) * 0.03) / 0.35));
          part.updateMatrix();
          joints.current?.setMatrixAt(i, part.matrix);
        });
        members.current.instanceMatrix.needsUpdate = joints.current.instanceMatrix.needsUpdate = true;
      }
    }
    rings.current.forEach((ring, i) => {
      if (!ring) return;
      const grown = ease((morph - 2.35 - i * 0.12) / 0.4);
      ring.visible = grown > 0;
      ring.geometry.setDrawRange(0, Math.floor(160 * grown) * 6 * 8);
    });

    root.current.updateMatrixWorld();
    for (let i = 0; i < MODULES; i++) {
      const target = targets.current[i];
      if (target) target.visible = explore > 0.9;
      const tag = tags.current[i];
      if (!tag) continue;
      tag.style.opacity = String(explore * (i === selected ? 1 : 0.55));
      if (explore <= 0) continue;
      const at = scratch.a.copy(moduleCentres[i]).addScaledVector(moduleDirections[i], 0.05);
      at.y += 0.68;
      root.current.localToWorld(at).project(state.camera);
      tag.style.transform = `translate3d(${((at.x + 1) / 2) * size.width}px, ${((1 - at.y) / 2) * size.height}px, 0) translate(-50%, -50%)`;
    }
  });

  const viewWidth = 2 * HALF_HEIGHT * (size.width / size.height) * (1 - TITLE_Z / CAMERA_Z);
  // The square two-line title must also start below the navigation.
  const titleRoom = (((1 - poses[0].y / HALF_HEIGHT) / 2) * size.height - 72) * 2;
  const titleWidth = viewWidth * (stacked ? Math.min(0.94, titleRoom / size.width) : 0.93);
  const setCursor = (cursor: string) => { gl.domElement.style.cursor = cursor; };

  return <>
    <color attach="background" args={[BACKGROUND]} />
    <directionalLight position={[-3, 5, 6]} intensity={1.6} color="#dbe8ff" />
    <mesh ref={wall} material={material.wall} renderOrder={-1}>
      <planeGeometry args={[titleWidth, titleWidth * (stacked ? 1 : 0.25)]} />
    </mesh>
    <group ref={root}>
      <mesh geometry={geometry.ribbons} material={material.ribbons} frustumCulled={false} renderOrder={1} />
      <points geometry={geometry.sparks} material={material.sparks} frustumCulled={false} renderOrder={2} />
      <mesh geometry={geometry.shell} material={material.glass} frustumCulled={false} />
      <instancedMesh ref={members} args={[geometry.member, material.metal, structure.graph.members.length]} frustumCulled={false} />
      <instancedMesh ref={joints} args={[geometry.joint, material.metal, structure.graph.nodes.length]} frustumCulled={false} />
      {geometry.rings.map((ring, i) => <mesh key={i} ref={(node) => { rings.current[i] = node; }} geometry={ring} material={material.metal} rotation={coreRings[i].turn} />)}
      {moduleCentres.map((centre, i) => (
        <mesh key={i} ref={(node) => { targets.current[i] = node; }} position={centre}
          onClick={(event) => { if (!targets.current[i]?.visible) return; event.stopPropagation(); onSelect(i); }}
          onPointerOver={() => { if (targets.current[i]?.visible) setCursor("pointer"); }} onPointerOut={() => setCursor("")}>
          <boxGeometry args={[1.15, 1.15, 1]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      ))}
    </group>
  </>;
}

export default function OneXWorld({ active, ...scene }: Props) {
  const [smoothEnough, setSmoothEnough] = useState(true);
  const [ready, setReady] = useState(false);
  const [lowest, highest] = getAdaptiveDpr();
  return <Canvas
    className="!absolute inset-0"
    style={{ touchAction: "pan-y", opacity: ready ? 1 : 0, transition: "opacity .7s ease-out" }}
    dpr={smoothEnough ? [lowest, Math.min(highest, 1.25)] : lowest}
    camera={{ position: [0, 0, CAMERA_Z], fov: FOV, near: 0.5, far: 40 }}
    frameloop={active && ready ? "always" : "never"}
    gl={{ alpha: false, antialias: true, powerPreference: "high-performance" }}
    onCreated={({ gl }) => { gl.transmissionResolutionScale = 0.7; }}
  >
    {/* Draw at a lower resolution on devices that cannot keep up. */}
    <PerformanceMonitor onDecline={() => setSmoothEnough(false)} />
    <Universe {...scene} onReady={() => setReady(true)} />
  </Canvas>;
}
