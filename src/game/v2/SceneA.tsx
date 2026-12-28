'use client';

import { useEffect, useRef } from 'react';
import {
  A_BOUNDS,
  A_NPCS,
  A_PLAYER_START,
  A_VIEW,
  aNearestInteractable,
  aWalkable,
  type AWorld,
} from './layout';
import { v2Input, readMoveVector } from './input';
import { v2Dialogue, v2Emit, v2Runtime, v2SetPrompt, v2Toast } from './state';
import { asset } from '@/content/paths';

interface SpriteManifest {
  frameWidth: number;
  frameHeight: number;
  columns: number;
  rows: number;
  characters: Record<string, { file: string; frames: Record<string, { start: number; n: number; ax: number; ay: number; fps: number }> }>;
}

interface Assets {
  world: AWorld;
  sky: HTMLImageElement;
  back: HTMLImageElement;
  ground: HTMLImageElement;
  fore: HTMLImageElement;
  props: Map<string, HTMLImageElement>;
  sprites: Map<string, HTMLImageElement>;
  manifest: SpriteManifest;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load ${src}`));
    img.src = src;
  });
}

function hexToRgba(hex: string, a: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

async function loadAssets(): Promise<Assets> {
  const world: AWorld = await fetch(asset('/v2/a/world.json')).then((r) => r.json());
  const [sky, back, ground, fore, manifest] = await Promise.all([
    loadImage(asset('/v2/a/sky.png')),
    loadImage(asset('/v2/a/back.png')),
    loadImage(asset('/v2/a/ground.png')),
    loadImage(asset('/v2/a/fore.png')),
    fetch(asset('/assets/sprites/manifest.json')).then((r) => r.json() as Promise<SpriteManifest>),
  ]);
  const props = new Map<string, HTMLImageElement>();
  await Promise.all(world.props.map(async (p) => props.set(p.id, await loadImage(asset(`/v2/a/${p.file}`)))));
  const sprites = new Map<string, HTMLImageElement>();
  await Promise.all(['traveler', 'elder', 'child', 'keeper', 'herald'].map(async (id) => sprites.set(id, await loadImage(asset(`/assets/sprites/${id}.png`)))));
  return { world, sky, back, ground, fore, props, sprites, manifest };
}

export interface SceneAProps {
  onReady: () => void;
  onStats?: (s: { calls: number; mainCalls: number; triangles: number; textures: number; geometries: number }) => void;
}

export function SceneA({ onReady, onStats }: SceneAProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const assetsRef = useRef<Assets | null>(null);

  useEffect(() => {
    let raf = 0;
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const start = performance.now();
    const player = { x: A_PLAYER_START.x, y: A_PLAYER_START.y, vx: 0, vy: 0, facing: 'down' as 'down' | 'up' | 'left' | 'right', animTime: 0 };
    let target: { x: number; y: number } | null = null;
    let camX = A_VIEW.heroCamX;
    let last = performance.now();
    let frames = 0;
    let acc = 0;
    let fps = 60;
    const frameTimes: number[] = [];
    let lastPrompt: string | null = null;

    const doInteract = () => {
      if (v2Runtime.dialogue) {
        v2Dialogue(null);
        return;
      }
      const it = aNearestInteractable(player.x, player.y);
      if (!it) return;
      if (it.kind === 'bell') {
        v2Runtime.bellRung = true;
        v2Runtime.bellAt = performance.now() / 1000;
        v2Toast('The bell rings out across the valley.');
      } else if (it.kind === 'well') {
        v2Toast('The water is cold and clear.');
      } else if (it.kind === 'sign' || it.kind === 'npc') {
        v2Dialogue({ title: it.title ?? 'Signpost', body: it.body ?? '' });
      }
    };
    (window as unknown as { __v2Interact?: () => void }).__v2Interact = doInteract;
    (window as unknown as { __v2Teleport?: (x: number, y: number) => void }).__v2Teleport = (x: number, y: number) => {
      player.x = x;
      player.y = y;
      player.vx = 0;
      player.vy = 0;
      target = null;
    };

    const drawSprite = (a: Assets, id: string, x: number, y: number, dir: string, moving: boolean, animTime: number, interacting: boolean) => {
      const ch = a.manifest.characters[id];
      const img = a.sprites.get(id);
      if (!ch || !img) return;
      const anim = interacting ? 'interact' : moving ? `walk_${dir}` : `idle_${dir}`;
      const fr = ch.frames[anim] ?? ch.frames.idle_down;
      const slot = fr.start + (Math.floor(animTime * fr.fps) % fr.n);
      const col = slot % a.manifest.columns;
      const row = Math.floor(slot / a.manifest.columns);
      const fw = a.manifest.frameWidth;
      const fh = a.manifest.frameHeight;
      // contact shadow
      ctx.fillStyle = 'rgba(30,22,52,0.42)';
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y) - 1, 11, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(img, col * fw, row * fh, fw, fh, Math.round(x - fr.ax), Math.round(y - fr.ay), fw, fh);
    };

    const drawBell = (t: number) => {
      const dt = t - v2Runtime.bellAt;
      if (dt < 0 || dt > 1.8) return;
      const swing = Math.sin(dt * 13) * 0.55 * Math.exp(-dt * 2.4);
      const px = 482 - camX;
      const py = 262;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(swing);
      ctx.fillStyle = '#F2C14E';
      ctx.beginPath();
      ctx.moveTo(-5, 8);
      ctx.quadraticCurveTo(-6, 0, -4, -2);
      ctx.lineTo(4, -2);
      ctx.quadraticCurveTo(6, 0, 5, 8);
      ctx.lineTo(7, 11);
      ctx.lineTo(-7, 11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#C98F2C';
      ctx.fillRect(-7, 10, 14, 2);
      ctx.fillStyle = '#FFE9A8';
      ctx.fillRect(-3, 0, 2, 7);
      ctx.fillStyle = '#8A5A22';
      ctx.fillRect(-1, 12, 2, 3);
      ctx.restore();
    };

    const render = (now: number) => {
      const a = assetsRef.current;
      if (!a) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;

      // ── update ──
      const mv = readMoveVector();
      const sprint = v2Input.keys.has('shift');
      const speed = sprint ? 118 : 78;
      if (v2Input.click) {
        const rect = canvas.getBoundingClientRect();
        const scale = Math.min(rect.width / A_VIEW.w, rect.height / A_VIEW.h);
        const ox = rect.left + (rect.width - A_VIEW.w * scale) / 2;
        const oy = rect.top + (rect.height - A_VIEW.h * scale) / 2;
        const sx = (v2Input.click.x - ox) / scale;
        const sy = (v2Input.click.y - oy) / scale;
        const wx = sx + camX;
        const wy = sy;
        if (aWalkable(wx, wy)) target = { x: wx, y: wy };
        else {
          for (let t = 0.9; t >= 0.2; t -= 0.1) {
            const cx = player.x + (wx - player.x) * t;
            const cy = player.y + (wy - player.y) * t;
            if (aWalkable(cx, cy)) {
              target = { x: cx, y: cy };
              break;
            }
          }
        }
        v2Input.click = null;
      }
      let ix = mv.x;
      let iy = mv.y;
      if (Math.hypot(ix, iy) > 0.05) {
        target = null;
      } else if (target) {
        const dx = target.x - player.x;
        const dy = target.y - player.y;
        const d = Math.hypot(dx, dy);
        if (d < 3) target = null;
        else {
          ix = dx / d;
          iy = dy / d;
        }
      }
      const wantVx = ix * speed;
      const wantVy = iy * speed;
      const k = 1 - Math.exp(-dt * 14);
      player.vx += (wantVx - player.vx) * k;
      player.vy += (wantVy - player.vy) * k;
      if (Math.abs(player.vx) < 1 && Math.abs(player.vy) < 1) {
        player.vx = 0;
        player.vy = 0;
      }
      const nx = player.x + player.vx * dt;
      const ny = player.y + player.vy * dt;
      if (aWalkable(nx, ny)) {
        player.x = nx;
        player.y = ny;
      } else if (aWalkable(nx, player.y)) {
        player.x = nx;
        player.vy = 0;
      } else if (aWalkable(player.x, ny)) {
        player.y = ny;
        player.vx = 0;
      } else {
        player.vx = 0;
        player.vy = 0;
      }
      player.x = Math.max(A_BOUNDS.minX, Math.min(A_BOUNDS.maxX, player.x));
      player.y = Math.max(A_BOUNDS.minY, Math.min(A_BOUNDS.maxY, player.y));
      const moving = Math.hypot(player.vx, player.vy) > 6;
      if (moving) {
        if (Math.abs(player.vx) > Math.abs(player.vy)) player.facing = player.vx > 0 ? 'right' : 'left';
        else player.facing = player.vy > 0 ? 'down' : 'up';
      }
      player.animTime += dt;
      v2Runtime.x = player.x;
      v2Runtime.z = player.y;
      v2Runtime.vx = player.vx;
      v2Runtime.vz = player.vy;
      v2Runtime.moving = moving;
      v2Runtime.animTime = player.animTime;
      v2Runtime.facing = player.facing === 'down' ? 0 : player.facing === 'up' ? Math.PI : player.facing === 'right' ? Math.PI / 2 : -Math.PI / 2;

      // camera
      const wantCam = v2Runtime.hero ? A_VIEW.heroCamX : Math.max(0, Math.min(A_VIEW.worldW - A_VIEW.w, player.x - A_VIEW.w / 2 + Math.max(-40, Math.min(40, player.vx * 0.32))));
      camX += (wantCam - camX) * (1 - Math.exp(-dt * 6));
      v2Runtime.camX = camX;

      // prompt
      const it = aNearestInteractable(player.x, player.y);
      const prompt = it ? it.label : null;
      if (prompt !== lastPrompt) {
        lastPrompt = prompt;
        v2SetPrompt(prompt);
      }

      // ── draw ──
      ctx.imageSmoothingEnabled = false;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, A_VIEW.w, A_VIEW.h);
      ctx.drawImage(a.sky, Math.round(-camX * 0.2 - 20), 0);
      ctx.drawImage(a.back, Math.round(-camX * 0.5 - 20), 0);
      ctx.drawImage(a.ground, Math.round(-camX), 0);

      type Item = { sortY: number; draw: () => void };
      const items: Item[] = [];
      for (const p of a.world.props) {
        const img = a.props.get(p.id);
        if (!img) continue;
        const sx = Math.round(p.x - camX - p.ax);
        if (sx > A_VIEW.w + 8 || sx + p.w < -8) continue;
        items.push({ sortY: p.sortY, draw: () => ctx.drawImage(img, sx, Math.round(p.y - p.ay)) });
      }
      for (const n of A_NPCS) {
        const sx = n.x - camX;
        if (sx < -40 || sx > A_VIEW.w + 40) continue;
        items.push({ sortY: n.y, draw: () => drawSprite(a, n.character, sx, n.y, 'down', false, t + n.x * 0.01, false) });
      }
      items.push({
        sortY: player.y,
        draw: () => drawSprite(a, 'traveler', player.x - camX, player.y, player.facing, moving, player.animTime, false),
      });
      items.sort((p, q) => p.sortY - q.sortY);
      for (const item of items) item.draw();

      drawBell(t);

      // lantern / window glows (additive, flickering)
      ctx.globalCompositeOperation = 'lighter';
      for (const g of a.world.glows) {
        const gx = g.x - camX;
        if (gx < -g.r || gx > A_VIEW.w + g.r) continue;
        const flick = 1 + Math.sin(t * 5.3 + g.x) * g.flicker + Math.sin(t * 11.7 + g.y) * g.flicker * 0.5;
        const grad = ctx.createRadialGradient(gx, g.y, 0, gx, g.y, g.r);
        grad.addColorStop(0, hexToRgba(g.color, g.strength * 0.55 * flick));
        grad.addColorStop(0.55, hexToRgba(g.color, g.strength * 0.22 * flick));
        grad.addColorStop(1, hexToRgba(g.color, 0));
        ctx.fillStyle = grad;
        ctx.fillRect(gx - g.r, g.y - g.r, g.r * 2, g.r * 2);
      }
      ctx.globalCompositeOperation = 'source-over';

      // foreground parallax layer
      ctx.drawImage(a.fore, Math.round(-camX * 1.15 - 40), 0);

      // ── stats ──
      frames++;
      acc += dt;
      if (acc >= 0.5) {
        fps = frames / acc;
        frames = 0;
        acc = 0;
        v2Runtime.fps = fps;
      }
      const ft = performance.now() - now;
      frameTimes.push(ft);
      if (frameTimes.length > 240) frameTimes.shift();
      v2Runtime.frameTimes = frameTimes;
      v2Runtime.frameMs = frameTimes.reduce((s, v) => s + v, 0) / frameTimes.length;
      v2Runtime.calls = items.length + 8;
      v2Runtime.mainCalls = v2Runtime.calls;
      v2Runtime.triangles = 0;
      v2Runtime.textures = 5 + a.props.size + a.sprites.size;
      v2Runtime.geometries = 0;
      onStats?.({ calls: v2Runtime.calls, mainCalls: v2Runtime.mainCalls, triangles: 0, textures: v2Runtime.textures, geometries: 0 });
    };

    const loop = (now: number) => {
      if (cancelled) return;
      render(now);
      raf = requestAnimationFrame(loop);
    };

    loadAssets()
      .then((a) => {
        if (cancelled) return;
        assetsRef.current = a;
        v2Runtime.loadMs = performance.now() - start;
        v2Runtime.ready = true;
        onReady();
        v2Emit();
        raf = requestAnimationFrame(loop);
      })
      .catch((err) => {
        console.error('[v2/a] asset load failed', err);
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      delete (window as unknown as { __v2Interact?: () => void }).__v2Interact;
      delete (window as unknown as { __v2Teleport?: (x: number, y: number) => void }).__v2Teleport;
    };
  }, [onReady, onStats]);

  return (
    <div className="v2-stage v2-stage-a">
      <canvas ref={canvasRef} width={A_VIEW.w} height={A_VIEW.h} className="v2-canvas-a" data-testid="v2-canvas-a" />
      <div className="v2-grade v2-grade-a" aria-hidden="true" />
    </div>
  );
}
