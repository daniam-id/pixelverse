import { PALETTE, PALETTE_ENTRIES, type PaletteKey } from '../../src/game/theme/palette';

export const FW = 48;
export const FH = 64;
export const AX = 24;
export const AY = 58;

export const ANIMS = [
  'idle_down',
  'idle_up',
  'idle_left',
  'idle_right',
  'walk_down',
  'walk_up',
  'walk_left',
  'walk_right',
  'interact',
] as const;

export type AnimName = (typeof ANIMS)[number];

export const FRAME_COUNTS: Record<AnimName, number> = {
  idle_down: 2,
  idle_up: 2,
  idle_left: 2,
  idle_right: 2,
  walk_down: 4,
  walk_up: 4,
  walk_left: 4,
  walk_right: 4,
  interact: 2,
};

export const ANIM_FPS: Record<AnimName, number> = {
  idle_down: 4,
  idle_up: 4,
  idle_left: 4,
  idle_right: 4,
  walk_down: 8,
  walk_up: 8,
  walk_left: 8,
  walk_right: 8,
  interact: 6,
};

export const ATLAS_COLS = 8;
export const ATLAS_ROWS = 4;
export const ATLAS_W = ATLAS_COLS * FW;
export const ATLAS_H = ATLAS_ROWS * FH;

export interface FrameMeta {
  n: number;
  ax: number;
  ay: number;
}

export interface SpriteSheet {
  id: string;
  fw: number;
  fh: number;
  frames: Record<AnimName, FrameMeta>;
  atlas: Uint8Array;
}

const KEY_TO_SLOT = new Map<PaletteKey, number>();
const SLOT_TO_KEY: (PaletteKey | null)[] = [null];
const SLOT_RGB: [number, number, number][] = [[0, 0, 0]];

