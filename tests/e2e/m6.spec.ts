import { expect, test, type Browser, type Page } from '@playwright/test';
import { appHref } from './basePath';
import fs from 'node:fs';
import path from 'node:path';

const AXE_SOURCE = fs.readFileSync(path.join(path.dirname(require.resolve('axe-core')), 'axe.min.js'), 'utf8');

interface M6State {
  prompt: string | null;
  bellRung: boolean;
  reduced: boolean;
  district: string;
  journalOpen: boolean;
}

async function bootV3(page: Page, query: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  await page.goto(appHref(`/v3/?${query}`), { waitUntil: 'load' });
  await page.waitForFunction(() => window.__pixelverse && window.__pixelverse.ready === true, null, { timeout: 120_000 });
  return errors;
}

async function state(page: Page): Promise<M6State> {
  return page.evaluate(() => window.__pixelverse!.getState() as unknown as M6State);
}

async function axeViolations(page: Page): Promise<string[]> {
  await page.addScriptTag({ content: AXE_SOURCE });
  return page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: (ctx: Document, opts: object) => Promise<{ violations: { id: string; impact: string | null; nodes: { target: string[] }[] }[] }> } }).axe;
    const res = await axe.run(document, { resultTypes: ['violations'] });
    return res.violations.map((v) => `${v.id}(${v.impact ?? 'n/a'}) x${v.nodes.length}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ')}`);
  });
}

async function mobileContext(browser: Browser, viewport: { width: number; height: number }) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  return { ctx, page };
}

