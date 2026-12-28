import { beforeEach, describe, expect, it } from 'vitest';
import {
  DAY_SECONDS,
  DUSK_START,
  PHASE_LABEL,
  TIDE_ORIGIN,
  TIDE_SPAN,
  TIDE_START_CLOCK,
  dayState,
  lanternLevel,
  normalizeClock,
  parseClock,
  phaseOf,
  tideActive,
  tideComplete,
  windowGlow,
} from '@/game/v3/dayNight';
import {
  CHESTS,
  CRYSTAL_ORDER,
  CRYSTALS,
  JOURNAL_TOTALS,
  NIGHT_STRANGER,
  SKY_GARDEN,
  WAYSTONES,
  allThreadProgress,
  chestById,
  discover,
  grantKeepsake,
  journalState,
  nightNow,
  openChest,
  touchCrystal,
  travelToWaystone,
  waystoneForDistrict,
} from '@/game/v3/journal';
import { KEEPSAKES, keepsakeById } from '@/content/keepsakes';
import { DISCOVERIES } from '@/content/discoveries';
import { THREADS, threadProgress } from '@/content/threads';
import { keepsakeGlyphPath } from '@/content/glyphPaths';
import { V3_INTERACTABLES, V3_NPCS, V3_PLACEMENTS, v3NearestInteractable, v3Walkable } from '@/game/v3/layout';
import { v2Runtime, v2SetClock, v2VisitDistrict } from '@/game/v2/state';
import { AudioEngine } from '@/game/audio/engine';
import { NIGHT_INSTRUMENT_FACTOR } from '@/game/audio/music';

function resetLiving() {
  const rt = v2Runtime;
  rt.clock = 0;
  rt.clockRate = 1;
  rt.keepsakes = [];
  rt.discoveries = [];
  rt.chestsOpened = [];
  rt.waystones = [];
  rt.visited = [];
  rt.metElder = false;
  rt.metKeeper = false;
  rt.metHerald = false;
  rt.metStranger = false;
  rt.crystalSeq = [];
  rt.crystalSolved = false;
  rt.skyGardenFound = false;
  rt.beaconPathFound = false;
  rt.lanternTideSeen = false;
  rt.bellAtDusk = false;
  rt.pavilionsInspected = [];
  rt.musicBox = false;
  rt.lanternColor = null;
  rt.runesLit = [];
  rt.sanctuaryWoken = false;
  rt.kingdomEntered = false;
  rt.toast = null;
}

