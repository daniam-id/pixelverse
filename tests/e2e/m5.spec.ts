import { expect, test, type Page } from '@playwright/test';
import { appHref } from './basePath';
import fs from 'node:fs';
import path from 'node:path';

interface M5State {
  prompt: string | null;
  dialogue: { title: string; body: string } | null;
  toast: string | null;
  district: 'village' | 'sanctuary' | 'stair' | 'bridge' | 'kingdom';
  journalOpen: boolean;
  clock: number;
  clockRate: number;
  phase: 'golden' | 'dusk' | 'night' | 'dawn' | 'day';
  night: number;
  keepsakes: string[];
  discoveries: string[];
  chestsOpened: string[];
  waystones: string[];
  visited: string[];
  crystalSeq: string[];
  crystalSolved: boolean;
  skyGardenFound: boolean;
  beaconPathFound: boolean;
  lanternTideSeen: boolean;
  bellAtDusk: boolean;
  metElder: boolean;
  metKeeper: boolean;
  metHerald: boolean;
  metStranger: boolean;
  musicBox: boolean;
  pavilionsInspected: string[];
  kingdomEntered: boolean;
  reduced: boolean;
  audioUnlocked: boolean;
}

async function bootV3(page: Page, query: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  await page.goto(appHref(`/v3/?${query}&intro=0`), { waitUntil: 'load' });
  await page.waitForFunction(() => window.__pixelverse && window.__pixelverse.ready === true, null, { timeout: 120_000 });
  return errors;
}

async function teleport(page: Page, x: number, z: number): Promise<void> {
  await page.evaluate(([px, pz]) => window.__pixelverse!.teleport(px, pz), [x, z]);
  await page.waitForTimeout(400);
}

async function state(page: Page): Promise<M5State> {
  return page.evaluate(() => window.__pixelverse!.getState() as unknown as M5State);
}

async function waitForPrompt(page: Page, text: string): Promise<void> {
  await page.waitForFunction((t) => (window.__pixelverse!.getState() as unknown as M5State).prompt === t, text, { timeout: 20_000 });
}

async function pressInteract(page: Page): Promise<void> {
  await page.evaluate(() => window.__pixelverse!.interact());
}

async function setClock(page: Page, clock: number | string): Promise<void> {
  await page.evaluate((c) => window.__pixelverse!.setClock?.(c), clock);
}