test.describe('M6 — accessibility', () => {
  test('axe: zero WCAG violations on the game, Journal, Help, Atlas overlay and every Atlas room', async ({ page }) => {
    const errors = await bootV3(page, 'quality=low&intro=0&clockrate=0');
    await page.waitForTimeout(1200);
    expect(await axeViolations(page), 'v3 play').toEqual([]);

    await page.evaluate(() => window.__pixelverse!.openJournal?.('keepsakes'));
    await page.waitForTimeout(500);
    expect(await axeViolations(page), 'v3 journal').toEqual([]);
    await page.evaluate(() => window.__pixelverse!.closeJournal?.());
    await page.waitForTimeout(300);

    await page.keyboard.press('h');
    await page.waitForTimeout(400);
    expect(await axeViolations(page), 'v3 help').toEqual([]);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);

    await page.keyboard.press('m');
    await page.waitForTimeout(500);
    expect(await axeViolations(page), 'v3 atlas overlay').toEqual([]);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);

    for (const room of ['/atlas/', '/atlas/journal/', '/atlas/projects/', '/atlas/skills/', '/atlas/experience/', '/atlas/profile/', '/atlas/contact/']) {
      await page.goto(appHref(room), { waitUntil: 'load' });
      await page.waitForTimeout(250);
      expect(await axeViolations(page), room).toEqual([]);
    }
  });

  test('keyboard: skip link, canvas description, Journal focus trap, Help and Atlas overlay', async ({ page }) => {
    const errors = await bootV3(page, 'quality=low&intro=0&clockrate=0');
    await page.waitForTimeout(1000);

    await page.keyboard.press('Tab');
    const first = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      const r = el?.getBoundingClientRect();
      return { cls: el?.className ?? '', top: r ? Math.round(r.top) : -999, height: r ? Math.round(r.height) : 0, text: (el?.textContent ?? '').trim() };
    });
    expect(first.cls).toContain('v3-skip');
    expect(first.top).toBeGreaterThanOrEqual(0);
    expect(first.height).toBeGreaterThan(0);
    await page.keyboard.press('Enter');
    await page.waitForURL('**/atlas/', { timeout: 15_000 });

    await page.keyboard.press('Tab');
    await page.waitForTimeout(300);
    const atlasSkip = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      const r = el?.getBoundingClientRect();
      return { cls: el?.className ?? '', top: r ? Math.round(r.top) : -999 };
    });
    expect(atlasSkip.cls).toContain('atlas-skip');
    expect(atlasSkip.top).toBeGreaterThanOrEqual(0);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    const atlasFocus = await page.evaluate(() => ({ hash: location.hash, id: document.activeElement?.id ?? '' }));
    expect(atlasFocus.hash).toBe('#atlas-main');
    expect(atlasFocus.id).toBe('atlas-main');

    await page.goto(appHref('/v3/?quality=low&intro=0&clockrate=0'), { waitUntil: 'load' });
    await page.waitForFunction(() => window.__pixelverse?.ready === true, null, { timeout: 120_000 });
    await page.waitForTimeout(1000);

    const canvas = await page.evaluate(() => {
      const c = document.querySelector('canvas');
      const desc = document.getElementById('v3-scene-desc');
      return {
        role: c?.getAttribute('role'),
        label: c?.getAttribute('aria-label'),
        describedby: c?.getAttribute('aria-describedby'),
        desc: desc?.textContent ?? '',
        h1: document.querySelector('h1')?.textContent ?? '',
      };
    });
    expect(canvas.role).toBe('img');
    expect(canvas.label).toContain('PIXELVERSE island');
    expect(canvas.describedby).toBe('v3-scene-desc');
    expect(canvas.desc.length).toBeGreaterThan(20);
    expect(canvas.h1).toContain('PIXELVERSE');

    await page.keyboard.press('j');
    await page.waitForTimeout(700);
    await expect(page.getByTestId('v3-journal')).toBeVisible();
    const journalFocus = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-testid') ?? '');
    expect(journalFocus).toBe('v3-journal-close');
    let trapped = true;
    for (let i = 0; i < 26; i++) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(() => !!document.activeElement?.closest('[data-testid="v3-journal"]'));
      if (!inside) trapped = false;
    }
    expect(trapped).toBe(true);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    await expect(page.getByTestId('v3-journal')).toHaveCount(0);

    await page.keyboard.press('h');
    await page.waitForTimeout(500);
    await expect(page.getByTestId('v3-help')).toBeVisible();
    expect(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-testid') ?? '')).toBe('v3-help-close');
    await page.keyboard.press('Shift+Tab');
    expect(await page.evaluate(() => (document.activeElement?.textContent ?? '').trim())).toContain('Field journal');
    let helpTrapped = true;
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(() => !!document.activeElement?.closest('[data-testid="v3-help"]'));
      if (!inside) helpTrapped = false;
    }
    expect(helpTrapped).toBe(true);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await expect(page.getByTestId('v3-help')).toHaveCount(0);

    await page.keyboard.press('m');
    await page.waitForTimeout(600);
    await expect(page.getByTestId('v3-atlas')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await expect(page.getByTestId('v3-atlas')).toHaveCount(0);

    await page.keyboard.press('j');
    await page.waitForTimeout(500);
    await expect(page.getByTestId('v3-journal')).toBeVisible();
    await page.keyboard.press('m');
    await page.waitForTimeout(300);
    await expect(page.getByTestId('v3-atlas')).toHaveCount(0);
    await page.keyboard.press('h');
    await page.waitForTimeout(300);
    await expect(page.getByTestId('v3-help')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await expect(page.getByTestId('v3-journal')).toHaveCount(0);

    await page.keyboard.press('m');
    await page.waitForTimeout(500);
    await expect(page.getByTestId('v3-atlas')).toBeVisible();
    await page.keyboard.press('h');
    await page.waitForTimeout(300);
    await expect(page.getByTestId('v3-help')).toHaveCount(0);
    await page.keyboard.press('j');
    await page.waitForTimeout(300);
    await expect(page.getByTestId('v3-journal')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await expect(page.getByTestId('v3-atlas')).toHaveCount(0);

    await page.keyboard.press('h');
    await page.waitForTimeout(500);
    await expect(page.getByTestId('v3-help')).toBeVisible();
    await page.getByTestId('v3-help-atlas').click();
    await page.waitForTimeout(500);
    await expect(page.getByTestId('v3-help')).toHaveCount(0);
    await expect(page.getByTestId('v3-atlas')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await expect(page.getByTestId('v3-atlas')).toHaveCount(0);

    await page.evaluate(() => window.__pixelverse!.teleport(-3.4, 5.0));
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M6State).prompt === 'Read the signpost', null, { timeout: 30_000 });
    await page.keyboard.press('e');
    await page.waitForTimeout(600);
    const dialogue = page.getByTestId('pv-dialogue');
    await expect(dialogue).toBeVisible();
    expect(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.className ?? '')).toContain('pv-dialogue-close');
    expect(await dialogue.getAttribute('aria-describedby')).toBe('pv-dialogue-body');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    await expect(dialogue).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement?.tagName ?? '')).toBe('CANVAS');
    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
  });

  test('reduced motion: prefers-reduced-motion is honoured and ?reduced=1 forces it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = await bootV3(page, 'quality=low&intro=0&clockrate=0');
    expect((await state(page)).reduced).toBe(true);
    expect(await page.locator('.v3-hidden-state').getAttribute('data-reduced')).toBe('true');

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(appHref('/v3/?quality=low&intro=0&clockrate=0&reduced=0'), { waitUntil: 'load' });
    await page.waitForFunction(() => window.__pixelverse?.ready === true, null, { timeout: 120_000 });
    expect((await state(page)).reduced).toBe(false);

    await page.goto(appHref('/v3/?quality=low&intro=0&clockrate=0&reduced=1'), { waitUntil: 'load' });
    await page.waitForFunction(() => window.__pixelverse?.ready === true, null, { timeout: 120_000 });
    expect((await state(page)).reduced).toBe(true);
    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
  });

  test('perf overlay: ?perf=1 reports draw calls, triangles and frame time within the low-tier budget', async ({ page }) => {
    const errors = await bootV3(page, 'quality=low&intro=0&clockrate=0&perf=1');
    await page.waitForTimeout(2500);
    const overlay = page.getByTestId('v3-perf');
    await expect(overlay).toBeVisible();
    await expect(overlay).toContainText('low tier');
    await expect(overlay).toContainText(/calls \d+/);
    await expect(overlay).toContainText(/tris [\d,]+/);
    await expect(overlay).toContainText(/fps/);
    const s = await page.evaluate(() => window.__pixelverse!.stats());
    expect(s.calls).toBeLessThanOrEqual(70);
    expect(s.mainCalls).toBeLessThanOrEqual(70);
    expect(s.triangles).toBeLessThanOrEqual(150_000);
    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
  });
});

