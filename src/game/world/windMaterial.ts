import * as THREE from 'three';
import { sharedUniforms } from '@/game/scene/shared';

export function makeWindMaterial(
  base: THREE.MeshStandardMaterial,
  strength: number,
  mode: 'foliage' | 'cloth' = 'foliage',
): THREE.MeshStandardMaterial {
  const mat = base.clone();
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedUniforms.uTime;
    shader.uniforms.uWind = { value: strength };
    const heightExpr =
      mode === 'cloth'
        ? 'clamp(0.5 - position.y / 1.75, 0.0, 1.0)'
        : 'clamp(0.45 + (position.y - 2.0) * 0.12, 0.35, 1.0)';
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wpWind = modelMatrix * vec4(position, 1.0);
        float windPhase = wpWind.x * 0.35 + wpWind.z * 0.27;
        float windSway = sin(uTime * 1.5 + windPhase) * 0.6 + sin(uTime * 2.6 + windPhase * 2.1) * 0.4;
        float windHeight = ${heightExpr};
        transformed.x += windSway * uWind * windHeight;
        transformed.z += cos(uTime * 1.2 + windPhase) * uWind * 0.5 * windHeight;
        `,
      );
  };
  mat.customProgramCacheKey = () => `pv-wind-${mode}-${strength}`;
  return mat;
}
