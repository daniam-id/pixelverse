import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

interface V3State {
  dialogue: { title: string; body: string } | null;
  prompt: string | null;
  bellRung: boolean;
  toast: string | null;
  quality: string;
  muted: boolean;
  heroShot: 'green' | 'sanctuary' | null;
  runesLit: string[];
  sanctuaryWoken: boolean;
  district: 'village' | 'sanctuary';
  ready: boolean;
}

async function bootV3(page: Page, query: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  await page.goto(`/v3/?${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__pixelverse && window.__pixelverse.ready === true, null, { timeout: 120_000 });
  return errors;
}

async function teleport(page: Page, x: number, z: number): Promise<void> {
  await page.evaluate(([px, pz]) => window.__pixelverse!.teleport(px, pz), [x, z]);
  await page.waitForTimeout(350);
}

async function state(page: Page): Promise<V3State> {
  return page.evaluate(() => window.__pixelverse!.getState() as unknown as V3State);
}

async function waitForPrompt(page: Page, text: string): Promise<void> {
  await page.waitForFunction((t) => (window.__pixelverse!.getState() as unknown as V3State).prompt === t, text, { timeout: 20_000 });
}

async function pressInteract(page: Page): Promise<void> {
  await page.evaluate(() => window.__pixelverse!.interact());
}

test.describe('M2-V3: Skill Sanctuary on the Art-First HD-2D hybrid pipeline', () => {
  test('village: boots, walks, rings the bell, talks to the Elder and cycles views', async ({ page }) => {
    const errors = await bootV3(page, 'quality=low');
    await expect(page.getByTestId('v3-badge')).toContainText('M2-V3');
    await expect(page.locator('.pv-loc-title')).toHaveText('Origin Village');
    await expect(page.locator('.pv-loc-sub')).toHaveText('A Village Above the Clouds');

    const before = await page.evaluate(() => window.__pixelverse!.stats().player);
    await page.keyboard.down('w');
    await page.waitForTimeout(2600);
    await page.keyboard.up('w');
    const after = await page.evaluate(() => window.__pixelverse!.stats().player);
    expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeGreaterThan(0.4);

    await teleport(page, -2.2, 0.4);
    await waitForPrompt(page, 'Ring the village bell');
    await pressInteract(page);
    await page.waitForFunction(() => window.__pixelverse!.getState().bellRung === true, null, { timeout: 20_000 });
    await expect(page.getByTestId('pv-toast')).toContainText('The bell rings out across the valley.');

    await teleport(page, -3.6, 1.8);
    await waitForPrompt(page, 'Talk to the Village Elder');
    await pressInteract(page);
    await expect(page.getByTestId('pv-dialogue')).toContainText('Village Elder');
    await pressInteract(page);
    await expect(page.getByTestId('pv-dialogue')).toBeHidden();

    await page.getByRole('button', { name: 'View: Play' }).click();
    await page.waitForFunction(() => window.__pixelverse!.stats().heroShot === 'green', null, { timeout: 20_000 });
    await expect(page.getByTestId('pv-prompt')).toBeHidden();
    await page.getByRole('button', { name: 'View: Benchmark' }).click();
    await page.waitForFunction(() => window.__pixelverse!.stats().heroShot === 'sanctuary', null, { timeout: 20_000 });
    await expect(page.locator('.pv-loc-title')).toHaveText('Skill Sanctuary');
    await expect(page.getByTestId('pv-prompt')).toBeHidden();
    await page.getByRole('button', { name: 'View: Sanctuary' }).click();
    await page.waitForFunction(() => window.__pixelverse!.stats().heroShot === null, null, { timeout: 20_000 });
    await expect(page.getByTestId('pv-prompt')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Compare' })).toHaveAttribute('href', '/v2/');
    expect(errors).toEqual([]);
  });

  test('sanctuary: runes wake the constellation and the Keeper speaks', async ({ page }) => {
    const errors = await bootV3(page, 'quality=low');
    await teleport(page, 44, 5.2);
    await waitForPrompt(page, 'Touch the Rune of Weather');
    await expect(page.locator('.pv-loc-title')).toHaveText('Skill Sanctuary');
    await expect(page.locator('.pv-loc-sub')).toHaveText('Where the Runes Wake');
    await expect(page.getByTestId('v3-runes')).toContainText('0 / 6');
    await pressInteract(page);
    await page.waitForFunction(() => window.__pixelverse!.getState().runesLit.includes('rune-weather'), null, { timeout: 20_000 });
    await expect(page.getByTestId('pv-dialogue')).toContainText('Rune of Weather');
    await expect(page.getByTestId('pv-toast')).toContainText('wakes');
    await pressInteract(page);
    await expect(page.getByTestId('pv-dialogue')).toBeHidden();

    await teleport(page, 46.2, 3.2);
    await waitForPrompt(page, 'Talk to the Sanctuary Keeper');
    await pressInteract(page);
    await expect(page.getByTestId('pv-dialogue')).toContainText('Sanctuary Keeper');
    await pressInteract(page);
    await expect(page.getByTestId('pv-dialogue')).toBeHidden();

    const runes: [string, number, number][] = [
      ['rune-light', 45.82, -6.34],
      ['rune-motion', 50.48, -1.26],
      ['rune-sound', 48.5, 7.21],
      ['rune-making', 43.32, -6.46],
      ['rune-gravity', 40.9, -5.83],
    ];
    for (const [id, rx, rz] of runes) {
      const d = Math.hypot(rx - 44, rz);
      await teleport(page, rx - ((rx - 44) / d) * 1.0, rz - (rz / d) * 1.0);
      await waitForPrompt(page, `Touch the Rune of ${id.split('-')[1][0].toUpperCase()}${id.split('-')[1].slice(1)}`);
      await pressInteract(page);
      await page.waitForFunction((rid) => window.__pixelverse!.getState().runesLit.includes(rid), id, { timeout: 20_000 });
      await pressInteract(page);
      await expect(page.getByTestId('pv-dialogue')).toBeHidden();
    }
    await page.waitForFunction(() => window.__pixelverse!.getState().sanctuaryWoken === true, null, { timeout: 20_000 });
    const s = await state(page);
    expect(s.runesLit).toHaveLength(6);
    expect(s.sanctuaryWoken).toBe(true);
    expect(s.district).toBe('sanctuary');
    await expect(page.getByTestId('pv-toast')).toContainText('The Sanctuary wakes');
    await expect(page.getByTestId('v3-runes')).toContainText('6 / 6');

    await teleport(page, 44, 5.2);
    await waitForPrompt(page, 'Rune of Weather \u2014 awake');
    await page.getByRole('button', { name: 'View: Play' }).click();
    await page.waitForFunction(() => window.__pixelverse!.stats().heroShot === 'green', null, { timeout: 20_000 });
    await page.getByRole('button', { name: 'View: Benchmark' }).click();
    await page.waitForFunction(() => window.__pixelverse!.stats().heroShot === 'sanctuary', null, { timeout: 20_000 });
    fs.mkdirSync(path.resolve('renders/m2-v3'), { recursive: true });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.resolve('renders/m2-v3/sanctuary-woken.png') });
    expect(errors).toEqual([]);
  });

  test('sanctuary camera: no tree covers the traveler at the six rune stations or the Keeper', async ({ page }) => {
    const errors = await bootV3(page, 'quality=low');
    const stations: [string, number, number][] = [
      ['rune-light', 45.82, -6.34],
      ['rune-motion', 50.48, -1.26],
      ['rune-sound', 48.5, 7.21],
      ['rune-weather', 46.04, 6.28],
      ['rune-making', 43.32, -6.46],
      ['rune-gravity', 40.9, -5.83],
      ['keeper', 46.2, 3.2],
    ];
    for (const [name, rx, rz] of stations) {
      const d = Math.hypot(rx - 44, rz);
      const px = name === 'keeper' ? rx : rx - ((rx - 44) / d) * 1.0;
      const pz = name === 'keeper' ? rz : rz - (rz / d) * 1.0;
      await teleport(page, px, pz);
      await page.waitForFunction(
        () => {
          const occ = window.__pixelverse!.treeOcclusion?.();
          return !!occ && occ.camDist > 12 && occ.camDist < 22 && occ.blocked.length === 0;
        },
        null,
        { timeout: 30_000 },
      );
      const occ = await page.evaluate(() => window.__pixelverse!.treeOcclusion?.());
      expect(occ!.blocked, name).toEqual([]);
    }
    expect(errors).toEqual([]);
  });

  test.describe('mobile 390x844', () => {
    test.use({ hasTouch: true });

    test('mobile 390x844: USE button, no overflow, toast below the badge, dialogue stays open on tap', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const errors = await bootV3(page, 'quality=low');
    await expect(page.getByRole('button', { name: 'Interact' })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const badge = await page.getByTestId('v3-badge').boundingBox();
    expect(badge).not.toBeNull();
    await teleport(page, 44, 5.2);
    await waitForPrompt(page, 'Touch the Rune of Weather');
    await page.getByRole('button', { name: 'Interact' }).dispatchEvent('pointerdown');
    await page.waitForFunction(() => window.__pixelverse!.getState().runesLit.includes('rune-weather'), null, { timeout: 20_000 });
    const toast = await page.getByTestId('pv-toast').boundingBox();
    expect(toast).not.toBeNull();
    expect(toast!.y).toBeGreaterThanOrEqual(badge!.y + badge!.height - 1);
    const runes = await page.getByTestId('v3-runes').boundingBox();
    expect(runes).not.toBeNull();
    const overlapX = Math.min(toast!.x + toast!.width, runes!.x + runes!.width) - Math.max(toast!.x, runes!.x);
    const overlapY = Math.min(toast!.y + toast!.height, runes!.y + runes!.height) - Math.max(toast!.y, runes!.y);
    expect(overlapX <= 0 || overlapY <= 0).toBe(true);
    // a real touch tap on USE opens the dialogue and the tap-up must not close it
    await page.waitForTimeout(400);
    await page.locator('.pv-dialogue-close').tap();
    await expect(page.getByTestId('pv-dialogue')).toHaveCount(0);
    const use = await page.getByRole('button', { name: 'Interact' }).boundingBox();
    expect(use).not.toBeNull();
    await page.touchscreen.tap(use!.x + use!.width / 2, use!.y + use!.height / 2);
    await page.waitForTimeout(600);
    await expect(page.getByTestId('pv-dialogue')).toBeVisible();
    await expect(page.getByTestId('pv-dialogue')).toContainText('Rune of Weather');
    fs.mkdirSync(path.resolve('renders/m2-v3'), { recursive: true });
    await page.screenshot({ path: path.resolve('renders/m2-v3/mobile-sanctuary.png') });
    expect(errors).toEqual([]);
    });
  });
});
