import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  SANCTUARY,
  SANCTUARY_ALTAR,
  SANCTUARY_ARCH,
  SANCTUARY_CONSTELLATION,
  SANCTUARY_HERO_SHOT,
  SANCTUARY_HUT,
  SANCTUARY_INTERACTABLES,
  SANCTUARY_KEEPER,
  SANCTUARY_RAMP,
  SANCTUARY_RUNES,
  SANCTUARY_SPRING,
  inSanctuary,
  sanctuaryGroundY,
  sanctuaryStructureHeight,
} from '@/game/world/sanctuary/layout';
import { HERO_SHOTS, PLAYER_START, walkHeight } from '@/game/world/village/layout';
import { buildVillage } from '@/game/world/village/build';
import { buildNavGrid, findPath, isWalkablePoint } from '@/game/systems/nav';
import { useGameStore } from '@/game/state/store';
import {
  CHORDS,
  SANCTUARY_BARS,
  SANCTUARY_BPM,
  SANCTUARY_LOOP_SECONDS,
  SANCTUARY_PROGRESSION,
  buildSanctuaryScore,
} from '@/game/audio/music';
import type { MaterialLibrary } from '@/game/world/materials';

function stubLibrary(): MaterialLibrary {
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const get = (id: string) => {
    let m = mats.get(id);
    if (!m) {
      m = new THREE.MeshStandardMaterial();
      mats.set(id, m);
    }
    return m;
  };
  return {
    manifest: { texelDensity: 32, materials: {} },
    get: (id) => get(id),
    variant: (id, key) => get(`${id}:${key}`),
    texture: () => new THREE.Texture(),
    tileMeters: () => 1,
    dispose: () => {},
  };
}

const village = buildVillage(stubLibrary());
const grid = buildNavGrid(village.colliders);

describe('Skill Sanctuary layout', () => {
  it('sits on the east cliff plateau above the village', () => {
    expect(SANCTUARY.x).toBeGreaterThan(40);
    expect(SANCTUARY.y).toBeGreaterThan(12);
    expect(inSanctuary(SANCTUARY.x, SANCTUARY.z)).toBe(true);
    expect(inSanctuary(PLAYER_START.x, PLAYER_START.z)).toBe(false);
    expect(sanctuaryGroundY(SANCTUARY.x, SANCTUARY.z)).toBeCloseTo(SANCTUARY.y, 1);
  });

  it('places six rune stones in a ring around the altar', () => {
    expect(SANCTUARY_RUNES).toHaveLength(6);
    expect(new Set(SANCTUARY_RUNES.map((r) => r.id)).size).toBe(6);
    expect(SANCTUARY_RUNES.map((r) => r.glyph).sort()).toEqual([0, 1, 2, 3, 4, 5]);
    const radii = SANCTUARY_RUNES.map((r) => Math.hypot(r.x - SANCTUARY.x, r.z - SANCTUARY.z));
    for (const rad of radii) {
      expect(rad).toBeGreaterThan(6.0);
      expect(rad).toBeLessThan(9.0);
    }
    const angles = SANCTUARY_RUNES.map((r) => r.angle).sort((a, b) => a - b);
    for (let i = 0; i < angles.length; i++) {
      const next = i === angles.length - 1 ? angles[0] + Math.PI * 2 : angles[i + 1];
      expect(next - angles[i]).toBeGreaterThan(0.2);
    }
    for (const r of SANCTUARY_RUNES) {
      expect(r.name.length).toBeGreaterThan(3);
      expect(r.skill.length).toBeGreaterThan(3);
      expect(r.body.length).toBeGreaterThan(20);
    }
    expect(SANCTUARY_ALTAR.x).toBe(SANCTUARY.x);
    expect(SANCTUARY_ALTAR.z).toBe(SANCTUARY.z);
  });

  it('defines the arch, hut, spring, keeper and constellation', () => {
    for (const p of [SANCTUARY_ARCH, SANCTUARY_HUT, SANCTUARY_SPRING, SANCTUARY_KEEPER]) {
      expect(inSanctuary(p.x, p.z)).toBe(true);
      expect(Math.hypot(p.x - SANCTUARY.x, p.z - SANCTUARY.z)).toBeLessThan(12);
    }
    expect(SANCTUARY_KEEPER.id).toBe('keeper-sanctuary');
    expect(SANCTUARY_KEEPER.character).toBe('keeper');
    expect(SANCTUARY_KEEPER.placeholder).toBe(true);
    expect(SANCTUARY_CONSTELLATION).toHaveLength(6);
    for (const [, y] of SANCTUARY_CONSTELLATION) {
      expect(y).toBeGreaterThan(25);
      expect(y).toBeLessThan(34);
    }
  });

  it('exposes six rune interactions, the keeper and the arch plaque', () => {
    const kinds = SANCTUARY_INTERACTABLES.map((i) => i.kind);
    expect(kinds.filter((k) => k === 'rune')).toHaveLength(6);
    expect(kinds.filter((k) => k === 'npc')).toHaveLength(1);
    expect(kinds.filter((k) => k === 'plaque')).toHaveLength(1);
    for (const it of SANCTUARY_INTERACTABLES) {
      expect(it.placeholder).toBe(true);
      expect(it.body.length).toBeGreaterThan(20);
      expect(it.radius).toBeGreaterThan(1.5);
    }
  });

  it('adds a fifth hero shot for the Sanctuary', () => {
    expect(HERO_SHOTS.map((s) => s.id)).toContain('sanctuary');
    expect(SANCTUARY_HERO_SHOT.fov).toBeGreaterThanOrEqual(30);
    expect(SANCTUARY_HERO_SHOT.fov).toBeLessThanOrEqual(48);
    expect(SANCTUARY_HERO_SHOT.position[1]).toBeGreaterThan(SANCTUARY_HERO_SHOT.target[1]);
  });
});

