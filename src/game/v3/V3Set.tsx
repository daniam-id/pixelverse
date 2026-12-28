'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { v2Runtime } from '@/game/v2/state';
import { KINGDOM_GATE } from '@/game/world/kingdom/layout';
import { V3_PLACEMENTS, v3GroundY, type V3Placement } from './layout';
import { asset } from '@/content/paths';

export const V3_MODEL_FILES = Array.from(new Set([...V3_PLACEMENTS.map((p) => p.model), 'bell', 'kingdom_door']));
/** Which district a model file belongs to — new districts register here and join the deferred load queue. */
export function districtOfModel(f: string): V3SetGroup {
  if (f.startsWith('kingdom_') || f === 'journey_tower') return 'kingdom';
  if (f.startsWith('sanctuary_')) return 'sanctuary';
  return 'village';
}
export const V3_DISTRICT_FILES: Record<V3SetGroup, string[]> = { village: [], sanctuary: [], kingdom: [] };
for (const f of V3_MODEL_FILES) V3_DISTRICT_FILES[districtOfModel(f)].push(f);
/** Core (village + sanctuary) models the first frame needs; every other district is fetched right after. */
export const V3_CORE_MODEL_FILES = [...V3_DISTRICT_FILES.village, ...V3_DISTRICT_FILES.sanctuary];
export const V3_KINGDOM_MODEL_FILES = V3_DISTRICT_FILES.kingdom;
/** Load progress, so the ready signal can wait for the kingdom set only when booting into it. */
export const v3AssetState = { core: false, kingdom: false };
/** The shared window-glow material, so the day/night clock can drive its emissive. */
export const v3GlowState: { window: THREE.MeshToonMaterial | null } = { window: null };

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
  'mossy_stone',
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
/** Materials whose geometry casts a shadow-map shadow (buildings and big pieces; small props and glows do not). */
const CASTER_MATERIALS = new Set(['plaster', 'roof_teal', 'roof_terracotta', 'roof_thatch', 'timber', 'wood_planks', 'limestone', 'weathered_stone', 'mossy_stone', 'cliff_rock']);
/** Medium tier merges the set by material, so it keeps the main silhouette casters only (roofs, timber, plaster, planks). */
const MEDIUM_CASTER_MATERIALS = new Set(['plaster', 'roof_teal', 'roof_terracotta', 'roof_thatch', 'timber', 'wood_planks']);

export type V3SetGroup = 'village' | 'sanctuary' | 'kingdom';

export function placementGroup(p: V3Placement): V3SetGroup {
  if (p.id.startsWith('sanctuary-')) return 'sanctuary';
  if (p.id.startsWith('kingdom-') || p.id.startsWith('journey-') || p.id.startsWith('b-')) return 'kingdom';
  return 'village';
}

