import * as THREE from "three";

/** Fine lines along one direction, as left by a brush on aluminium. */
function brushed() {
  const [w, h] = [8, 256];
  const data = new Uint8Array(w * h * 4);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < h; y++) {
    const line = 150 + random() * 105;
    for (let x = 0; x < w; x++) data.set([0, line - random() * 14, 0, 255], (y * w + x) * 4);
  }
  const texture = new THREE.DataTexture(data, w, h);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** Aluminium, dark chrome, smoked glass and one thin line of cool light. No refraction, so the scene is drawn only once a frame. */
export function createEcosystemMaterials() {
  const grain = brushed();
  const aluminium = new THREE.MeshStandardMaterial({ color: "#c3c9d2", metalness: 0.86, roughness: 0.5, roughnessMap: grain });
  const steel = new THREE.MeshStandardMaterial({ color: "#6b7482", metalness: 0.9, roughness: 0.44, roughnessMap: grain });
  const chrome = new THREE.MeshStandardMaterial({ color: "#5a626f", metalness: 1, roughness: 0.2 });
  const graphite = new THREE.MeshStandardMaterial({ color: "#363c47", metalness: 0.8, roughness: 0.4 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#10151d", metalness: 0, roughness: 0.06, transparent: true, opacity: 0.26, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03 });
  const light = new THREE.MeshBasicMaterial({ color: "#a9c9f2", transparent: true });
  const floor = new THREE.MeshStandardMaterial({ color: "#161a22", metalness: 0.3, roughness: 0.62, transparent: true, vertexColors: true });
  const lit = [aluminium, steel, chrome, graphite, glass, floor];
  // Nothing is seen below the floor, which the machines rise out of.
  const ground = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
  for (const material of [aluminium, steel, chrome, graphite, glass]) material.clippingPlanes = ground;
  return {
    aluminium, steel, chrome, graphite, glass, light, floor,
    setEnvironment(texture: THREE.Texture) {
      for (const material of lit) {
        material.envMap = texture;
        material.envMapIntensity = material === floor ? 0.25 : 1;
        material.needsUpdate = true;
      }
    },
    dispose() { [...lit, light].forEach((material) => material.dispose()); grain.dispose(); },
  };
}

export type EcosystemMaterials = ReturnType<typeof createEcosystemMaterials>;
