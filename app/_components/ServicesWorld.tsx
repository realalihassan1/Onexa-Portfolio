"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { createSculptureKit } from "./serviceMaterials";
import { AutomationSculpture, ExperienceSculpture, LeadSculpture, SoftwareSculpture, SystemsSculpture } from "./ServiceSculptures";
import { services } from "./servicesData";
import { useSceneWarmup } from "./useSceneWarmup";
import { getAdaptiveDpr } from "./useSceneVisibility";
import { useStudioReflections, type StudioPanel } from "./useStudioReflections";

type SceneProps = {
  /** Every shader is compiled: the scene can be drawn without a pause. */
  onReady: () => void;
  /** Continuous position in the exhibition: 0 is the first service, 4 the last. */
  position: MutableRefObject<number>;
  reducedMotion: boolean;
  panelOpen: boolean;
  onSelect: (index: number) => void;
};
type Props = Omit<SceneProps, "onReady"> & { active: boolean };

const SCULPTURES = [AutomationSculpture, SoftwareSculpture, ExperienceSculpture, SystemsSculpture, LeadSculpture];
const COUNT = services.length;
const BACKGROUND = "#080B14";
const CAMERA_Z = 12;
const FOV = 35;
const RING_DEPTH = 4.2;
const BACKDROP_Z = -14;
const NAV_HEIGHT = 80;

/** Dark room, hard-edged softboxes, and small warm and violet accents against the brand blue. */
const STUDIO: StudioPanel[] = [
  ["#f4f7ff", 9, [-5, 4, 3], [2.2, 6]],
  ["#ffffff", 7, [1, 7, 1], [6, 1.4]],
  ["#1677ff", 9, [6, 0.5, -1], [1.6, 8]],
  ["#00a8ff", 5, [3, -5, 3], [5, 1.2]],
  ["#ffb070", 5, [5, 3.5, 4], [0.7, 3]],
  ["#8f7bff", 5, [-6, -2, -2], [1.4, 5]],
  ["#33507f", 0.9, [0, 0, 8], [9, 5]],
  ["#24406e", 1, [-3, -6, 0], [8, 4]],
];

type Layout = ReturnType<typeof getLayout>;

/** Fits the centrepiece between the navigation and the service text, measured in screen pixels. */
function getLayout(width: number, height: number, panelOpen: boolean) {
  const unit = (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAMERA_Z) / height;
  const phone = width < 640;
  const beside = height < 520 && width > height;
  const sheet = panelOpen && width < 768 && !beside;
  const textHeight = beside ? 20 : sheet ? height * 0.52 : phone ? 268 : 262;
  const space = height - NAV_HEIGHT - textHeight;
  const radius = Math.min(space * 0.455, width * (phone ? 0.36 : 0.26));
  const shift = beside ? width * 0.2 : panelOpen && !sheet ? -width * 0.14 : 0;
  return {
    x: shift * unit,
    y: (height / 2 - NAV_HEIGHT - space / 2) * unit,
    scale: radius * unit,
    viewWidth: width * unit,
    viewHeight: height * unit,
    phone,
    beside,
  };
}

/** Where a sculpture rests on the exhibition ring for its distance from the centre. */
function placeOnRing(offset: number, layout: Layout, target: THREE.Vector3) {
  const angle = (offset / COUNT) * Math.PI * 2;
  const back = (1 - Math.cos(angle)) / 1.81;
  const side = Math.sin(angle) / 0.951;
  const z = -RING_DEPTH * back * 1.81;
  const perspective = (CAMERA_Z - z) / CAMERA_Z;
  const reach = layout.viewWidth * (layout.beside ? 0.22 : layout.phone ? 0.42 : 0.385) * (1 - 0.34 * back);
  target.set(
    layout.x * (layout.beside ? perspective : 1 - back) + side * reach * perspective * (1 + 0.22 * back),
    layout.y + layout.viewHeight * (0.56 * back * back - 0.4 * back + side * 0.035) * perspective,
    z,
  );
  return back;
}

