import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import { ART, bayer, hexToRgb } from './palette';

export type Color = string | null;

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class PixelArt {
  readonly w: number;
  readonly h: number;
  readonly data: (string | null)[];

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Array(w * h).fill(null);
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  get(x: number, y: number): Color {
    if (!this.inside(x, y)) return null;
    return this.data[y * this.w + x];
  }

  set(x: number, y: number, color: Color): void {
    if (!this.inside(x, y) || !color) return;
    this.data[y * this.w + x] = color;
  }

  clear(x: number, y: number): void {
    if (!this.inside(x, y)) return;
    this.data[y * this.w + x] = null;
  }

  rect(x: number, y: number, w: number, h: number, color: Color): void {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.set(xx, yy, color);
  }

  circle(cx: number, cy: number, r: number, color: Color): void {
    const r2 = r * r;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r2) this.set(x, y, color);
      }
    }
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: Color): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, color);
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, color: Color, thick = 1): void {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let x = x0;
    let y = y0;
    const half = Math.floor(thick / 2);
    for (;;) {
      if (thick <= 1) this.set(x, y, color);
      else this.rect(x - half, y - half, thick, thick, color);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x += sx;
      }
      if (e2 < dx) {
        err += dx;
        y += sy;
      }
    }
  }

  /** Ordered-dither band between two colours across rows y0..y1. */
  ditherBand(y0: number, y1: number, a: string, b: string, x0 = 0, x1 = this.w): void {
    for (let y = y0; y < y1; y++) {
      const t = (y - y0) / Math.max(1, y1 - y0);
      for (let x = x0; x < x1; x++) {
        this.set(x, y, t > bayer(x, y) ? b : a);
      }
    }
  }

  /** Copy another canvas onto this one at (x, y), skipping transparent pixels. */
  blit(src: PixelArt, x: number, y: number): void {
    for (let sy = 0; sy < src.h; sy++) {
      for (let sx = 0; sx < src.w; sx++) {
        const c = src.get(sx, sy);
        if (c) this.set(x + sx, y + sy, c);
      }
    }
  }

  /** Copy another canvas onto this one, recolouring through a map (for haze / palette swaps). */
  blitMapped(src: PixelArt, x: number, y: number, map: (hex: string, sx: number, sy: number) => string | null): void {
    for (let sy = 0; sy < src.h; sy++) {
      for (let sx = 0; sx < src.w; sx++) {
        const c = src.get(sx, sy);
        if (!c) continue;
        const m = map(c, sx, sy);
        if (m) this.set(x + sx, y + sy, m);
      }
    }
  }

  toPNG(): PNG {
    const png = new PNG({ width: this.w, height: this.h });
    for (let i = 0; i < this.data.length; i++) {
      const c = this.data[i];
      const o = i * 4;
      if (!c) {
        png.data[o] = 0;
        png.data[o + 1] = 0;
        png.data[o + 2] = 0;
        png.data[o + 3] = 0;
      } else {
        const [r, g, b] = hexToRgb(c);
        png.data[o] = r;
        png.data[o + 1] = g;
        png.data[o + 2] = b;
        png.data[o + 3] = 255;
      }
    }
    return png;
  }

  save(file: string): void {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, PNG.sync.write(this.toPNG()));
  }

  /** Set of colours used, for palette tests. */
  colors(): Set<string> {
    const s = new Set<string>();
    for (const c of this.data) if (c) s.add(c);
    return s;
  }
}

export const C = ART;
