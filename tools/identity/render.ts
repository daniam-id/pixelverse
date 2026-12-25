import { chromium } from '@playwright/test';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {
  LOCATION_SCRIPTS,
  PALETTE,
  PALETTE_ENTRIES,
  hexToRgb,
} from '../../src/game/theme/palette';
import { FONT_ROLES, TYPE_SCALE } from '../../src/game/theme/typography';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT_DIR = path.join(ROOT, 'renders/m1/identity');
const CHROMIUM =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
  path.join(os.homedir(), '.cache/ms-playwright/chromium-1260/chrome-linux64/chrome');

const SHEETS = [
  'moodboard',
  'palette-sheet',
  'character-proportions',
  'architectural-language',
  'iconography',
  'lighting-magic',
] as const;

const WIDTH = 1920;
const HEIGHT = 1080;

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const CONTRAST_PAIRS: Array<[keyof typeof PALETTE, keyof typeof PALETTE, string]> = [
  ['cloudCream', 'midnightIndigo', 'Body on night'],
  ['parchment', 'midnightIndigo', 'Body on night'],
  ['gold', 'midnightIndigo', 'Display on night'],
  ['sunGold', 'midnightIndigo', 'Display on night'],
  ['horizonPeach', 'midnightIndigo', 'Display on night'],
  ['emberOrange', 'midnightIndigo', 'Accent on night'],
  ['runeCyan', 'midnightIndigo', 'Magic on night'],
  ['portalViolet', 'midnightIndigo', 'Magic on night'],
  ['warmLimestone', 'midnightIndigo', 'Secondary on night'],
  ['weatheredStone', 'midnightIndigo', 'Large only on night'],
  ['duskViolet', 'midnightIndigo', 'Never text on night'],
  ['ink', 'parchment', 'Body on parchment'],
  ['shadowStone', 'parchment', 'Secondary on parchment'],
  ['sepia', 'parchment', 'Large only on parchment'],
  ['waxRed', 'parchment', 'Seal / label on parchment'],
  ['deepPine', 'parchment', 'Body on parchment'],
  ['gold', 'parchment', 'Never text on parchment'],
  ['ink', 'gold', 'Ink on gold'],
  ['ink', 'sunGold', 'Ink on sun gold'],
  ['ink', 'cloudCream', 'Ink on cream'],
  ['ink', 'horizonPeach', 'Ink on peach'],
  ['ink', 'runeCyan', 'Ink on rune cyan'],
  ['cloudCream', 'waxRed', 'Cream on wax red'],
  ['cloudCream', 'deepTeal', 'Cream on deep teal'],
  ['cloudCream', 'deepTealRoof', 'Cream on teal roof'],
  ['cloudCream', 'terracotta', 'Large only on terracotta'],
  ['cloudCream', 'moss', 'Large only on moss'],
  ['cloudCream', 'duskViolet', 'Cream on dusk violet'],
  ['cloudCream', 'shadowStone', 'Cream on shadow stone'],
  ['gold', 'duskViolet', 'Gold on dusk violet'],
];

function buildData() {
  const contrastRows = CONTRAST_PAIRS.map(([fg, bg, note]) => {
    const ratio = contrast(PALETTE[fg], PALETTE[bg]);
    const level = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA-L' : 'FAIL';
    return { fg, bg, fgHex: PALETTE[fg], bgHex: PALETTE[bg], ratio: Number(ratio.toFixed(2)), level, note };
  });
  return {
    palette: PALETTE,
    entries: PALETTE_ENTRIES,
    scripts: LOCATION_SCRIPTS,
    fontRoles: FONT_ROLES,
    typeScale: TYPE_SCALE,
    contrast: contrastRows,
  };
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
};