describe('M5 day/night clock', () => {
  it('is a ten-minute day that starts at the approved golden hour', () => {
    expect(DAY_SECONDS).toBe(600);
    const golden = dayState(0);
    expect(golden.phase).toBe('golden');
    expect(golden.night).toBe(0);
    expect(golden.veilOpacity).toBe(0);
    expect(golden.sunScale).toBe(1);
    expect(golden.ambientScale).toBe(1);
    expect(golden.sunTint).toBe('#ffffff');
    expect(golden.fireflies).toBeCloseTo(0.15, 5);
    expect(golden.sunDir[1]).toBeGreaterThan(0.25);
    expect(windowGlow(0)).toBeCloseTo(0.55 + 0.15 * 1.05, 5);
    expect(lanternLevel(0, 0, 0)).toBe(1);
  });

  it('walks golden → dusk → night → dawn → day → golden', () => {
    expect(phaseOf(0)).toBe('golden');
    expect(phaseOf(DUSK_START + 0.01)).toBe('dusk');
    expect(phaseOf(0.3)).toBe('night');
    expect(phaseOf(0.62)).toBe('dawn');
    expect(phaseOf(0.78)).toBe('day');
    expect(phaseOf(0.95)).toBe('golden');
    expect(Object.keys(PHASE_LABEL)).toEqual(['golden', 'dusk', 'night', 'dawn', 'day']);
  });

  it('reaches deep night with a dark veil, low sun and full fireflies', () => {
    const night = dayState(0.3 * DAY_SECONDS);
    expect(night.phase).toBe('night');
    expect(night.night).toBe(1);
    expect(night.sunScale).toBeLessThan(0.4);
    expect(night.ambientScale).toBeLessThan(0.7);
    expect(night.veilOpacity).toBeGreaterThanOrEqual(0.45);
    expect(night.fireflies).toBe(1);
    expect(windowGlow(0.3 * DAY_SECONDS)).toBeCloseTo(2.2, 5);
    expect(windowGlow(0.78 * DAY_SECONDS)).toBeCloseTo((0.55 + dayState(0.78 * DAY_SECONDS).glow * 1.05) * 0.25, 5);
    expect(nightNow()).toBe(0);
  });

  it('makes day bright and cool, and dawn pink and distinct from dusk', () => {
    const day = dayState(0.78 * DAY_SECONDS);
    expect(day.phase).toBe('day');
    expect(day.daylight).toBe(1);
    expect(day.night).toBe(0);
    expect(day.sunScale).toBeGreaterThan(1.1);
    expect(day.ambientScale).toBeGreaterThan(1.1);
    expect(day.veilOpacity).toBe(0);
    expect(day.sunTint).toBe('#fffcf4');
    expect(day.fireflies).toBe(0);
    const dawn = dayState(0.63 * DAY_SECONDS);
    const dusk = dayState(0.17 * DAY_SECONDS);
    expect(dawn.phase).toBe('dawn');
    expect(dawn.dawn).toBe(1);
    expect(dawn.daylight).toBeLessThan(0.3);
    expect(dawn.night).toBeLessThan(dusk.night);
    expect(dawn.sunTint).toBe('#ffe2d8');
    expect(dawn.sunTint).not.toBe(dusk.sunTint);
    expect(dawn.veil).not.toBe(dusk.veil);
    expect(dawn.veilOpacity).toBeLessThan(dusk.veilOpacity);
    expect(dawn.sunScale).toBeGreaterThan(dusk.sunScale);
  });

  it('is continuous across the whole day and wraps cleanly at 600 s', () => {
    let prev = dayState(0);
    for (let c = 1; c <= DAY_SECONDS; c += 1) {
      const cur = dayState(c);
      expect(Math.abs(cur.night - prev.night)).toBeLessThan(0.06);
      expect(Math.abs(cur.sunScale - prev.sunScale)).toBeLessThan(0.06);
      expect(Math.abs(cur.veilOpacity - prev.veilOpacity)).toBeLessThan(0.06);
      prev = cur;
    }
    expect(dayState(DAY_SECONDS).night).toBeCloseTo(dayState(0).night, 6);
    expect(normalizeClock(-1)).toBe(DAY_SECONDS - 1);
    expect(normalizeClock(DAY_SECONDS + 5)).toBe(5);
  });

  it('orbits the sun around the island through the day', () => {
    const a = dayState(0).sunDir;
    const b = dayState(0.3 * DAY_SECONDS).sunDir;
    const c = dayState(0.5 * DAY_SECONDS).sunDir;
    expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeGreaterThan(0.5);
    expect(Math.hypot(b[0] - c[0], b[2] - c[2])).toBeGreaterThan(0.5);
    expect(Math.hypot(a[0], a[1], a[2])).toBeCloseTo(1, 5);
  });

  it('parses ?clock= names, fractions and seconds', () => {
    expect(parseClock(null)).toBeNull();
    expect(parseClock('')).toBeNull();
    expect(parseClock('golden')).toBe(0);
    expect(parseClock('night')).toBeCloseTo(0.32 * DAY_SECONDS, 5);
    expect(parseClock('0.5')).toBe(300);
    expect(parseClock('300')).toBe(300);
    expect(parseClock('nonsense')).toBeNull();
    v2SetClock(parseClock('dusk')!);
    expect(dayState(v2Runtime.clock).phase).toBe('dusk');
  });
});

describe('M5 Lantern Tide', () => {
  it('lights the lamps in a wave from the windmill to the shore at dusk', () => {
    expect(tideActive(TIDE_START_CLOCK - 0.5)).toBe(false);
    expect(tideActive(TIDE_START_CLOCK + 0.1)).toBe(true);
    expect(tideActive(TIDE_START_CLOCK + TIDE_SPAN + 0.5)).toBe(false);
    const early = TIDE_START_CLOCK + 0.35;
    const nearWindmill = lanternLevel(early, TIDE_ORIGIN.x, TIDE_ORIGIN.z);
    const farShore = lanternLevel(early, 11.6, 5.6);
    expect(nearWindmill).toBeGreaterThan(farShore);
    expect(nearWindmill).toBeGreaterThan(1.1);
    expect(farShore).toBeLessThan(1.05);
    const late = TIDE_START_CLOCK + TIDE_SPAN + 0.2;
    expect(lanternLevel(late, 11.6, 5.6)).toBeCloseTo(1.45, 5);
    expect(lanternLevel(0.3 * DAY_SECONDS, -20, 20)).toBeCloseTo(1.45, 5);
    expect(lanternLevel(0.78 * DAY_SECONDS, 0, 0)).toBeCloseTo(0.15, 5);
  });

  it('marks the tide complete only once the wave has reached the farthest lamp', () => {
    const done = TIDE_START_CLOCK + TIDE_SPAN;
    expect(tideComplete(done - 0.1)).toBe(false);
    expect(tideComplete(done + 0.1)).toBe(true);
    expect(tideComplete(done + 3.9)).toBe(true);
    expect(tideComplete(done + 4.5)).toBe(false);
    expect(tideActive(done + 0.1)).toBe(false);
  });
});

