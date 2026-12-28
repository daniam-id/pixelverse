'use client';

import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import { V3GradeEffect } from './V3GradeEffect';
import { sharedUniforms } from '@/game/scene/shared';

export function V3PostFX({ quality }: { quality: 'high' | 'medium' | 'low' }) {
  const effect = useMemo(() => new V3GradeEffect(), []);
  const { gl } = useThree();
  const buf = useMemo(() => new THREE.Vector2(960, 540), []);

  useFrame(() => {
    const u = effect.uniforms;
    gl.getDrawingBufferSize(buf);
    u.get('uResolution')!.value.set(buf.x, buf.y);
    u.get('uTime')!.value = sharedUniforms.uTime.value;
    const high = quality === 'high';
    const medium = quality === 'medium';
    u.get('uTilt')!.value = high ? 0.16 : medium ? 0.1 : 0.0;
    u.get('uGrain')!.value = high ? 0.0018 : 0.0014;
    u.get('uVignette')!.value = high ? 0.2 : 0.16;
    u.get('uExposure')!.value = 0.94;
  });

  return (
    <EffectComposer multisampling={0} enableNormalPass={false} frameBufferType={THREE.HalfFloatType}>
      {quality === 'high' ? (
        <Bloom mipmapBlur intensity={0.2} luminanceThreshold={0.92} luminanceSmoothing={0.3} radius={0.6} />
      ) : (
        <></>
      )}
      <primitive object={effect} />
    </EffectComposer>
  );
}
