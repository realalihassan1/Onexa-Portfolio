import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getSceneProgress, isUrgent, reportScene, type SceneId } from "./scenePreparation";

type Drawable = THREE.Object3D & { material: THREE.Material | THREE.Material[] };
/** Main-thread time spent on preparation in any one frame, in milliseconds. */
const BUDGET = 5;

const materialsOf = (object: Drawable) => (Array.isArray(object.material) ? object.material : [object.material]);
const refracts = (material: THREE.Material) => ((material as THREE.MeshPhysicalMaterial).transmission ?? 0) > 0;

/**
 * Call last in a scene, once its lighting is in place. Compiles every shader without blocking, then
 * calls `onReady`. Objects inside `later` are prepared afterwards, while the scene is already showing.
 */
export function useSceneWarmup(id: SceneId, lit: boolean, onReady: () => void, later?: () => (THREE.Object3D | null)[]) {
  const { gl, scene, camera, frameloop, invalidate } = useThree();
  const latest = useRef({ onReady, later });
  useEffect(() => { latest.current = { onReady, later }; });

  useEffect(() => {
    reportScene(id, 0);
    return () => reportScene(id, null);
  }, [id]);

  // A scene drawn on demand needs its first frame asked for.
  useEffect(() => { if (frameloop !== "never") invalidate(); }, [frameloop, invalidate]);

  useEffect(() => {
    if (!lit) return;
    let frame = 0;
    let revealed = getSceneProgress(id) === 1;
    const postponed = new Set<THREE.Object3D>();
    latest.current.later?.().forEach((root) => root?.traverse((object) => postponed.add(object)));
    const queue: Drawable[] = [];
    scene.traverse((object) => { if ("material" in object && object.material) queue.push(object as Drawable); });
    queue.sort((a, b) => Number(postponed.has(a)) - Number(postponed.has(b)));
    const first = queue.filter((object) => !postponed.has(object)).length;
    // Glass is drawn over a separate picture of the scene, which needs its own version of each solid material.
    const behindGlass = queue.some((object) => materialsOf(object).some(refracts)) ? new THREE.WebGLRenderTarget(1, 1) : null;

    let next = 0;
    const issue = (object: Drawable) => {
      gl.compile(object, camera, scene);
      if (!behindGlass || materialsOf(object).every((material) => material.transparent || refracts(material))) return;
      const target = gl.getRenderTarget();
      gl.setRenderTarget(behindGlass);
      gl.compile(object, camera, scene);
      gl.setRenderTarget(target);
    };
    const step = () => {
      const start = performance.now();
      const end = revealed ? queue.length : first;
      const programs = gl.info.programs ?? [];
      const countReady = () => programs.filter((program) => (program as unknown as { isReady(): boolean }).isReady()).length;
      if (isUrgent(id)) while (next < end && performance.now() - start < BUDGET) issue(queue[next++]);
      // In the background, one shader has to finish before the next is asked for.
      else while (next < end && performance.now() - start < BUDGET && countReady() === programs.length) issue(queue[next++]);
      if (!revealed) {
        const done = countReady();
        const issued = first ? next / first : 1;
        if (next >= first && done === programs.length) {
          revealed = true;
          reportScene(id, 1);
          latest.current.onReady();
        } else reportScene(id, Math.min(0.99, issued * 0.3 + (issued * 0.7 * done) / Math.max(1, programs.length)));
      }
      if (!revealed || next < queue.length) frame = requestAnimationFrame(step);
      else behindGlass?.dispose();
    };
    frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); behindGlass?.dispose(); };
  }, [id, lit, gl, scene, camera]);
}