describe('M5 content — keepsakes, discoveries, threads', () => {
  it('ships 8–12 keepsakes, each a readable entry with a glyph', () => {
    expect(KEEPSAKES.length).toBeGreaterThanOrEqual(8);
    expect(KEEPSAKES.length).toBeLessThanOrEqual(12);
    expect(new Set(KEEPSAKES.map((k) => k.id)).size).toBe(KEEPSAKES.length);
    for (const k of KEEPSAKES) {
      expect(k.name.length).toBeGreaterThan(3);
      expect(k.where.length).toBeGreaterThan(3);
      expect(k.how.length).toBeGreaterThan(3);
      expect(k.body.length).toBeGreaterThan(40);
      expect(keepsakeGlyphPath(k.glyph).length).toBeGreaterThan(10);
    }
    expect(JOURNAL_TOTALS.keepsakes).toBe(KEEPSAKES.length);
  });

  it('ships 10–15 discoveries tied to places and actions', () => {
    expect(DISCOVERIES.length).toBeGreaterThanOrEqual(10);
    expect(DISCOVERIES.length).toBeLessThanOrEqual(15);
    expect(new Set(DISCOVERIES.map((d) => d.id)).size).toBe(DISCOVERIES.length);
    for (const d of DISCOVERIES) {
      expect(d.name.length).toBeGreaterThan(3);
      expect(d.note.length).toBeGreaterThan(20);
      expect(d.where.length).toBeGreaterThan(3);
    }
    expect(JOURNAL_TOTALS.discoveries).toBe(DISCOVERIES.length);
  });

  it('ships 3–4 threads that update from world facts and never fail', () => {
    expect(THREADS.length).toBeGreaterThanOrEqual(3);
    expect(THREADS.length).toBeLessThanOrEqual(4);
    const empty = { metElder: false, metKeeper: false, runesLit: 0, sanctuaryWoken: false, crystalFound: false, crystalSolved: false, kingdomEntered: false, pavilionsInspected: 0 };
    for (const t of THREADS) {
      expect(t.steps.length).toBeGreaterThanOrEqual(2);
      const p = threadProgress(t, empty);
      expect(p.done).toBe(false);
      expect(p.doneCount).toBe(0);
    }
    const full = { metElder: true, metKeeper: true, runesLit: 6, sanctuaryWoken: true, crystalFound: true, crystalSolved: true, kingdomEntered: true, pavilionsInspected: 3 };
    for (const t of THREADS) {
      const p = threadProgress(t, full);
      expect(p.done).toBe(true);
      expect(p.doneCount).toBe(t.steps.length);
    }
    const partial = threadProgress(THREADS[0], { ...empty, metElder: true });
    expect(partial.doneCount).toBe(1);
    expect(partial.done).toBe(false);
    const song = THREADS.find((t) => t.id === 'keepers-song')!;
    const found = threadProgress(song, { ...empty, crystalFound: true });
    expect(found.steps.find((st) => st.id === 'find-crystals')!.done).toBe(true);
    expect(found.steps.find((st) => st.id === 'solve-song')!.done).toBe(false);
    expect(found.done).toBe(false);
  });

  it('places 4–5 chests, each holding a real keepsake', () => {
    expect(CHESTS.length).toBeGreaterThanOrEqual(4);
    expect(CHESTS.length).toBeLessThanOrEqual(5);
    for (const c of CHESTS) {
      expect(keepsakeById(c.keepsake), c.id).toBeDefined();
      expect(chestById(c.id)).toBe(c);
    }
    expect(new Set(CHESTS.map((c) => c.keepsake)).size).toBe(CHESTS.length);
  });
});

