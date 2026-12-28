"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BACKGROUND, CAMERA_Z, createOrbMaterials, createOrbUniforms, STUDIO } from "./OneXWorld";
import { createSparks, getRibbons, getShell, getStructure, prepareOrb, SHELL_RADIUS } from "./onexShapes";
import { getAdaptiveDpr } from "./useSceneVisibility";
import { markSeen } from "./scenePreparation";
import { useSceneWarmup } from "./useSceneWarmup";
import { useStudioReflections } from "./useStudioReflections";
import type { GlassLink } from "./heroGlass";

/** The orb's size in the view. */
const ORB_SCALE = 1.4;
const EDGE = ORB_SCALE * SHELL_RADIUS;
/** Half the height of the view: the glass exactly fills it, and the element is cut to a circle. */
const VIEW_HALF = (CAMERA_Z * EDGE) / Math.sqrt(CAMERA_Z ** 2 - EDGE ** 2) * 0.997;

function Orb({ link, still, light, onReady }: { link: RefObject<GlassLink>; still: boolean; light: boolean; onReady: () => void }) {
  const { gl, size, invalidate } = useThree();
  const studio = useStudioReflections(STUDIO, "#060911");
  const structure = getStructure();
  const geometry = useMemo(() => ({ ribbons: getRibbons(), sparks: createSparks(structure, light), shell: getShell() }), [structure, light]);
  const uniforms = useMemo(() => createOrbUniforms(structure), [structure]);
  const material = useMemo(() => createOrbMaterials(uniforms), [uniforms]);
  const frames = useRef(0);
  const clock = useRef(0);

  useEffect(() => {
    material.glass.envMap = studio;
    material.glass.needsUpdate = true;
    frames.current = 0;
    invalidate();
  }, [material, studio, invalidate]);
  useEffect(() => () => Object.values(material).forEach((item) => item.dispose()), [material]);
  useEffect(() => () => Object.values(geometry).forEach((item) => item.dispose()), [geometry]);
  useEffect(() => () => structure.texture.dispose(), [structure]);

  // The visitor is looking at this one from the start.
  useEffect(() => { markSeen("home", true); return () => markSeen("home", false); }, []);
  useSceneWarmup("home", studio !== null, onReady);

  // The glow's loop asks for each frame, so both layers always show the same moment.
  useEffect(() => {
    const shared = link.current;
    shared.invalidate = invalidate;
    return () => { shared.invalidate = null; shared.live = false; shared.redraw?.(); };
  }, [link, invalidate]);

  useFrame((_, delta) => {
    // Counted here, so the orb carries on from where it was after a pause.
    if (!still) clock.current += Math.min(delta, 0.1);
    const time = clock.current;
    uniforms.uTime.value = time;
    uniforms.uYaw.value = 0.6 - time * 0.1;
    uniforms.uScreen.value.set(size.width, size.height);
    uniforms.uWidth.value = THREE.MathUtils.clamp((ORB_SCALE / (2 * VIEW_HALF)) * size.height / 120, 0.7, 1.5);
    uniforms.uPixel.value = (size.height * gl.getPixelRatio() * CAMERA_Z) / (2 * VIEW_HALF);

    if (!studio || link.current.live) return;
    // Wait until the lit glass has really been drawn before it fades in.
    if (++frames.current > 2) { link.current.live = true; link.current.redraw?.(); }
    else invalidate();
  });

  return <>
    <color attach="background" args={[BACKGROUND]} />
    <directionalLight position={[-3, 5, 6]} intensity={1.6} color="#dbe8ff" />
    <group scale={ORB_SCALE}>
      <mesh geometry={geometry.ribbons} material={material.ribbons} frustumCulled={false} renderOrder={1} />
      <points geometry={geometry.sparks} material={material.sparks} frustumCulled={false} renderOrder={2} />
      <mesh geometry={geometry.shell} material={material.glass} frustumCulled={false} />
    </group>
  </>;
}

/** The glass orb from About Us, shown in the hero. */
export default function HeroGlassCore({ link, still }: { link: RefObject<GlassLink>; still: boolean }) {
  const [lowest, highest] = getAdaptiveDpr();
  // Weak devices draw it more coarsely.
  const light = lowest < 1;
  const [ready, setReady] = useState(false);
  const [built, setBuilt] = useState(false);
  useEffect(() => {
    let left = false;
    prepareOrb().then(() => { if (!left) setBuilt(true); });
    return () => { left = true; };
  }, []);
  if (!built) return null;
  return <Canvas
    style={{ pointerEvents: "none" }}
    dpr={light ? lowest : [lowest, Math.min(highest, 1.25)]}
    camera={{ position: [0, 0, CAMERA_Z], fov: THREE.MathUtils.radToDeg(2 * Math.atan(VIEW_HALF / CAMERA_Z)), near: 0.5, far: 40 }}
    frameloop={ready ? "demand" : "never"}
    resize={{ scroll: false, offsetSize: true }}
    gl={{ alpha: false, antialias: true, powerPreference: "high-performance" }}
  >
    <Orb link={link} still={still} light={light} onReady={() => setReady(true)} />
  </Canvas>;
}
