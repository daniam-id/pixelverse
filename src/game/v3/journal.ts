/**
 * The living-world journal: keepsakes, discoveries, chests, waystones, the Keeper's
 * Song and the night stranger. Everything here reads and writes the shared runtime, so
 * the HUD, the Journal panel, the Atlas field journal and the tests all see one truth.
 */
import { v2AddDiscovery, v2AddKeepsake, v2Emit, v2Runtime, v2Toast, type V2District } from '@/game/v2/state';
import { KEEPSAKES, keepsakeById } from '@/content/keepsakes';
import { DISCOVERIES, discoveryById } from '@/content/discoveries';
import { THREADS, threadProgress, type JournalState, type ThreadProgress } from '@/content/threads';
import { dayState } from './dayNight';

export interface WaystoneDef {
  id: string;
  name: string;
  x: number;
  z: number;
  district: V2District;
}

/** One waystone per district; unlocked the first time the district is visited. */
export const WAYSTONES: WaystoneDef[] = [
  { id: 'waystone-village', name: 'Origin Village', x: 1.8, z: 3.2, district: 'village' },
  { id: 'waystone-sanctuary', name: 'Skill Sanctuary', x: 38.6, z: 2.6, district: 'sanctuary' },
  { id: 'waystone-bridge', name: 'The Gorge Bridge', x: 42.5, z: -13.0, district: 'bridge' },
  { id: 'waystone-kingdom', name: 'Project Kingdom', x: 38.0, z: -28.5, district: 'kingdom' },
];

export const waystoneById = (id: string): WaystoneDef | undefined => WAYSTONES.find((w) => w.id === id);
export const waystoneForDistrict = (d: V2District): WaystoneDef | undefined => WAYSTONES.find((w) => w.district === d);

export interface ChestDef {
  id: string;
  name: string;
  keepsake: string;
  x: number;
  z: number;
  district: V2District;
}

/** Five chests, one keepsake each. */
export const CHESTS: ChestDef[] = [
  { id: 'chest-overlook', name: 'Overlook Chest', keepsake: 'bell-clapper', x: -5.5, z: 15.8, district: 'village' },
  { id: 'chest-sanctuary', name: 'Keeper’s Chest', keepsake: 'keeper-lens', x: 48.8, z: -11.8, district: 'sanctuary' },
  { id: 'chest-bridge', name: 'Bridge Chest', keepsake: 'gorge-stone', x: 43.0, z: -14.5, district: 'bridge' },
  { id: 'chest-kingdom', name: 'Courtyard Chest', keepsake: 'kingdom-banner', x: 44.0, z: -28.0, district: 'kingdom' },
  { id: 'chest-garden', name: 'Garden Chest', keepsake: 'cloud-feather', x: 33.6, z: -15.4, district: 'village' },
];

export const chestById = (id: string): ChestDef | undefined => CHESTS.find((c) => c.id === id);

/** The Keeper's Song: three crystals behind the Keeper's hut, played in this order. */
export const CRYSTALS: { id: string; note: 'crystal-a' | 'crystal-b' | 'crystal-c'; x: number; z: number }[] = [
  { id: 'crystal-a', note: 'crystal-a', x: 55.5, z: -7.0 },
  { id: 'crystal-b', note: 'crystal-b', x: 56.0, z: -5.5 },
  { id: 'crystal-c', note: 'crystal-c', x: 55.5, z: -3.5 },
];
export const CRYSTAL_ORDER = ['crystal-b', 'crystal-a', 'crystal-c'];

/** The sky-garden behind the waterfall. */
export const SKY_GARDEN = { x: 33.6, z: -15.4, r: 3.0 };
/** Where the night stranger waits after dark. */
export const NIGHT_STRANGER = { x: -4.0, z: 13.5, r: 2.6 };

export type SfxName = 'keepsake' | 'discovery' | 'chest-open' | 'waystone' | 'crystal-a' | 'crystal-b' | 'crystal-c' | 'music-box' | 'lantern-tide' | 'ui-open' | 'ui-click';
export type PlaySfx = (id: SfxName) => void;

/** Night factor 0..1 at the current clock. */
export function nightNow(): number {
  return dayState(v2Runtime.clock).night;
}

