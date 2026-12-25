import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import { PixelverseGradeEffect } from './PixelverseGradeEffect';
import { sharedUniforms, SUN_DIRECTION } from './shared';

export interface PostFXProps {
  quality: 'high' | 'medium' | 'low';
  reducedMotion: boolean;
}

export function PostFX({ quality, reducedMotion }: PostFXProps) {
  const effect = useMemo(() => new PixelverseGradeEffect(), []);
  const { camera, size } = useThree();
  const sunWorld = useMemo(() => new THREE.Vector3(), []);
  const projected = useMemo(() => new THREE.Vector3(), []);
  const frameRef = useRef(0);

  useFrame(() => {
    frameRef.current++;
    const u = effect.uniforms;
    u.get('uResolution')!.value.set(size.width, size.height);
    u.get('uTime')!.value = sharedUniforms.uTime.value;
    u.get('uReduced')!.value = reducedMotion ? 1 : 0;
    const high = quality === 'high';
    const medium = quality === 'medium';
    u.get('uTilt')!.value = high ? 1.0 : medium ? 0.6 : 0.0;
    u.get('uGodRays')!.value = high ? 0.55 : medium ? 0.3 : 0.0;
    u.get('uGrain')!.value = high ? 0.016 : 0.012;
    u.get('uVignette')!.value = high ? 0.34 : 0.28;
    u.get('uExposure')!.value = 1.06;
    sunWorld.copy(camera.position).addScaledVector(SUN_DIRECTION, 500);
    projected.copy(sunWorld).project(camera);
    const visible = projected.z < 1 && Math.abs(projected.x) < 1.35 && Math.abs(projected.y) < 1.35;
    u.get('uSunScreen')!.value.set(projected.x * 0.5 + 0.5, projected.y * 0.5 + 0.5);
    u.get('uSunVisible')!.value = visible ? 1 : 0;
  });

  return (
    <EffectComposer multisampling={0} enableNormalPass={false} frameBufferType={THREE.HalfFloatType}>
      <Bloom
        mipmapBlur
        intensity={quality === 'low' ? 0.42 : 0.62}
        luminanceThreshold={0.78}
        luminanceSmoothing={0.28}
        radius={0.72}
      />
      <primitive object={effect} />
    </EffectComposer>
  );
}
