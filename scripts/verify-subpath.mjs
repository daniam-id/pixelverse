#!/usr/bin/env node
// Verifies the GitHub Pages subpath build: serves out/ under /pixelverse/ and checks
// every route, asset request, link, OG/canonical URL, robots/sitemap and the 404 page
// in Chromium. Writes renders/m7/subpath-verify.json and exits non-zero on failure.
//
//   NEXT_PUBLIC_BASE_PATH=/pixelverse NEXT_PUBLIC_SITE_URL=https://daniam-id.github.io/pixelverse npm run build
//   node scripts/verify-subpath.mjs
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'out');
const BASE = '/pixelverse';
const SITE = 'https://daniam-id.github.io/pixelverse';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  const p = decodeURIComponent(url.pathname);
  if (p === BASE) {
    res.writeHead(301, { location: `${BASE}/` }).end();
    return;
  }
  if (!p.startsWith(`${BASE}/`)) {
    res.writeHead(404, { 'content-type': 'text/plain' }).end('outside basePath');
    return;
  }
  let rel = p.slice(BASE.length);
  if (rel.endsWith('/')) rel += 'index.html';
  let file = path.join(OUT, rel);
  if (!file.startsWith(OUT)) {
    res.writeHead(403).end('forbidden');
    return;
  }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    const alt = path.join(OUT, rel, 'index.html');
    if (fs.existsSync(alt)) file = alt;
    else {
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
      fs.createReadStream(path.join(OUT, '404.html')).pipe(res);
      return;
    }
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const origin = `http://127.0.0.1:${port}`;
const base = `${origin}${BASE}/`;

const exe = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || path.join(os.homedir(), '.cache/ms-playwright/chromium-1260/chrome-linux64/chrome');
const browser = await chromium.launch({
  executablePath: fs.existsSync(exe) ? exe : undefined,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-dev-shm-usage', '--no-sandbox'],
});

const failures = [];
const fail = (msg) => {
  failures.push(msg);
  console.log('FAIL', msg);
};

const ROUTES = [
  { path: '', name: 'root', game: true },
  { path: 'v3/?quality=low&intro=0&clockrate=0', name: 'v3', game: true },
  { path: 'atlas/', name: 'atlas' },
  { path: 'atlas/profile/', name: 'atlas-profile' },
  { path: 'atlas/projects/', name: 'atlas-projects' },
  { path: 'atlas/skills/', name: 'atlas-skills' },
  { path: 'atlas/experience/', name: 'atlas-experience' },
  { path: 'atlas/contact/', name: 'atlas-contact' },
  { path: 'atlas/journal/', name: 'atlas-journal' },
  { path: 'v2/', name: 'v2-index' },
  { path: 'v2/a/', name: 'v2-a', game: true },
  { path: 'v2/b/', name: 'v2-b', game: true },
  { path: 'v2/c/', name: 'v2-c', game: true },
];

const results = { basePath: BASE, site: SITE, routes: {}, static: {}, failures: [] };

const QUIET_WINDOW_MS = 4000;
const SETTLE_TIMEOUT_MS = 20_000;
const SETTLE_POLL_MS = 100;

// Next.js prefetches visible <Link> targets after hydration (on the Atlas pages the
// header <Link href="/v3/"> pulls in the V3Game chunk), so the network can fall
// silent for a second or more after load and then start again. Settle only after a
// full quiet window with no pending requests and no request activity, so the late
// prefetch burst is observed and awaited instead of being flagged as pending.
async function settleNetwork(page, requests, activity) {
  const deadline = Date.now() + SETTLE_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const pending = [...requests.values()].some((v) => v.status === 0);
    if (!pending && Date.now() - activity.last >= QUIET_WINDOW_MS) return;
    await page.waitForTimeout(SETTLE_POLL_MS);
  }
}