test.describe('M6 — mobile', () => {
  test('portrait 390x844: joystick, tap-to-move, camera drag, USE, no overflow or overlap, journal fits', async ({ browser }) => {
    const { ctx, page } = await mobileContext(browser, { width: 390, height: 844 });
    const errors = await bootV3(page, 'quality=low&intro=0&clockrate=0');
    await page.waitForTimeout(1800);

    const layout = await page.evaluate(() => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const rect = (sel: string) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom, display: cs.display, vis: cs.visibility };
      };
      const sels = ['.pv-hud-top', '.v3-badge', '.v3-clock', '.v3-actions', '.pv-actions', '.pv-loc', '.pv-joystick', '.pv-mobile-interact', '.pv-hint', '.v3-touch-hint', '.pv-toast', '.pv-prompt'];
      const rects: Record<string, ReturnType<typeof rect>> = {};
      for (const s of sels) rects[s] = rect(s);
      const overflow = document.documentElement.scrollWidth - vw;
      const off = Object.entries(rects)
        .filter(([, r]) => r && r.display !== 'none' && r.vis !== 'hidden' && r.w > 0 && (r.x < -1 || r.y < -1 || r.right > vw + 1 || r.bottom > vh + 1))
        .map(([s]) => s);
      const overlap = (a: ReturnType<typeof rect>, b: ReturnType<typeof rect>) => {
        if (!a || !b || a.display === 'none' || b.display === 'none' || a.w === 0 || b.w === 0) return false;
        return a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom;
      };
      const pairs: [string, string][] = [
        ['.v3-clock', '.pv-joystick'],
        ['.v3-clock', '.pv-mobile-interact'],
        ['.pv-joystick', '.pv-mobile-interact'],
        ['.pv-hint', '.pv-joystick'],
        ['.pv-hint', '.pv-mobile-interact'],
        ['.v3-actions', '.pv-joystick'],
        ['.pv-loc', '.pv-actions'],
        ['.pv-actions', '.pv-joystick'],
        ['.pv-actions', '.pv-mobile-interact'],
        ['.pv-actions', '.pv-toast'],
        ['.pv-actions', '.pv-prompt'],
        ['.pv-toast', '.pv-joystick'],
        ['.pv-toast', '.pv-mobile-interact'],
        ['.v3-touch-hint', '.pv-joystick'],
        ['.v3-touch-hint', '.pv-mobile-interact'],
        ['.v3-touch-hint', '.pv-prompt'],
        ['.pv-prompt', '.pv-joystick'],
        ['.pv-prompt', '.pv-mobile-interact'],
        ['.pv-prompt', '.pv-hud-top'],
      ];
      const overlaps = pairs.filter(([a, b]) => overlap(rects[a], rects[b])).map(([a, b]) => `${a}×${b}`);
      return { overflow, off, overlaps, joystick: rects['.pv-joystick'], use: rects['.pv-mobile-interact'] };
    });
    expect(layout.overflow).toBeLessThanOrEqual(0);
    expect(layout.off).toEqual([]);
    expect(layout.overlaps).toEqual([]);
    expect(layout.joystick).not.toBeNull();
    expect(layout.joystick!.w).toBeGreaterThanOrEqual(80);
    expect(layout.use).not.toBeNull();

    const hudButtons = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.pv-actions .v3-text-btn'))
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { text: (el.textContent ?? '').trim(), w: Math.round(r.width), h: Math.round(r.height) };
        })
        .filter((b) => b.w > 0 && b.h > 0),
    );
    expect(hudButtons.length).toBeGreaterThan(3);
    for (const b of hudButtons) {
      expect(b.h, `${b.text} height`).toBeGreaterThanOrEqual(44);
      expect(b.w, `${b.text} width`).toBeGreaterThanOrEqual(44);
    }

    const joy = await page.getByTestId('v3-joystick').boundingBox();
    expect(joy).not.toBeNull();
    const before = await page.evaluate(() => window.__pixelverse!.stats().player);
    const cx = joy!.x + joy!.width / 2;
    const cy = joy!.y + joy!.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx, cy - 32, { steps: 4 });
    await page.waitForTimeout(2200);
    const mid = await page.evaluate(() => window.__pixelverse!.stats().player);
    await page.mouse.up();
    await page.waitForTimeout(700);
    const after = await page.evaluate(() => window.__pixelverse!.stats().player);
    expect(Math.hypot(mid.x - before.x, mid.z - before.z)).toBeGreaterThan(0.5);
    expect(Math.hypot(after.x - mid.x, after.z - mid.z)).toBeLessThan(0.35);

    const tapBefore = await page.evaluate(() => window.__pixelverse!.stats().player);
    await page.touchscreen.tap(Math.round(390 * 0.5), Math.round(844 * 0.62));
    await page.waitForTimeout(2500);
    const tapAfter = await page.evaluate(() => window.__pixelverse!.stats().player);
    expect(Math.hypot(tapAfter.x - tapBefore.x, tapAfter.z - tapBefore.z)).toBeGreaterThan(0.4);

    const yaw0 = await page.evaluate(() => window.__pixelverse!.stats().camera.yaw);
    await page.evaluate(() => {
      const el = document.elementFromPoint(Math.round(window.innerWidth * 0.5), Math.round(window.innerHeight * 0.4))!;
      const y = Math.round(window.innerHeight * 0.4);
      const x = Math.round(window.innerWidth * 0.5);
      const fire = (type: string, px: number) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: px, clientY: y, isPrimary: true }));
      fire('pointerdown', x);
      fire('pointermove', x + 70);
      fire('pointermove', x + 120);
      fire('pointerup', x + 120);
    });
    await page.waitForTimeout(900);
    const yaw1 = await page.evaluate(() => window.__pixelverse!.stats().camera.yaw);
    expect(Math.abs(yaw1 - yaw0)).toBeGreaterThan(0.05);

    await page.evaluate(() => window.__pixelverse!.teleport(-2.6, 1.4));
    await page.waitForTimeout(1200);
    const useBtn = page.locator('.pv-mobile-interact');
    await expect(useBtn).toBeVisible();
    await useBtn.tap();
    await page.waitForTimeout(900);
    expect((await state(page)).bellRung).toBe(true);

    await page.getByTestId('v3-journal-btn').tap();
    await page.waitForTimeout(700);
    const journal = await page.evaluate(() => {
      const el = document.querySelector('.v3-journal');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const tabs = document.querySelector('.v3-journal-tabs');
      return { fits: r.x >= -1 && r.right <= window.innerWidth + 1 && r.y >= -1 && r.bottom <= window.innerHeight + 1, tabsOverflow: tabs ? tabs.scrollWidth - tabs.clientWidth : 0 };
    });
    expect(journal).not.toBeNull();
    expect(journal!.fits).toBe(true);
    expect(journal!.tabsOverflow).toBeLessThanOrEqual(1);
    await page.getByTestId('v3-journal-close').tap();
    await page.waitForTimeout(300);
    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
    await ctx.close();
  });

  test('landscape 844x390: HUD fits, joystick and USE reachable, no overflow, journal fits', async ({ browser }) => {
    const { ctx, page } = await mobileContext(browser, { width: 844, height: 390 });
    const errors = await bootV3(page, 'quality=low&intro=0&clockrate=0');
    await page.waitForTimeout(1800);

    const layout = await page.evaluate(() => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const rect = (sel: string) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom, display: cs.display, vis: cs.visibility };
      };
      const sels = ['.pv-hud-top', '.v3-badge', '.v3-clock', '.v3-actions', '.pv-actions', '.pv-loc', '.pv-joystick', '.pv-mobile-interact', '.pv-hint', '.v3-touch-hint', '.pv-toast', '.pv-prompt'];
      const rects: Record<string, ReturnType<typeof rect>> = {};
      for (const s of sels) rects[s] = rect(s);
      const overflow = document.documentElement.scrollWidth - vw;
      const off = Object.entries(rects)
        .filter(([, r]) => r && r.display !== 'none' && r.vis !== 'hidden' && r.w > 0 && (r.x < -1 || r.y < -1 || r.right > vw + 1 || r.bottom > vh + 1))
        .map(([s]) => s);
      const overlap = (a: ReturnType<typeof rect>, b: ReturnType<typeof rect>) => {
        if (!a || !b || a.display === 'none' || b.display === 'none' || a.w === 0 || b.w === 0) return false;
        return a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom;
      };
      const pairs: [string, string][] = [
        ['.v3-clock', '.pv-joystick'],
        ['.v3-clock', '.pv-mobile-interact'],
        ['.pv-joystick', '.pv-mobile-interact'],
        ['.pv-hint', '.pv-joystick'],
        ['.pv-hint', '.pv-mobile-interact'],
        ['.v3-actions', '.pv-joystick'],
        ['.pv-loc', '.pv-actions'],
        ['.pv-actions', '.pv-joystick'],
        ['.pv-actions', '.pv-mobile-interact'],
        ['.pv-actions', '.pv-toast'],
        ['.pv-actions', '.pv-prompt'],
        ['.pv-toast', '.pv-joystick'],
        ['.pv-toast', '.pv-mobile-interact'],
        ['.v3-touch-hint', '.pv-joystick'],
        ['.v3-touch-hint', '.pv-mobile-interact'],
        ['.v3-touch-hint', '.pv-prompt'],
        ['.pv-prompt', '.pv-joystick'],
        ['.pv-prompt', '.pv-mobile-interact'],
        ['.pv-prompt', '.pv-hud-top'],
      ];
      const overlaps = pairs.filter(([a, b]) => overlap(rects[a], rects[b])).map(([a, b]) => `${a}×${b}`);
      return { overflow, off, overlaps, joystick: rects['.pv-joystick'], use: rects['.pv-mobile-interact'] };
    });
    expect(layout.overflow).toBeLessThanOrEqual(0);
    expect(layout.off).toEqual([]);
    expect(layout.overlaps).toEqual([]);
    expect(layout.joystick).not.toBeNull();
    expect(layout.use).not.toBeNull();

    const tapBefore = await page.evaluate(() => window.__pixelverse!.stats().player);
    await page.touchscreen.tap(Math.round(844 * 0.5), Math.round(390 * 0.62));
    await page.waitForTimeout(2500);
    const tapAfter = await page.evaluate(() => window.__pixelverse!.stats().player);
    expect(Math.hypot(tapAfter.x - tapBefore.x, tapAfter.z - tapBefore.z)).toBeGreaterThan(0.4);

    await page.getByTestId('v3-journal-btn').tap();
    await page.waitForTimeout(700);
    const journal = await page.evaluate(() => {
      const el = document.querySelector('.v3-journal');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const tabs = document.querySelector('.v3-journal-tabs');
      return { fits: r.x >= -1 && r.right <= window.innerWidth + 1 && r.y >= -1 && r.bottom <= window.innerHeight + 1, tabsOverflow: tabs ? tabs.scrollWidth - tabs.clientWidth : 0 };
    });
    expect(journal).not.toBeNull();
    expect(journal!.fits).toBe(true);
    expect(journal!.tabsOverflow).toBeLessThanOrEqual(1);
    await page.getByTestId('v3-journal-close').tap();
    await page.waitForTimeout(300);
    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
    await ctx.close();
  });
});

