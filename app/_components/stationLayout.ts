import { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

/** Distance along the corridor between two project stations. */
export const STATION_SPACING = 22;

/** Objects sit close to the camera, but should leave the frame as if they stood this deep in the hall. */
const APPARENT_DEPTH = 11;

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Fits a project's 3D object into the part of the screen the project card leaves free,
 * based on where the exhibition camera rests at a station (see CameraRig).
 * Positions are relative to the station.
 */
function getStationLayout(width: number, height: number, fov: number) {
  const compact = width < 700;
  const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 100);
  camera.position.set(-8, compact ? 3.65 : 4.15, compact ? 10.5 : 12.8);
  camera.lookAt(0, compact ? 4.45 : 4.55, -5.8);
  camera.updateMatrixWorld();

  // Landscape screens have room beside the card; portrait ones only above it.
  const beside = width >= 640 && width > height;
  const left = beside ? 512 : 12;
  const right = width - (width >= 1000 ? 48 : 12);
  const top = beside ? Math.min(92, height * 0.12) : height < 700 ? 108 : 136;
  const bottom = height - (beside ? Math.min(84, height * 0.1) : width < 640 ? 352 : 400);
  const radius = Math.min((right - left) / 2, (bottom - top) / 2, 330);

  const depth = compact ? 2.4 : 4.2;
  const unitsPerPixel = (2 * depth * Math.tan(THREE.MathUtils.degToRad(fov / 2))) / height;
  const offsetX = ((left + right) / 2 - width / 2) * unitsPerPixel;
  const offsetY = (height / 2 - (top + bottom) / 2) * unitsPerPixel;
  const position = new THREE.Vector3(offsetX, offsetY, -depth).applyMatrix4(camera.matrixWorld);
  const facing = new THREE.Matrix4().lookAt(camera.position, position, UP);

  return {
    compact,
    position,
    quaternion: new THREE.Quaternion().setFromRotationMatrix(facing),
    /** World-space radius available to the object. */
    radius: Math.max(0.01, radius * unitsPerPixel),
    restX: camera.position.x,
    follow: 1 - depth / APPARENT_DEPTH,
  };
}

export type StationLayout = ReturnType<typeof getStationLayout>;

export function useStationLayout(): StationLayout {
  const { width, height } = useThree((state) => state.size);
  const fov = useThree((state) => (state.camera as THREE.PerspectiveCamera).fov);
  return useMemo(() => getStationLayout(width, height, fov), [width, height, fov]);
}

/** Call every frame: keeps the object's on-screen travel in step with the hall while scrolling. */
export function placeAtStation(object: THREE.Object3D, layout: StationLayout, camera: THREE.Camera, stationIndex: number) {
  object.position.copy(layout.position);
  object.position.x += (camera.position.x - stationIndex * STATION_SPACING - layout.restX) * layout.follow;
}
