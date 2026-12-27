import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { PALETTE, PALETTE_ENTRIES } from '@/game/theme/palette';
import {
  ANIMS,
  ATLAS_COLS,
  ATLAS_H,
  ATLAS_ROWS,
  ATLAS_W,
  AX,
  AY,
  FH,
  FRAME_COUNTS,
  FW,
  PixelCanvas,
  buildSheet,
  keyMap,
  poseFor,
  paletteKeyOf,
  paletteSlot,
  type AnimName,
  type SpriteSheet,
} from '../../tools/sprites/kit';
import {
  CHARACTER_IDS,
  buildAllSheets,
  buildCharacterSheet,
  buildManifest,
  exportAll,
  renderContactSheet,
} from '../../tools/sprites/export';

const ROOT = path.resolve(__dirname, '../..');
const PALETTE_RGB = new Set(PALETTE_ENTRIES.map((e) => e.hex.toUpperCase()));

/** Read one frame out of a packed RGBA atlas as a 48x64 RGBA buffer. */
function frameRGBA(sheet: SpriteSheet, slot: number): Uint8Array {
  const out = new Uint8Array(FW * FH * 4);
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      const col = slot % ATLAS_COLS;
      const row = Math.floor(slot / ATLAS_COLS);
      const src = ((row * FH + y) * ATLAS_W + (col * FW + x)) * 4;
      const dst = (y * FW + x) * 4;
      out[dst] = sheet.atlas[src];
      out[dst + 1] = sheet.atlas[src + 1];
      out[dst + 2] = sheet.atlas[src + 2];
      out[dst + 3] = sheet.atlas[src + 3];
    }
  }
  return out;
}

/** Opaque bounding box of an RGBA frame (exclusive max). */
function opaqueBounds(rgba: Uint8Array) {
  let x0 = FW;
  let y0 = FH;
  let x1 = 0;
  let y1 = 0;
  let count = 0;
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      if (rgba[(y * FW + x) * 4 + 3] !== 0) {
        count++;
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (x + 1 > x1) x1 = x + 1;
        if (y + 1 > y1) y1 = y + 1;
      }
    }
  }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, count };
}

function diffPixels(a: Uint8Array, b: Uint8Array): number {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) n++;
  }
  return n;
}

function mirrorRGBA(rgba: Uint8Array): Uint8Array {
  const out = new Uint8Array(rgba.length);
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      const src = (y * FW + x) * 4;
      const dst = (y * FW + (FW - 1 - x)) * 4;
      out[dst] = rgba[src];
      out[dst + 1] = rgba[src + 1];
      out[dst + 2] = rgba[src + 2];
      out[dst + 3] = rgba[src + 3];
    }
  }
  return out;
}

const HEIGHT_RANGE: Record<string, [number, number]> = {
  traveler: [48, 56],
  elder: [46, 60],
  keeper: [48, 58],
  herald: [48, 60],
  child: [36, 48],
  stranger: [52, 60],
};

describe('sprite contract constants', () => {
  it('pins the animation list and frame counts', () => {
    expect(ANIMS).toEqual([
      'idle_down',
      'idle_up',
      'idle_left',
      'idle_right',
      'walk_down',
      'walk_up',
      'walk_left',
      'walk_right',
      'interact',
    ]);
    expect(FRAME_COUNTS).toEqual({
      idle_down: 2,
      idle_up: 2,
      idle_left: 2,
      idle_right: 2,
      walk_down: 4,
      walk_up: 4,
      walk_left: 4,
      walk_right: 4,
      interact: 2,
    });
    expect([FW, FH, AX, AY]).toEqual([48, 64, 24, 58]);
    expect([ATLAS_COLS, ATLAS_ROWS, ATLAS_W, ATLAS_H]).toEqual([8, 4, 384, 256]);
  });

  it('maps every palette key to a unique 1-based slot', () => {
    const slots = new Set<number>();
    for (const entry of PALETTE_ENTRIES) {
      const slot = paletteSlot(entry.key);
      expect(slot).toBeGreaterThanOrEqual(1);
      expect(slot).toBeLessThanOrEqual(25);
      expect(paletteKeyOf(slot)).toBe(entry.key);
      slots.add(slot);
    }
    expect(slots.size).toBe(25);
    expect(paletteKeyOf(0)).toBeNull();
  });
});