test.describe('M6 — content readiness', () => {
  test('every sample Atlas room carries the Demonstration content band', async ({ page }) => {
    for (const room of ['/atlas/profile/', '/atlas/projects/', '/atlas/skills/', '/atlas/experience/', '/atlas/contact/', '/atlas/journal/']) {
      await page.goto(appHref(room), { waitUntil: 'load' });
      const band = page.locator('.atlas-demo');
      await expect(band, room).toBeVisible();
      await expect(band.locator('.atlas-demo-chip'), room).toHaveText('Demonstration content');
      await expect(band.locator('.atlas-demo-text'), room).toContainText('Sample text and sample case studies');
    }
  });

  test('the game labels the sample project case study and the in-game Atlas note', async ({ page }) => {
    const errors = await bootV3(page, 'quality=low&intro=0&clockrate=0');
    await page.evaluate(() => window.__pixelverse!.teleport(38, -26.6));
    await page.waitForFunction(() => window.__pixelverse!.getState().district === 'kingdom', null, { timeout: 30_000 });
    await page.waitForTimeout(800);
    await page.evaluate(() => window.__pixelverse!.teleport(30.4, -31));
    await page.waitForFunction(() => (window.__pixelverse!.getState() as unknown as M6State).prompt === 'Inspect Atlas Engine', null, { timeout: 30_000 });
    await page.evaluate(() => window.__pixelverse!.interact());
    await page.waitForTimeout(900);
    const panel = page.getByTestId('pv-project');
    await expect(panel).toBeVisible();
    await expect(page.getByTestId('pv-project-demo')).toContainText('Demonstration case study');
    await expect(page.getByTestId('pv-project-demo')).toContainText('sample content until the real project notes are added');
    expect(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-testid') ?? '')).toBe('pv-project-close');
    expect(
      await page.evaluate(() => {
        const el = document.querySelector('.v3-project-body');
        return { role: el?.getAttribute('role'), tab: el?.getAttribute('tabindex'), label: el?.getAttribute('aria-label') };
      }),
    ).toEqual({ role: 'region', tab: '0', label: 'Project details' });
    expect(await axeViolations(page), 'v3 project panel').toEqual([]);
    await page.keyboard.press('j');
    await page.waitForTimeout(300);
    await expect(page.getByTestId('v3-journal')).toHaveCount(0);
    await page.keyboard.press('m');
    await page.waitForTimeout(300);
    await expect(page.getByTestId('v3-atlas')).toHaveCount(0);
    await page.keyboard.press('h');
    await page.waitForTimeout(300);
    await expect(page.getByTestId('v3-help')).toHaveCount(0);
    await page.getByTestId('pv-project-close').click();
    await page.waitForTimeout(400);
    await expect(panel).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement?.tagName ?? '')).toBe('CANVAS');

    await page.keyboard.press('m');
    await page.waitForTimeout(600);
    const overlay = page.getByTestId('v3-atlas');
    await expect(overlay).toBeVisible();
    await expect(overlay).toContainText('Sample text and sample case studies');
    await page.keyboard.press('Escape');
    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
  });
});
