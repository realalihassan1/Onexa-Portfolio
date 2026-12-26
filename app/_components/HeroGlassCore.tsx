"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { createSculptureKit } from "./serviceMaterials";
import { GlassEnergyOrb, GLASS_ORB_RADIUS } from "./ServiceSculptures";
import { STUDIO } from "./ServicesWorld";
import { services } from "./servicesData";
import { getAdaptiveDpr } from "./useSceneVisibility";
import { useStudioReflections } from "./useStudioReflections";
import { CAMERA_DISTANCE, GLASS_OUTLINE, GLASS_RADIUS, VIEW_HALF, type GlassLink } from "./heroGlass";

const ACCENT = services[0].accent;

/**
 * The filaments that pass behind the glass, drawn as its background so the real refraction
 * bends them. With refraction the sheet only exists for the glass to look through; on the
 * simpler glass it is shown directly, cut to the outline of the orb.
 */
const sheetVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.9999, 1.0); }`;
const sheetFragment = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uBehind;
  uniform float uShown, uMasked, uOutline, uHalf;
  void main() {
    vec2 p = (vUv * 2.0 - 1.0) * uHalf;
    float inside = mix(1.0, 1.0 - smoothstep(uOutline - 0.012, uOutline, length(p)), uMasked);
    float cover = uShown * inside;
    if (cover <= 0.0) { gl_FragColor = vec4(0.0); return; }
    vec4 behind = texture2D(uBehind, vUv);
    vec3 color = vec3(0.0024, 0.0033, 0.007) + vec3(0.09, 0.32, 1.0) * 0.05 * exp(-dot(p, p) * 7.0);
    color += behind.rgb * behind.a * 1.5;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
    gl_FragColor *= cover;
  }`;

function Core({ link, still, rich, compact }: { link: RefObject<GlassLink>; still: boolean; rich: boolean; compact: boolean }) {
  const { gl, invalidate } = useThree();
  const studio = useStudioReflections(STUDIO, "#0a101c");
  const kit = useMemo(() => createSculptureKit(ACCENT, rich), [rich]);
  const root = useRef<THREE.Group>(null);
  const frames = useRef(0);

  const sheet = useMemo(() => {
    const behind = new THREE.CanvasTexture(link.current.behind);
    behind.colorSpace = THREE.SRGBColorSpace;
    behind.generateMipmaps = false;
    behind.minFilter = THREE.LinearFilter;
    const material = new THREE.ShaderMaterial({
      vertexShader: sheetVertex, fragmentShader: sheetFragment, depthWrite: false,
      uniforms: { uBehind: { value: behind }, uShown: { value: 1 }, uMasked: { value: rich ? 0 : 1 }, uOutline: { value: GLASS_OUTLINE }, uHalf: { value: VIEW_HALF } },
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    mesh.frustumCulled = false;
    mesh.renderOrder = -1;
    mesh.onBeforeRender = (renderer) => {
      // The glass looks at the scene through an off-screen picture; the page itself has no render target.
      material.uniforms.uShown.value = !rich || renderer.getRenderTarget() ? 1 : 0;
      material.uniformsNeedUpdate = true;
    };
    return { mesh, behind, dispose() { behind.dispose(); material.dispose(); mesh.geometry.dispose(); } };
  }, [link, rich]);

  useEffect(() => () => sheet.dispose(), [sheet]);
  useEffect(() => () => kit.dispose(), [kit]);
  useEffect(() => {
    kit.setEnvironment(studio);
    kit.setBrightness(1);
    frames.current = 0;
    invalidate();
  }, [kit, studio, invalidate]);
  useEffect(() => { gl.transmissionResolutionScale = 0.6; }, [gl]);

  // The filament loop asks for each frame, so both layers always show the same moment.
  useEffect(() => {
    const shared = link.current;
    shared.invalidate = invalidate;
    return () => { shared.invalidate = null; shared.live = false; shared.redraw?.(); };
  }, [link, invalidate]);

  useFrame((state) => {
    sheet.behind.needsUpdate = true;
    if (root.current) {
      const time = still ? 0 : state.clock.elapsedTime;
      // The same slow sway the orb has in Services.
      root.current.rotation.set(Math.sin(time * 0.27) * 0.05, Math.sin(time * 0.16) * 0.42, 0);
    }
    if (!studio || link.current.live) return;
    // Wait until the lit glass has really been drawn before the filaments make room for it.
    if (++frames.current > 2) { link.current.live = true; link.current.redraw?.(); }
    else invalidate();
  });

  return <>
    <directionalLight position={[-4, 5, 6]} color="#eef4ff" intensity={1.6} />
    <directionalLight position={[5, -1, 3]} color="#1677FF" intensity={1.2} />
    <primitive object={sheet.mesh} />
    <group ref={root} scale={GLASS_RADIUS / GLASS_ORB_RADIUS}>
      <GlassEnergyOrb kit={kit} compact={compact} still={still} />
    </group>
  </>;
}

const PHONE = "(max-width: 767px)";
const watchPhone = (changed: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/** The glass orb from Services, at the heart of the hero's filament globe. One unit is the globe's radius. */
export default function HeroGlassCore({ link, still }: { link: RefObject<GlassLink>; still: boolean }) {
  const compact = useSyncExternalStore(watchPhone, () => window.matchMedia(PHONE).matches, () => false);
  const [lowest, highest] = getAdaptiveDpr();
  // The same rule Services uses to choose between refracting and simpler glass.
  const rich = !compact && lowest === 1;
  return <Canvas
    style={{ pointerEvents: "none" }}
    dpr={[lowest, Math.min(highest, 1.25)]}
    camera={{ position: [0, 0, CAMERA_DISTANCE], fov: THREE.MathUtils.radToDeg(2 * Math.atan(VIEW_HALF / CAMERA_DISTANCE)), near: 0.5, far: 10 }}
    frameloop="demand"
    resize={{ scroll: false, offsetSize: true }}
    gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
  >
    <Core link={link} still={still} rich={rich} compact={compact} />
  </Canvas>;
}