for (const entry of PALETTE_ENTRIES) {
  const slot = SLOT_TO_KEY.length;
  KEY_TO_SLOT.set(entry.key, slot);
  SLOT_TO_KEY.push(entry.key);
  const h = entry.hex.slice(1);
  SLOT_RGB.push([parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
}

export function paletteSlot(key: PaletteKey): number {
  const slot = KEY_TO_SLOT.get(key);
  if (slot === undefined) throw new Error(`unknown palette key: ${String(key)}`);
  return slot;
}

export function paletteKeyOf(slot: number): PaletteKey | null {
  return SLOT_TO_KEY[slot] ?? null;
}

export function slotRgb(slot: number): [number, number, number] {
  return SLOT_RGB[slot] ?? [0, 0, 0];
}

export function keyMap(map: Partial<Record<PaletteKey, PaletteKey>>): Record<number, number> {
  const out: Record<number, number> = {};
  for (const [from, to] of Object.entries(map)) {
    if (to) out[paletteSlot(from as PaletteKey)] = paletteSlot(to);
  }
  return out;
}

export type Ramp = readonly PaletteKey[];

export interface BlitOptions {
  flipX?: boolean;
  remap?: Record<number, number>;
  /** Only copy pixels whose (possibly remapped) slot satisfies this predicate. */
  only?: (slot: number) => boolean;
}

export interface OutlineOptions {
  /** Material ramps, dark → light. Each opaque pixel's ramp supplies its outline tone. */
  ramps: Record<string, Ramp>;
  /** Use the second ramp tone on top/left edges where light falls. */
  lit?: boolean;
  /** Fallback outline for pixels whose color is not in any ramp. */
  color?: PaletteKey;
}

export interface Bounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export class PixelCanvas {
  readonly w: number;
  readonly h: number;
  readonly data: Uint8Array;

  constructor(w: number, h: number, data?: Uint8Array) {
    this.w = w;
    this.h = h;
    this.data = data ?? new Uint8Array(w * h);
    if (this.data.length !== w * h) throw new Error(`canvas data length ${this.data.length} != ${w * h}`);
  }

  static fromRows(rows: readonly string[], legend: Record<string, PaletteKey>): PixelCanvas {
    const h = rows.length;
    const w = Math.max(0, ...rows.map((r) => r.length));
    const c = new PixelCanvas(w, h);
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const key = legend[ch];
        if (!key) throw new Error(`no legend for '${ch}' at row ${y}, col ${x}`);
        c.data[y * w + x] = paletteSlot(key);
      }
    }
    return c;
  }

  clone(): PixelCanvas {
    return new PixelCanvas(this.w, this.h, this.data.slice());
  }

  get(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.data[y * this.w + x];
  }

  set(x: number, y: number, slot: number): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.data[y * this.w + x] = slot;
  }

  fillRect(x: number, y: number, w: number, h: number, slot: number): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, slot);
    }
  }

  blit(src: PixelCanvas, dx: number, dy: number, opts: BlitOptions = {}): void {
    const { flipX = false, remap, only } = opts;
    for (let y = 0; y < src.h; y++) {
      const ty = dy + y;
      if (ty < 0 || ty >= this.h) continue;
      for (let x = 0; x < src.w; x++) {
        const sx = flipX ? src.w - 1 - x : x;
        let slot = src.data[y * src.w + sx];
        if (!slot) continue;
        if (remap && remap[slot] !== undefined) slot = remap[slot];
        if (only && !only(slot)) continue;
        const tx = dx + x;
        if (tx < 0 || tx >= this.w) continue;
        this.data[ty * this.w + tx] = slot;
      }
    }
  }

  mirrorX(): PixelCanvas {
    const out = new PixelCanvas(this.w, this.h);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        out.data[y * this.w + (this.w - 1 - x)] = this.data[y * this.w + x];
      }
    }
    return out;
  }

  remap(map: Record<number, number>): PixelCanvas {
    const out = this.clone();
    for (let i = 0; i < out.data.length; i++) {
      const v = out.data[i];
      if (v && map[v] !== undefined) out.data[i] = map[v];
    }
    return out;
  }

  /** Selective 1px outline: empty pixels touching the silhouette take the darkest tone of the touched ramp. */
  outline(opts: OutlineOptions): PixelCanvas {
    const { ramps, lit = false, color = 'ink' } = opts;
    const rampOf = new Array<Ramp | null>(26).fill(null);
    const toneOf = new Array<number>(26).fill(-1);
    for (const ramp of Object.values(ramps)) {
      ramp.forEach((key, tone) => {
        const slot = paletteSlot(key);
        // Shared colors (e.g. sunGold in both scarf and brass) belong to the ramp where they sit lower.
        if (!rampOf[slot] || tone < toneOf[slot]) {
          rampOf[slot] = ramp;
          toneOf[slot] = tone;
        }
      });
    }
    const fallback = paletteSlot(color);
    const out = this.clone();
    const src = this.data;
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : src[y * this.w + x]);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (src[y * this.w + x]) continue;
        const below = at(x, y + 1);
        const right = at(x + 1, y);
        const above = at(x, y - 1);
        const left = at(x - 1, y);
        const shadow = below || right;
        const light = above || left;
        const touch = shadow || light;
        if (!touch) continue;
        const ramp = rampOf[touch];
        let slot: number;
        if (!ramp) {
          slot = fallback;
        } else if (lit && !shadow && light && toneOf[touch] >= 2 && ramp.length > 1) {
          slot = paletteSlot(ramp[1]);
        } else {
          slot = paletteSlot(ramp[0]);
        }
        out.data[y * this.w + x] = slot;
      }
    }
    return out;
  }

  /**
   * Promote silhouette pixels on the light-facing side (top/left by default) one ramp tone,
   * so mirrored frames keep a consistent top-left key light.
   */
  edgeLight(opts: { ramps: Record<string, Ramp>; side?: 'left' | 'right'; minTone?: number }): PixelCanvas {
    const { ramps, side = 'left', minTone = 1 } = opts;
    const rampOf = new Array<Ramp | null>(26).fill(null);
    const toneOf = new Array<number>(26).fill(-1);
    for (const ramp of Object.values(ramps)) {
      ramp.forEach((key, tone) => {
        const slot = paletteSlot(key);
        // Shared colors (e.g. sunGold in both scarf and brass) belong to the ramp where they sit lower.
        if (!rampOf[slot] || tone < toneOf[slot]) {
          rampOf[slot] = ramp;
          toneOf[slot] = tone;
        }
      });
    }
    const out = this.clone();
    const src = this.data;
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : src[y * this.w + x]);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const slot = src[y * this.w + x];
        if (!slot) continue;
        const ramp = rampOf[slot];
        if (!ramp) continue;
        const tone = toneOf[slot];
        if (tone < minTone || tone >= ramp.length - 1) continue;
        const edge =
          side === 'left'
            ? !at(x - 1, y) || !at(x, y - 1)
            : !at(x + 1, y) || !at(x, y - 1);
        if (edge) out.data[y * this.w + x] = paletteSlot(ramp[tone + 1]);
      }
    }
    return out;
  }

  /**
   * Form shading on the part's own silhouette: light from the upper-left.
   * Lit top/left edges and the lit third of large areas go up a tone; far edges and the
   * shadow side go down a tone (core shadow two). Authored darkest-tone pixels stay put.
   */
  shadeForm(opts: { ramps: Record<string, Ramp>; shade?: number; glow?: string[]; big?: boolean }): PixelCanvas {
    const { ramps, shade = 0, glow = [], big: allowBig = true } = opts;
    const rampOf = new Array<Ramp | null>(26).fill(null);
    const toneOf = new Array<number>(26).fill(-1);
    const glowSlots = new Set<number>();
    for (const [name, ramp] of Object.entries(ramps)) {
      ramp.forEach((key, tone) => {
        const slot = paletteSlot(key);
        if (glow.includes(name)) glowSlots.add(slot);
        if (!rampOf[slot] || tone < toneOf[slot]) {
          rampOf[slot] = ramp;
          toneOf[slot] = tone;
        }
      });
    }
    const { w, h, data } = this;
    const n = w * h;
    const F = new Int16Array(n);
    const Bk = new Int16Array(n);
    const T = new Int16Array(n);
    const Bt = new Int16Array(n);
    for (let y = 0; y < h; y++) {
      let r = -1;
      for (let x = w - 1; x >= 0; x--) {
        const i = y * w + x;
        r = data[i] ? r + 1 : -1;
        F[i] = r;
      }
      r = -1;
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        r = data[i] ? r + 1 : -1;
        Bk[i] = r;
      }
    }
    for (let x = 0; x < w; x++) {
      let r = -1;
      for (let y = 0; y < h; y++) {
        const i = y * w + x;
        r = data[i] ? r + 1 : -1;
        T[i] = r;
      }
      r = -1;
      for (let y = h - 1; y >= 0; y--) {
        const i = y * w + x;
        r = data[i] ? r + 1 : -1;
        Bt[i] = r;
      }
    }
    const out = this.clone();
    for (let i = 0; i < n; i++) {
      const v = data[i];
      if (!v || glowSlots.has(v)) continue;
      const ramp = rampOf[v];
      if (!ramp) continue;
      const tone = toneOf[v];
      if (tone === 0) continue;
      const sx = (Bk[i] - F[i]) / (Bk[i] + F[i] + 1);
      const sy = (Bt[i] - T[i]) / (Bt[i] + T[i] + 1);
      const s = 0.5 * sx + 0.5 * sy;
      const big = allowBig && Bk[i] + F[i] > 8 && Bt[i] + T[i] > 8;
      let t = 0;
      if ((T[i] === 0 && sx > -0.5) || (F[i] === 0 && sy > -0.5) || (big && s > 0.55)) t = 1;
      else if ((Bt[i] === 0 && sx < 0.5) || (Bk[i] === 0 && sy < 0.5) || s < -0.42) t = -1;
      if (big && s < -0.78) t = -2;
      const next = Math.max(0, Math.min(ramp.length - 1, tone + t + shade));
      if (next !== tone) out.data[i] = paletteSlot(ramp[next]);
    }
    return out;
  }

  /**
   * Stamp a part over the canvas. Where the part's edge overlaps existing art, the pixels just
   * below and behind that edge drop one tone, giving an internal shadow line instead of a cage
   * of outlines. Then the part's opaque pixels are copied.
   */
  stamp(
    src: PixelCanvas,
    dx: number,
    dy: number,
    opts: { ramps?: Record<string, Ramp>; flipX?: boolean; remap?: Record<number, number>; line?: boolean } = {},
  ): void {
    const { ramps, flipX = false, remap, line = true } = opts;
    if (line && ramps) {
      const rampOf = new Array<Ramp | null>(26).fill(null);
      const toneOf = new Array<number>(26).fill(-1);
      for (const ramp of Object.values(ramps)) {
        ramp.forEach((key, tone) => {
          const slot = paletteSlot(key);
          if (!rampOf[slot] || tone < toneOf[slot]) {
            rampOf[slot] = ramp;
            toneOf[slot] = tone;
          }
        });
      }
      const at = (x: number, y: number) => {
        if (x < 0 || y < 0 || x >= src.w || y >= src.h) return 0;
        const sx = flipX ? src.w - 1 - x : x;
        return src.data[y * src.w + sx];
      };
      for (let y = 0; y < src.h; y++) {
        for (let x = 0; x < src.w; x++) {
          if (at(x, y)) continue;
          const above = y > 0 && at(x, y - 1);
          const ahead = x + 1 < src.w && at(x + 1, y);
          if (!above && !ahead) continue;
          const tx = dx + x;
          const ty = dy + y;
          if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) continue;
          const j = ty * this.w + tx;
          const v = this.data[j];
          if (!v) continue;
          const ramp = rampOf[v];
          if (!ramp) continue;
          const tone = toneOf[v];
          if (tone <= 0) continue;
          this.data[j] = paletteSlot(ramp[tone - 1]);
        }
      }
    }
    this.blit(src, dx, dy, { flipX, remap });
  }

  bounds(): Bounds | null {
    let x0 = this.w;
    let y0 = this.h;
    let x1 = 0;
    let y1 = 0;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.data[y * this.w + x]) {
          if (x < x0) x0 = x;
          if (y < y0) y0 = y;
          if (x + 1 > x1) x1 = x + 1;
          if (y + 1 > y1) y1 = y + 1;
        }
      }
    }
    return x1 > x0 ? { x0, y0, x1, y1 } : null;
  }

  opaqueCount(): number {
    let n = 0;
    for (let i = 0; i < this.data.length; i++) if (this.data[i]) n++;
    return n;
  }

  toRGBA(): Uint8Array {
    const out = new Uint8Array(this.w * this.h * 4);
    for (let i = 0; i < this.data.length; i++) {
      const slot = this.data[i];
      if (!slot) continue;
      const [r, g, b] = SLOT_RGB[slot];
      out[i * 4] = r;
      out[i * 4 + 1] = g;
      out[i * 4 + 2] = b;
      out[i * 4 + 3] = 255;
    }
    return out;
  }
}

