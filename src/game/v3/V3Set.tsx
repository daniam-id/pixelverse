'use client';

import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { V3_PLACEMENTS, v3GroundY } from './layout';

export const V3_MODEL_FILES = Array.from(new Set([...V3_PLACEMENTS.map((p) => p.model), 'bell']));

/** Every material name the v3 GLBs reference (one merged draw call each). */
export const V3_SET_MATERIALS = [
  'cliff_rock',
  'dirt_path',
  'fabric_cream',
  'fabric_red',
  'fabric_teal',
  'foliage',
  'gold',
  'limestone',
  'metal_iron',
  'parchment',
  'plaster',
  'roof_teal',
  'roof_terracotta',
  'roof_thatch',
  'rune_glow',
  'rune_plate',
  'rune_stone',
  'timber',
  'water',
  'weathered_stone',
  'window_glow',
  'wood_planks',
];

const DOUBLE_SIDED = new Set(['roof_teal', 'roof_terracotta', 'roof_thatch', 'fabric_red', 'fabric_teal']);
const UNLIT_GLOW = new Set(['rune_glow']);
const EMISSIVE: Record<string, { color: string; intensity: number }> = {
  window_glow: { color: '#FFB040', intensity: 0.55 },
  rune_glow: { color: '#7FE3E0', intensity: 0.95 },
};

export function makeGradientMap(): THREE.DataTexture {
  const steps = [0.38, 0.58, 0.8, 0.94, 1.0];
  const data = new Uint8Array(steps.length * 4);
  steps.forEach((v, i) => {
    const b = Math.round(v * 255);
    data[i * 4] = b;
    data[i * 4 + 1] = b;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  });
  const tex = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function loadV3Texture(loader: THREE.TextureLoader, name: string): Promise<THREE.Texture> {
  return loader.loadAsync(`/v3/textures/${name}.png?v=33`).then((tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  });
}

function useToonMaterials(names: string[]): Map<string, THREE.MeshToonMaterial> | null {
  const [mats, setMats] = useState<Map<string, THREE.MeshToonMaterial> | null>(null);
  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    const grad = makeGradientMap();
    Promise.all(names.map((n) => loadV3Texture(loader, n === 'rune_plate' ? 'rune_stone' : n).then((t) => [n, t] as const)))
      .then((entries) => {
        if (cancelled) return;
        const out = new Map<string, THREE.MeshToonMaterial>();
        for (const [name, tex] of entries) {
          const m = new THREE.MeshToonMaterial({ map: tex, gradientMap: grad, fog: true });
          m.name = name;
          if (UNLIT_GLOW.has(name)) {
            m.emissive = new THREE.Color('#7FE3E0');
            m.emissiveIntensity = 1.0;
            m.emissiveMap = tex;
            m.color = new THREE.Color('#1B3A44');
          }
          if (DOUBLE_SIDED.has(name)) m.side = THREE.DoubleSide;
          const em = EMISSIVE[name];
          if (em) {
            m.emissive = new THREE.Color(em.color);
            m.emissiveIntensity = em.intensity;
            m.emissiveMap = tex;
          }
          out.set(name, m);
        }
        setMats(out);
      })
      .catch((err) => console.error('[v3] texture load failed', err));
    return () => {
      cancelled = true;
    };
  }, [names]);
  return mats;
}

export interface V3SetProps {
  bellRef?: React.RefObject<THREE.Group | null>;
}

/**
 * Loads the Blender-authored v3 set once, then merges every static placement
 * into one geometry per material so the whole village costs ~20 draw calls.
 */
export function V3Set({ bellRef }: V3SetProps) {
  const mats = useToonMaterials(V3_SET_MATERIALS);
  const [templates, setTemplates] = useState<Map<string, THREE.Group> | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loader = new GLTFLoader();
    Promise.all(V3_MODEL_FILES.map((f) => loader.loadAsync(`/models/v3/${f}.glb?v=33`).then((g) => [f, g.scene] as const)))
      .then((entries) => {
        if (!cancelled) setTemplates(new Map(entries));
      })
      .catch((err) => console.error('[v3] model load failed', err));
    return () => {
      cancelled = true;
    };
  }, []);

  const merged = useMemo(() => {
    if (!templates || !mats) return null;
    const buckets = new Map<string, THREE.BufferGeometry[]>();
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    for (const p of V3_PLACEMENTS) {
      const tpl = templates.get(p.model);
      if (!tpl) continue;
      tpl.updateMatrixWorld(true);
      pos.set(p.x, p.y ?? v3GroundY(p.x, p.z), p.z);
      q.setFromAxisAngle(up, p.rotY);
      const s = p.scale ?? 1;
      scl.set(s, s, s);
      m4.compose(pos, q, scl);
      tpl.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const name = (mesh.material as THREE.Material).name;
        if (!mats.has(name)) return;
        let geo = mesh.geometry.clone();
        geo.applyMatrix4(mesh.matrixWorld);
        geo.applyMatrix4(m4);
        if (geo.index) geo = geo.toNonIndexed();
        for (const key of Object.keys(geo.attributes)) {
          if (key !== 'position' && key !== 'normal' && key !== 'uv') geo.deleteAttribute(key);
        }
        const list = buckets.get(name) ?? [];
        list.push(geo);
        buckets.set(name, list);
      });
    }
    const out: { name: string; geo: THREE.BufferGeometry }[] = [];
    for (const [name, list] of buckets) {
      const geo = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      if (geo) out.push({ name, geo });
    }
    return out;
  }, [templates, mats]);

  const bell = useMemo(() => {
    if (!templates || !mats) return null;
    const tpl = templates.get('bell');
    if (!tpl) return null;
    const g = tpl.clone(true);
    g.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mapped = mats.get((mesh.material as THREE.Material).name);
      if (mapped) mesh.material = mapped;
      mesh.castShadow = true;
    });
    g.position.set(-2.2, v3GroundY(-2.2, -0.9) + 3.2, -0.9);
    g.rotation.y = 0.25;
    return <primitive key="bell" object={g} ref={bellRef} />;
  }, [templates, mats, bellRef]);

  if (!merged || !mats) return null;
  return (
    <group name="v3-set">
      {merged.map(({ name, geo }) => (
        <mesh key={name} geometry={geo} material={mats.get(name)!} castShadow={name !== 'window_glow' && name !== 'rune_glow' && name !== 'rune_plate'} receiveShadow />
      ))}
      {bell}
    </group>
  );
}
