'use client';

import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import { V2GradeEffect } from './V2GradeEffect';
import { sharedUniforms } from '@/game/scene/shared';

export function V2PostFX({ quality }: { quality: 'high' | 'medium' | 'low' }) {
  const effect = useMemo(() => new V2GradeEffect(), []);
  const { gl } = useThree();
  const buf = useMemo(() => new THREE.Vector2(960, 540), []);

  useFrame(() => {
    const u = effect.uniforms;
    gl.getDrawingBufferSize(buf);
    u.get('uResolution')!.value.set(buf.x, buf.y);
    u.get('uTime')!.value = sharedUniforms.uTime.value;
    const high = quality === 'high';
    const medium = quality === 'medium';
    u.get('uTilt')!.value = high ? 0.2 : medium ? 0.12 : 0.0;
    u.get('uGrain')!.value = high ? 0.002 : 0.0015;
    u.get('uVignette')!.value = high ? 0.22 : 0.18;
    u.get('uExposure')!.value = 1.04;
  });

  return (
    <EffectComposer multisampling={0} enableNormalPass={false} frameBufferType={THREE.HalfFloatType}>
      <Bloom mipmapBlur intensity={quality === 'low' ? 0.3 : 0.42} luminanceThreshold={0.86} luminanceSmoothing={0.3} radius={0.68} />
      <primitive object={effect} />
    </EffectComposer>
  );
}
