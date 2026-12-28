'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import './v3intro.css';
import { asset } from '@/content/paths';

/**
 * The Cloud Parting — the opening of PIXELVERSE.
 *
 * A dawn cloud sea rises; the clouds part like curtains over the live scene; the
 * PIXELVERSE wordmark assembles from drifting pixel motes and scatters as the view
 * dives to Origin Village. Skippable at any moment, and remembered by the caller.
 */

const T = { part: 1150, motes: 380, form: 1650, scatter: 2050, scatterEnd: 2650, fade: 2500, end: 3050 };
const TONES = ['#fbf1dc', '#f5e2bf', '#f3cda4', '#e9a98e', '#f7ead0', '#d995a4'];

const clamp = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const out3 = (t: number) => 1 - (1 - t) ** 3;
const inOut3 = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

interface Puff { x: number; y: number; r: number; tone: string; phase: number }
interface Mote { sx: number; sy: number; tx: number; ty: number; delay: number; vx: number; vy: number; size: number; colour: string }

function curtain(seed: number, n: number): Puff[] {
  let s = seed;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const puffs: Puff[] = [];
  for (let i = 0; i < n; i += 1) {
    // Banks of cloud: most puffs cluster in two soft layers, a few wisps drift higher.
    const band = rand();
    const y = band < 0.62 ? 0.52 + rand() * 0.5 : band < 0.88 ? 0.22 + rand() * 0.34 : rand() * 0.22;
    puffs.push({
      x: 0.35 + rand() * 0.72,
      y,
      r: 0.055 + rand() * 0.115,
      tone: TONES[y > 0.66 ? 1 + Math.floor(rand() * 3) : Math.floor(rand() * 3)],
      phase: rand() * 6.28,
    });
  }
  return puffs;
}

