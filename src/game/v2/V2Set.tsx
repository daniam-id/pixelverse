'use client';

import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { MaterialLibrary, MaterialId, MaterialVariantOptions } from '@/game/world/materials';
import { V2_PLACEMENTS, v2GroundY } from './layout';
import { asset } from '@/content/paths';

const DIRECT: Record<string, MaterialId> = {
  limestone: 'limestone',
  weathered_stone: 'weathered_stone',
  mossy_stone: 'mossy_stone',
  cliff_rock: 'cliff_rock',
  plaster: 'plaster',
  timber: 'timber',
  wood_planks: 'wood_planks',
  roof_terracotta: 'roof_terracotta',
  roof_teal: 'roof_teal',
  roof_thatch: 'roof_thatch',
  grass: 'grass',
  dirt_path: 'dirt_path',
  cobblestone: 'cobblestone',
  foliage: 'foliage',
  bark: 'bark',
  fabric_red: 'fabric_red',
  fabric_teal: 'fabric_teal',
  fabric_cream: 'fabric_cream',
  metal_iron: 'metal_iron',
  gold: 'gold',
  parchment: 'parchment',
  window_glow: 'window_glow',
  rune_stone: 'rune_stone',
  water: 'water',
};

const VARIANTS: Record<string, { id: MaterialId; key: string; opts: MaterialVariantOptions }> = {
  foliage: {
    id: 'foliage',
    key: 'v2-mid',
    opts: { paletteMap: { '#1f4d3a': '#2c6446', '#3e7c4f': '#55964f', '#8fbf5a': '#a4cf62' } },
  },
  foliage_light: {
    id: 'foliage',
    key: 'v2-light',
    opts: { paletteMap: { '#1f4d3a': '#3e7c4f', '#3e7c4f': '#74ae58', '#8fbf5a': '#cfe67e' } },
  },
  foliage_deep: {
    id: 'foliage',
    key: 'v2-deep',
    opts: { paletteMap: { '#1f4d3a': '#245040', '#3e7c4f': '#3c7550', '#8fbf5a': '#6fa35c' } },
  },
};

const DOUBLE_SIDED: MaterialId[] = ['roof_teal', 'roof_terracotta', 'roof_thatch', 'fabric_red', 'fabric_teal'];

export const V2_MODEL_FILES = Array.from(new Set([...V2_PLACEMENTS.map((p) => p.model), 'bell']));

function makeMaterials(library: MaterialLibrary): Map<string, THREE.MeshStandardMaterial> {
  const out = new Map<string, THREE.MeshStandardMaterial>();
  for (const [name, id] of Object.entries(DIRECT)) {
    const m = library.get(id).clone();
    m.vertexColors = false;
    m.side = DOUBLE_SIDED.includes(id) ? THREE.DoubleSide : THREE.FrontSide;
    if (id === 'window_glow') {
      m.emissive = new THREE.Color('#FFC45A');
      m.emissiveIntensity = 1.35;
      m.emissiveMap = m.map;
    }
    if (id === 'gold') {
      m.metalness = 0.28;
      m.roughness = 0.42;
      m.emissive = new THREE.Color('#F2C14E');
      m.emissiveIntensity = 0.16;
      m.emissiveMap = m.map;
    }
    if (id === 'metal_iron') {
      m.metalness = 0.2;
      m.roughness = 0.62;
    }
    out.set(name, m);
  }
  for (const [name, v] of Object.entries(VARIANTS)) {
    const m = library.variant(v.id, v.key, v.opts).clone();
    m.vertexColors = false;
    out.set(name, m);
  }
  out.delete('foliage');
  out.set('foliage', (() => {
    const m = library.variant('foliage', 'v2-mid', VARIANTS.foliage.opts).clone();
    m.vertexColors = false;
    return m;
  })());
  return out;
}

export interface V2SetProps {
  library: MaterialLibrary;
  quality: 'high' | 'medium' | 'low';
  bellRef?: React.RefObject<THREE.Group | null>;
}

/** Loads the Blender-authored v2 set once and places every piece on the terrain. */
export function V2Set({ library, quality, bellRef }: V2SetProps) {
  const [templates, setTemplates] = useState<Map<string, THREE.Group> | null>(null);
  const mats = useMemo(() => makeMaterials(library), [library]);

  useEffect(() => {
    let cancelled = false;
    const loader = new GLTFLoader();
    Promise.all(V2_MODEL_FILES.map((f) => loader.loadAsync(asset(`/models/v2/${f}.glb`)).then((g) => [f, g.scene] as const)))
      .then((entries) => {
        if (cancelled) return;
        const map = new Map<string, THREE.Group>();
        for (const [file, root] of entries) {
          root.traverse((o) => {
            const mesh = o as THREE.Mesh;
            if (!mesh.isMesh) return;
            const src = mesh.material as THREE.MeshStandardMaterial;
            const mapped = mats.get(src.name);
            if (mapped) mesh.material = mapped;
            mesh.castShadow = src.name !== 'window_glow';
            mesh.receiveShadow = true;
          });
          map.set(file, root);
        }
        setTemplates(map);
      })
      .catch((err) => console.error('[v2] model load failed', err));
    return () => {
      cancelled = true;
    };
  }, [mats]);

  const bell = useMemo(() => {
    if (!templates) return null;
    const tpl = templates.get('bell');
    if (!tpl) return null;
    const g = tpl.clone(true);
    g.position.set(-2.2, v2GroundY(-2.2, -0.9) + 3.0, -0.9);
    g.rotation.y = 0.25;
    return <primitive key="bell" object={g} ref={bellRef} />;
  }, [templates, bellRef]);

  const placed = useMemo(() => {
    if (!templates) return null;
    return V2_PLACEMENTS.map((p) => {
      const tpl = templates.get(p.model);
      if (!tpl) return null;
      const g = tpl.clone(true);
      g.position.set(p.x, v2GroundY(p.x, p.z), p.z);
      g.rotation.y = p.rotY;
      const s = p.scale ?? 1;
      g.scale.setScalar(s);
      return <primitive key={p.id} object={g} />;
    });
  }, [templates]);

  if (quality === 'low' && templates) {
    // low tier: same set, shadows are disabled by the Lighting component
  }
  return (
    <group name="v2-set">
      {placed}
      {bell}
    </group>
  );
}
