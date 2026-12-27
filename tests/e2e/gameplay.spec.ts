import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { boot, expectNoErrors, state, stats, teleport, waitForPrompt } from './helpers';

test.use({ viewport: { width: 1280, height: 720 } });

test.describe('gameplay — desktop', () => {
  test('HUD, help panel and Atlas placeholder are present and keyboard accessible', async ({ page }) => {
    const errors = await boot(page, 'quality=low');
    await expect(page.getByTestId('pixelverse-ui')).toBeVisible();
    await expect(page.getByText('Origin Village', { exact: true })).toBeVisible();
    await expect(page.getByText('A Village Above the Clouds')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open help and settings' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open Atlas (Milestone 2 placeholder)' })).toBeVisible();

    await page.keyboard.press('h');
    await expect(page.getByTestId('pv-help')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Help & Settings' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('pv-help')).toBeHidden();

    await page.keyboard.press('m');
    await expect(page.getByTestId('pv-atlas')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The Atlas' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('pv-atlas')).toBeHidden();
    await expectNoErrors(errors);
  });

  test('WASD moves the traveler and Shift sprints', async ({ page }) => {
    const errors = await boot(page, 'quality=low');
    const start = await stats(page);
    await page.keyboard.down('d');
    await page.waitForFunction((x0) => window.__pixelverse!.stats().player.x > x0 + 0.5, start.player.x, { timeout: 30_000 });
    await page.keyboard.up('d');
    const moved = await stats(page);
    expect(moved.player.x).toBeGreaterThan(start.player.x + 0.5);

    await page.keyboard.down('Shift');
    await page.keyboard.down('w');
    await page.waitForFunction(() => window.__pixelverse!.stats().player.speed > 4.6, null, { timeout: 30_000 });
    const sprint = await stats(page);
    expect(sprint.player.speed).toBeGreaterThan(4.6);
    await page.keyboard.up('w');
    await page.keyboard.up('Shift');
    await expectNoErrors(errors);
  });

  test('click-to-move walks the traveler toward the clicked ground point', async ({ page }) => {
    const errors = await boot(page, 'quality=low');
    const start = await stats(page);
    await page.mouse.click(640, 600);
    await page.waitForFunction(
      ([x0, z0]) => {
        const p = window.__pixelverse!.stats().player;
        return Math.hypot(p.x - x0, p.z - z0) > 0.8;
      },
      [start.player.x, start.player.z] as const,
      { timeout: 30_000 },
    );
    const after = await stats(page);
    expect(Math.hypot(after.player.x - start.player.x, after.player.z - start.player.z)).toBeGreaterThan(0.8);
    await expectNoErrors(errors);
  });

  test('ringing the bell shows a prompt, plays the bell and raises a toast', async ({ page }) => {
    const errors = await boot(page, 'quality=low');
    await teleport(page, -2.2, 1.6);
    await waitForPrompt(page, 'bell');
    await expect(page.getByTestId('pv-prompt')).toContainText('Ring the village bell');
    await page.keyboard.press('e');
    await page.waitForFunction(() => window.__pixelverse!.getState().bellRung === true, null, { timeout: 20_000 });
    await expect(page.getByTestId('pv-toast')).toContainText('bell rings');
    const s = await state(page);
    expect(s.bellRung).toBe(true);
    await expectNoErrors(errors);
  });

  test('reading a plaque opens a labeled placeholder dialogue and Escape closes it', async ({ page }) => {
    const errors = await boot(page, 'quality=low');
    await teleport(page, -6.4, -3.6);
    await waitForPrompt(page, 'plaque-elder');
    await page.keyboard.press('e');
    const dialogue = page.getByTestId('pv-dialogue');
    await expect(dialogue).toBeVisible();
    await expect(dialogue).toContainText("Elder's House");
    await expect(dialogue).toContainText('Placeholder content');
    await page.keyboard.press('Escape');
    await expect(dialogue).toBeHidden();
    await expectNoErrors(errors);
  });

  test('opening the keepsake chest persists state and shows the keepsake toast', async ({ page }) => {
    const errors = await boot(page, 'quality=low');
    await teleport(page, -4.2, 14.0);
    await waitForPrompt(page, 'chest-overlook');
    await page.keyboard.press('e');
    await page.waitForFunction(() => window.__pixelverse!.getState().chestOpened === true, null, { timeout: 20_000 });
    await expect(page.getByTestId('pv-toast')).toContainText('Keepsake found');
    await expect(page.getByTestId('pv-dialogue')).toContainText('Keepsake Chest');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('pv-dialogue')).toBeHidden();
    await expectNoErrors(errors);
  });

  test('talking to the Village Elder opens NPC dialogue', async ({ page }) => {
    const errors = await boot(page, 'quality=low');
    await teleport(page, -3.4, -1.0);
    await waitForPrompt(page, 'npc-elder');
    await page.keyboard.press('e');
    await expect(page.getByTestId('pv-dialogue')).toContainText('Village Elder');
    await page.keyboard.press('e');
    await expect(page.getByTestId('pv-dialogue')).toBeHidden();
    await expectNoErrors(errors);
  });

  test('camera orbits with Q/R, zooms with the wheel and switches hero shots', async ({ page }) => {
    const errors = await boot(page, 'quality=low');
    const start = await stats(page);
    await page.keyboard.down('q');
    await page.waitForFunction((y0) => window.__pixelverse!.stats().camera.yaw < y0 - 0.08, start.camera.yaw, { timeout: 20_000 });
    await page.keyboard.up('q');
    const orbited = await stats(page);
    expect(orbited.camera.yaw).toBeLessThan(start.camera.yaw - 0.08);

    await page.mouse.move(640, 360);
    await page.mouse.wheel(0, 400);
    await page.waitForFunction((d0) => window.__pixelverse!.stats().camera.distance > d0 + 0.3, start.camera.distance, { timeout: 20_000 });
    const zoomed = await stats(page);
    expect(zoomed.camera.distance).toBeGreaterThan(start.camera.distance + 0.3);

    await page.getByRole('button', { name: 'Green', exact: true }).click();
    await page.waitForFunction(
      () => {
        const s = window.__pixelverse!.stats();
        return s.heroShot === 'green' && Math.abs(s.camera.x - 11.5) < 0.5 && Math.abs(s.camera.z - 17) < 0.5;
      },
      null,
      { timeout: 20_000 },
    );
    const hero = await stats(page);
    expect(hero.heroShot).toBe('green');
    expect(hero.camera.x).toBeCloseTo(11.5, 0);
    expect(hero.camera.z).toBeCloseTo(17, 0);
    await expect(page.locator('.pv-shots')).toBeHidden();
    await expect(page.locator('.pv-hint')).toBeHidden();

    await page.evaluate(() => window.__pixelverse!.setShot(null));
    await page.waitForFunction(() => window.__pixelverse!.stats().heroShot === null, null, { timeout: 20_000 });
    await expect(page.locator('.pv-shots')).toBeVisible();
    await expectNoErrors(errors);
  });

  test('Skill Sanctuary: runes wake the constellation and the Keeper speaks', async ({ page }) => {
    const errors = await boot(page, 'quality=low');
    await teleport(page, 44, 5.2);
    await waitForPrompt(page, 'rune-weather');
    await expect(page.locator('.pv-loc-title')).toHaveText('Skill Sanctuary');
    await expect(page.locator('.pv-loc-sub')).toHaveText('Where the Runes Wake');
    await page.keyboard.press('e');
    await page.waitForFunction(() => window.__pixelverse!.getState().runesLit.includes('rune-weather'), null, { timeout: 20_000 });
    await expect(page.getByTestId('pv-dialogue')).toContainText('Rune of Weather');
    await expect(page.getByTestId('pv-dialogue')).toContainText('Placeholder content');
    await expect(page.getByTestId('pv-toast')).toContainText('wakes');
    await page.keyboard.press('e');
    await expect(page.getByTestId('pv-dialogue')).toBeHidden();

    await teleport(page, 47.4, 3.6);
    await waitForPrompt(page, 'npc-keeper-sanctuary');
    await page.waitForTimeout(300);
    await page.keyboard.press('e');
    await expect(page.getByTestId('pv-dialogue')).toContainText('Sanctuary Keeper');
    await page.keyboard.press('e');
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
      await waitForPrompt(page, id);
      await page.waitForTimeout(300);
      await page.keyboard.press('e');
      await page.waitForFunction((rid) => window.__pixelverse!.getState().runesLit.includes(rid), id, { timeout: 20_000 });
      await page.keyboard.press('e');
      await expect(page.getByTestId('pv-dialogue')).toBeHidden();
    }
    await page.waitForFunction(() => window.__pixelverse!.getState().sanctuaryWoken === true, null, { timeout: 20_000 });
    const s = await state(page);
    expect(s.runesLit).toHaveLength(6);
    expect(s.sanctuaryWoken).toBe(true);
    expect(s.district).toBe('sanctuary');
    await expect(page.getByTestId('pv-toast')).toContainText('The Sanctuary wakes');

    await page.getByRole('button', { name: 'Sanctuary', exact: true }).click();
    await page.waitForFunction(
      () => {
        const st = window.__pixelverse!.stats();
        return st.heroShot === 'sanctuary' && Math.abs(st.camera.x - 31.5) < 0.6 && Math.abs(st.camera.z - 19.5) < 0.6;
      },
      null,
      { timeout: 20_000 },
    );
    fs.mkdirSync(path.resolve('renders/m2'), { recursive: true });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.resolve('renders/m2/sanctuary.png') });
    await expectNoErrors(errors);
  });

  test('reduced motion preference is honored from the URL', async ({ page }) => {
    const errors = await boot(page, 'quality=low&reduced=1');
    const s = await state(page);
    expect(s.reducedMotion).toBe(true);
    await expectNoErrors(errors);
  });
});