export interface Pose {
  /** Whole-body vertical offset (negative lifts the body off the ground). */
  bob: number;
  /** Extra head offset (breathing nod). */
  head: number;
  /** Arm A: left in down/up views, near arm in side views. */
  armA: [number, number];
  /** Arm B: right in down/up views, far arm in side views. */
  armB: [number, number];
  /** Leg A: left in down/up views, near leg in side views. */
  legA: [number, number];
  /** Leg B: right in down/up views, far leg in side views. */
  legB: [number, number];
  /** Cloak hem horizontal sway. */
  cloak: number;
  /** Held prop swing / lift. */
  prop: [number, number];
  /** Interact gesture stage: 0 rest, 1 raised, 2 full raise + glow. */
  raise: number;
  /** Interact glow boost: 0 or 1. */
  glow: number;
}

export function poseFor(anim: AnimName, frame: number): Pose {
  const base: Pose = {
    bob: 0,
    head: 0,
    armA: [0, 0],
    armB: [0, 0],
    legA: [0, 0],
    legB: [0, 0],
    cloak: 0,
    prop: [0, 0],
    raise: 0,
    glow: 0,
  };
  const [kind, dir] = anim.split('_') as [string, string | undefined];
  if (kind === 'idle') {
    if (((frame % 2) + 2) % 2 === 1) {
      return { ...base, head: 1, armA: [0, 1], armB: [0, 1], cloak: 1, prop: [1, 0] };
    }
    return base;
  }
  if (kind === 'walk') {
    const side = dir === 'left' || dir === 'right';
    const f = ((frame % 4) + 4) % 4;
    if (side) {
      switch (f) {
        case 0:
          return { ...base, legA: [-2, 0], legB: [2, -1], armA: [1, 0], armB: [-1, 0], cloak: 1, prop: [1, 0] };
        case 1:
          return { ...base, bob: -1, legA: [0, 0], legB: [0, -2], cloak: 0, prop: [0, 0] };
        case 2:
          return { ...base, legA: [2, -1], legB: [-2, 0], armA: [-1, 0], armB: [1, 0], cloak: -1, prop: [-1, 0] };
        default:
          return { ...base, bob: -1, legA: [0, -2], legB: [0, 0], cloak: 0, prop: [0, 0] };
      }
    }
    switch (f) {
      case 0:
        return { ...base, legA: [-1, 0], legB: [1, -1], armA: [0, 1], armB: [0, -1], cloak: 1, prop: [1, 0] };
      case 1:
        return { ...base, bob: -1, legA: [0, 0], legB: [0, -2], cloak: 0, prop: [0, 0] };
      case 2:
        return { ...base, legA: [-1, -1], legB: [1, 0], armA: [0, -1], armB: [0, 1], cloak: -1, prop: [-1, 0] };
      default:
        return { ...base, bob: -1, legA: [0, -2], legB: [0, 0], cloak: 0, prop: [0, 0] };
    }
  }
  if (((frame % 2) + 2) % 2 === 0) {
    return { ...base, raise: 1, armB: [0, -3], prop: [0, -3], head: -1 };
  }
  return { ...base, raise: 2, armB: [0, -5], prop: [0, -5], head: -1, cloak: 1, glow: 1 };
}

