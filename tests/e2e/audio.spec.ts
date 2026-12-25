import { test, expect } from '@playwright/test';
import { boot, expectNoErrors, state, teleport, waitForPrompt } from './helpers';

test.use({ viewport: { width: 1280, height: 720 } });

test.describe('audio — unlock, music, mute, volume, sfx', () => {
  test('first gesture unlocks audio and starts the Origin Village theme', async ({ page }) => {
    const errors = await boot(page, 'quality=low');
    const before = await page.evaluate(() => window.__pixelverse!.audioState());
    expect(before?.unlocked).toBe(false);
    await page.mouse.click(640, 420);
    await page.waitForFunction(() => window.__pixelverse!.audioState()?.unlocked === true, null, { timeout: 20_000 });
    const after = await page.evaluate(() => window.__pixelverse!.audioState());
    expect(after?.theme).toBe('origin-village');
    expect(after?.muted).toBe(false);
    expect((await state(page)).audioUnlocked).toBe(true);
    await expectNoErrors(errors);
  });

  test('mute button toggles engine and UI state', async ({ page }) => {
    const errors = await boot(page, 'quality=low');
    await page.mouse.click(640, 420);
    await page.waitForFunction(() => window.__pixelverse!.audioState()?.unlocked === true, null, { timeout: 20_000 });
    await page.getByRole('button', { name: 'Mute sound' }).click();
    await page.waitForFunction(() => window.__pixelverse!.getState().muted === true, null, { timeout: 10_000 });
    expect((await page.evaluate(() => window.__pixelverse!.audioState()))?.muted).toBe(true);
    await page.getByRole('button', { name: 'Unmute sound' }).click();
    await page.waitForFunction(() => window.__pixelverse!.getState().muted === false, null, { timeout: 10_000 });
    expect((await page.evaluate(() => window.__pixelverse!.audioState()))?.muted).toBe(false);
    await expectNoErrors(errors);
  });

  test('volume slider updates engine volume', async ({ page }) => {
    const errors = await boot(page, 'quality=low');
    await page.mouse.click(640, 420);
    await page.waitForFunction(() => window.__pixelverse!.audioState()?.unlocked === true, null, { timeout: 20_000 });
    await page.getByRole('button', { name: 'Open help and settings' }).click();
    await expect(page.getByTestId('pv-help')).toBeVisible();
    await page.evaluate(() => {
      const input = document.querySelector('input[type="range"]') as HTMLInputElement;
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      setter.call(input, '0.35');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForFunction(() => Math.abs(window.__pixelverse!.getState().volume - 0.35) < 0.01, null, { timeout: 10_000 });
    const audio = await page.evaluate(() => window.__pixelverse!.audioState());
    expect(audio?.volume).toBeCloseTo(0.35, 2);
    await expectNoErrors(errors);
  });

  test('gameplay cues play without errors after unlock', async ({ page }) => {
    const errors = await boot(page, 'quality=low');
    await page.mouse.click(640, 420);
    await page.waitForFunction(() => window.__pixelverse!.audioState()?.unlocked === true, null, { timeout: 20_000 });
    await teleport(page, -2.2, 1.6);
    await waitForPrompt(page, 'bell');
    await page.keyboard.press('e');
    await page.waitForFunction(() => window.__pixelverse!.getState().bellRung === true, null, { timeout: 20_000 });
    await teleport(page, -4.2, 14.0);
    await waitForPrompt(page, 'chest-overlook');
    await page.keyboard.press('e');
    await page.waitForFunction(() => window.__pixelverse!.getState().chestOpened === true, null, { timeout: 20_000 });
    await page.keyboard.press('Escape');
    const audio = await page.evaluate(() => window.__pixelverse!.audioState());
    expect(audio?.unlocked).toBe(true);
    expect(audio?.theme).toBe('origin-village');
    await expectNoErrors(errors);
  });
});
