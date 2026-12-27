import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { boot, expectNoErrors, stats } from './helpers';
import budgets from '../../scripts/pqf/budgets.json';

test.use({ viewport: { width: 1280, height: 720 } });

function gzipSize(file: string): number {
  return zlib.gzipSync(fs.readFileSync(file)).length;
}

function dirSize(dir: string): number {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) total += dirSize(p);
    else total += fs.statSync(p).size;
  }
  return total;
}

test.describe('legacy quality checks and live V3 structural smoke', () => {
  test('legacy route initial JS and asset ceilings', async () => {
    const outDir = path.resolve('out');
    const html = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
    const scripts = [...html.matchAll(/src="(\/_next\/static\/[^"]+\.js)"/g)].map((m) => m[1]);
    expect(scripts.length).toBeGreaterThan(0);
    let jsGzip = 0;
    for (const src of scripts) {
      const file = path.join(outDir, src.replace(/^\//, ''));
      expect(fs.existsSync(file), `missing chunk ${src}`).toBe(true);
      jsGzip += gzipSize(file);
    }
    expect(jsGzip).toBeLessThanOrEqual(600 * 1024);
    const assetsSize = dirSize(path.join(outDir, 'assets')) + dirSize(path.join(outDir, 'fonts')) + dirSize(path.join(outDir, 'art'));
    expect(assetsSize).toBeLessThanOrEqual(30 * 1024 * 1024);
    fs.mkdirSync(path.resolve('renders/m1'), { recursive: true });
    fs.writeFileSync(
      path.resolve('renders/m1/bundle-size.json'),
      JSON.stringify({ initialJsGzipBytes: jsGzip, initialJsChunks: scripts.length, assetsBytes: assetsSize }, null, 2),
    );
  });

  test('HUD is accessible: named controls, focus ring, touch targets, dialog roles', async ({ page }) => {
    const errors = await boot(page, 'quality=low&t=13.5');
    const audit = await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('button')];
      const unnamed = buttons.filter((b) => !(b.getAttribute('aria-label') || b.textContent?.trim())).length;
      const small = buttons
        .map((b) => b.getBoundingClientRect())
        .filter((r) => r.width > 0 && (r.width < 44 || r.height < 44)).length;
      const main = document.querySelector('main');
      return {
        buttonCount: buttons.length,
        unnamed,
        small,
        mainLabel: main?.getAttribute('aria-label') ?? '',
        canvasCount: document.querySelectorAll('canvas').length,
      };
    });
    expect(audit.buttonCount).toBeGreaterThanOrEqual(6);
    expect(audit.unnamed).toBe(0);
    expect(audit.small).toBe(0);
    expect(audit.mainLabel).toContain('PIXELVERSE');
    expect(audit.canvasCount).toBe(1);

    await page.keyboard.press('Tab');
    const focus = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return null;
      const cs = getComputedStyle(el);
      return { tag: el.tagName, outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth };
    });
    expect(focus?.tag).toBe('BUTTON');
    expect(focus?.outlineStyle).not.toBe('none');
    expect(parseFloat(focus?.outlineWidth ?? '0')).toBeGreaterThanOrEqual(2);

    await page.getByRole('button', { name: 'Open help and settings' }).click();
    await expect(page.getByRole('dialog', { name: 'Help and settings' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('pv-help')).toBeHidden();
    await expectNoErrors(errors);
  });

  test('V3 live low-tier scene respects structural budgets (no historical artifact)', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', err => errors.push(String(err)));
    page.on('requestfailed', req => errors.push(req.url() + ': ' + req.failure()?.errorText));
    page.on('response', response => { if (response.status() >= 400) errors.push(response.url() + ': ' + response.status()); });
    await page.goto('/v3/?quality=low&mute=1&t=13.5', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__pixelverse?.ready === true, null, { timeout: 120_000 });
    await expect(page.getByTestId('pixelverse-root')).toHaveAttribute('data-variant', 'v3');
    await page.waitForFunction(() => (window.__pixelverse?.stats().calls ?? 0) > 0);
    const s = await stats(page);
    expect(s.quality).toBe('low');
    expect(s.calls).toBeLessThanOrEqual(budgets.drawCalls.low);
    expect(s.triangles).toBeGreaterThan(0);
    expect(s.triangles).toBeLessThanOrEqual(budgets.triangles);
    expect(s.textures).toBeGreaterThan(0);
    expect(s.textures).toBeLessThanOrEqual(budgets.textures);
    await expect(page.getByRole('button', { name: 'View: Play' })).toBeVisible();
    await expectNoErrors(errors);
  });

  test('low tier keeps frame times bounded on the software renderer', async ({ page }) => {
    const errors = await boot(page, 'quality=low&hud=0&t=13.5');
    await page.waitForTimeout(4000);
    const s = await stats(page);
    expect(s.quality).toBe('low');
    expect(s.frameMs.samples).toBeGreaterThanOrEqual(3);
    expect(Number.isFinite(s.frameMs.p95)).toBe(true);
    expect(s.frameMs.avg).toBeLessThan(2500);
    await expectNoErrors(errors);
  });
});