export function packAtlas(frames: PixelCanvas[]): Uint8Array {
  const atlas = new Uint8Array(ATLAS_W * ATLAS_H * 4);
  frames.forEach((frame, slot) => {
    if (slot >= ATLAS_COLS * ATLAS_ROWS) throw new Error(`atlas overflow at slot ${slot}`);
    if (frame.w !== FW || frame.h !== FH) throw new Error(`frame ${slot} is ${frame.w}x${frame.h}, expected ${FW}x${FH}`);
    const col = slot % ATLAS_COLS;
    const row = Math.floor(slot / ATLAS_COLS);
    const rgba = frame.toRGBA();
    for (let y = 0; y < FH; y++) {
      const src = y * FW * 4;
      const dst = ((row * FH + y) * ATLAS_W + col * FW) * 4;
      atlas.set(rgba.subarray(src, src + FW * 4), dst);
    }
  });
  return atlas;
}

export function buildSheet(
  id: string,
  renderFrame: (anim: AnimName, frame: number) => PixelCanvas,
): SpriteSheet {
  const frames = {} as Record<AnimName, FrameMeta>;
  const list: PixelCanvas[] = [];
  for (const anim of ANIMS) {
    const n = FRAME_COUNTS[anim];
    frames[anim] = { n, ax: AX, ay: AY };
    for (let f = 0; f < n; f++) list.push(renderFrame(anim, f));
  }
  return { id, fw: FW, fh: FH, frames, atlas: packAtlas(list) };
}

