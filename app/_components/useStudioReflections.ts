import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

/** Colour, strength, position and size of one softbox. */
export type StudioPanel = [string, number, [number, number, number], [number, number]];

const PROJECT_PANELS: StudioPanel[] = [
  ["#eaf2ff", 7, [-4, 5, 4], [5, 3]],
  ["#5aa2ff", 6, [6, 1, -2], [2, 7]],
  ["#cfe0ff", 2.4, [5, -1.5, 5], [1.2, 5]],
  ["#2b5fae", 2, [-6, -2, -3], [2, 5]],
];

/**
 * A small photographic lighting set, baked once so metals and glass have something to reflect. Its shaders
 * are compiled in the background first: baking straight away holds up the page until they are finished.
 */
function createStudio(gl: THREE.WebGLRenderer, panels: StudioPanel[], background: string, onBaked: (texture: THREE.Texture) => void) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  const box = new THREE.PlaneGeometry(1, 1);
  const materials = panels.map(([color, strength, position, size]) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide });
    const panel = new THREE.Mesh(box, material);
    panel.position.set(...position);
    panel.scale.set(size[0], size[1], 1);
    panel.lookAt(0, 0, 0);
    scene.add(panel);
    return material;
  });
  const generator = new THREE.PMREMGenerator(gl);
  let target: THREE.WebGLRenderTarget | null = null;
  let frame = 0;
  const clear = () => {
    generator.dispose();
    box.dispose();
    materials.forEach((material) => material.dispose());
  };

  // The same bake with nothing drawn: it only asks for the shaders the real one will use.
  const { render } = gl;
  gl.render = (what, camera) => { gl.compile(what, camera); };
  try {
    generator.fromScene(scene, 0.03).dispose();
  } finally {
    gl.render = render;
  }

  const bake = () => {
    const waiting = (gl.info.programs ?? []).some((program) => !(program as unknown as { isReady(): boolean }).isReady());
    if (waiting) { frame = requestAnimationFrame(bake); return; }
    frame = 0;
    target = generator.fromScene(scene, 0.03);
    clear();
    onBaked(target.texture);
  };
  frame = requestAnimationFrame(bake);

  return () => {
    if (frame) { cancelAnimationFrame(frame); clear(); }
    target?.dispose();
  };
}

/** Environment map for the 3D objects; null until it has been baked. Pass a constant for `panels`. */
export function useStudioReflections(panels: StudioPanel[] = PROJECT_PANELS, background = "#0b1220") {
  const gl = useThree((state) => state.gl);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    const dispose = createStudio(gl, panels, background, setTexture);
    return () => {
      setTexture(null);
      dispose();
    };
  }, [gl, panels, background]);
  return texture;
}
