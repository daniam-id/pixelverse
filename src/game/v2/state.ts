export type V2Variant = 'a' | 'b' | 'c';
export type V2HeroShot = 'green' | 'sanctuary' | 'kingdom';
export type V2District = 'village' | 'sanctuary' | 'stair' | 'bridge' | 'kingdom';

export interface V2Focus {
  x: number;
  y: number;
  z: number;
  yaw: number;
  dist: number;
  pitch: number;
  /** Optional focus field of view (defaults to 38°). */
  fov?: number;
}

export interface V2Dialogue {
  title: string;
  body: string;
}

export interface V2Runtime {
  x: number;
  z: number;
  vx: number;
  vz: number;
  facing: number;
  moving: boolean;
  animTime: number;
  interacting: boolean;
  bellRung: boolean;
  bellAt: number;
  prompt: string | null;
  toast: string | null;
  toastAt: number;
  dialogue: V2Dialogue | null;
  quality: 'high' | 'medium' | 'low';
  hud: boolean;
  muted: boolean;
  hero: boolean;
  heroShot: V2HeroShot | null;
  runesLit: string[];
  sanctuaryWoken: boolean;
  district: V2District;
  bannerGustAt: number;
  bannerGustCount: number;
  kingdomEntered: boolean;
  focus: V2Focus | null;
  /** Open project inspection panel (pavilion id) or null. */
  project: string | null;
  /** Monotonic counter of signature project interactions (map unfold, forge strike, star align). */
  projectPulse: number;
  /** Shared-clock time of the last signature interaction. */
  projectPulseAt: number;
  ready: boolean;
  loadMs: number;
  frameMs: number;
  fps: number;
  calls: number;
  mainCalls: number;
  triangles: number;
  textures: number;
  geometries: number;
  camX: number;
  camYaw: number;
  camPitch: number;
  camDist: number;
  targetYaw: number;
  targetPitch: number;
  targetDist: number;
  frameTimes: number[];
}

export const v2Runtime: V2Runtime = {
  x: 0,
  z: 0,
  vx: 0,
  vz: 0,
  facing: 0,
  moving: false,
  animTime: 0,
  interacting: false,
  bellRung: false,
  bellAt: -10,
  prompt: null,
  toast: null,
  toastAt: -10,
  dialogue: null,
  quality: 'high',
  hud: true,
  muted: false,
  hero: false,
  heroShot: null,
  runesLit: [],
  sanctuaryWoken: false,
  district: 'village',
  bannerGustAt: -100,
  bannerGustCount: 0,
  kingdomEntered: false,
  focus: null,
  project: null,
  projectPulse: 0,
  projectPulseAt: -100,
  ready: false,
  loadMs: 0,
  frameMs: 16,
  fps: 60,
  calls: 0,
  mainCalls: 0,
  triangles: 0,
  textures: 0,
  geometries: 0,
  camX: 160,
  camYaw: Math.PI / 4,
  camPitch: (38 * Math.PI) / 180,
  camDist: 19,
  targetYaw: Math.PI / 4,
  targetPitch: (38 * Math.PI) / 180,
  targetDist: 19,
  frameTimes: [],
};

type Listener = () => void;
const listeners = new Set<Listener>();

export function v2Subscribe(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function v2Emit(): void {
  for (const l of listeners) l();
}

export function v2Toast(text: string): void {
  v2Runtime.toast = text;
  v2Runtime.toastAt = performance.now() / 1000;
  v2Emit();
}

export function v2Dialogue(d: V2Dialogue | null): void {
  v2Runtime.dialogue = d;
  v2Emit();
}

export function v2SetPrompt(p: string | null): void {
  if (v2Runtime.prompt === p) return;
  v2Runtime.prompt = p;
  v2Emit();
}

export function v2SetHeroShot(shot: V2HeroShot | null): void {
  v2Runtime.heroShot = shot;
  v2Runtime.hero = shot !== null;
  v2Emit();
}

export function v2LightRune(id: string): boolean {
  if (v2Runtime.runesLit.includes(id)) return false;
  v2Runtime.runesLit = [...v2Runtime.runesLit, id];
  v2Emit();
  return true;
}

export function v2SetSanctuaryWoken(woken: boolean): void {
  v2Runtime.sanctuaryWoken = woken;
  v2Emit();
}

export function v2SetDistrict(d: V2District): void {
  if (v2Runtime.district === d) return;
  v2Runtime.district = d;
  v2Emit();
}

export function v2TriggerBannerGust(at: number): void {
  v2Runtime.bannerGustAt = at;
  v2Runtime.bannerGustCount += 1;
  v2Emit();
}

export function v2SetFocus(f: V2Focus | null): void {
  v2Runtime.focus = f;
  v2Emit();
}

/** Opens the project presentation for a pavilion (and clears any dialogue). */
export function v2OpenProject(id: string): void {
  v2Runtime.project = id;
  v2Runtime.dialogue = null;
  v2Emit();
}

/** Signature interaction of the open project: ripples through its diorama animation. */
export function v2PulseProject(at: number): void {
  v2Runtime.projectPulse += 1;
  v2Runtime.projectPulseAt = at;
  v2Emit();
}

/** Closes the dialogue / project panel and releases any pavilion focus camera. */
export function v2CloseDialogue(): void {
  v2Runtime.dialogue = null;
  v2Runtime.focus = null;
  v2Runtime.project = null;
  v2Emit();
}
