'use client';

import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { MaterialLibrary, MaterialId } from '@/game/world/materials';
import { groundY } from '@/game/world/village/layout';
import { asset } from '@/content/paths';

const MODEL_MATERIALS: Record<string, MaterialId> = {
  stone: 'limestone',
  plaster: 'plaster',
  timber: 'timber',
  wood: 'wood_planks',
  teal_roof: 'roof_teal',
  terracotta: 'roof_terracotta',
  gold: 'gold',
  window_glow: 'window_glow',
  iron: 'metal_iron',
  cloth_red: 'fabric_red',
};

const MODELS: { file: string; x: number; z: number; rotY: number }[] = [
  { file: 'bell_pavilion.glb', x: -2.2, z: -0.9, rotY: 0.25 },
  { file: 'inn.glb', x: 5.6, z: -9.2, rotY: -0.69 },
];

/** M1-R Experiment C: Blender-authored hero models with the handcrafted pixel-art material library. */
export function ModelField({ library }: { library: MaterialLibrary }) {
  const [scenes, setScenes] = useState<THREE.Group[]>([]);
  const mats = useMemo(() => {
    const out = new Map<string, THREE.MeshStandardMaterial>();
    for (const [name, id] of Object.entries(MODEL_MATERIALS)) {
      const m = library.get(id).clone();
      m.vertexColors = false;
      m.side = THREE.FrontSide;
      out.set(name, m);
    }
    return out;
  }, [library]);

  useEffect(() => {
    let cancelled = false;
    const loader = new GLTFLoader();
    Promise.all(MODELS.map((m) => loader.loadAsync(asset(`/models/${m.file}`)))).then((gltfs) => {
      if (cancelled) return;
      const groups = gltfs.map((g, i) => {
        const root = g.scene;
        root.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          const src = mesh.material as THREE.MeshStandardMaterial;
          const mapped = mats.get(src.name);
          if (mapped) mesh.material = mapped;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        });
        const m = MODELS[i];
        root.position.set(m.x, groundY(m.x, m.z), m.z);
        root.rotation.y = m.rotY;
        return root;
      });
      setScenes(groups);
    });
    return () => {
      cancelled = true;
    };
  }, [mats]);

  return (
    <group>
      {scenes.map((s, i) => (
        <primitive key={i} object={s} />
      ))}
    </group>
  );
}