/** Grants a keepsake with a toast and a chime; returns true when it was new. */
export function grantKeepsake(id: string, sfx?: PlaySfx): boolean {
  const def = keepsakeById(id);
  if (!def) return false;
  if (!v2AddKeepsake(id)) return false;
  v2Toast(`Keepsake — ${def.name}`);
  sfx?.('keepsake');
  return true;
}

/** Records a discovery with a toast and a chime; returns true when it was new. */
export function discover(id: string, sfx?: PlaySfx): boolean {
  const def = discoveryById(id);
  if (!def) return false;
  if (!v2AddDiscovery(id)) return false;
  v2Toast(`Discovery — ${def.name}`);
  sfx?.('discovery');
  return true;
}

/** Opens a chest: marks it, grants its keepsake, checks the all-chests discovery. */
export function openChest(id: string, sfx?: PlaySfx): boolean {
  const chest = chestById(id);
  if (!chest) return false;
  if (v2Runtime.chestsOpened.includes(id)) {
    v2Toast('The chest is empty.');
    return false;
  }
  v2Runtime.chestsOpened = [...v2Runtime.chestsOpened, id];
  v2Emit();
  sfx?.('chest-open');
  grantKeepsake(chest.keepsake, sfx);
  if (CHESTS.every((c) => v2Runtime.chestsOpened.includes(c.id))) discover('all-chests', sfx);
  return true;
}

/** Touches a Keeper's Song crystal: plays its note, advances or resets the sequence. */
export function touchCrystal(id: string, sfx?: PlaySfx): { solved: boolean; reset: boolean } {
  if (v2Runtime.crystalSolved) {
    sfx?.('ui-click');
    return { solved: true, reset: false };
  }
  const note = CRYSTALS.find((c) => c.id === id)?.note ?? 'crystal-a';
  sfx?.(note);
  const seq = [...v2Runtime.crystalSeq, id];
  const expected = CRYSTAL_ORDER.slice(0, seq.length);
  const matches = seq.every((s, i) => s === expected[i]);
  if (!matches) {
    v2Runtime.crystalSeq = [];
    v2Emit();
    v2Toast('The crystals fall silent. Try another order.');
    return { solved: false, reset: true };
  }
  v2Runtime.crystalSeq = seq;
  v2Emit();
  if (seq.length === CRYSTAL_ORDER.length) {
    v2Runtime.crystalSolved = true;
    v2Runtime.musicBox = true;
    v2Emit();
    discover('sanctuary-song', sfx);
    discover('music-box', sfx);
    sfx?.('music-box');
    v2Toast('The Keeper’s Song rings out — the music box winds itself.');
    return { solved: true, reset: false };
  }
  return { solved: false, reset: false };
}

/** Fast travel: moves the traveler to an unlocked waystone. */
export function travelToWaystone(id: string, sfx?: PlaySfx): boolean {
  const w = waystoneById(id);
  if (!w || !v2Runtime.waystones.includes(id)) return false;
  const tp = typeof window === 'undefined' ? undefined : (window as unknown as { __v3Teleport?: (x: number, z: number) => void }).__v3Teleport;
  if (!tp) return false;
  tp(w.x, w.z);
  sfx?.('waystone');
  discover('wayfarer', sfx);
  v2Toast(`The waystone carries you to ${w.name}.`);
  return true;
}

/** The facts thread progress is read from. */
export function journalState(): JournalState {
  return {
    metElder: v2Runtime.metElder,
    metKeeper: v2Runtime.metKeeper,
    runesLit: v2Runtime.runesLit.length,
    sanctuaryWoken: v2Runtime.sanctuaryWoken,
    crystalFound: v2Runtime.crystalSeq.length > 0 || v2Runtime.crystalSolved,
    crystalSolved: v2Runtime.crystalSolved,
    kingdomEntered: v2Runtime.kingdomEntered,
    pavilionsInspected: v2Runtime.pavilionsInspected.length,
  };
}

export function allThreadProgress(): { id: string; title: string; giver: string; intro: string; progress: ThreadProgress }[] {
  const s = journalState();
  return THREADS.map((t) => ({ id: t.id, title: t.title, giver: t.giver, intro: t.intro, progress: threadProgress(t, s) }));
}

export const JOURNAL_TOTALS = { keepsakes: KEEPSAKES.length, discoveries: DISCOVERIES.length, threads: THREADS.length, chests: CHESTS.length };
