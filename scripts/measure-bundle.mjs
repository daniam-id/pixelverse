#!/usr/bin/env node
// Reproducible bundle measurement for the PIXELVERSE routes.
//
//   npm run build && node scripts/measure-bundle.mjs
//
// Serves out/ on an ephemeral port, loads each route in the cached Chromium, and sums
// the gzip -9 size of every .js file the page actually fetched. Deterministic: same
// build + same route => same numbers. Writes renders/m5/bundle.json and prints a table.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'out');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(OUT, rel);
  if (!file.startsWith(OUT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404);
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;

const exe = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || path.join(os.homedir(), '.cache/ms-playwright/chromium-1260/chrome-linux64/chrome');
const browser = await chromium.launch({
  executablePath: fs.existsSync(exe) ? exe : undefined,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-dev-shm-usage', '--no-sandbox'],
});

const gzipKB = (buf) => +(zlib.gzipSync(buf, { level: 9 }).length / 1024).toFixed(1);

async function measure(route, waitMs) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${base}${route}`, { waitUntil: 'load' });
  await page.waitForTimeout(waitMs);
  const urls = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name));
  const js = [...new Set(urls.filter((u) => u.endsWith('.js')))];
  const css = [...new Set(urls.filter((u) => u.endsWith('.css')))];
  let jsGzip = 0;
  let jsRaw = 0;
  let three = false;
  for (const u of js) {
    const p = path.join(OUT, new URL(u).pathname);
    if (!fs.existsSync(p)) continue;
    const buf = fs.readFileSync(p);
    jsGzip += zlib.gzipSync(buf, { level: 9 }).length;
    jsRaw += buf.length;
    if (buf.toString('utf8').includes('WebGLRenderer')) three = true;
  }
  let cssGzip = 0;
  for (const u of css) {
    const p = path.join(OUT, new URL(u).pathname);
    if (fs.existsSync(p)) cssGzip += zlib.gzipSync(fs.readFileSync(p), { level: 9 }).length;
  }
  await page.close();
  return {
    route,
    jsFiles: js.length,
    jsGzipKB: +(jsGzip / 1024).toFixed(1),
    jsRawKB: +(jsRaw / 1024).toFixed(1),
    cssGzipKB: +(cssGzip / 1024).toFixed(1),
    threeJs: three,
    errors,
  };
}

const gameFirst = await measure('/v3/?quality=low', 6000);
const gameReturning = await measure('/v3/?quality=low&intro=0', 6000);
const atlas = await measure('/atlas/', 1200);
const atlasProjects = await measure('/atlas/projects/', 1200);
await browser.close();
server.close();

const BUDGET = { gameHardKB: 600, gameTargetKB: 540, atlasHardKB: 150, atlasTargetKB: 135 };
const result = {
  measuredAt: new Date().toISOString(),
  method: 'scripts/measure-bundle.mjs — Chromium loads the route from out/, every fetched .js is gzipped at level 9 and summed',
  budgets: BUDGET,
  routes: { gameFirstVisit: gameFirst, gameReturning: gameReturning, atlasCover: atlas, atlasProjects },
  verdict: {
    gameHard: gameFirst.jsGzipKB <= BUDGET.gameHardKB ? 'pass' : 'FAIL',
    gameTarget: gameFirst.jsGzipKB <= BUDGET.gameTargetKB ? 'met' : 'above target (headroom goal)',
    atlasHard: atlas.jsGzipKB <= BUDGET.atlasHardKB ? 'pass' : 'FAIL',
    atlasTarget: atlas.jsGzipKB <= BUDGET.atlasTargetKB ? 'met' : 'above target (headroom goal)',
    atlasNoThree: atlas.threeJs || atlasProjects.threeJs ? 'FAIL' : 'pass',
  },
};
fs.mkdirSync(path.join(ROOT, 'renders/m5'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'renders/m5/bundle.json'), JSON.stringify(result, null, 2));
for (const r of [gameFirst, gameReturning, atlas, atlasProjects]) {
  console.log(`${r.route.padEnd(28)} js ${String(r.jsGzipKB).padStart(6)} KB gzip (${r.jsFiles} files)  css ${r.cssGzipKB} KB  three=${r.threeJs}  errors=${r.errors.length}`);
}
console.log('verdict', JSON.stringify(result.verdict));