export function V3Intro({ sceneReady, onDone }: { sceneReady: boolean; onDone: (reason: 'played' | 'skipped') => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(false);
  const [fading, setFading] = useState(false);

  const finish = useCallback(
    (reason: 'played' | 'skipped') => {
      if (doneRef.current) return;
      doneRef.current = true;
      onDone(reason);
    },
    [onDone],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      const id = window.setTimeout(() => {
        setFading(true);
        finish('played');
      }, 520);
      return () => window.clearTimeout(id);
    }
    let alive = true;
    let w = 0;
    let h = 0;
    let motes: Mote[] = [];
    let mark: HTMLImageElement | null = null;
    let markSize = { w: 0, h: 0 };
    const left = curtain(7, 110);
    const right = curtain(19, 110);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      const mw = Math.round(Math.min(w * 0.66, 720));
      const mh = Math.round((mw * 168) / 710);
      const off = document.createElement('canvas');
      off.width = mw;
      off.height = mh;
      const octx = off.getContext('2d');
      if (!octx) return;
      octx.drawImage(img, 0, 0, mw, mh);
      const data = octx.getImageData(0, 0, mw, mh).data;
      const step = mw > 520 ? 5 : 4;
      const ox = (w - mw) / 2;
      const oy = h * 0.42 - mh / 2;
      let seed = 3;
      const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
      const next: Mote[] = [];
      for (let y = 0; y < mh; y += step) {
        for (let x = 0; x < mw; x += step) {
          const i = (y * mw + x) * 4;
          if (data[i + 3] < 140) continue;
          const ang = Math.atan2(oy + y - h / 2, ox + x - w / 2) + (rand() - 0.5);
          next.push({
            sx: rand() * w,
            sy: h * 0.36 + rand() * h * 0.6,
            tx: ox + x,
            ty: oy + y,
            delay: rand() * 420,
            vx: Math.cos(ang) * (160 + rand() * 300),
            vy: Math.sin(ang) * (120 + rand() * 240) - 60,
            size: mw > 520 ? 3 : 2.4,
            colour: `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`,
          });
        }
      }
      motes = next;
      mark = img;
      markSize = { w: mw, h: mh };
    };
    img.src = asset('/assets/ui/wordmark.svg');

    let start = 0;
    let t = 0;

    // Soft cloud sprites, drawn once per tone and stamped many times.
    const sprites = new Map<string, HTMLCanvasElement>();
    const sprite = (tone: string) => {
      const hit = sprites.get(tone);
      if (hit) return hit;
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const g = c.getContext('2d');
      if (g) {
        const grad = g.createRadialGradient(64, 56, 4, 64, 64, 62);
        grad.addColorStop(0, tone);
        grad.addColorStop(0.55, tone);
        grad.addColorStop(1, `${tone}00`);
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);
      }
      sprites.set(tone, c);
      return c;
    };

    const draw = (puffs: Puff[], side: -1 | 1, open: number) => {
      const half = w * 0.56;
      const shift = side * inOut3(open) * (w * 1.02);
      const inner = w / 2 + (side < 0 ? -half : 0) + shift;
      // The wall itself: a dawn cloud bank, so the curtains read as cloud rather than puff outlines.
      const wall = ctx.createLinearGradient(0, 0, 0, h);
      wall.addColorStop(0, '#fbf1dc');
      wall.addColorStop(0.34, '#f6dcb8');
      wall.addColorStop(0.62, '#efbf9b');
      wall.addColorStop(0.84, '#d99a93');
      wall.addColorStop(1, '#a9758c');
      ctx.fillStyle = wall;
      ctx.fillRect(inner - 4, -4, half + 8, h + 8);
      for (const p of puffs) {
        const bob = Math.sin(t * 0.0009 + p.phase) * h * 0.01;
        const r = p.r * h * (1 + t * 0.00004);
        const px = inner + p.x * half;
        const py = p.y * h + bob;
        ctx.drawImage(sprite(p.tone), px - r, py - r, r * 2, r * 2);
      }
    };

    const frame = (now: number) => {
      if (!alive) return;
      if (sceneReady) {
        if (!start) start = now;
        t = now - start;
      } else t = 0;

      // The dawn sky is only a backdrop for the closed clouds; as they part it fades so
      // the real scene underneath shows through the canvas.
      const open = clamp(t / T.part);
      const skyA = clamp(1 - open * 1.25);
      ctx.clearRect(0, 0, w, h);
      if (skyA > 0.01) {
        ctx.globalAlpha = skyA;
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#1b1f3b');
        sky.addColorStop(0.4, '#3a2e5c');
        sky.addColorStop(0.66, '#8c4d6b');
        sky.addColorStop(0.84, '#e2705f');
        sky.addColorStop(1, '#f2a65a');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);
        const sun = ctx.createRadialGradient(w / 2, h * 0.86, 0, w / 2, h * 0.86, h * 0.7);
        sun.addColorStop(0, 'rgba(255,224,160,0.85)');
        sun.addColorStop(0.4, 'rgba(242,166,90,0.32)');
        sun.addColorStop(1, 'rgba(242,166,90,0)');
        ctx.fillStyle = sun;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.globalAlpha = clamp(1.05 - open * 0.55);
      draw(left, -1, open);
      draw(right, 1, open);
      ctx.globalAlpha = 1;

      if (t > T.motes) {
        const assemble = clamp((t - T.motes) / (T.form - T.motes));
        const scatter = clamp((t - T.scatter) / (T.scatterEnd - T.scatter));
        if (mark && assemble > 0.93) {
          ctx.globalAlpha = clamp((assemble - 0.93) / 0.07) * (1 - scatter);
          ctx.drawImage(mark, (w - markSize.w) / 2, h * 0.42 - markSize.h / 2, markSize.w, markSize.h);
        }
        for (const m of motes) {
          const local = clamp((t - T.motes - m.delay) / (T.form - T.motes - 420));
          if (local <= 0) continue;
          const e = out3(local);
          let x = m.sx + (m.tx - m.sx) * e;
          let y = m.sy + (m.ty - m.sy) * e;
          let alpha = Math.min(1, local * 2.4);
          if (scatter > 0) {
            const k = 1 + out3(scatter) * 6;
            x = m.tx + (x - m.tx) * k + m.vx * scatter;
            y = m.ty + (y - m.ty) * k + m.vy * scatter;
            alpha *= 1 - scatter;
          }
          ctx.globalAlpha = alpha;
          ctx.fillStyle = m.colour;
          ctx.fillRect(Math.round(x), Math.round(y), m.size, m.size);
        }
        ctx.globalAlpha = 1;
      }

      if (t > T.end) {
        finish('played');
        return;
      }
      window.requestAnimationFrame(frame);
    };
    const raf = window.requestAnimationFrame(frame);
    return () => {
      alive = false;
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [sceneReady, finish]);

  const skip = useCallback(() => {
    setFading(true);
    finish('skipped');
  }, [finish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        skip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [skip]);

  return (
    <div
      className={`v3-intro${fading ? ' is-fading' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="The Cloud Parting — the opening of PIXELVERSE"
      data-testid="v3-intro"
      onPointerDown={skip}
    >
      <canvas ref={canvasRef} className="v3-intro-canvas" aria-hidden="true" />
      <div className="v3-intro-scrim" aria-hidden="true" />
      <div className="v3-intro-bar">
        <p className="v3-intro-now" aria-live="polite">
          {sceneReady ? 'The clouds are parting…' : 'Raising the archipelago…'}
        </p>
        <div className="v3-intro-actions">
          <button type="button" className="v3-intro-skip" data-testid="v3-intro-skip" onPointerDown={(e) => e.stopPropagation()} onClick={skip}>
            Skip intro <kbd>Esc</kbd>
          </button>
          <a className="v3-intro-atlas" href={asset('/atlas/')} data-testid="v3-intro-atlas" onPointerDown={(e) => e.stopPropagation()}>
            Skip to the Atlas
          </a>
        </div>
      </div>
    </div>
  );
}
