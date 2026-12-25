'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useRef } from 'react';
import type { Mesh } from 'three';

function ProofCube() {
  const ref = useRef<Mesh>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.4;
  });
  return (
    <mesh ref={ref} position={[0, 0.5, 0]} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#F2A65A" roughness={0.6} metalness={0.05} />
    </mesh>
  );
}

export default function PixelverseCanvas() {
  return (
    <main className="pv-root" data-testid="pixelverse-root">
      <Canvas shadows camera={{ position: [3.2, 2.4, 3.6], fov: 35 }} dpr={[1, 2]}>
        <color attach="background" args={['#1B1F3B']} />
        <hemisphereLight args={['#F6E7C8', '#3E7C4F', 0.9]} />
        <directionalLight position={[4, 6, 3]} intensity={2.2} color="#FFC857" castShadow />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[12, 12]} />
          <meshStandardMaterial color="#3E7C4F" roughness={0.95} />
        </mesh>
        <ProofCube />
        <OrbitControls enablePan={false} />
      </Canvas>
    </main>
  );
}