test.describe('M5 — the living world', () => {
  test('day/night: clock chip, night stranger, bell at dusk and the Lantern Tide', async ({ page }) => {
    const errors = await bootV3(page, 'quality=low&clock=0&clockrate=0');
    await expect(page.getByTestId('v3-badge')).toContainText('M5-V3');
    const clockChip = page.getByTestId('v3-clock');
    await expect(clockChip).toHaveAttribute('data-phase', 'golden');
    await expect(clockChip).toContainText('Golden hour');
    const s = await state(page);
    expect(s.phase).toBe('golden');
    expect(s.night).toBe(0);
    expect(s.clockRate).toBe(0);

    // the stranger is not there by day
    await teleport(page, -4.0, 13.5);
    await page.waitForTimeout(500);
    expect((await state(page)).prompt).not.toBe('Talk to the stranger');

    // night falls: chip, night factor, stranger appears
    await setClock(page, 'night');
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).phase === 'night', null, { timeout: 10_000 });
    await expect(clockChip).toHaveAttribute('data-phase', 'night');
    await expect(clockChip).toContainText('Night');
    const night = await state(page);
    expect(night.night).toBeGreaterThan(0.95);
    await waitForPrompt(page, 'Talk to the stranger');
    await pressInteract(page);
    await expect(page.getByTestId('pv-dialogue')).toContainText('The Night Stranger');
    const met = await state(page);
    expect(met.metStranger).toBe(true);
    expect(met.discoveries).toContain('night-stranger');
    expect(met.keepsakes).toContain('travelers-journal');
    await pressInteract(page);
    await expect(page.getByTestId('pv-dialogue')).toBeHidden();

    // dusk: the bell at dusk and the Lantern Tide wave
    await teleport(page, -2.2, 0.4);
    await setClock(page, 77.2);
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).lanternTideSeen === true, null, { timeout: 15_000 });
    await expect(clockChip).toHaveAttribute('data-phase', 'dusk');
    await waitForPrompt(page, 'Ring the village bell');
    await pressInteract(page);
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).bellAtDusk === true, null, { timeout: 15_000 });
    const dusk = await state(page);
    expect(dusk.discoveries).toEqual(expect.arrayContaining(['lantern-tide', 'bell-at-dusk']));
    expect(errors).toEqual([]);
  });

  test('journal: chest keepsake, J opens the Journal, tabs, waystone fast travel', async ({ page }) => {
    const errors = await bootV3(page, 'quality=low&clockrate=0');
    await teleport(page, -5.5, 15.8);
    await waitForPrompt(page, 'Open the chest');
    await pressInteract(page);
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).keepsakes.includes('bell-clapper'), null, { timeout: 15_000 });
    await expect(page.getByTestId('pv-toast')).toContainText('Keepsake — Village Bell Clapper');
    const s = await state(page);
    expect(s.chestsOpened).toContain('chest-overlook');
    expect(s.waystones).toContain('waystone-village');
    await waitForPrompt(page, 'The chest is empty');

    // J opens the Journal; the keepsake is readable
    await page.keyboard.press('j');
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).journalOpen === true, null, { timeout: 10_000 });
    const journal = page.getByTestId('v3-journal');
    await expect(journal).toBeVisible();
    await expect(page.getByTestId('v3-keepsake-bell-clapper')).toHaveAttribute('data-held', 'true');
    await expect(page.getByTestId('v3-keepsake-bell-clapper')).toContainText('Village Bell Clapper');
    await expect(page.getByTestId('v3-keepsake-cloud-feather')).toHaveAttribute('data-held', 'false');

    await page.getByTestId('v3-journal-tab-discoveries').click();
    await expect(page.getByTestId('v3-journal-panel-discoveries')).toBeVisible();
    await page.getByTestId('v3-journal-tab-threads').click();
    await expect(page.getByTestId('v3-thread-find-keeper')).toBeVisible();
    await page.getByTestId('v3-journal-tab-travel').click();
    await expect(page.getByTestId('v3-waystone-waystone-village')).toHaveAttribute('data-unlocked', 'true');
    await expect(page.getByTestId('v3-waystone-waystone-kingdom')).toHaveAttribute('data-unlocked', 'false');
    await expect(page.getByTestId('v3-travel-waystone-kingdom')).toBeDisabled();

    // fast travel to the village waystone
    await page.getByTestId('v3-travel-waystone-village').click();
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).journalOpen === false, null, { timeout: 10_000 });
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).discoveries.includes('wayfarer'), null, { timeout: 10_000 });
    await page.waitForFunction(
      () => {
        const p = window.__pixelverse!.stats().player;
        return Math.hypot(p.x - 1.8, p.z - 3.2) < 1.2;
      },
      null,
      { timeout: 15_000 },
    );

    // the HUD button opens it too, and Escape closes it
    await page.getByTestId('v3-journal-btn').click();
    await expect(page.getByTestId('v3-journal')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('v3-journal')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('secrets: Keeper’s Song crystals, sanctuary chest, Keeper thread and sky-garden', async ({ page }) => {
    const errors = await bootV3(page, 'quality=low&clockrate=0');
    await teleport(page, 56.0, -5.5);
    await waitForPrompt(page, 'Touch the crystal');
    await pressInteract(page);
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).crystalSeq.length === 1, null, { timeout: 15_000 });
    await teleport(page, 55.5, -7.0);
    await waitForPrompt(page, 'Touch the crystal');
    await pressInteract(page);
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).crystalSeq.length === 2, null, { timeout: 15_000 });
    await teleport(page, 55.5, -3.5);
    await waitForPrompt(page, 'Touch the crystal');
    await pressInteract(page);
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).crystalSolved === true, null, { timeout: 15_000 });
    let s = await state(page);
    expect(s.musicBox).toBe(true);
    expect(s.discoveries).toEqual(expect.arrayContaining(['sanctuary-song', 'music-box']));

    await teleport(page, 48.8, -11.8);
    await waitForPrompt(page, 'Open the chest');
    await pressInteract(page);
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).keepsakes.includes('keeper-lens'), null, { timeout: 15_000 });

    await teleport(page, 47.4, 3.6);
    await waitForPrompt(page, 'Talk to the Sanctuary Keeper');
    await pressInteract(page);
    await expect(page.getByTestId('pv-dialogue')).toContainText('Sanctuary Keeper');
    await expect(page.getByTestId('pv-dialogue')).toContainText('song-crystals');
    s = await state(page);
    expect(s.metKeeper).toBe(true);
    expect(s.discoveries).toContain('keeper-met');
    await pressInteract(page);

    await teleport(page, 33.6, -15.4);
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).skyGardenFound === true, null, { timeout: 15_000 });
    s = await state(page);
    expect(s.discoveries).toContain('sky-garden');
    await waitForPrompt(page, 'Open the chest');
    await pressInteract(page);
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).keepsakes.includes('cloud-feather'), null, { timeout: 15_000 });

    await page.evaluate(() => window.__pixelverse!.openJournal?.('threads'));
    await expect(page.getByTestId('v3-thread-keepers-song')).toHaveAttribute('data-done', 'true');
    await expect(page.getByTestId('v3-thread-find-keeper')).toHaveAttribute('data-done', 'false');
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('night kingdom: beacon path at the lookout, courtyard chest and the pavilion thread', async ({ page }) => {
    const errors = await bootV3(page, 'quality=low&clock=night&clockrate=0');
    await teleport(page, 38, -26.6);
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).district === 'kingdom', null, { timeout: 20_000 });
    let s = await state(page);
    expect(s.kingdomEntered).toBe(true);
    expect(s.discoveries).toContain('kingdom-entered');
    expect(s.waystones).toContain('waystone-kingdom');

    await teleport(page, 44.0, -28.0);
    await waitForPrompt(page, 'Open the chest');
    await pressInteract(page);
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).keepsakes.includes('kingdom-banner'), null, { timeout: 15_000 });

    const pavilions: [string, number, number][] = [
      ['Inspect Atlas Engine', 30.4, -31],
      ['Inspect Lantern Forge', 45.6, -31],
      ['Inspect Star Orrery', 29.8, -37.8],
    ];
    for (const [prompt, px, pz] of pavilions) {
      await teleport(page, px, pz);
      await waitForPrompt(page, prompt);
      await pressInteract(page);
      await expect(page.getByTestId('pv-project')).toBeVisible();
      await page.getByTestId('pv-project-close').click();
      await expect(page.getByTestId('pv-project')).toHaveCount(0);
    }
    s = await state(page);
    expect(s.pavilionsInspected).toHaveLength(3);
    expect(s.discoveries).toContain('pavilion-trio');

    // the beacon sweeps past the lookout and the hidden path appears
    await teleport(page, 27.8, -47.6);
    await waitForPrompt(page, 'Look toward Journey Tower');
    await pressInteract(page);
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).beaconPathFound === true, null, { timeout: 30_000 });
    s = await state(page);
    expect(s.discoveries).toContain('beacon-path');
    expect(s.discoveries).toContain('lookout');
    expect(errors).toEqual([]);
  });

  test('accessibility: reduced motion keeps a static sky and the Journal is keyboard-operable', async ({ page }) => {
    const errors = await bootV3(page, 'quality=low&reduced=1&clock=night&clockrate=0');
    let s = await state(page);
    expect(s.reduced).toBe(true);
    await expect(page.locator('.v3-hidden-state')).toHaveAttribute('data-reduced', 'true');
    await page.waitForTimeout(600);
    const skyTransform = await page.evaluate(() => (document.querySelector('.v3-plate-sky') as HTMLElement).style.transform);
    expect(skyTransform).toBe('none');
    const veil = await page.evaluate(() => Number((document.querySelector('.v3-veil') as HTMLElement).style.opacity));
    expect(veil).toBeGreaterThan(0.3);

    // keyboard: J opens the Journal, focus lands on Close, Tab stays inside, Escape closes
    await page.keyboard.press('j');
    await expect(page.getByTestId('v3-journal')).toBeVisible();
    await expect(page.getByTestId('v3-journal-close')).toBeFocused();
    for (let i = 0; i < 14; i += 1) await page.keyboard.press('Tab');
    const inside = await page.evaluate(() => Boolean(document.activeElement?.closest('[data-testid="v3-journal"]')));
    expect(inside).toBe(true);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('v3-journal')).toBeHidden();
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M5State).journalOpen === false, null, { timeout: 10_000 });
    s = await state(page);
    expect(s.phase).toBe('night');
    expect(errors).toEqual([]);
  });

  test('audio: the night mix follows the island clock', async ({ page }) => {
    const errors = await bootV3(page, 'quality=low&clockrate=0');
    await page.mouse.click(640, 420);
    await page.waitForFunction(() => window.__pixelverse!.audioState()?.unlocked === true, null, { timeout: 20_000 });
    expect((await page.evaluate(() => window.__pixelverse!.audioState()))?.nightMix).toBeLessThan(0.1);
    await setClock(page, 'night');
    await page.waitForFunction(() => (window.__pixelverse!.audioState()?.nightMix ?? 0) > 0.9, null, { timeout: 15_000 });
    await setClock(page, 'day');
    await page.waitForFunction(() => (window.__pixelverse!.audioState()?.nightMix ?? 1) < 0.1, null, { timeout: 15_000 });
    expect(errors).toEqual([]);
  });

  test.describe('mobile 390x844', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

    test('mobile: clock chip and Journal fit the portrait HUD', async ({ page }) => {
      const errors = await bootV3(page, 'quality=low&clockrate=0');
      await expect(page.getByTestId('v3-clock')).toBeVisible();
      const chip = await page.getByTestId('v3-clock').boundingBox();
      expect(chip).not.toBeNull();
      expect(chip!.x).toBeGreaterThanOrEqual(0);
      expect(chip!.x + chip!.width).toBeLessThanOrEqual(390);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      await page.getByTestId('v3-journal-btn').tap();
      await expect(page.getByTestId('v3-journal')).toBeVisible();
      const panel = await page.getByTestId('v3-journal').locator('.v3-journal').boundingBox();
      expect(panel).not.toBeNull();
      expect(panel!.x).toBeGreaterThanOrEqual(0);
      expect(panel!.x + panel!.width).toBeLessThanOrEqual(390);
      expect(panel!.y + panel!.height).toBeLessThanOrEqual(844);
      const tabsOverflow = await page.evaluate(() => {
        const el = document.querySelector('.v3-journal-tabs');
        return el ? el.scrollWidth - el.clientWidth : 0;
      });
      expect(tabsOverflow).toBeLessThanOrEqual(1);
      fs.mkdirSync(path.resolve('renders/m5'), { recursive: true });
      await page.screenshot({ path: path.resolve('renders/m5/mobile-journal.png') });
      await page.getByTestId('v3-journal-close').tap();
      await expect(page.getByTestId('v3-journal')).toBeHidden();
      expect(errors).toEqual([]);
    });
  });
});

