import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import { PixelverseGradeEffect } from './PixelverseGradeEffect';
import { sharedUniforms } from './shared';

export interface PostFXProps {
  quality: 'high' | 'medium' | 'low';
  reducedMotion: boolean;
}

export function PostFX({ quality, reducedMotion }: PostFXProps) {
  const effect = useMemo(() => new PixelverseGradeEffect(), []);
  const { size } = useThree();

  useFrame(() => {
    const u = effect.uniforms;
    u.get('uResolution')!.value.set(size.width, size.height);
    u.get('uTime')!.value = sharedUniforms.uTime.value;
    u.get('uReduced')!.value = reducedMotion ? 1 : 0;
    const high = quality === 'high';
    const medium = quality === 'medium';
    u.get('uTilt')!.value = high ? 0.85 : medium ? 0.5 : 0.0;
    u.get('uGrain')!.value = high ? 0.007 : 0.005;
    u.get('uVignette')!.value = high ? 0.24 : 0.2;
    u.get('uExposure')!.value = 1.02;
  });

  return (
    <EffectComposer multisampling={0} enableNormalPass={false} frameBufferType={THREE.HalfFloatType}>
      <Bloom
        mipmapBlur
        intensity={quality === 'low' ? 0.36 : 0.5}
        luminanceThreshold={0.82}
        luminanceSmoothing={0.28}
        radius={0.72}
      />
      <primitive object={effect} />
    </EffectComposer>
  );
}