export function activeSetGroup(): V3SetGroup {
  const rt = v2Runtime;
  if (rt.heroShot === 'sanctuary') return 'sanctuary';
  if (rt.heroShot === 'kingdom') return 'kingdom';
  if (rt.heroShot === 'green') return 'village';
  if (rt.district === 'sanctuary' || rt.district === 'stair') return 'sanctuary';
  if (rt.district === 'kingdom' || rt.district === 'bridge') return 'kingdom';
  return 'village';
}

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
  return loader.loadAsync(asset(`/v3/textures/${name}.png?v=36`)).then((tex) => {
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
          if (name === 'window_glow') v3GlowState.window = m;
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
  doorRefs?: { left: React.RefObject<THREE.Group | null>; right: React.RefObject<THREE.Group | null> };
  quality?: 'high' | 'medium' | 'low';
}

interface MergedBucket {
  key: string;
  group: V3SetGroup;
  material: string;
  geo: THREE.BufferGeometry;
}

/**
 * Loads the Blender-authored v3 set once, then merges every static placement
 * into one geometry per material (per district on high/medium so the shadow
 * pass only draws the active district; merged across districts on low, where
 * shadows are off).
 */
export function V3Set({ bellRef, doorRefs, quality = 'high' }: V3SetProps) {
  const mats = useToonMaterials(V3_SET_MATERIALS);
  const [templates, setTemplates] = useState<Map<string, THREE.Group> | null>(null);
  const groupRefs = useRef(new Map<string, THREE.Mesh>());
  const splitGroups = quality === 'high';

  useEffect(() => {
    let cancelled = false;
    const loader = new GLTFLoader();
    const load = (files: string[]) => Promise.all(files.map((f) => loader.loadAsync(asset(`/models/v3/${f}.glb?v=36`)).then((g) => [f, g.scene] as const)));
    // Phase 1: the village + sanctuary set (what the first frame shows). Phase 2: every other district
    // in turn, fetched after the first frame so a new district never lengthens the initial boot.
    load(V3_CORE_MODEL_FILES)
      .then(async (core) => {
        if (cancelled) return;
        v3AssetState.core = true;
        setTemplates(new Map(core));
        const mergedAll = new Map(core);
        const deferred = (Object.keys(V3_DISTRICT_FILES) as V3SetGroup[]).filter((g) => g !== 'village' && g !== 'sanctuary');
        for (const group of deferred) {
          try {
            const part = await load(V3_DISTRICT_FILES[group]);
            if (cancelled) return;
            for (const [name, scene] of part) mergedAll.set(name, scene);
            if (group === 'kingdom') v3AssetState.kingdom = true;
            setTemplates(new Map(mergedAll));
          } catch (err) {
            console.error(`[v3] ${group} model load failed`, err);
          }
        }
      })
      .catch((err) => console.error('[v3] model load failed', err));
    return () => {
      cancelled = true;
    };
  }, []);

  const merged = useMemo<MergedBucket[] | null>(() => {
    if (!templates || !mats) return null;
    const buckets = new Map<string, { group: V3SetGroup; material: string; geos: THREE.BufferGeometry[] }>();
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
      const group = splitGroups ? placementGroup(p) : 'village';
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
        const key = `${group}:${name}`;
        let bucket = buckets.get(key);
        if (!bucket) {
          bucket = { group, material: name, geos: [] };
          buckets.set(key, bucket);
        }
        bucket.geos.push(geo);
      });
    }
    const out: MergedBucket[] = [];
    for (const [key, bucket] of buckets) {
      const geo = mergeGeometries(bucket.geos, false);
      for (const g of bucket.geos) g.dispose();
      if (geo) out.push({ key, group: bucket.group, material: bucket.material, geo });
    }
    return out;
  }, [templates, mats, splitGroups]);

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

  const doors = useMemo(() => {
    if (!templates || !mats) return null;
    const tpl = templates.get('kingdom_door');
    if (!tpl) return null;
    const make = (ref: React.RefObject<THREE.Group | null> | undefined, x: number, rotY: number) => {
      const g = tpl.clone(true);
      g.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mapped = mats.get((mesh.material as THREE.Material).name);
        if (mapped) mesh.material = mapped;
        mesh.castShadow = true;
      });
      g.position.set(KINGDOM_GATE.x + x, 21.0, KINGDOM_GATE.z);
      g.rotation.y = rotY;
      return <primitive key={`door-${x}`} object={g} ref={ref} />;
    };
    return (
      <>
        {make(doorRefs?.left, -1.5, 0)}
        {make(doorRefs?.right, 1.5, Math.PI)}
      </>
    );
  }, [templates, mats, doorRefs]);

  useFrame(() => {
    const active = activeSetGroup();
    for (const [key, mesh] of groupRefs.current) {
      const [group, material] = key.split(':');
      mesh.castShadow = (splitGroups ? CASTER_MATERIALS.has(material) && group === active : MEDIUM_CASTER_MATERIALS.has(material));
    }
  });

  if (!merged || !mats) return null;
  return (
    <group name="v3-set">
      {merged.map(({ key, group, material, geo }) => (
        <mesh
          key={key}
          geometry={geo}
          material={mats.get(material)!}
          castShadow={splitGroups ? CASTER_MATERIALS.has(material) && group === 'village' : MEDIUM_CASTER_MATERIALS.has(material)}
          receiveShadow
          ref={(m) => {
            if (m) groupRefs.current.set(key, m);
            else groupRefs.current.delete(key);
          }}
        />
      ))}
      {bell}
      {doors}
    </group>
  );
}