describe('sprite toolkit', () => {
  it('builds palette-indexed maps from string rows', () => {
    const c = PixelCanvas.fromRows(['.ab', 'ba.'], { a: 'ink', b: 'gold' });
    expect(c.w).toBe(3);
    expect(c.h).toBe(2);
    expect(c.get(0, 0)).toBe(0);
    expect(paletteKeyOf(c.get(1, 0))).toBe('ink');
    expect(paletteKeyOf(c.get(2, 0))).toBe('gold');
    expect(c.opaqueCount()).toBe(4);
    expect(c.bounds()).toEqual({ x0: 0, y0: 0, x1: 3, y1: 2 });
  });

  it('blits with clipping, mirroring and palette swaps', () => {
    const dst = new PixelCanvas(6, 4);
    const src = PixelCanvas.fromRows(['ab', 'ba'], { a: 'ink', b: 'gold' });
    dst.blit(src, 1, 1);
    expect(paletteKeyOf(dst.get(1, 1))).toBe('ink');
    expect(paletteKeyOf(dst.get(2, 1))).toBe('gold');
    dst.blit(src, 4, 3, { flipX: true });
    expect(paletteKeyOf(dst.get(4, 3))).toBe('gold');
    expect(paletteKeyOf(dst.get(5, 3))).toBe('ink');
    const swapped = src.remap(keyMap({ ink: 'waxRed', gold: 'foam' }));
    expect(paletteKeyOf(swapped.get(0, 0))).toBe('waxRed');
    expect(paletteKeyOf(swapped.get(1, 0))).toBe('foam');
  });

  it('mirrors horizontally', () => {
    const c = PixelCanvas.fromRows(['ab.', '...'], { a: 'ink', b: 'gold' });
    const m = c.mirrorX();
    expect(paletteKeyOf(m.get(2, 0))).toBe('ink');
    expect(paletteKeyOf(m.get(1, 0))).toBe('gold');
    expect(m.get(0, 0)).toBe(0);
  });

  it('outlines the silhouette with the darkest tone of the touched ramp', () => {
    const c = PixelCanvas.fromRows(['..aa..', '..aa..', '......'], { a: 'aqua' });
    const ramps = { aqua: ['deepTeal', 'deepTealRoof', 'aqua', 'foam'] as const };
    const o = c.outline({ ramps });
    expect(o.get(0, 0)).toBe(0);
    expect(paletteKeyOf(o.get(1, 1))).toBe('deepTeal');
    expect(paletteKeyOf(o.get(4, 1))).toBe('deepTeal');
    expect(paletteKeyOf(o.get(2, 2))).toBe('deepTeal');
    expect(paletteKeyOf(o.get(2, 1))).toBe('aqua');
  });

  it('converts palette indices to RGBA with palette-exact colors', () => {
    const c = PixelCanvas.fromRows(['.a'], { a: 'runeCyan' });
    const rgba = c.toRGBA();
    expect(Array.from(rgba.slice(0, 4))).toEqual([0, 0, 0, 0]);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(PALETTE.runeCyan.slice(i, i + 2), 16));
    expect(Array.from(rgba.slice(4, 8))).toEqual([r, g, b, 255]);
  });

  it('packs frames in ANIMS order into an 8x4 atlas', () => {
    const frames = Array.from({ length: 26 }, (_, i) => {
      const c = new PixelCanvas(FW, FH);
      c.set(i % FW, 0, paletteSlot('gold'));
      return c;
    });
    const sheet = buildSheet('test', (anim, f) => frames[slotOf(anim, f)]);
    expect(sheet.frames.idle_down).toEqual({ n: 2, ax: AX, ay: AY });
    expect(sheet.frames.walk_down).toEqual({ n: 4, ax: AX, ay: AY });
    expect(sheet.frames.interact).toEqual({ n: 2, ax: AX, ay: AY });
    expect(sheet.atlas.length).toBe(ATLAS_W * ATLAS_H * 4);
    for (let slot = 0; slot < 26; slot++) {
      const col = slot % ATLAS_COLS;
      const row = Math.floor(slot / ATLAS_COLS);
      const px = (row * FH * ATLAS_W + col * FW + slot) * 4;
      expect(sheet.atlas[px + 3], `slot ${slot} alpha`).toBe(255);
      expect(sheet.atlas[px], `slot ${slot} red`).toBe(0xf2);
    }
    const empty = ((3 * FH) * ATLAS_W + 7 * FW) * 4;
    expect(sheet.atlas[empty + 3]).toBe(0);
  });

  it('produces distinct poses for walk contact and passing frames', () => {
    const contact = poseFor('walk_down', 0);
    const passing = poseFor('walk_down', 1);
    const contactB = poseFor('walk_down', 2);
    expect(passing.bob).toBeLessThan(contact.bob);
    expect(contact.legA).not.toEqual(contactB.legA);
    expect(contact.legB).not.toEqual(contactB.legB);
    expect(poseFor('idle_down', 1).head).not.toBe(poseFor('idle_down', 0).head);
    expect(poseFor('interact', 1).raise).toBeGreaterThan(poseFor('interact', 0).raise);
  });
});

