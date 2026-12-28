"use client";

import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { framePieces, linePieces, useBuilt } from "./shapes";

/** The object of the opening. The projects have scenes of their own, in their own folders. */

export type Kit = {
  steel: THREE.MeshPhysicalMaterial;
  graphite: THREE.MeshPhysicalMaterial;
  glass: THREE.MeshPhysicalMaterial;
  hairline: THREE.LineBasicMaterial;
  faint: THREE.LineBasicMaterial;
  dispose(): void;
};

export function createKit(): Kit {
  const steel = new THREE.MeshPhysicalMaterial({ color: "#c2ccdc", metalness: 1, roughness: 0.24 });
  const graphite = new THREE.MeshPhysicalMaterial({ color: "#5a6a88", metalness: 0.88, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#a9c4ea", metalness: 0.1, roughness: 0.06, transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide });
  const hairline = new THREE.LineBasicMaterial({ color: "#c5d2e6", transparent: true, opacity: 0.5 });
  const faint = new THREE.LineBasicMaterial({ color: "#8995a8", transparent: true, opacity: 0.24 });
  return { steel, graphite, glass, hairline, faint, dispose() { [steel, graphite, glass, hairline, faint].forEach((item) => item.dispose()); } };
}

export type InstallationProps = { kit: Kit; accent: string; /** Seconds, and always 0 with reduced motion. */ clock: RefObject<number> };

/** Runs only while the installation is on screen. */
function useMotion(root: RefObject<THREE.Group | null>, clock: RefObject<number>, step: (time: number) => void) {
  const drawn = useRef(false);
  useFrame(() => {
    if (drawn.current && !root.current?.parent?.visible) return;
    drawn.current = true;
    step(clock.current);
  });
}

/* The opening: nine plates, one per project, standing in a spiral that leads into the distance. */
export function Opening({ kit, accent, clock }: InstallationProps) {
  const root = useRef<THREE.Group>(null);
  const spiral = useRef<THREE.Group>(null);
  const edge = useBuilt(() => linePieces([0.026, -0.026].flatMap((z) => framePieces(1.5, 0.94, z))));
  const path = useBuilt(() => {
    const points: number[] = [];
    const at = (t: number) => [Math.cos(0.5 + t * 0.76) * 2.7, Math.sin(0.5 + t * 0.76) * 2.7, 2.2 - t * 1.75];
    for (let i = 0; i < 260; i++) points.push(...at(-3 + i * 0.075), ...at(-3 + (i + 1) * 0.075));
    return linePieces(points);
  });
  useMotion(root, clock, (time) => { if (spiral.current) spiral.current.rotation.z = time * 0.035; });
  return <group ref={root}><group ref={spiral}>
    {Array.from({ length: 9 }, (_, i) => {
      const angle = 0.5 + i * 0.76;
      return <group key={i} position={[Math.cos(angle) * 2.7, Math.sin(angle) * 2.7, 2.2 - i * 1.75]} rotation={[Math.sin(angle) * 0.35, -Math.cos(angle) * 0.5, angle * 0.12]}>
        <mesh material={i % 3 === 1 ? kit.glass : kit.graphite}><boxGeometry args={[1.5, 0.94, 0.05]} /></mesh>
        <lineSegments geometry={edge} material={kit.hairline} />
        <mesh position={[-0.64, 0.36, 0.03]}><planeGeometry args={[0.05, 0.05]} /><meshBasicMaterial color={accent} /></mesh>
      </group>;
    })}
    <lineSegments geometry={path} material={kit.faint} />
  </group></group>;
}
