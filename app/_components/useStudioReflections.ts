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

/** A small photographic lighting set, baked once so metals and glass have something to reflect. */
function createStudio(gl: THREE.WebGLRenderer, panels: StudioPanel[], background: string) {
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
  const target = generator.fromScene(scene, 0.03);
  generator.dispose();
  box.dispose();
  materials.forEach((material) => material.dispose());
  return target;
}

/** Environment map for the 3D objects; null until it has been baked. Pass a constant for `panels`. */
export function useStudioReflections(panels: StudioPanel[] = PROJECT_PANELS, background = "#0b1220") {
  const gl = useThree((state) => state.gl);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    const studio = createStudio(gl, panels, background);
    setTexture(studio.texture);
    return () => {
      setTexture(null);
      studio.dispose();
    };
  }, [gl, panels, background]);
  return texture;
}