describe('character cast', () => {
  it('exports the six named characters', () => {
    expect(CHARACTER_IDS).toEqual(['traveler', 'elder', 'keeper', 'herald', 'child', 'stranger']);
    expect(Object.keys(buildManifest().characters)).toEqual([...CHARACTER_IDS]);
  });

  for (const id of CHARACTER_IDS) {
    describe(id, () => {
      const sheet = buildCharacterSheet(id);

      it('has the contracted sheet metadata', () => {
        expect(sheet.id).toBe(id);
        expect(sheet.fw).toBe(FW);
        expect(sheet.fh).toBe(FH);
        expect(sheet.atlas).toBeInstanceOf(Uint8Array);
        expect(sheet.atlas.length).toBe(ATLAS_W * ATLAS_H * 4);
        expect(Object.keys(sheet.frames)).toEqual([...ANIMS]);
        for (const anim of ANIMS) {
          expect(sheet.frames[anim]).toEqual({ n: FRAME_COUNTS[anim], ax: AX, ay: AY });
        }
      });

      it('uses only exact palette colors and binary alpha', () => {
        const used = new Set<string>();
        for (let i = 0; i < sheet.atlas.length; i += 4) {
          const a = sheet.atlas[i + 3];
          expect([0, 255]).toContain(a);
          if (a === 0) {
            expect(sheet.atlas[i] + sheet.atlas[i + 1] + sheet.atlas[i + 2]).toBe(0);
          } else {
            const hex = `#${[sheet.atlas[i], sheet.atlas[i + 1], sheet.atlas[i + 2]]
              .map((v) => v.toString(16).padStart(2, '0'))
              .join('')
              .toUpperCase()}`;
            expect(PALETTE_RGB.has(hex), `${id} pixel ${hex} not in palette`).toBe(true);
            used.add(hex);
          }
        }
        expect(used.size).toBeGreaterThanOrEqual(12);
      });

      it('keeps every frame non-empty with consistent bounds and feet near the anchor', () => {
        const [minH, maxH] = HEIGHT_RANGE[id];
        for (const anim of ANIMS) {
          for (let f = 0; f < FRAME_COUNTS[anim]; f++) {
            const slot = slotOf(anim, f);
            const b = opaqueBounds(frameRGBA(sheet, slot));
            const label = `${id} ${anim}[${f}]`;
            expect(b.count, `${label} empty`).toBeGreaterThan(300);
            expect(b.count, `${label} too dense`).toBeLessThan(1700);
            expect(b.h, `${label} height ${b.h}`).toBeGreaterThanOrEqual(minH);
            expect(b.h, `${label} height ${b.h}`).toBeLessThanOrEqual(maxH);
            expect(b.y1, `${label} feet row ${b.y1}`).toBeGreaterThanOrEqual(AY - 2);
            expect(b.y1, `${label} feet row ${b.y1}`).toBeLessThanOrEqual(AY + 1);
            expect(b.y0, `${label} top row ${b.y0}`).toBeGreaterThanOrEqual(0);
            expect(b.y0, `${label} top row ${b.y0}`).toBeLessThanOrEqual(20);
            const cx = (b.x0 + b.x1) / 2;
            expect(Math.abs(cx - AX), `${label} center ${cx}`).toBeLessThanOrEqual(5);
            expect(b.x0).toBeGreaterThanOrEqual(1);
            expect(b.x1).toBeLessThanOrEqual(FW - 1);
          }
        }
      });

      it('covers all four directions with distinct art', () => {
        const idle = (dir: string) => frameRGBA(sheet, slotOf(`idle_${dir}` as AnimName, 0));
        const down = idle('down');
        const up = idle('up');
        const left = idle('left');
        const right = idle('right');
        expect(diffPixels(down, up)).toBeGreaterThan(200);
        expect(diffPixels(down, left)).toBeGreaterThan(200);
        expect(diffPixels(up, left)).toBeGreaterThan(200);
        expect(diffPixels(left, right)).toBeGreaterThan(200);
        // right is not a lazy mirror of left: asymmetric props/satchel/lighting are deliberate
        expect(diffPixels(right, mirrorRGBA(left))).toBeGreaterThan(12);
        for (const dir of ['down', 'up', 'left', 'right']) {
          const a = frameRGBA(sheet, slotOf(`walk_${dir}` as AnimName, 0));
          const b = frameRGBA(sheet, slotOf(`walk_${dir}` as AnimName, 2));
          expect(diffPixels(a, b), `${id} walk_${dir} contact frames`).toBeGreaterThan(40);
        }
      });

      it('animates idle, walk and interact with distinct frames', () => {
        for (const anim of ANIMS) {
          const n = FRAME_COUNTS[anim];
          const frames = Array.from({ length: n }, (_, f) => frameRGBA(sheet, slotOf(anim, f)));
          for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
              expect(diffPixels(frames[i], frames[j]), `${id} ${anim} ${i} vs ${j}`).toBeGreaterThan(8);
            }
          }
        }
        // feet alternate clearly in the front walk cycle
        const w0 = opaqueBounds(frameRGBA(sheet, slotOf('walk_down', 0)));
        const w1 = opaqueBounds(frameRGBA(sheet, slotOf('walk_down', 1)));
        expect(w1.y1).toBeLessThanOrEqual(w0.y1);
        // interact is a raised gesture: the top of the sprite rises or the silhouette changes above the waist
        const i0 = frameRGBA(sheet, slotOf('interact', 0));
        const i1 = frameRGBA(sheet, slotOf('interact', 1));
        expect(diffPixels(i0, i1)).toBeGreaterThan(20);
      });
    });
  }
});

