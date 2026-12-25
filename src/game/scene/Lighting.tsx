import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SUN_DIRECTION } from './shared';

export interface PointLightDef {
  x: number;
  y: number;
  z: number;
  color?: string;
  intensity?: number;
  distance?: number;
}

export interface LightingProps {
  quality: 'high' | 'medium' | 'low';
  lights: PointLightDef[];
  focus?: [number, number, number];
}

export function Lighting({ quality, lights, focus = [0, 0, 0] }: LightingProps) {
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const { scene } = useThree();
  const shadowSize = quality === 'high' ? 2048 : quality === 'medium' ? 1024 : 512;
  const maxLights = quality === 'high' ? 12 : quality === 'medium' ? 6 : 3;

  useEffect(() => {
    scene.fog = new THREE.FogExp2(new THREE.Color('#F4B582').getHex(), 0.0072);
    return () => {
      scene.fog = null;
    };
  }, [scene]);

  const activeLights = useMemo(() => lights.slice(0, maxLights), [lights, maxLights]);

  useFrame(() => {
    const sun = sunRef.current;
    if (!sun) return;
    sun.position.set(focus[0] + SUN_DIRECTION.x * 70, focus[1] + SUN_DIRECTION.y * 70, focus[2] + SUN_DIRECTION.z * 70);
    sun.target.position.set(focus[0], focus[1], focus[2]);
    sun.target.updateMatrixWorld();
  });

  return (
    <group>
      <hemisphereLight args={['#FFD9B8', '#5E4E96', 1.05]} />
      <ambientLight color="#7A6AB8" intensity={0.58} />
      <directionalLight
        ref={sunRef}
        color="#FFC98A"
        intensity={3.1}
        castShadow={quality !== 'low'}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
        shadow-camera-near={1}
        shadow-camera-far={160}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
      />
      {activeLights.map((l, i) => (
        <pointLight
          key={i}
          position={[l.x, l.y, l.z]}
          color={l.color ?? '#FFB060'}
          intensity={(l.intensity ?? 9) * 0.78}
          distance={l.distance ?? 9}
          decay={2}
        />
      ))}
    </group>
  );
}
