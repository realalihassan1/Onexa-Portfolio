import * as THREE from "three";

export type SculptureKit = ReturnType<typeof createSculptureKit>;

/**
 * Adds two effects to a physical material: a cool rim on grazing angles, and a prism
 * band that sweeps across facets turned towards the key light. Both follow `uBright`,
 * so a sculpture dims as it leaves the centre.
 */
function addPrism(material: THREE.MeshPhysicalMaterial, uniforms: Record<string, THREE.IUniform>, prism: number, rim: number) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uPrism: { value: prism }, uRim: { value: rim } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLocal;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocal = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vLocal;
        uniform float uBright, uPrism, uRim;
        uniform vec3 uAccent;`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        {
          float grazing = 1.0 - abs(dot(normal, normalize(vViewPosition)));
          float band = dot(vLocal, vec3(0.55, 1.15, 0.35)) * 0.85 + grazing * 0.9;
          vec3 spectrum = 0.5 + 0.5 * cos(6.28318 * (band + vec3(0.0, 0.33, 0.67)));
          spectrum = mix(spectrum * spectrum, uAccent, 0.22);
          float facing = smoothstep(0.62, 0.97, dot(normal, normalize(vec3(0.78, 0.16, 0.6))));
          float catchLight = smoothstep(0.8, 0.99, dot(normal, normalize(vec3(-0.72, 0.42, 0.55))));
          totalEmissiveRadiance += spectrum * facing * uPrism * uBright;
          totalEmissiveRadiance += mix(vec3(1.0, 0.97, 0.84), vec3(0.72, 0.7, 0.95), 0.5 + 0.5 * sin(vLocal.y * 5.0 + vLocal.x * 3.0)) * catchLight * uPrism * 0.8 * uBright;
          totalEmissiveRadiance += mix(uAccent, vec3(0.75, 0.86, 1.0), 0.5) * pow(grazing, 3.0) * uRim * uBright;
          #ifndef OPAQUE
            // Simple glass is clear face-on and solid at its edges.
            diffuseColor.a = mix(diffuseColor.a, 0.9, pow(grazing, 2.2));
          #endif
        }`);
  };
  material.customProgramCacheKey = () => "onexa-prism";
}

/** One sculpture's materials. `rich` uses real refraction; otherwise glass is a cheaper transparent surface. */
export function createSculptureKit(accent: string, rich: boolean) {
  const uniforms = { uBright: { value: 0 }, uAccent: { value: new THREE.Color(accent) } };

  const glass = new THREE.MeshPhysicalMaterial(rich
    ? {
      color: "#eaf3ff", metalness: 0, roughness: 0.03, transmission: 1, thickness: 0.55, ior: 1.42, dispersion: 5,
      iridescence: 0.6, iridescenceIOR: 1.35, iridescenceThicknessMaximum: 420, attenuationColor: new THREE.Color(accent), attenuationDistance: 2.6,
    }
    : { color: "#3f6ea8", metalness: 0.2, roughness: 0.06, transparent: true, opacity: 0.12, depthWrite: false, iridescence: 0.8, iridescenceIOR: 1.35 });
  addPrism(glass, uniforms, 0.1, rich ? 0.35 : 0.9);

  /** Thin-walled glass for spheres, so what they hold stays visible. */
  const bubble = glass.clone();
  if (rich) Object.assign(bubble, { ior: 1.16, thickness: 0.3, dispersion: 9, iridescence: 0.35, attenuationDistance: 6 });
  addPrism(bubble, uniforms, 0, rich ? 0.75 : 1.1);

  /** Near-black polished stone whose facets split light. */
  const obsidian = new THREE.MeshPhysicalMaterial({ color: "#04060b", metalness: 0.35, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04 });
  addPrism(obsidian, uniforms, 0.95, 0.1);

  const chrome = new THREE.MeshPhysicalMaterial({ color: "#c3cede", metalness: 1, roughness: 0.13 });
  addPrism(chrome, uniforms, 0, 0.12);

  /** Chrome with a thin-film finish, for the ribbons. */
  const film = new THREE.MeshPhysicalMaterial({
    color: "#aeb9d6", metalness: 1, roughness: 0.17, side: THREE.DoubleSide,
    iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessMaximum: 460,
  });
  addPrism(film, uniforms, 0.06, 0.12);

  const graphite = new THREE.MeshPhysicalMaterial({ color: "#51668a", metalness: 1, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  addPrism(graphite, uniforms, 0, 0.12);

  const light = new THREE.MeshBasicMaterial({ color: accent, toneMapped: false });
  const lightColor = new THREE.Color(accent).lerp(new THREE.Color("#ffffff"), 0.25);
  const lit = [glass, bubble, obsidian, chrome, film, graphite];

  return {
    glass, bubble, obsidian, chrome, film, graphite, light,
    setEnvironment(texture: THREE.Texture | null) {
      lit.forEach((material) => { material.envMap = texture; material.needsUpdate = true; });
    },
    /** 0 is a distant, resting sculpture; 1 is the lit centrepiece; hovering goes slightly above 1. */
    setBrightness(value: number) {
      uniforms.uBright.value = 0.34 + value * 0.66;
      lit.forEach((material) => { material.envMapIntensity = 0.78 + value * 0.52; });
      light.color.copy(lightColor).multiplyScalar(0.3 + value * 0.9);
    },
    dispose() {
      [...lit, light].forEach((material) => material.dispose());
    },
  };
}
