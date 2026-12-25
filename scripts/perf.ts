import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const PORT = 4399;
const BASE = `http://127.0.0.1:${PORT}`;
const cachedChromium = path.join(os.homedir(), '.cache/ms-playwright/chromium-1260/chrome-linux64/chrome');
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || (fs.existsSync(cachedChromium) ? cachedChromium : undefined);

function portOpen(): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect(PORT, '127.0.0.1');
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
  });
}

async function ensureServer(): Promise<() => void> {
  if (await portOpen()) return () => {};
  const child = spawn(process.execPath, ['scripts/serve-out.mjs'], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 250));
    if (await portOpen()) break;
  }
  return () => child.kill();
}

interface TierResult {
  viewport: string;
  quality: string;
  renderer: string;
  frameMs: { avg: number; p95: number; max: number; samples: number };
  fps: number;
  calls: number;
  mainCalls: number;
  triangles: number;
  points: number;
  textures: number;
  geometries: number;
  loadMs: number;
}

async function measure(browser: import('@playwright/test').Browser, quality: string, width: number, height: number, settleMs: number): Promise<TierResult> {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/?shot=approach&quality=${quality}&hud=0&t=13.5`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__pixelverse?.ready === true, null, { timeout: 120_000 });
  await page.waitForTimeout(settleMs);
  const result = await page.evaluate(() => {
    const api = window.__pixelverse!;
    const s = api.stats();
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    const renderer = gl ? (ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER))) : 'unknown';
    return { s, renderer };
  });
  await page.close();
  const s = result.s;
  return {
    viewport: `${width}x${height}`,
    quality,
    renderer: result.renderer,
    frameMs: s.frameMs,
    fps: s.fps,
    calls: s.calls,
    mainCalls: s.mainCalls,
    triangles: s.triangles,
    points: s.points,
    textures: s.textures,
    geometries: s.geometries,
    loadMs: s.loadMs,
  };
}

async function main() {
  const stop = await ensureServer();
  const browser = await chromium.launch({
    executablePath,
    args: [
      '--enable-unsafe-swiftshader',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--ignore-gpu-blocklist',
      '--enable-webgl',
      '--disable-dev-shm-usage',
      '--no-sandbox',
    ],
  });
  try {
    const tiers: Record<string, TierResult> = {};
    tiers.high = await measure(browser, 'high', 1920, 1080, 7000);
    tiers.medium = await measure(browser, 'medium', 1920, 1080, 6000);
    tiers.low = await measure(browser, 'low', 1920, 1080, 5000);
    const mobile = await measure(browser, 'low', 390, 844, 5000);
    const out = {
      measuredAt: new Date().toISOString(),
      note: 'Frame times measured in headless Chromium on the SwiftShader software rasterizer (no GPU). They are a low-end proxy, not representative of hardware-accelerated browsers.',
      tiers,
      mobile,
    };
    fs.mkdirSync(path.resolve('renders/m1'), { recursive: true });
    fs.writeFileSync(path.resolve('renders/m1/perf.json'), JSON.stringify(out, null, 2));
    console.log('tier     viewport   avg ms   p95 ms   fps    mainCalls  totalCalls  triangles  textures  loadMs');
    for (const [name, t] of [...Object.entries(tiers), ['mobile', mobile] as const]) {
      console.log(
        `${name.padEnd(8)} ${t.viewport.padEnd(10)} ${t.frameMs.avg.toFixed(0).padStart(6)} ${t.frameMs.p95.toFixed(0).padStart(8)} ${t.fps.toFixed(1).padStart(6)} ${String(t.mainCalls).padStart(10)} ${String(t.calls).padStart(11)} ${String(t.triangles).padStart(10)} ${String(t.textures).padStart(9)} ${String(t.loadMs).padStart(7)}`,
      );
    }
    console.log('renderer:', tiers.high.renderer);
  } finally {
    await browser.close();
    stop();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
