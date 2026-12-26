"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BACKGROUND, CAMERA_Z, createOrbMaterials, createOrbUniforms, STUDIO, TITLE_Z, useTitle } from "./OneXWorld";
import { createRibbons, createShell, createSparks, createStructure, SHELL_RADIUS } from "./onexShapes";
import { getAdaptiveDpr } from "./useSceneVisibility";
import { useStudioReflections } from "./useStudioReflections";
import type { GlassLink } from "./heroGlass";

/** The orb's size and the wall behind it, as they are in About Us on a wide screen. */
const ORB_SCALE = 1.4;
const WALL_WIDTH = 15.7;
const EDGE = ORB_SCALE * SHELL_RADIUS;
/** Half the height of the view: the glass exactly fills it, and the element is cut to a circle. */
const VIEW_HALF = (CAMERA_Z * EDGE) / Math.sqrt(CAMERA_Z ** 2 - EDGE ** 2) * 0.997;

function Orb({ link, still, light }: { link: RefObject<GlassLink>; still: boolean; light: boolean }) {
  const { gl, size, invalidate } = useThree();
  const studio = useStudioReflections(STUDIO, "#060911");
  const title = useTitle(false);
  const structure = useMemo(() => createStructure(), []);
  const geometry = useMemo(() => ({ ribbons: createRibbons(structure), sparks: createSparks(structure, light), shell: createShell() }), [structure, light]);
  const uniforms = useMemo(() => createOrbUniforms(structure), [structure]);
  // The letters behind the orb give the glass its blue body and dark heart.
  const titleUniforms = useMemo(() => ({ uMap: { value: title }, uAlpha: { value: 1 } }), [title]);
  const material = useMemo(() => createOrbMaterials(true, uniforms, titleUniforms), [uniforms, titleUniforms]);
  const frames = useRef(0);

  useEffect(() => {
    material.glass.envMap = studio;
    material.glass.needsUpdate = true;
    frames.current = 0;
    invalidate();
  }, [material, studio, invalidate]);
  useEffect(() => () => Object.values(material).forEach((item) => item.dispose()), [material]);
  useEffect(() => () => Object.values(geometry).forEach((item) => item.dispose()), [geometry]);
  useEffect(() => () => structure.texture.dispose(), [structure]);

  // The filament loop asks for each frame, so both layers always show the same moment.
  useEffect(() => {
    const shared = link.current;
    shared.invalidate = invalidate;
    return () => { shared.invalidate = null; shared.live = false; shared.redraw?.(); };
  }, [link, invalidate]);

  useFrame((state) => {
    const time = still ? 0 : state.clock.elapsedTime;
    uniforms.uTime.value = time;
    // Slower than the globe around it, and the other way, so the two layers part in depth.
    uniforms.uYaw.value = 0.6 - time * 0.1;
    uniforms.uScreen.value.set(size.width, size.height);
    uniforms.uWidth.value = THREE.MathUtils.clamp((ORB_SCALE / (2 * VIEW_HALF)) * size.height / 120, 0.7, 1.5);
    uniforms.uPixel.value = (size.height * gl.getPixelRatio() * CAMERA_Z) / (2 * VIEW_HALF);
    material.glass.thickness = ORB_SCALE;

    if (!studio || link.current.live) return;
    // Wait until the lit glass has really been drawn before the filaments make room for it.
    if (++frames.current > 2) { link.current.live = true; link.current.redraw?.(); }
    else invalidate();
  });

  return <>
    <color attach="background" args={[BACKGROUND]} />
    <directionalLight position={[-3, 5, 6]} intensity={1.6} color="#dbe8ff" />
    <mesh material={material.wall} position={[0, 0, TITLE_Z]} renderOrder={-1}>
      <planeGeometry args={[WALL_WIDTH, WALL_WIDTH * 0.25]} />
    </mesh>
    <group scale={ORB_SCALE}>
      <mesh geometry={geometry.ribbons} material={material.ribbons} frustumCulled={false} renderOrder={1} />
      <points geometry={geometry.sparks} material={material.sparks} frustumCulled={false} renderOrder={2} />
      <mesh geometry={geometry.shell} material={material.glass} frustumCulled={false} />
    </group>
  </>;
}

/** The glass orb from About Us, filling the hero's filament globe. */
export default function HeroGlassCore({ link, still }: { link: RefObject<GlassLink>; still: boolean }) {
  const [lowest, highest] = getAdaptiveDpr();
  // This view is small enough for real refraction everywhere; weak devices just draw it more coarsely.
  const light = lowest < 1;
  return <Canvas
    style={{ pointerEvents: "none" }}
    dpr={light ? lowest : [lowest, Math.min(highest, 1.25)]}
    camera={{ position: [0, 0, CAMERA_Z], fov: THREE.MathUtils.radToDeg(2 * Math.atan(VIEW_HALF / CAMERA_Z)), near: 0.5, far: 40 }}
    frameloop="demand"
    resize={{ scroll: false, offsetSize: true }}
    gl={{ alpha: false, antialias: true, powerPreference: "high-performance" }}
    onCreated={({ gl }) => { gl.transmissionResolutionScale = light ? 0.5 : 0.7; }}
  >
    <Orb link={link} still={still} light={light} />
  </Canvas>;
}
