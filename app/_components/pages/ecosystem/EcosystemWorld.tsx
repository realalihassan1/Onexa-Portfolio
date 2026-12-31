"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import SceneCanvas from "../../SceneCanvas";
import { useSceneWarmup } from "../../useSceneWarmup";
import { useStudioReflections, type StudioPanel } from "../../useStudioReflections";
import { createEcosystemMaterials } from "./materials";
import { cellPlace, cells, DOCKED, HEIGHT, LAYER, LAYERS, LOUVRES, MODULE, SELECTORS, TRACK, buildParts, type EcosystemParts } from "./parts";
import { assembly, during, phoneViews, viewAt, views, work, type View } from "./story";

const BACKGROUND = "#080B14";
/** Everything stands on the plinth and the tracks at this height. */
const BASE = 0.145;
const REACH = 0.98;
/** How high up the core each machine is linked. */
const LINKS = [0.5, 0.72, 0.36, 0.6];

/**
 * Seen from above, upright faces mirror what lies below the horizon and level ones what stands behind, so the
 * softboxes are hung there: broad on the left, narrow in front, cool on the right and one behind for the tops.
 */
const STUDIO: StudioPanel[] = [
  ["#f1f4fa", 3.1, [-8, -1.5, 1.5], [5, 12]],
  ["#dfe7f3", 1.25, [-3.4, -2.6, 8], [2.6, 9]],
  ["#f7ebdf", 1.25, [4.6, -2.6, 7], [1.3, 8]],
  ["#c3d0e4", 1.5, [8, -1, -1.5], [2.6, 11]],
  ["#eef3fb", 1.7, [-2.5, 4.4, -8], [8, 3.4]],
  ["#ffffff", 1.9, [-1, 8, -4], [7, 4]],
];

/** The software blocks that can be drawn out, and the direction each takes. */
const drawn = [[2, 4, 1, 1, 0], [1, 3, 2, 0, 1], [2, 1, 1, 1, 0], [1, 5, 0, 0, -1]].map(([x, y, z, dx, dz]) => ({ index: cells.findIndex((cell) => cell[0] === x && cell[1] === y && cell[2] === z), dx, dz }));
/** Where the notches point before they are brought into line. */
const SCATTER = [1.9, -1.1, 2.7, -2.2, 0.8];

const matrix = new THREE.Matrix4(), place = new THREE.Vector3(), quaternion = new THREE.Quaternion(), axis = new THREE.Vector3(1, 0, 0), one = new THREE.Vector3(1, 1, 1);

type Props = { active: boolean; still: boolean; /** Which chapter is being read, and how far on the way to the next. */ position: RefObject<number> };

type RoomProps = Omit<Props, "active"> & { onReady: () => void };

function Room(props: RoomProps) {
  const [parts, setParts] = useState<EcosystemParts | null>(null);
  useEffect(() => buildParts(setParts), []);
  return parts && <Machine {...props} parts={parts} />;
}

