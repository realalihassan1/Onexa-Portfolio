"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { clamp, smooth } from "../maths";
import { useBuilt } from "../shapes";
import { media } from "./story";

/** The recording and the portrait are 720 × 680 framings of the same view. */
const HEIGHT = 4.4;
const WIDTH = (HEIGHT * 720) / 680;
/** Seconds until the gathered fragments light up as the finished face, and how long that takes. */
const GATHERED = 2.55;
const LIGHTING = 1.5;
const BARS = 84;
const GOLD = new THREE.Color("#d2a650");
const GREEN = new THREE.Color("#63c08c");

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // Gentle relief under the drawing, so that the head turns like a head instead of a card.
    vec2 head = (uv - vec2(.497, .523)) / vec2(.268, .39);
    float relief = .85 * pow(max(0., 1. - dot(head, head)), .7);
    relief += .2 * exp(-head.x * head.x / .022) * exp(-pow((head.y + .2) / .24, 2.));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, relief - .45, 1.);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uForming;
  uniform sampler2D uFace;
  uniform float uLit;
  uniform float uFade;
  uniform float uTime;
  uniform float uVoice;
  varying vec2 vUv;
  void main() {
    // Light spreads from between the eyes.
    vec2 toBrow = (vUv - vec2(.497, .55)) * vec2(1.06, 1.);
    float front = uLit * .8;
    float reach = length(toBrow);
    float lit = smoothstep(front, front - .16, reach) * step(.001, uLit);
    float face = texture2D(uFace, vUv).r;
    float fragments = texture2D(uForming, vUv).r * (1. - smoothstep(.55, 1., uLit));
    float light = max(fragments * (1. - lit), face * lit);

    vec3 color = mix(vec3(.36, .54, .74), vec3(.95, .975, 1.), smoothstep(.08, .7, light)) * light * 1.08;
    // The edge of that light, in the assistant's own gold.
    float edge = exp(-pow((reach - front) / .035, 2.)) * smoothstep(0., .1, uLit) * (1. - smoothstep(.7, 1., uLit));
    color += vec3(.95, .69, .3) * face * edge * 1.3;
    // Speech: a soft ring that leaves the mouth and crosses the lines of the face.
    float fromMouth = length((vUv - vec2(.497, .305)) * vec2(1.06, 1.));
    float beat = fract(uTime / 3.4);
    float ring = exp(-pow((fromMouth - beat * .62) / .045, 2.)) * (1. - beat);
    color += vec3(.95, .74, .4) * face * ring * uVoice;
    gl_FragColor = vec4(color * uFade, 1.);
  }
`;

function createMaterial() {
  const empty = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  empty.needsUpdate = true;
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uForming: { value: empty }, uFace: { value: empty }, uLit: { value: 0 }, uFade: { value: 1 }, uTime: { value: 0 }, uVoice: { value: 0 } },
  });
  return { material, empty, dispose() { material.dispose(); empty.dispose(); } };
}

type Props = {
  /** The whole journey's position; this project is at 1. */
  journey: RefObject<number>;
  /** The eased beat, 0 to 2. */
  beat: RefObject<number>;
  clock: RefObject<number>;
  reducedMotion: boolean;
};

const dummy = new THREE.Object3D();

/** ONEXA Visionary's own face model: it gathers from fragments, lights up, and then listens. */
export default function Presence({ journey, beat, clock, reducedMotion }: Props) {
  const invalidate = useThree((state) => state.invalidate);
  const root = useRef<THREE.Group>(null);
  const bars = useRef<THREE.InstancedMesh>(null);
  const player = useRef<HTMLVideoElement | null>(null);
  /** Seconds since the face began to form, or -1 before that. */
  const age = useRef(-1);
  const { material } = useBuilt(createMaterial);

  useEffect(() => {
    const { uFace, uForming } = material.uniforms;
    const face = new THREE.TextureLoader().load(media.face, () => { uFace.value = face; invalidate(); });
    face.anisotropy = 4;
    if (reducedMotion) return () => face.dispose();
    const video = document.createElement("video");
    Object.assign(video, { muted: true, playsInline: true, preload: "auto", src: media.forming });
    const forming = new THREE.VideoTexture(video);
    uForming.value = forming;
    player.current = video;
    return () => {
      player.current = null;
      video.pause();
      video.removeAttribute("src");
      video.load();
      forming.dispose();
      face.dispose();
    };
  }, [material, reducedMotion, invalidate]);

  useFrame(({ size }, delta) => {
    const offset = journey.current - 1;
    const near = Math.abs(offset) < 0.97;
    const video = player.current;
    if (!near) {
      // Ready to wake again on the next visit.
      if (age.current >= 0) { age.current = -1; if (video) { video.pause(); video.currentTime = 0; } }
      return;
    }
    if (age.current < 0 && offset > -0.42) {
      // Coming back from a later project, the assistant is already awake.
      age.current = reducedMotion || beat.current > 0.4 ? 99 : 0;
      if (!age.current) video?.play().catch(() => { /* Not allowed here: the face still lights up on time. */ });
    }
    // Real time, so that a slow device wakes the assistant just as quickly.
    if (age.current >= 0) age.current += Math.min(delta, 0.5);
    // Its story is never told by a half-formed face.
    if (beat.current > 0.3) age.current = Math.max(age.current, GATHERED);

    const lit = clamp((age.current - GATHERED) / LIGHTING);
    const awake = smooth((age.current - GATHERED - LIGHTING * 0.6) / 1.2);
    const { uniforms } = material;
    uniforms.uLit.value = lit * lit * (3 - 2 * lit) * 1.25;
    uniforms.uTime.value = clock.current;
    const close = smooth(1 - Math.abs(beat.current - 1));
    uniforms.uVoice.value = reducedMotion ? 0 : awake * (0.5 + close * 0.2);
    const present = 1 - smooth((Math.abs(offset) - 0.35) / 0.45);
    // On upright small screens the words sit over the face, so it steps back for them.
    const stacked = size.width < 1024 && size.height > size.width;
    uniforms.uFade.value = present * (stacked ? 1 - close * 0.5 : 1);

    const mesh = bars.current;
    if (!mesh) return;
    const time = clock.current;
    for (let i = 0; i < BARS; i++) {
      const x = (i / (BARS - 1)) * 2 - 1;
      const speech = Math.abs(Math.sin(x * 9 + time * 1.7) * Math.sin(x * 4 - time * 1.1));
      const height = 0.022 + awake * speech * (1 - x * x) * 0.16;
      dummy.position.set(x * 1.75, 0, 0);
      dummy.scale.set(0.025, height, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    const paint = mesh.material as THREE.MeshBasicMaterial;
    paint.color.lerpColors(GOLD, GREEN, awake);
    paint.opacity = (0.35 + awake * 0.4) * present * (stacked ? smooth(beat.current - 1) : 1 - close);
  });

  return <group ref={root}>
    <mesh material={material}><planeGeometry args={[WIDTH, HEIGHT, 72, 68]} /></mesh>
    <instancedMesh ref={bars} args={[undefined, undefined, BARS]} position={[0, -2.24, 0]} frustumCulled={false}>
      <planeGeometry /><meshBasicMaterial transparent depthWrite={false} />
    </instancedMesh>
  </group>;
}