export interface Layer {
  canvas: PixelCanvas;
  x: number;
  y: number;
  /** Apply form shading to the part before stamping (default true); a number shifts tones (e.g. -1 for far limbs). */
  shade?: boolean | number;
  /** Allow big-area form shading (default true). */
  big?: boolean;
  /** Draw the internal shadow line where this part overlaps existing art (default true). */
  line?: boolean;
  flipX?: boolean;
  remap?: Record<number, number>;
  /** Blit raw pixels without shading or shadow line. */
  raw?: boolean;
}

export interface ComposeOptions {
  ramps: Record<string, Ramp>;
  glow?: string[];
  lit?: boolean;
  /** Run the selective outline pass on the composite (default true). */
  outline?: boolean;
  w?: number;
  h?: number;
}

export function composeFrame(layers: Layer[], opts: ComposeOptions): PixelCanvas {
  const c = new PixelCanvas(opts.w ?? FW, opts.h ?? FH);
  for (const layer of layers) {
    const raw = layer.raw === true;
    const src = !raw && layer.shade !== false
      ? layer.canvas.shadeForm({
          ramps: opts.ramps,
          glow: opts.glow,
          big: layer.big,
          shade: typeof layer.shade === 'number' ? layer.shade : 0,
        })
      : layer.canvas;
    if (raw || layer.line === false) {
      c.blit(src, layer.x, layer.y, { flipX: layer.flipX, remap: layer.remap });
    } else {
      c.stamp(src, layer.x, layer.y, { ramps: opts.ramps, flipX: layer.flipX, remap: layer.remap });
    }
  }
  return opts.outline === false ? c : c.outline({ ramps: opts.ramps, lit: opts.lit ?? true });
}

export interface CharacterDef {
  id: string;
  renderFrame: (anim: AnimName, frame: number) => PixelCanvas;
}

export function defineCharacter(def: CharacterDef): CharacterDef {
  return def;
}

export { PALETTE };