function Machine({ still, position, onReady, parts }: RoomProps & { parts: EcosystemParts }) {
  const { gl, size, scene } = useThree();
  const compact = size.width < 768;
  const studio = useStudioReflections(STUDIO, "#07090e");
  const m = useMemo(() => createEcosystemMaterials(), []);
  useEffect(() => () => m.dispose(), [m]);
  useEffect(() => { if (studio) m.setEnvironment(studio); }, [studio, m]);
  useLayoutEffect(() => {
    gl.localClippingEnabled = true;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFShadowMap;
    scene.fog = new THREE.Fog(BACKGROUND, 12, 24);
    return () => { scene.fog = null; };
  }, [gl, scene]);

  const table = useRef<THREE.Group>(null);
  const layers = useRef<(THREE.Mesh | null)[]>([]);
  const spine = useRef<THREE.Mesh>(null);
  const crown = useRef<THREE.Group>(null);
  const machines = useRef<(THREE.Group | null)[]>([]);
  const tracks = useRef<(THREE.Mesh | null)[]>([]);
  const rails = useRef<(THREE.Mesh | null)[]>([]);
  const links = useRef<(THREE.Group | null)[]>([]);
  const collars = useRef<(THREE.Mesh | null)[]>([]);
  const blocks = useRef<THREE.InstancedMesh>(null);
  const louvres = useRef<THREE.InstancedMesh>(null);
  const carriage = useRef<THREE.Mesh>(null);
  const screw = useRef<THREE.Mesh>(null);
  const selectors = useRef<(THREE.Mesh | null)[]>([]);
  const key = useRef<THREE.DirectionalLight>(null);
  const eased = useRef<View | null>(null);
  const pointer = useRef([0, 0]);
  const lean = useRef([0, 0]);
  const began = useRef<number | null>(null);

  useLayoutEffect(() => {
    const [bright, dark] = [new THREE.Color("#ffffff"), new THREE.Color("#4a515d")];
    cells.forEach((cell, i) => {
      blocks.current?.setMatrixAt(i, matrix.makeTranslation(...cellPlace(cell)));
      blocks.current?.setColorAt(i, (cell[0] * 5 + cell[1] * 3 + cell[2] * 7) % 4 === 0 ? dark : bright);
    });
  }, []);
  useEffect(() => {
    if (still) return;
    const follow = (event: PointerEvent) => { if (event.pointerType === "mouse") pointer.current = [(event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1]; };
    window.addEventListener("pointermove", follow, { passive: true });
    return () => window.removeEventListener("pointermove", follow);
  }, [still]);
  useSceneWarmup("page", studio !== null, onReady);

  useFrame((state, rawDelta) => {
    const camera = state.camera as THREE.PerspectiveCamera;
    if (!table.current || !spine.current || !crown.current || !blocks.current || !louvres.current || !carriage.current || !screw.current || !key.current) return;
    const delta = Math.min(rawDelta, 0.05);
    began.current ??= state.clock.elapsedTime;
    // Without motion it is shown assembled and at rest.
    const time = still ? assembly.done : state.clock.elapsedTime - began.current;
    const goal = viewAt(compact ? phoneViews : views, position.current);
    const view = (eased.current ??= { ...goal });
    for (const name of Object.keys(goal) as (keyof View)[]) view[name] = still ? goal[name] : THREE.MathUtils.damp(view[name], goal[name], 5, delta);
    const running = work(time);
    /** The parts only move freely while there is room between them. */
    const free = THREE.MathUtils.smoothstep(view.spread, 0.3, 0.55);

    // Light comes up over the finished darkness, then stays.
    const light = during(time, ...assembly.light);
    for (const material of [m.aluminium, m.steel, m.chrome, m.graphite, m.glass]) material.envMapIntensity = 0.06 + light * 0.94;
    key.current.intensity = 0.2 + light * 2.8;

    // The core: nine layers settling on one another, two of which turn.
    const open = view.open * 0.085 + (1 - during(time, ...assembly.core)) * 0.3;
    layers.current.forEach((layer, i) => {
      if (!layer) return;
      layer.position.y = BASE + LAYER * (i + 0.5) + open * i;
      const turning = i === 3 ? running.layers[0] : i === 6 ? running.layers[1] : 0;
      layer.rotation.y = turning * free * Math.PI / 2;
    });
    const height = HEIGHT + open * (LAYERS - 1);
    spine.current.scale.y = height / HEIGHT;
    crown.current.position.y = BASE + height + 0.012;
    m.light.opacity = during(time, ...assembly.seam) * 0.9;

    // The four machines rise out of the floor, then their tracks and links reach them.
    const away = DOCKED * Math.SQRT2 + view.spread * REACH;
    for (let i = 0; i < 4; i++) {
      const machine = machines.current[i], track = tracks.current[i], rail = rails.current[i], link = links.current[i], collar = collars.current[i];
      if (!machine || !track || !rail || !link || !collar) continue;
      const risen = during(time, ...assembly.machine(i));
      machine.position.set(away * Math.SQRT1_2, BASE - (1 - risen) * (HEIGHT + 0.3), away * Math.SQRT1_2);
      machine.visible = risen > 0;
      const laid = during(time, ...assembly.tracks(i));
      track.visible = rail.visible = laid > 0;
      // Never longer than the travel it is needed for.
      track.scale.x = rail.scale.x = Math.max(0.001, laid * Math.min(1, (away + 0.55) / TRACK));
      const reach = during(time, ...assembly.links(i)), length = away - MODULE * Math.SQRT1_2;
      link.visible = reach > 0 && length > 0.45;
      link.scale.x = Math.max(0.001, reach * length);
      collar.visible = link.visible && reach > 0.98;
      collar.position.x = length - 0.02;
    }

    // Software: blocks taken out and put back.
    drawn.forEach(({ index, dx, dz }, i) => {
      const [x, y, z] = cellPlace(cells[index]), out = running.cell(i) * free * 0.17;
      blocks.current!.setMatrixAt(index, matrix.makeTranslation(x + dx * out, y, z + dz * out));
    });
    blocks.current.instanceMatrix.needsUpdate = true;
    // Automation: the screw turns only while the carriage travels.
    carriage.current.position.y = 0.36 + running.carriage * (HEIGHT - 0.72);
    screw.current.rotation.y = running.carriage * Math.PI * 14;
    // Orchestration: all notches come into line, one after another.
    selectors.current.forEach((selector, i) => { if (selector) selector.rotation.y = Math.PI / 4 + SCATTER[i] * (1 - running.selector(i)); });
    // Intelligence: the louvres open from the foot upwards.
    for (let i = 0; i < LOUVRES; i++) {
      quaternion.setFromAxisAngle(axis, 1.25 - running.louvre(i) * 1.12);
      louvres.current.setMatrixAt(i, matrix.compose(place.set(0, 0.2 + (i * (HEIGHT - 0.4)) / (LOUVRES - 1), 0), quaternion, one));
    }
    louvres.current.instanceMatrix.needsUpdate = true;

    // The turntable carries the machine, so that light and reflections stay as they were set.
    lean.current[0] = still ? 0 : THREE.MathUtils.damp(lean.current[0], pointer.current[0], 2.4, delta);
    lean.current[1] = still ? 0 : THREE.MathUtils.damp(lean.current[1], pointer.current[1], 2.4, delta);
    const arrival = 1 - during(time, 0, 6);
    table.current.rotation.y = view.turn + lean.current[0] * 0.09 - arrival * 0.5;
    const tilt = view.tilt + lean.current[1] * 0.035 - arrival * 0.12;
    const aspect = size.width / size.height;
    const distance = view.distance * (compact ? Math.max(1, 1.07 / aspect) : Math.max(1, 1.62 / aspect)) * (1 + arrival * 0.1);
    const middle = 0.72 + (height - HEIGHT) * 0.4;
    camera.position.set(0, middle + Math.sin(tilt) * distance, Math.cos(tilt) * distance);
    camera.lookAt(0, middle, 0);
    camera.setViewOffset(size.width, size.height, (-view.side * size.width) / 2, compact ? -size.height * 0.05 : 0, size.width, size.height);
    const fog = scene.fog as THREE.Fog | null;
    if (fog) { fog.near = distance - 0.6; fog.far = distance + 8.5; }
  });

  /** Turned to its own corner. Inside, x points outwards along its track. */
  const quarter = (i: number) => (i * Math.PI) / 2;
  const machine = (i: number) => ({ ref: (node: THREE.Group | null) => { machines.current[i] = node; } });
  const solid = { castShadow: true, receiveShadow: true };
  return <>
    <color attach="background" args={[BACKGROUND]} />
    <directionalLight ref={key} position={[-4.6, 7.4, 3.6]} color="#f2f5fb" castShadow shadow-mapSize={compact ? [768, 768] : [1536, 1536]} shadow-bias={-0.0006} shadow-normalBias={0.02} shadow-radius={4}>
      <orthographicCamera attach="shadow-camera" args={[-3.7, 3.7, 3.7, -3.7, 1, 18]} />
    </directionalLight>
    <directionalLight position={[5, 3, -5]} color="#9fb8dc" intensity={0.9} />
    <mesh geometry={parts.floor} material={m.floor} receiveShadow />

    <group ref={table}>
      <mesh geometry={parts.plinth} material={m.graphite} {...solid} />
      <mesh ref={spine} geometry={parts.spine} material={m.chrome} position-y={BASE} {...solid} />
      {Array.from({ length: LAYERS }, (_, i) => <mesh key={i} ref={(node) => { layers.current[i] = node; }} geometry={parts.layer} material={i % 3 === 1 ? m.steel : m.aluminium} {...solid} />)}
      <group ref={crown}><mesh geometry={parts.crown} material={m.chrome} {...solid} /><mesh geometry={parts.seam} material={m.light} position-y={0.03} /></group>

      {[0, 1, 2, 3].map((i) => <group key={i} rotation-y={quarter(i)}>
        <group rotation-y={-Math.PI / 4}>
          <mesh ref={(node) => { tracks.current[i] = node; }} geometry={parts.tracks} material={m.graphite} {...solid} />
          <mesh ref={(node) => { rails.current[i] = node; }} geometry={parts.rails} material={m.aluminium} {...solid} />
          <group ref={(node) => { links.current[i] = node; }} position-y={BASE + HEIGHT * LINKS[i]}><mesh geometry={parts.link} material={m.chrome} {...solid} /></group>
          <mesh ref={(node) => { collars.current[i] = node; }} position-y={BASE + HEIGHT * LINKS[i]} geometry={parts.collar} material={m.steel} {...solid} />
        </group>
        {/* Software */}
        {i === 0 && <group {...machine(0)}>
          <mesh geometry={parts.base} material={m.graphite} {...solid} />
          <instancedMesh ref={blocks} args={[parts.cell, m.aluminium, cells.length]} frustumCulled={false} {...solid} />
        </group>}
        {/* Automation */}
        {i === 1 && <group {...machine(1)}>
          <mesh geometry={parts.housing} material={m.steel} {...solid} />
          <mesh geometry={parts.guides} material={m.chrome} {...solid} />
          <mesh ref={screw} geometry={parts.screw} material={m.chrome} {...solid} />
          <mesh ref={carriage} geometry={parts.carriage} material={m.aluminium} {...solid} />
        </group>}
        {/* Intelligence */}
        {i === 2 && <group {...machine(2)}>
          <mesh geometry={parts.housing} material={m.graphite} {...solid} />
          <mesh geometry={parts.axle} material={m.steel} {...solid} />
          <instancedMesh ref={louvres} args={[parts.louvre, m.aluminium, LOUVRES]} frustumCulled={false} {...solid} />
          <mesh geometry={parts.pane} material={m.glass} />
        </group>}
        {/* Orchestration */}
        {i === 3 && <group {...machine(3)}>
          <mesh geometry={parts.housing} material={m.graphite} {...solid} />
          <mesh geometry={parts.shaft} material={m.chrome} {...solid} />
          {Array.from({ length: SELECTORS }, (_, n) => <mesh key={n} ref={(node) => { selectors.current[n] = node; }} geometry={parts.selector} material={n % 2 ? m.steel : m.aluminium} position-y={0.17 + n * 0.285} {...solid} />)}
        </group>}
      </group>)}
    </group>
  </>;
}

/** The About page's own scene: ONEXA as one precise machine made of five that work together. */
export default function EcosystemWorld({ active, still, position }: Props) {
  return <SceneCanvas active={active} still={still} sharpest={1.35} camera={{ position: [0, 5, 13], fov: 24, near: 2, far: 45 }} style={{ pointerEvents: "none" }}>
    {(onReady) => <Room still={still} position={position} onReady={onReady} />}
  </SceneCanvas>;
}
