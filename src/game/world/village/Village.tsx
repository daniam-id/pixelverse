import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { BuiltVillage } from './build';
import { useGameStore } from '@/game/state/store';

export function Village({ built, reducedMotion }: { built: BuiltVillage; reducedMotion: boolean }) {
  const sailsRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const chestOpened = useGameStore((s) => s.chestOpened);

  const sails = useMemo(() => {
    built.windmillSails.position.set(0, 0, 0);
    return built.windmillSails;
  }, [built]);

  const lid = useMemo(() => built.chestLid, [built]);

  useEffect(() => {
    if (lidRef.current) lidRef.current.rotation.x = chestOpened ? -1.15 : 0;
  }, [chestOpened]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (sailsRef.current) {
      sailsRef.current.rotation.z -= dt * (reducedMotion ? 0.06 : 0.42);
    }
    if (lidRef.current) {
      const target = chestOpened ? -1.15 : 0;
      lidRef.current.rotation.x += (target - lidRef.current.rotation.x) * Math.min(1, dt * 8);
    }
  });

  return (
    <group>
      <primitive object={built.staticGroup} />
      <group position={built.windmillHub} rotation={[0, built.windmillRotY, 0]}>
        <primitive object={sails} ref={sailsRef} />
      </group>
      {built.bannerCloths.map((b, i) => (
        <primitive key={i} object={b.mesh} />
      ))}
      <primitive object={lid} ref={lidRef} />
    </group>
  );
}