test.describe('M5 — the Atlas field journal', () => {
  test('the field journal is a static page with every keepsake, discovery and thread', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(String(err)));
    await page.goto(appHref('/atlas/journal/'), { waitUntil: 'load' });
    await expect(page.locator('h1')).toHaveText('What the island keeps.');
    await expect(page.locator('.atlas-journal-item')).toHaveCount(10 + 14 + 4);
    await expect(page.locator('#journal-keepsakes')).toContainText('Keepsakes');
    await expect(page.locator('#bell-clapper')).toContainText('Village Bell Clapper');
    await expect(page.locator('#lantern-tide')).toContainText('Watched the Lantern Tide');
    await expect(page.locator('#keepers-song')).toContainText('The Keeper’s Song');
    await expect(page.getByRole('link', { name: 'Field journal' }).first()).toBeVisible();
    await expect(page.locator('.atlas-foot').getByRole('link', { name: 'field journal' })).toHaveAttribute('href', appHref('/atlas/journal/'));
    expect(errors).toEqual([]);
  });

  test('the Atlas cover links to the field journal', async ({ page }) => {
    await page.goto(appHref('/atlas/'), { waitUntil: 'load' });
    await expect(page.getByRole('link', { name: /Open the field journal/ })).toHaveAttribute('href', appHref('/atlas/journal/'));
  });
});