describe('M5 journal runtime', () => {
  beforeEach(resetLiving);

  it('grants keepsakes and discoveries once, with a toast', () => {
    expect(grantKeepsake('bell-clapper')).toBe(true);
    expect(grantKeepsake('bell-clapper')).toBe(false);
    expect(v2Runtime.keepsakes).toEqual(['bell-clapper']);
    expect(v2Runtime.toast).toContain('Village Bell Clapper');
    expect(discover('lantern-tide')).toBe(true);
    expect(discover('lantern-tide')).toBe(false);
    expect(v2Runtime.discoveries).toEqual(['lantern-tide']);
    expect(grantKeepsake('not-a-keepsake')).toBe(false);
    expect(discover('not-a-discovery')).toBe(false);
  });

  it('opens chests, grants their keepsake and rewards opening all five', () => {
    expect(openChest('chest-overlook')).toBe(true);
    expect(v2Runtime.chestsOpened).toEqual(['chest-overlook']);
    expect(v2Runtime.keepsakes).toEqual(['bell-clapper']);
    expect(openChest('chest-overlook')).toBe(false);
    expect(v2Runtime.toast).toContain('empty');
    for (const c of CHESTS.slice(1)) openChest(c.id);
    expect(v2Runtime.chestsOpened).toHaveLength(CHESTS.length);
    expect(v2Runtime.keepsakes).toHaveLength(CHESTS.length);
    expect(v2Runtime.discoveries).toContain('all-chests');
  });

  it('plays the Keeper’s Song: wrong order resets, right order solves and winds the music box', () => {
    const wrong = touchCrystal('crystal-a');
    expect(wrong.reset).toBe(true);
    expect(v2Runtime.crystalSeq).toEqual([]);
    expect(v2Runtime.crystalSolved).toBe(false);
    touchCrystal(CRYSTAL_ORDER[0]);
    expect(v2Runtime.crystalSeq).toEqual([CRYSTAL_ORDER[0]]);
    touchCrystal(CRYSTAL_ORDER[1]);
    const solved = touchCrystal(CRYSTAL_ORDER[2]);
    expect(solved.solved).toBe(true);
    expect(v2Runtime.crystalSolved).toBe(true);
    expect(v2Runtime.musicBox).toBe(true);
    expect(v2Runtime.discoveries).toEqual(expect.arrayContaining(['sanctuary-song', 'music-box']));
    expect(touchCrystal('crystal-a').solved).toBe(true);
  });

  it('unlocks waystones on first visit and fast-travels between them', () => {
    expect(travelToWaystone('waystone-sanctuary')).toBe(false);
    v2VisitDistrict('village', 'waystone-village');
    v2VisitDistrict('village', 'waystone-village');
    expect(v2Runtime.visited).toEqual(['village']);
    expect(v2Runtime.waystones).toEqual(['waystone-village']);
    const g = globalThis as unknown as { window?: unknown; __v3Teleport?: (x: number, z: number) => void };
    const hadWindow = 'window' in g;
    if (!hadWindow) g.window = g;
    const calls: [number, number][] = [];
    g.__v3Teleport = (x, z) => calls.push([x, z]);
    expect(travelToWaystone('waystone-village')).toBe(true);
    expect(calls).toEqual([[WAYSTONES[0].x, WAYSTONES[0].z]]);
    expect(v2Runtime.discoveries).toContain('wayfarer');
    expect(travelToWaystone('waystone-kingdom')).toBe(false);
    delete g.__v3Teleport;
    expect(travelToWaystone('waystone-village')).toBe(false);
    if (!hadWindow) delete g.window;
  });

  it('has one waystone per district and reads thread progress from the runtime', () => {
    expect(WAYSTONES).toHaveLength(4);
    for (const w of WAYSTONES) expect(waystoneForDistrict(w.district)?.id).toBe(w.id);
    v2Runtime.metElder = true;
    v2Runtime.metKeeper = true;
    v2Runtime.runesLit = ['rune-light', 'rune-sound', 'rune-weather'];
    const state = journalState();
    expect(state.metElder).toBe(true);
    expect(state.runesLit).toBe(3);
    const threads = allThreadProgress();
    const findKeeper = threads.find((t) => t.id === 'find-keeper')!;
    expect(findKeeper.progress.done).toBe(true);
    const wake = threads.find((t) => t.id === 'wake-sanctuary')!;
    expect(wake.progress.doneCount).toBe(1);
    expect(wake.progress.done).toBe(false);
  });
});

