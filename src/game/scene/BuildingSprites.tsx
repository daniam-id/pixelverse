'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import type { ArtLibrary } from '@/game/art/artData';
import { COLORS, sharedUniforms } from './shared';
import { makeBlobShadowTexture } from './proceduralTextures';
import { SPRITE_PIECES, groundY } from '@/game/world/village/layout';
import type { QualityTier } from '@/game/systems/quality';

/** World metres per sprite pixel — matches the tree billboards (6.2 m / 192 px). */
export const SPRITE_PX = 0.032;

export function BuildingField({ art, quality, exclude }: { art: ArtLibrary; quality: QualityTier; exclude?: string[] }) {
  const tex = art.textures.get('buildings');
  const { mesh, shadows } = useMemo(() => {
    const m = art.manifest.buildings;
    if (!m) return { mesh: null, shadows: null };
    const pieces = exclude && exclude.length ? SPRITE_PIECES.filter((p) => !exclude.includes(p.id)) : SPRITE_PIECES;
    const count = pieces.length;
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.translate(0, 0.5, 0);
    const uvRects = new Float32Array(count * 4);
    const anchors = new Float32Array(count * 2);
    const flips = new Float32Array(count);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uPx: { value: SPRITE_PX },
        uCell: { value: new THREE.Vector2(m.cellW, m.cellH) },
        uFogColor: { value: COLORS.horizonPeach },
        uFogDensity: { value: 0.0042 },
        uTint: { value: new THREE.Color('#FFF3E0') },
      },
      vertexShader: /* glsl */ `
        uniform float uPx;
        uniform vec2 uCell;
        attribute vec4 aUvRect;
        attribute vec2 aAnchor;
        attribute float aFlip;
        varying vec2 vUv;
        varying vec3 vWorld;
        varying float vV;
        void main() {
          vec3 center = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          vec3 toCam = cameraPosition - center;
          toCam.y = 0.0;
          float len = length(toCam);
          vec3 fwd = len > 0.001 ? toCam / len : vec3(0.0, 0.0, 1.0);
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
          float u = position.x + 0.5;
          float v = position.y;
          float worldW = uCell.x * uPx;
          float worldH = uCell.y * uPx;
          float anchorFromBottom = (uCell.y - aAnchor.y) * uPx;
          float xOff = (u - aAnchor.x / uCell.x) * worldW;
          float yOff = v * worldH - anchorFromBottom;
          vec3 world = center + right * xOff + vec3(0.0, yOff, 0.0);
          vWorld = world;
          vV = v;
          float uu = aFlip > 0.5 ? 1.0 - u : u;
          vUv = vec2(mix(aUvRect.x, aUvRect.z, uu), mix(aUvRect.y, aUvRect.w, v));
          gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform vec3 uTint;
        varying vec2 vUv;
        varying vec3 vWorld;
        varying float vV;
        void main() {
          vec4 t = texture2D(uMap, vUv);
          if (t.a < 0.5) discard;
          vec3 col = t.rgb * uTint;
          col *= mix(0.93, 1.03, smoothstep(0.0, 0.3, vV));
          float fogF = 1.0 - exp(-pow(distance(vWorld, cameraPosition) * uFogDensity, 2.0));
          col = mix(col, uFogColor, fogF);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    const shadowGeo = new THREE.PlaneGeometry(1, 1);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: makeBlobShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
      color: '#1A1428',
    });
    const shadows = quality === 'low' ? null : new THREE.InstancedMesh(shadowGeo, shadowMat, count);
    pieces.forEach((p, i) => {
      const cell = m.sprites[p.sprite];
      if (!cell) return;
      const u0 = cell.col / m.cols;
      const u1 = (cell.col + 1) / m.cols;
      const v1 = 1 - cell.row / m.rows;
      const v0 = 1 - (cell.row + 1) / m.rows;
      uvRects.set([u0, v0, u1, v1], i * 4);
      anchors.set([cell.ax, cell.ay], i * 2);
      flips[i] = p.flip ? 1 : 0;
      const y = groundY(p.x, p.z);
      dummy.position.set(p.x, y, p.z);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (shadows) {
        const w = p.shadowW ?? 3.2;
        const d = p.shadowD ?? 1.6;
        dummy.position.set(p.x + (p.shadowX ?? 0.5), y + 0.05, p.z + (p.shadowZ ?? 0.2));
        dummy.scale.set(w, d, 1);
        dummy.updateMatrix();
        shadows.setMatrixAt(i, dummy.matrix);
      }
    });
    geo.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(uvRects, 4));
    geo.setAttribute('aAnchor', new THREE.InstancedBufferAttribute(anchors, 2));
    geo.setAttribute('aFlip', new THREE.InstancedBufferAttribute(flips, 1));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    if (shadows) {
      shadows.instanceMatrix.needsUpdate = true;
      shadows.frustumCulled = false;
      shadows.renderOrder = 2;
    }
    return { mesh, shadows };
  }, [art, tex, quality, exclude]);

  if (!tex || !mesh) return null;
  return (
    <group>
      <primitive object={mesh} />
      {shadows ? <primitive object={shadows} /> : null}
    </group>
  );
}