describe('Skill Sanctuary ramp', () => {
  it('starts flush with the village ground and climbs to the terrace', () => {
    const first = SANCTUARY_RAMP[0];
    const last = SANCTUARY_RAMP[SANCTUARY_RAMP.length - 1];
    expect(Math.abs(first.h - walkHeight(first.x, first.z))).toBeLessThan(0.35);
    expect(Math.abs(last.h - SANCTUARY.y)).toBeLessThan(0.15);
    expect(sanctuaryStructureHeight(first.x, first.z)).not.toBeNull();
    expect(sanctuaryStructureHeight(last.x, last.z)).not.toBeNull();
    expect(sanctuaryStructureHeight(PLAYER_START.x, PLAYER_START.z)).toBeNull();
  });

  it('never jumps in height between consecutive ramp samples', () => {
    for (let i = 1; i < SANCTUARY_RAMP.length; i++) {
      const a = SANCTUARY_RAMP[i - 1];
      const b = SANCTUARY_RAMP[i];
      const dist = Math.hypot(b.x - a.x, b.z - a.z);
      expect(Math.abs(b.h - a.h) / Math.max(dist, 0.001)).toBeLessThan(1.4);
    }
  });
});

describe('Skill Sanctuary navigation', () => {
  it('routes from the village green up the ramp to the altar without a cliff jump', () => {
    const path = findPath({ x: PLAYER_START.x, z: PLAYER_START.z }, { x: SANCTUARY.x, z: SANCTUARY.z }, grid);
    expect(path.length).toBeGreaterThan(3);
    let prev = { x: PLAYER_START.x, z: PLAYER_START.z };
    let prevH = walkHeight(prev.x, prev.z);
    let nearRamp = false;
    for (const p of path) {
      const dist = Math.hypot(p.x - prev.x, p.z - prev.z);
      const steps = Math.max(1, Math.ceil(dist / 0.25));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const x = prev.x + (p.x - prev.x) * t;
        const z = prev.z + (p.z - prev.z) * t;
        const h = walkHeight(x, z);
        expect(Math.abs(h - prevH), `height jump near ${x.toFixed(1)},${z.toFixed(1)}`).toBeLessThanOrEqual(0.8);
        prevH = h;
      }
      prev = p;
      if (SANCTUARY_RAMP.some((r) => Math.hypot(r.x - p.x, r.z - p.z) < 2.6)) nearRamp = true;
    }
    expect(nearRamp).toBe(true);
    expect(Math.hypot(prev.x - SANCTUARY.x, prev.z - SANCTUARY.z)).toBeLessThan(0.6);
  });

  it('keeps the plateau flat walkable and the cliff slope blocked', () => {
    expect(isWalkablePoint(SANCTUARY.x, SANCTUARY.z, village.colliders)).toBe(true);
    expect(isWalkablePoint(SANCTUARY_KEEPER.x, SANCTUARY_KEEPER.z, village.colliders)).toBe(true);
    expect(isWalkablePoint(44.0, 14.5, village.colliders)).toBe(false);
  });
});

describe('Skill Sanctuary state', () => {
  it('lights each rune once and wakes the sanctuary', () => {
    const store = useGameStore.getState();
    store.setDistrict('village');
    store.setSanctuaryWoken(false);
    useGameStore.setState({ runesLit: [] });
    for (const r of SANCTUARY_RUNES) useGameStore.getState().lightRune(r.id);
    useGameStore.getState().lightRune(SANCTUARY_RUNES[0].id);
    expect(useGameStore.getState().runesLit).toHaveLength(6);
    expect(useGameStore.getState().sanctuaryWoken).toBe(false);
    useGameStore.getState().setSanctuaryWoken(true);
    useGameStore.getState().setDistrict('sanctuary');
    expect(useGameStore.getState().sanctuaryWoken).toBe(true);
    expect(useGameStore.getState().district).toBe('sanctuary');
  });
});

describe('Skill Sanctuary score', () => {
  it('is a slower eight-bar blue-hour loop in B minor', () => {
    expect(SANCTUARY_BPM).toBeLessThan(84);
    expect(SANCTUARY_BARS).toBe(8);
    expect(SANCTUARY_PROGRESSION).toHaveLength(8);
    for (const chord of SANCTUARY_PROGRESSION) expect(CHORDS[chord]).toBeDefined();
    expect(SANCTUARY_LOOP_SECONDS).toBeCloseTo((8 * 4 * 60) / SANCTUARY_BPM, 5);
  });

  it('builds a deterministic score inside the loop window', () => {
    const score = buildSanctuaryScore(3);
    const again = buildSanctuaryScore(3);
    const other = buildSanctuaryScore(4);
    expect(score.theme).toBe('sanctuary');
    expect(score.bpm).toBe(SANCTUARY_BPM);
    expect(score.bars).toBe(SANCTUARY_BARS);
    expect(score.loopDuration).toBeCloseTo(SANCTUARY_LOOP_SECONDS, 5);
    expect(score.events.length).toBeGreaterThan(60);
    expect(score.events).toEqual(again.events);
    expect(score.events).not.toEqual(other.events);
    for (const e of score.events) {
      expect(e.time).toBeGreaterThanOrEqual(0);
      expect(e.time).toBeLessThan(score.loopDuration);
      expect(e.duration).toBeGreaterThan(0);
    }
    const instruments = new Set(score.events.map((e) => e.instrument));
    expect(instruments.has('pad')).toBe(true);
    expect(instruments.has('bass')).toBe(true);
    expect(instruments.has('harp')).toBe(true);
  });
});
