import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { cameraRuntime, playerRuntime } from '@/game/state/runtime';
import { CAMERA_LIMITS, cameraOffset, dampOrbit } from '@/game/systems/camera';
import { isBlocked } from '@/game/systems/collision';
import { terrainHeight } from '@/game/world/terrain';
import type { HeroShot } from '@/game/world/village/layout';
import type { Collider } from '@/game/world/kit/types';

export interface CameraRigProps {
  heroShots: HeroShot[];
  colliders: Collider[];
  reducedMotion: boolean;
}

export function CameraRig({ heroShots, colliders, reducedMotion }: CameraRigProps) {
  const { camera, size } = useThree();
  const posRef = useRef(new THREE.Vector3(13, 12, 16));
  const lookRef = useRef(new THREE.Vector3(0, 2, 0));
  const prevMode = useRef<string>('follow');
  const targetVec = useRef(new THREE.Vector3());
  const desiredVec = useRef(new THREE.Vector3());

  useFrame((_, delta) => {
    const cam = camera as THREE.PerspectiveCamera;
    const dt = Math.min(delta, 0.05);
    if (cameraRuntime.mode === 'hero' && cameraRuntime.heroId) {
      const shot = heroShots.find((s) => s.id === cameraRuntime.heroId);
      if (shot) {
        cam.position.set(shot.position[0], shot.position[1], shot.position[2]);
        lookRef.current.set(shot.target[0], shot.target[1], shot.target[2]);
        cam.lookAt(lookRef.current);
        if (Math.abs(cam.fov - shot.fov) > 0.01) {
          cam.fov = shot.fov;
          cam.updateProjectionMatrix();
        }
        posRef.current.copy(cam.position);
        prevMode.current = 'hero';
        return;
      }
    }
    const damped = dampOrbit(cameraRuntime, dt, reducedMotion);
    cameraRuntime.yaw = damped.yaw;
    cameraRuntime.pitch = damped.pitch;
    cameraRuntime.distance = damped.distance;

    const tx = playerRuntime.x + playerRuntime.vx * 0.16;
    const tz = playerRuntime.z + playerRuntime.vz * 0.16;
    const ty = playerRuntime.y + 1.15;
    targetVec.current.set(tx, ty, tz);

    const dist = cameraRuntime.distance * (size.width < size.height ? 1.32 : 1);
    const [ox, oy, oz] = cameraOffset(cameraRuntime.yaw, cameraRuntime.pitch, dist);
    let eff = dist;
    for (let i = 1; i <= 10; i++) {
      const t = i / 10;
      const px = tx + ox * t;
      const py = ty + oy * t;
      const pz = tz + oz * t;
      if (isBlocked(px, pz, 0.3, colliders) || py < terrainHeight(px, pz) + 0.5) {
        eff = Math.max(CAMERA_LIMITS.minDistance, dist * (t - 0.12));
        break;
      }
    }
    cameraRuntime.effectiveDistance += (eff - cameraRuntime.effectiveDistance) * (reducedMotion ? 1 : 1 - Math.exp(-dt * 8));
    const [cx, cy, cz] = cameraOffset(cameraRuntime.yaw, cameraRuntime.pitch, cameraRuntime.effectiveDistance);
    desiredVec.current.set(tx + cx, ty + cy, tz + cz);

    if (prevMode.current !== 'follow') {
      posRef.current.copy(cam.position);
      lookRef.current.copy(targetVec.current);
      prevMode.current = 'follow';
    }
    const kPos = reducedMotion ? 1 : 1 - Math.exp(-dt * 7);
    const kLook = reducedMotion ? 1 : 1 - Math.exp(-dt * 9);
    posRef.current.lerp(desiredVec.current, kPos);
    lookRef.current.lerp(targetVec.current, kLook);
    cam.position.copy(posRef.current);
    cam.lookAt(lookRef.current);
    const targetFov = size.width < size.height ? 46 : CAMERA_LIMITS.fov;
    if (Math.abs(cam.fov - targetFov) > 0.01) {
      cam.fov = targetFov;
      cam.updateProjectionMatrix();
    }
  });

  return null;
}