const particleVertex = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  uniform float uTime, uPixel;
  varying float vAlpha;
  varying float vWarm;
  void main() {
    vec3 p = position;
    float t = uTime * (0.05 + aSeed * 0.07);
    p.x += sin(t + aSeed * 40.0) * 0.5;
    p.y += cos(t * 0.8 + aSeed * 71.0) * 0.4;
    p.z += sin(t * 0.6 + aSeed * 23.0) * 0.4;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = aSize * uPixel / -view.z;
    float twinkle = pow(0.5 + 0.5 * sin(uTime * (0.3 + aSeed * 0.9) + aSeed * 90.0), 6.0);
    vAlpha = 0.28 + 0.3 * fract(aSeed * 13.0) + twinkle * 0.6;
    // Keep the reading area below the centrepiece calm.
    vec2 screen = gl_Position.xy / gl_Position.w;
    vAlpha *= mix(0.18, 1.0, smoothstep(0.35, 0.6, max(abs(screen.x), screen.y + 0.75)));
    vWarm = step(0.93, fract(aSeed * 57.0));
  }`;

const particleFragment = /* glsl */ `
  varying float vAlpha;
  varying float vWarm;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float glow = exp(-d * d * 14.0) + 0.16 * exp(-d * d * 3.5);
    vec3 color = mix(vec3(0.72, 0.86, 1.0), vec3(1.0, 0.78, 0.5), vWarm);
    gl_FragColor = vec4(color, glow * vAlpha * smoothstep(1.0, 0.7, d));
  }`;

function Particles({ still, compact }: { still: boolean; compact: boolean }) {
  const { gl, size } = useThree();
  const material = useRef<THREE.ShaderMaterial>(null);
  const count = compact ? 170 : 420;
  const data = useMemo(() => {
    let seed = 7;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const position = new Float32Array(count * 3);
    const pointSize = new Float32Array(count);
    const pointSeed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const z = 5 - random() * 17;
      const spread = (CAMERA_Z - z) * 0.36;
      position.set([(random() - 0.5) * spread * 3.6, (random() - 0.5) * spread * 2, z], i * 3);
      pointSize[i] = 0.05 + random() ** 4 * 0.17;
      pointSeed[i] = random();
    }
    return { position, pointSize, pointSeed };
  }, [count]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uPixel: { value: 1 } }), []);
  useFrame((state) => {
    if (!material.current) return;
    material.current.uniforms.uTime.value = still ? 12 : state.clock.elapsedTime;
    material.current.uniforms.uPixel.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
  });
  return <points key={count} frustumCulled={false} renderOrder={2}>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[data.position, 3]} />
      <bufferAttribute attach="attributes-aSize" args={[data.pointSize, 1]} />
      <bufferAttribute attach="attributes-aSeed" args={[data.pointSeed, 1]} />
    </bufferGeometry>
    <shaderMaterial ref={material} vertexShader={particleVertex} fragmentShader={particleFragment} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
  </points>;
}

const backdropFragment = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uText;
  uniform vec3 uBase, uAccent;
  uniform vec2 uCentre, uTextSize;
  uniform float uAspect, uTextStrength;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 p = vUv - uCentre;
    vec2 round = vec2(p.x * uAspect, p.y);
    vec3 color = uBase;
    color += mix(uAccent, vec3(0.09, 0.32, 1.0), 0.6) * 0.03 * exp(-dot(round, round) * 9.0);
    // Two soft shafts of light falling across the room.
    float shaft = round.x * 0.86 + round.y * 0.5;
    color += vec3(0.1, 0.24, 0.6) * (0.05 * exp(-pow((shaft + 0.42) * 6.0, 2.0)) + 0.03 * exp(-pow((shaft - 0.3) * 9.0, 2.0))) * smoothstep(-0.5, 0.45, p.y);
    vec2 textUv = p / uTextSize + 0.5;
    if (all(greaterThan(textUv, vec2(0.0))) && all(lessThan(textUv, vec2(1.0)))) {
      color = mix(color, vec3(0.78, 0.83, 0.91), texture2D(uText, textUv).a * uTextStrength);
    }
    // Settle into the page colour where the neighbouring sections begin.
    color = mix(uBase, color, smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.88, vUv.y));
    gl_FragColor = vec4(color + (hash(gl_FragCoord.xy) - 0.5) / 400.0, 1.0);
    #include <colorspace_fragment>
  }`;