function slotOf(anim: AnimName, frame: number): number {
  let start = 0;
  for (const a of ANIMS) {
    if (a === anim) return start + frame;
    start += FRAME_COUNTS[a];
  }
  throw new Error(`unknown anim ${anim}`);
}

describe('deterministic export and manifest', () => {
  it('builds identical atlases on repeated runs', () => {
    for (const id of CHARACTER_IDS) {
      const a = buildCharacterSheet(id);
      const b = buildCharacterSheet(id);
      expect(Buffer.compare(Buffer.from(a.atlas), Buffer.from(b.atlas))).toBe(0);
    }
  });

  it('writes byte-identical PNGs and manifest on repeated exports', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pixelverse-sprites-'));
    const a = exportAll({ outDir: path.join(tmp, 'a'), rendersDir: path.join(tmp, 'ra') });
    const b = exportAll({ outDir: path.join(tmp, 'b'), rendersDir: path.join(tmp, 'rb') });
    expect(a.files.sort()).toEqual(b.files.sort());
    for (const rel of a.files) {
      const fa = fs.readFileSync(path.join(tmp, 'a', rel));
      const fb = fs.readFileSync(path.join(tmp, 'b', rel));
      expect(Buffer.compare(fa, fb), `${rel} differs between exports`).toBe(0);
    }
    expect(
      Buffer.compare(
        fs.readFileSync(path.join(tmp, 'ra', 'sprites-contact-sheet.png')),
        fs.readFileSync(path.join(tmp, 'rb', 'sprites-contact-sheet.png')),
      ),
    ).toBe(0);
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('writes a manifest that matches the atlas layout and PNG dimensions', () => {
    const manifest = buildManifest();
    expect(manifest.frameWidth).toBe(FW);
    expect(manifest.frameHeight).toBe(FH);
    expect(manifest.columns).toBe(ATLAS_COLS);
    expect(manifest.rows).toBe(ATLAS_ROWS);
    expect(Object.keys(manifest.characters)).toEqual([...CHARACTER_IDS]);
    const sheets = buildAllSheets();
    for (const sheet of sheets) {
      const entry = manifest.characters[sheet.id];
      expect(entry.file).toBe(`${sheet.id}.png`);
      let expectedStart = 0;
      for (const anim of ANIMS) {
        const meta = entry.frames[anim];
        expect(meta.start).toBe(expectedStart);
        expect(meta.n).toBe(FRAME_COUNTS[anim]);
        expect(meta.ax).toBe(AX);
        expect(meta.ay).toBe(AY);
        expect(meta.fps).toBeGreaterThan(0);
        expectedStart += meta.n;
      }
      expect(expectedStart).toBe(26);
      expect(expectedStart).toBeLessThanOrEqual(ATLAS_COLS * ATLAS_ROWS);
    }
  });

  it('keeps the committed public atlases, manifest and contact sheet in sync', () => {
    const outDir = path.join(ROOT, 'public/assets/sprites');
    const manifest = JSON.parse(fs.readFileSync(path.join(outDir, 'manifest.json'), 'utf8'));
    expect(manifest).toEqual(buildManifest());
    for (const sheet of buildAllSheets()) {
      const png = PNG.sync.read(fs.readFileSync(path.join(outDir, `${sheet.id}.png`)));
      expect(png.width).toBe(ATLAS_W);
      expect(png.height).toBe(ATLAS_H);
      expect(Buffer.compare(Buffer.from(png.data), Buffer.from(sheet.atlas))).toBe(0);
    }
    const contact = PNG.sync.read(fs.readFileSync(path.join(ROOT, 'renders/m1/sprites-contact-sheet.png')));
    expect(contact.width).toBeGreaterThanOrEqual(2400);
    expect(contact.height).toBeGreaterThanOrEqual(3000);
    const fresh = renderContactSheet(buildAllSheets());
    expect(fresh.width).toBe(contact.width);
    expect(fresh.height).toBe(contact.height);
  });
});