test.describe('gameplay — mobile 390×844', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });

  test('touch joystick moves the traveler and the Use button interacts', async ({ page }) => {
    const errors = await boot(page, 'quality=low');
    await expect(page.locator('.pv-joystick')).toBeVisible();
    await expect(page.locator('.pv-mobile-interact')).toBeVisible();
    await expect(page.locator('.pv-hint')).toBeHidden();

    const start = await stats(page);
    const box = await page.locator('.pv-joystick').boundingBox();
    expect(box).not.toBeNull();
    const cx = box!.x + box!.width / 2;
    const cy = box!.y + box!.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx, cy - 40, { steps: 4 });
    await page.waitForFunction(
      ([x0, z0]) => {
        const p = window.__pixelverse!.stats().player;
        return Math.hypot(p.x - x0, p.z - z0) > 0.4;
      },
      [start.player.x, start.player.z] as const,
      { timeout: 30_000 },
    );
    await page.mouse.up();
    const moved = await stats(page);
    expect(Math.hypot(moved.player.x - start.player.x, moved.player.z - start.player.z)).toBeGreaterThan(0.4);

    await teleport(page, -2.2, 1.6);
    await waitForPrompt(page, 'bell');
    await page.locator('.pv-mobile-interact').tap();
    await page.waitForFunction(() => window.__pixelverse!.getState().bellRung === true, null, { timeout: 20_000 });
    await teleport(page, -0.6, 1.2);
    await page.waitForTimeout(900);

    fs.mkdirSync(path.resolve('renders/m1'), { recursive: true });
    await page.screenshot({ path: path.resolve('renders/m1/mobile-gameplay.png') });
    await expectNoErrors(errors);
  });
});