describe('M5 world placement', () => {
  it('exposes chest, waystone, crystal and stranger interactions', () => {
    const kinds = V3_INTERACTABLES.reduce<Record<string, number>>((acc, it) => {
      acc[it.kind] = (acc[it.kind] ?? 0) + 1;
      return acc;
    }, {});
    expect(kinds.chest).toBe(CHESTS.length);
    expect(kinds.waystone).toBe(WAYSTONES.length);
    expect(kinds.crystal).toBe(CRYSTALS.length);
    expect(kinds.stranger).toBe(1);
    for (const c of CHESTS) expect(V3_INTERACTABLES.find((i) => i.id === c.id)?.kind).toBe('chest');
    for (const w of WAYSTONES) expect(V3_INTERACTABLES.find((i) => i.id === w.id)?.kind).toBe('waystone');
    for (const c of CRYSTALS) expect(V3_INTERACTABLES.find((i) => i.id === c.id)?.kind).toBe('crystal');
  });

  it('places every chest, waystone and crystal on walkable ground where it is the nearest prompt', () => {
    for (const p of [...CHESTS, ...WAYSTONES, ...CRYSTALS]) {
      expect(v3Walkable(p.x, p.z), p.id).toBe(true);
      expect(v3NearestInteractable(p.x, p.z, true)?.id, p.id).toBe(p.id);
    }
    expect(v3Walkable(SKY_GARDEN.x, SKY_GARDEN.z)).toBe(true);
    expect(v3Walkable(NIGHT_STRANGER.x, NIGHT_STRANGER.z)).toBe(true);
  });

  it('offers the night stranger only after dark', () => {
    const stranger = V3_INTERACTABLES.find((i) => i.kind === 'stranger')!;
    expect(stranger.nightOnly).toBe(true);
    expect(v3NearestInteractable(NIGHT_STRANGER.x, NIGHT_STRANGER.z, true)?.id).toBe(stranger.id);
    expect(v3NearestInteractable(NIGHT_STRANGER.x, NIGHT_STRANGER.z, false)?.id).not.toBe(stranger.id);
    const npc = V3_NPCS.find((n) => n.id === 'stranger')!;
    expect(npc.nightOnly).toBe(true);
  });

  it('gives the village NPCs a night spot and keeps the chests in their district set groups', () => {
    for (const id of ['elder', 'child', 'keeper', 'herald']) {
      const npc = V3_NPCS.find((n) => n.id === id)!;
      expect(npc.night, id).toBeDefined();
      expect(Math.hypot(npc.night!.x - npc.x, npc.night!.z - npc.z), id).toBeGreaterThan(1);
    }
    const chestPlacements = V3_PLACEMENTS.filter((p) => p.model === 'chest');
    expect(chestPlacements).toHaveLength(CHESTS.length);
    expect(chestPlacements.filter((p) => p.id.startsWith('sanctuary-'))).toHaveLength(1);
    expect(chestPlacements.filter((p) => p.id.startsWith('kingdom-'))).toHaveLength(2);
    for (const c of CHESTS) {
      const placement = chestPlacements.find((p) => Math.hypot(p.x - c.x, p.z - c.z) < 0.01);
      expect(placement, c.id).toBeDefined();
    }
  });
});

describe('M5 audio — night mix and new cues', () => {
  it('moves the instrument balance toward the night mix', () => {
    expect(NIGHT_INSTRUMENT_FACTOR.flute).toBeLessThan(0.6);
    expect(NIGHT_INSTRUMENT_FACTOR.shaker).toBeLessThan(0.5);
    expect(NIGHT_INSTRUMENT_FACTOR.pad).toBeGreaterThan(1.2);
    expect(NIGHT_INSTRUMENT_FACTOR.sparkle).toBeGreaterThan(1.2);
    expect(NIGHT_INSTRUMENT_FACTOR.harpHigh).toBeGreaterThan(1.1);
  });

  it('tracks the night mix on the engine, clamped to 0..1', () => {
    const engine = new AudioEngine();
    expect(engine.getState().nightMix).toBe(0);
    engine.setNightMix(0.7);
    expect(engine.getState().nightMix).toBeCloseTo(0.7, 5);
    expect(engine.getNightMix()).toBeCloseTo(0.7, 5);
    engine.setNightMix(4);
    expect(engine.getState().nightMix).toBe(1);
    engine.setNightMix(-2);
    expect(engine.getState().nightMix).toBe(0);
    engine.setNightMix(Number.NaN);
    expect(engine.getState().nightMix).toBe(0);
    expect(() => engine.dispose()).not.toThrow();
  });
});