/** The section title drawn on the far wall, where the glass in front can bend it. */
function useTitleTexture() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    canvas.height = 384;
    const result = new THREE.CanvasTexture(canvas);
    result.anisotropy = 4;
    return result;
  }, []);
  useEffect(() => {
    let cancelled = false;
    const font = `500 300px ${getComputedStyle(document.body).fontFamily}`;
    const draw = () => {
      const context = (texture.image as HTMLCanvasElement).getContext("2d");
      if (cancelled || !context) return;
      context.clearRect(0, 0, 2048, 384);
      context.font = font;
      context.letterSpacing = "-10px";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillStyle = "#fff";
      context.fillText("Our Services", 1024, 200, 2000);
      texture.needsUpdate = true;
    };
    document.fonts.load(font).then(draw, draw);
    return () => { cancelled = true; };
  }, [texture]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function Exhibition({ position, reducedMotion, panelOpen, onSelect, onReady }: SceneProps) {
  const { size, gl } = useThree();
  const layout = useMemo(() => getLayout(size.width, size.height, panelOpen), [size.width, size.height, panelOpen]);
  const compact = size.width < 768;
  // Refraction needs a second pass over the scene, so small or weak devices get the simpler glass.
  const rich = !compact && getAdaptiveDpr()[0] === 1;

  const studio = useStudioReflections(STUDIO, "#0a101c");
  const title = useTitleTexture();
  const kits = useMemo(() => services.map((service) => createSculptureKit(service.accent, rich)), [rich]);
  const accents = useMemo(() => services.map((service) => new THREE.Color(service.accent)), []);
  const backdropUniforms = useMemo(() => ({
    uText: { value: title }, uBase: { value: new THREE.Color(BACKGROUND) }, uAccent: { value: new THREE.Color(services[0].accent) },
    uCentre: { value: new THREE.Vector2(0.5, 0.6) }, uTextSize: { value: new THREE.Vector2(0.8, 0.2) }, uAspect: { value: 1 }, uTextStrength: { value: 0 },
  }), [title]);

  const roots = useRef<(THREE.Group | null)[]>([]);
  const tilts = useRef<(THREE.Group | null)[]>([]);
  const backdrop = useRef<THREE.ShaderMaterial>(null);
  const hovered = useRef(-1);
  const hoverAmount = useRef<number[]>(services.map(() => 0));
  const shown = useRef({ position: position.current, layout: { ...layout } });
  const scratch = useRef(new THREE.Vector3());

  useEffect(() => { kits.forEach((kit) => kit.setEnvironment(studio)); }, [kits, studio]);
  useEffect(() => () => kits.forEach((kit) => kit.dispose()), [kits]);
  useEffect(() => { gl.transmissionResolutionScale = 0.45; }, [gl]);
  useEffect(() => () => { document.body.style.cursor = ""; }, []);
  useSceneWarmup("services", studio !== null, onReady);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const view = shown.current;
    const ease = (from: number, to: number, rate: number) => reducedMotion ? to : THREE.MathUtils.damp(from, to, rate, delta);
    view.position = ease(view.position, reducedMotion ? Math.round(position.current) : position.current, 6);
    view.layout.x = ease(view.layout.x, layout.x, 4);
    view.layout.y = ease(view.layout.y, layout.y, 4);
    view.layout.scale = ease(view.layout.scale, layout.scale, 4);
    view.layout.viewWidth = layout.viewWidth;
    view.layout.viewHeight = layout.viewHeight;
    view.layout.phone = layout.phone;
    view.layout.beside = layout.beside;

    const time = reducedMotion ? 0 : state.clock.elapsedTime;
    const pointerX = reducedMotion ? 0 : state.pointer.x;
    const pointerY = reducedMotion ? 0 : state.pointer.y;
    state.camera.position.x = ease(state.camera.position.x, pointerX * 0.22, 2);
    state.camera.position.y = ease(state.camera.position.y, pointerY * 0.14, 2);
    state.camera.lookAt(0, 0, 0);

    services.forEach((_, i) => {
      const root = roots.current[i];
      const tilt = tilts.current[i];
      if (!root || !tilt) return;
      const offset = THREE.MathUtils.euclideanModulo(i - view.position + COUNT / 2, COUNT) - COUNT / 2;
      const back = placeOnRing(offset, view.layout, scratch.current);
      const focus = 1 - THREE.MathUtils.smoothstep(back, 0, 0.34);
      hoverAmount.current[i] = ease(hoverAmount.current[i], hovered.current === i ? 1 : 0, 5);
      const hover = hoverAmount.current[i];

      const bob = view.layout.scale * 0.05;
      root.position.copy(scratch.current);
      root.position.y += Math.sin(time * 0.5 + i * 1.7) * bob;
      root.position.z += Math.sin(time * 0.33 + i * 2.3) * bob + hover * focus * 0.45;
      root.scale.setScalar(view.layout.scale * THREE.MathUtils.lerp((view.layout.phone ? 0.52 : 0.72) * (1 - 0.18 * back), 1, focus));

      const lean = 0.1 + hover * 0.12;
      tilt.rotation.x = ease(tilt.rotation.x, -pointerY * lean * focus + Math.sin(time * 0.27 + i) * 0.05, 3);
      tilt.rotation.y = ease(tilt.rotation.y, pointerX * lean * 1.4 * focus + Math.sin(time * 0.16 + i * 1.3) * 0.42 + offset * 0.75, 3);
      kits[i].setBrightness(focus * (1 + hover * 0.22) + (1 - focus) * hover * 0.35);
    });

    if (backdrop.current) {
      const uniforms = backdrop.current.uniforms;
      const distance = (CAMERA_Z - BACKDROP_Z) / CAMERA_Z;
      const [width, height] = [layout.viewWidth * distance * 1.12, layout.viewHeight * distance * 1.12];
      const phone = layout.phone;
      uniforms.uAspect.value = width / height;
      uniforms.uCentre.value.set(0.5 + (view.layout.x * distance) / width * 0.35, 0.5 + (view.layout.y * distance) / height);
      const textWidth = phone ? 0.86 : Math.min(0.62, 1.1 * (height / width));
      uniforms.uTextSize.value.set(textWidth, (textWidth * uniforms.uAspect.value * 384) / 2048);
      uniforms.uTextStrength.value = THREE.MathUtils.lerp(0.85, 0.08, THREE.MathUtils.smoothstep(view.position, 0.1, 0.9));
      const index = THREE.MathUtils.clamp(Math.floor(view.position), 0, COUNT - 1);
      uniforms.uAccent.value.copy(accents[index]).lerp(accents[Math.min(COUNT - 1, index + 1)], view.position - index);
    }
  });

  const distance = (CAMERA_Z - BACKDROP_Z) / CAMERA_Z;
  return <>
    <color attach="background" args={[BACKGROUND]} />
    <directionalLight position={[-4, 5, 6]} color="#eef4ff" intensity={1.6} />
    <directionalLight position={[5, -1, 3]} color="#1677FF" intensity={1.2} />
    <mesh position={[0, 0, BACKDROP_Z]} scale={[layout.viewWidth * distance * 1.12, layout.viewHeight * distance * 1.12, 1]} renderOrder={-1}>
      <planeGeometry />
      <shaderMaterial ref={backdrop} uniforms={backdropUniforms} fragmentShader={backdropFragment} depthWrite={false}
        vertexShader="varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }" />
    </mesh>
    {SCULPTURES.map((Sculpture, i) => <group key={services[i].number} name={services[i].title} ref={(node) => { roots.current[i] = node; }}>
      <group ref={(node) => { tilts.current[i] = node; }}>
        <Sculpture kit={kits[i]} compact={compact} still={reducedMotion} />
      </group>
      {/* A simple target keeps pointer tests cheap; it is never drawn. */}
      <mesh
        visible={false}
        onPointerOver={(event) => { event.stopPropagation(); hovered.current = i; document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { if (hovered.current === i) { hovered.current = -1; document.body.style.cursor = ""; } }}
        onClick={(event) => { event.stopPropagation(); if (event.delta < 8) onSelect(i); }}
      >
        <sphereGeometry args={[0.95, 12, 8]} />
      </mesh>
    </group>)}
    <Particles still={reducedMotion} compact={compact} />
  </>;
}

export default function ServicesWorld({ active, ...scene }: Props) {
  const [smooth, setSmooth] = useState(true);
  const [ready, setReady] = useState(false);
  const [lowest, highest] = getAdaptiveDpr();
  return <Canvas
    className="!absolute inset-0"
    style={{ touchAction: "pan-y", opacity: ready ? 1 : 0, transition: "opacity .7s ease-out" }}
    dpr={smooth ? [lowest, Math.min(highest, 1.2)] : lowest}
    camera={{ position: [0, 0, CAMERA_Z], fov: FOV, near: 0.5, far: 60 }}
    frameloop={active && ready ? "always" : "never"}
    gl={{ alpha: false, antialias: true, powerPreference: "high-performance" }}
  >
    {/* Draw at a lower resolution on devices that cannot keep up. */}
    <PerformanceMonitor onDecline={() => setSmooth(false)} />
    <Exhibition {...scene} onReady={() => setReady(true)} />
  </Canvas>;
}