for (const route of ROUTES) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const requests = new Map();
  const errors = [];
  const activity = { last: Date.now() };
  page.on('request', (r) => {
    requests.set(r, { url: r.url(), status: 0, type: r.resourceType() });
    activity.last = Date.now();
  });
  page.on('response', (r) => {
    const entry = requests.get(r.request());
    if (entry) entry.status = r.status();
    activity.last = Date.now();
  });
  page.on('requestfinished', () => {
    activity.last = Date.now();
  });
  page.on('requestfailed', (r) => {
    const entry = requests.get(r);
    if (entry) entry.status = -1;
    errors.push(`requestfailed ${r.url()}`);
    activity.last = Date.now();
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));

  const url = `${base}${route.path}`;
  const resp = await page.goto(url, { waitUntil: 'load', timeout: 120_000 });
  const status = resp?.status() ?? 0;
  if (status !== 200) fail(`${route.name}: HTTP ${status}`);
  if (route.game) {
    try {
      await page.waitForFunction(() => window.__pixelverse?.ready === true, null, { timeout: 90_000 });
    } catch {
      fail(`${route.name}: game did not become ready`);
    }
    await page.waitForTimeout(1500);
  }
  await settleNetwork(page, requests, activity);

  const html = await (await fetch(url)).text();
  const rootAbs = [...html.matchAll(/(?:href|src)="(\/[^"]*)"/g)].map((m) => m[1]);
  const badLinks = [...new Set(rootAbs.filter((h) => !h.startsWith(`${BASE}/`)))];
  if (badLinks.length) fail(`${route.name}: root-absolute links outside ${BASE}/: ${badLinks.slice(0, 5).join(', ')}`);

  const outside = [...requests.values()].map((v) => v.url).filter((u) => !u.startsWith(base) && !u.startsWith('data:') && !u.startsWith('blob:'));
  if (outside.length) fail(`${route.name}: requests outside ${BASE}/: ${outside.slice(0, 5).join(', ')}`);
  const bad = [...requests.values()].filter((v) => v.status !== 200 && v.status !== 304 && v.status !== 206);
  if (bad.length) fail(`${route.name}: failed requests: ${bad.slice(0, 5).map((v) => `${v.status} ${v.url}`).join(', ')}`);
  if (errors.length) fail(`${route.name}: console/page errors: ${errors.slice(0, 3).join(' | ')}`);

  const info = await page.evaluate(() => {
    const q = (sel) => document.querySelector(sel);
    const meta = (p) => q(`meta[property="${p}"], meta[name="${p}"]`)?.getAttribute('content') ?? null;
    const link = (rel) => q(`link[rel="${rel}"]`)?.getAttribute('href') ?? null;
    return {
      title: document.title,
      canonical: link('canonical'),
      ogUrl: meta('og:url'),
      ogImage: meta('og:image'),
      twitterImage: meta('twitter:image'),
      icon: link('icon'),
      skip: q('.v3-skip')?.getAttribute('href') ?? q('.atlas-skip')?.getAttribute('href') ?? null,
      atlasLink: q('[data-testid="v3-atlas-full"]')?.getAttribute('href') ?? null,
      h1: q('h1')?.textContent?.trim().slice(0, 80) ?? null,
      fonts: typeof document !== 'undefined' && document.fonts ? [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family) : [],
      text: (document.body?.innerText ?? '').length,
    };
  });
  if (route.name === 'v3') {
    if (info.skip !== `${BASE}/atlas/`) fail(`v3: skip link href is ${info.skip}`);
    await page.keyboard.press('m');
    await page.waitForTimeout(700);
    info.atlasLink = await page.evaluate(() => document.querySelector('[data-testid="v3-atlas-full"]')?.getAttribute('href') ?? null);
    if (info.atlasLink !== `${BASE}/atlas/`) fail(`v3: in-game Atlas link href is ${info.atlasLink}`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
  if (route.name.startsWith('atlas')) {
    if (!info.canonical?.startsWith(`${SITE}/atlas`)) fail(`${route.name}: canonical is ${info.canonical}`);
    if (info.ogUrl !== info.canonical) fail(`${route.name}: og:url ${info.ogUrl} != canonical ${info.canonical}`);
    if (info.ogImage !== `${SITE}/atlas/og-card.png`) fail(`${route.name}: og:image is ${info.ogImage}`);
    if (info.twitterImage !== `${SITE}/atlas/og-card.png`) fail(`${route.name}: twitter:image is ${info.twitterImage}`);
  }
  if (route.name === 'root') {
    if (info.ogImage !== `${SITE}/atlas/og-card.png`) fail(`root: og:image is ${info.ogImage}`);
    if (info.ogUrl !== `${SITE}/`) fail(`root: og:url is ${info.ogUrl}`);
  }
  if (info.icon && !info.icon.startsWith(`${BASE}/`)) fail(`${route.name}: icon is ${info.icon}`);

  results.routes[route.name] = {
    url: `${BASE}/${route.path}`,
    status,
    requests: requests.size,
    bytes: [...requests.values()].reduce((n, v) => n + (v.status === 200 ? 1 : 0), 0),
    badLinks,
    outside,
    errors,
    info,
  };
  console.log(`ok ${route.name}: ${status}, ${requests.size} requests, ${errors.length} errors`);
  await ctx.close();
}

// 404 page + unknown path under the subpath
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  const resp = await page.goto(`${base}does-not-exist/`, { waitUntil: 'load' });
  const status = resp?.status() ?? 0;
  const info = await page.evaluate(() => ({
    title: document.title,
    h1: document.querySelector('h1')?.textContent?.trim() ?? null,
    links: [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')),
    text: (document.body?.innerText ?? '').slice(0, 120),
  }));
  if (status !== 404) fail(`404: unknown path returned ${status}`);
  if (!info.h1?.includes('off the island')) fail(`404: heading is ${info.h1}`);
  if (!info.links.includes(`${BASE}/v3/`) || !info.links.includes(`${BASE}/atlas/`)) fail(`404: links are ${info.links.join(', ')}`);
  results.static.notFound = { status, ...info };
  console.log(`ok 404: ${status}, ${info.h1}`);
  await ctx.close();
}

// static files
for (const [name, url, check] of [
  ['og-card', `${base}atlas/og-card.png`, (r, t) => r.status === 200 && r.headers.get('content-type') === 'image/png' && t.length > 1000],
  ['robots', `${base}robots.txt`, (r, t) => r.status === 200 && t.includes(`Sitemap: ${SITE}/sitemap.xml`)],
  ['sitemap', `${base}sitemap.xml`, (r, t) => r.status === 200 && t.includes(`<loc>${SITE}/v3/</loc>`) && t.includes(`<loc>${SITE}/atlas/journal/</loc>`) && !t.includes('<loc>/')],
  ['nojekyll', `${base}.nojekyll`, (r) => r.status === 200],
  ['icon', `${base}icon.svg`, (r) => r.status === 200],
]) {
  const r = await fetch(url);
  const t = await r.text();
  const ok = check(r, t);
  if (!ok) fail(`${name}: check failed (status ${r.status})`);
  results.static[name] = { status: r.status, ok, bytes: t.length };
  console.log(`${ok ? 'ok' : 'FAIL'} ${name}: ${r.status}`);
}

// Atlas readable without JavaScript: the static HTML carries the room copy.
{
  const html = await (await fetch(`${base}atlas/profile/`)).text();
  const hasCopy = html.includes('atlas-room') && html.includes('atlas-display') && !html.includes('__next_error__');
  if (!hasCopy) fail('atlas no-JS: profile copy missing from static HTML');
  results.static.atlasNoJs = { ok: hasCopy, bytes: html.length };
  console.log(`${hasCopy ? 'ok' : 'FAIL'} atlas no-JS: ${html.length} bytes`);
}

results.failures = failures;
results.ok = failures.length === 0;
fs.mkdirSync(path.join(ROOT, 'renders/m7'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'renders/m7/subpath-verify.json'), JSON.stringify(results, null, 1));
await browser.close();
server.close();
console.log(failures.length ? `\n${failures.length} FAILURES` : '\nALL SUBPATH CHECKS PASSED');
process.exit(failures.length ? 1 : 0);
