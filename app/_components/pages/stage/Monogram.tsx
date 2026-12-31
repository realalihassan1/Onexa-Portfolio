"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { SculptureKit } from "../../serviceMaterials";

const HEIGHT = 1.7;
const DEPTH = 0.46;
const BAR = 0.27;
/** Height of both crossbars above the foot, so that one line of light can run through them. */
const CROSS = 0.62;

const polygon = (points: [number, number][]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));

function letterA() {
  const half = 0.78, top = 0.17;
  const lean = (half - top) / HEIGHT;
  /** Inner edge of the legs at a height. */
  const inner = (y: number) => half - lean * y - BAR * 1.06;
  const shape = polygon([
    [-half, 0], [-inner(0), 0], [-inner(CROSS - BAR / 2), CROSS - BAR / 2], [inner(CROSS - BAR / 2), CROSS - BAR / 2], [inner(0), 0], [half, 0], [top, HEIGHT], [-top, HEIGHT],
  ]);
  const from = CROSS + BAR / 2, peak = (half - BAR * 1.06) / lean;
  shape.holes.push(new THREE.Path([new THREE.Vector2(-inner(from), from), new THREE.Vector2(0, Math.min(peak, HEIGHT - 0.24)), new THREE.Vector2(inner(from), from)]));
  return shape;
}

function letterH() {
  const half = 0.66, [low, high] = [CROSS - BAR / 2 + 0.12, CROSS + BAR / 2 + 0.12];
  return polygon([[-half, 0], [-half + BAR, 0], [-half + BAR, low], [half - BAR, low], [half - BAR, 0], [half, 0], [half, HEIGHT], [half - BAR, HEIGHT], [half - BAR, high], [-half + BAR, high], [-half + BAR, HEIGHT], [-half, HEIGHT]]);
}

/**
 * Both founders in one object. A and H are symmetrical letters, so what reads AH from the front reads HA
 * from behind: Ali Hassan on one side, Hamza Adeel on the other.
 */
export default function Monogram({ kit }: { kit: SculptureKit }) {
  const geometry = useMemo(() => {
    const cut = (shape: THREE.Shape, x: number) => {
      const solid = new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 4 });
      solid.translate(x, -HEIGHT / 2, -DEPTH / 2);
      // The flat faces are shaded as if gently domed, so that the room slides across them like light over polished metal.
      const { position, normal } = solid.attributes;
      for (let i = 0; i < normal.count; i++) {
        const z = normal.getZ(i);
        if (Math.abs(z) > 0.99) normal.setXYZ(i, position.getX(i) * 0.3, position.getY(i) * 0.42 + 0.12, Math.sign(z));
      }
      return solid;
    };
    return {
      a: cut(letterA(), -0.83),
      h: cut(letterH(), 0.86),
      // The company runs through both.
      line: new THREE.CylinderGeometry(0.014, 0.014, 3.5, 10).rotateZ(Math.PI / 2).translate(0, CROSS - HEIGHT / 2 + 0.04, 0),
    };
  }, []);
  useEffect(() => () => Object.values(geometry).forEach((item) => item.dispose()), [geometry]);
  return <group scale={0.66}>
    <mesh geometry={geometry.a} material={kit.chrome} />
    <mesh geometry={geometry.h} material={kit.chrome} />
    <mesh geometry={geometry.line} material={kit.light} />
  </group>;
}
