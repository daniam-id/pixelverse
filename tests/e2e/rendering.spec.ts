import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { boot, expectNoErrors, stats } from './helpers';

const SHOTS = ['approach', 'green', 'windmill', 'overlook'] as const;

test.describe('rendering — hero shots at 1920×1080', () => {
  for (const shot of SHOTS) {
    test(`hero shot "${shot}" renders within the high-tier budget`, async ({ page }) => {
      const errors = await boot(page, `shot=${shot}&quality=high&hud=0&t=13.5`);
      await page.waitForTimeout(2500);
      const s = await stats(page);
      expect(s.heroShot).toBe(shot);
      expect(s.quality).toBe('high');
      expect(s.mainCalls).toBeLessThanOrEqual(150);
      expect(s.triangles).toBeLessThanOrEqual(400_000);
      expect(s.textures).toBeGreaterThan(20);
      const canvas = await page.evaluate(() => {
        const c = document.querySelector('canvas') as HTMLCanvasElement;
        const r = c.getBoundingClientRect();
        return { w: c.width, h: c.height, cssW: Math.round(r.width), cssH: Math.round(r.height), rendering: getComputedStyle(c).imageRendering };
      });
      expect(canvas.w).toBe(640);
      expect(canvas.h).toBe(360);
      expect(canvas.cssW).toBe(1920);
      expect(canvas.cssH).toBe(1080);
      expect(canvas.rendering).toBe('pixelated');
      fs.mkdirSync(path.resolve('renders/m1'), { recursive: true });
      await page.screenshot({ path: path.resolve(`renders/m1/hero-${shot}.png`) });
      await expectNoErrors(errors);
    });
  }
});

test.describe('rendering — desktop HUD at 1920×1080', () => {
  test('hero shot "green" with the desktop HUD visible', async ({ page }) => {
    const errors = await boot(page, 'shot=green&quality=high&hud=1&t=13.5');
    await page.waitForTimeout(2500);
    const s = await stats(page);
    expect(s.heroShot).toBe('green');
    fs.mkdirSync(path.resolve('renders/m1'), { recursive: true });
    await page.screenshot({ path: path.resolve('renders/m1/hero-green-hud.png') });
    await expectNoErrors(errors);
  });
});

test.describe('rendering — quality tiers', () => {
  const budgets = {
    high: { calls: 150, triangles: 400_000 },
    medium: { calls: 100, triangles: 250_000 },
    low: { calls: 70, triangles: 150_000 },
  } as const;

  for (const tier of ['high', 'medium', 'low'] as const) {
    test(`quality tier "${tier}" respects its budget and renders`, async ({ page }) => {
      const errors = await boot(page, `shot=approach&quality=${tier}&hud=0&t=13.5`);
      await page.waitForTimeout(2200);
      const s = await stats(page);
      expect(s.quality).toBe(tier);
      expect(s.mainCalls).toBeLessThanOrEqual(budgets[tier].calls);
      expect(s.triangles).toBeLessThanOrEqual(budgets[tier].triangles);
      expect(s.triangles).toBeGreaterThan(20_000);
      fs.mkdirSync(path.resolve('renders/m1'), { recursive: true });
      await page.screenshot({ path: path.resolve(`renders/m1/quality-${tier}.png`) });
      await expectNoErrors(errors);
    });
  }

  test('software renderer auto-selects the low tier when no override is given', async ({ page }) => {
    const errors = await boot(page, 'hud=0&t=13.5');
    await page.waitForTimeout(1200);
    const s = await stats(page);
    expect(s.quality).toBe('low');
    await expectNoErrors(errors);
  });
});