function startServer(data: ReturnType<typeof buildData>) {
  const dataJs = `window.PV_DATA = ${JSON.stringify(data)};`;
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(url.pathname);
      if (pathname === '/data.js') {
        res.writeHead(200, { 'Content-Type': MIME['.js'] });
        res.end(dataJs);
        return;
      }
      if (pathname === '/favicon.ico') {
        res.writeHead(204);
        res.end();
        return;
      }
      let filePath: string;
      if (pathname === '/theme/fonts.css') {
        filePath = path.join(ROOT, 'src/game/theme/fonts.css');
      } else if (pathname.startsWith('/fonts/')) {
        filePath = path.join(ROOT, 'public/fonts', pathname.slice('/fonts/'.length));
      } else if (pathname.startsWith('/assets/')) {
        filePath = path.join(ROOT, 'public/assets', pathname.slice('/assets/'.length));
      } else {
        filePath = path.join(ROOT, pathname);
      }
      const resolved = path.resolve(filePath);
      if (!resolved.startsWith(ROOT + path.sep)) {
        res.writeHead(403);
        res.end('forbidden');
        return;
      }
      const body = await fsp.readFile(resolved);
      res.writeHead(200, { 'Content-Type': MIME[path.extname(resolved)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end('not found');
    }
  });
  return new Promise<{ server: http.Server; port: number }>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') resolve({ server, port: addr.port });
    });
  });
}

async function main() {
  const onlyArg = process.argv.find((a) => a.startsWith('--only='));
  const only = onlyArg ? onlyArg.slice('--only='.length).split(',') : null;
  const sheets = SHEETS.filter((s) => !only || only.includes(s));

  if (!fs.existsSync(CHROMIUM)) {
    throw new Error(`Chromium not found at ${CHROMIUM}`);
  }
  await fsp.mkdir(OUT_DIR, { recursive: true });
  const data = buildData();
  const { server, port } = await startServer(data);
  const browser = await chromium.launch({
    executablePath: CHROMIUM,
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--force-color-profile=srgb',
      '--disable-lcd-text',
      '--hide-scrollbars',
      '--font-render-hinting=none',
    ],
  });

  let failed = false;
  try {
    for (const sheet of sheets) {
      const context = await browser.newContext({
        viewport: { width: WIDTH, height: HEIGHT },
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
      });
      page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
      await page.goto(`http://127.0.0.1:${port}/tools/identity/${sheet}.html`, {
        waitUntil: 'networkidle',
      });
      await page.evaluate(() => document.fonts.ready);
      try {
        await page.waitForFunction(() => (window as unknown as { __ready?: boolean }).__ready === true, {
          timeout: 20000,
        });
      } catch (err) {
        console.error(`  page did not become ready: ${errors.join(' | ') || 'no errors captured'}`);
        throw err;
      }
      await page.waitForTimeout(150);
      const outPath = path.join(OUT_DIR, `${sheet}.png`);
      await page.screenshot({ path: outPath, type: 'png' });
      const fontReport = await page.evaluate(async () => {
        const checks: Array<[string, string]> = [
          ['400 16px "Pixelify Sans"', 'Pixelify 400'],
          ['600 16px "Pixelify Sans"', 'Pixelify 600'],
          ['700 16px "Pixelify Sans"', 'Pixelify 700'],
          ['400 18px "Alegreya"', 'Alegreya 400'],
          ['500 18px "Alegreya"', 'Alegreya 500'],
          ['700 18px "Alegreya"', 'Alegreya 700'],
          ['italic 400 18px "Alegreya"', 'Alegreya italic'],
          ['400 14px "Inter"', 'Inter 400'],
          ['500 14px "Inter"', 'Inter 500'],
          ['600 14px "Inter"', 'Inter 600'],
          ['400 13px "JetBrains Mono"', 'Mono 400'],
          ['600 13px "JetBrains Mono"', 'Mono 600'],
        ];
        const out: string[] = [];
        for (const [spec, label] of checks) {
          try {
            await document.fonts.load(spec, 'PIXELVERSE');
          } catch {
            /* reported below */
          }
          out.push(`${label}:${document.fonts.check(spec) ? 'ok' : 'MISSING'}`);
        }
        return out;
      });
      const size = (await fsp.stat(outPath)).size;
      console.log(`${sheet}.png  ${(size / 1024).toFixed(0)} KB  fonts[${fontReport.join(' ')}]`);
      if (errors.length) {
        failed = true;
        console.error(`  errors in ${sheet}: ${errors.join(' | ')}`);
      }
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (failed) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
