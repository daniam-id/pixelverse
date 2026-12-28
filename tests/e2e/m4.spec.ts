import { expect, test } from '@playwright/test';
import { appHref } from './basePath';
import zlib from 'node:zlib';

const ROOMS: { href: string; label: string; heading: RegExp }[] = [
  { href: '/atlas/', label: 'Atlas', heading: /whole world|atlas/i },
  { href: '/atlas/profile/', label: 'Profile', heading: /portfolio|profile/i },
  { href: '/atlas/projects/', label: 'Projects', heading: /pavilions/i },
  { href: '/atlas/skills/', label: 'Skills', heading: /six runes/i },
  { href: '/atlas/experience/', label: 'Experience', heading: /road/i },
  { href: '/atlas/contact/', label: 'Contact', heading: /hello/i },
];

test.describe('M4 — the Atlas (quick-access mode)', () => {
  test('every room is a static page with landmarks, metadata and an h1', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(String(e)));
    for (const room of ROOMS) {
      const res = await page.goto(appHref(room.href), { waitUntil: 'load' });
      expect(res?.status(), `${room.href} status`).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toContainText(room.heading);
      await expect(page.locator('header.atlas-top')).toBeVisible();
      await expect(page.locator('main#atlas-main')).toBeVisible();
      await expect(page.locator('footer.atlas-foot')).toBeVisible();
      await expect(page.locator('nav[aria-label]').first()).toBeVisible();
      expect(await page.title()).toMatch(/Atlas/);
      expect(await page.locator('meta[name="description"]').getAttribute('content')).toBeTruthy();
      expect(await page.locator('meta[property="og:title"]').getAttribute('content')).toBeTruthy();
      for (const prop of ['og:type', 'og:url', 'og:image', 'og:site_name', 'og:image:alt']) {
        expect(await page.locator(`meta[property="${prop}"]`).getAttribute('content'), `${room.href} ${prop}`).toBeTruthy();
      }
      expect(await page.locator('meta[name="twitter:card"]').getAttribute('content')).toBe('summary_large_image');
      expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toContain(room.href);
      // the first heading on the page is the room's h1 (no h2 before it)
      const headingOrder = await page.evaluate(() => {
        const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => h.tagName);
        return hs[0];
      });
      expect(headingOrder, `${room.href} first heading`).toBe('H1');
      // user-facing copy never points at source files or reads as a placeholder
      const text = await page.evaluate(() => document.body.innerText);
      expect(text).not.toMatch(/src\/content|to be linked|placeholder|lorem|to be filled/i);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${room.href} horizontal overflow`).toBeLessThanOrEqual(0);
      const currentLink = page.locator('nav.atlas-index a[aria-current="page"]');
      if (room.href === '/atlas/') await expect(currentLink).toHaveCount(0);
      else await expect(currentLink).toHaveAttribute('href', appHref(room.href));
    }
    expect(errors).toEqual([]);
  });

  test('text contrast meets WCAG AA on the parchment pages', async ({ page }) => {
    const ratio = (fg: string, bg: string) => {
      const lum = (hex: string) => {
        const m = hex.match(/\d+/g)!.map(Number).slice(0, 3);
        const [r, g, b] = m.map((v) => {
          const c = v / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      return (a + 0.05) / (b + 0.05);
    };
    for (const href of ['/atlas/', '/atlas/skills/']) {
      await page.goto(appHref(href), { waitUntil: 'load' });
      const samples = await page.evaluate(() => {
        const pick = (sel: string) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const cs = getComputedStyle(el);
          return { color: cs.color, size: parseFloat(cs.fontSize), weight: cs.fontWeight };
        };
        return {
          numeral: pick('.atlas-index-numeral'),
          cardNumeral: pick('.atlas-card-numeral'),
          blurb: pick('.atlas-index-blurb'),
          kicker: pick('.atlas-kicker'),
          body: pick('.atlas-lede'),
        };
      });
      // worst-case parchment behind the text is the darkest page tone (#e7d3a9)
      const parchment = 'rgb(231, 211, 169)';
      for (const [name, s] of Object.entries(samples)) {
        if (!s) continue;
        const r = ratio(s.color, parchment);
        const large = s.size >= 24 || (s.size >= 18.66 && Number(s.weight) >= 700);
        expect(r, `${href} ${name} contrast ${r.toFixed(2)}`).toBeGreaterThanOrEqual(large ? 3 : 4.5);
      }
    }
  });

  test('the Open Graph card is served and every room links it', async ({ page, request }) => {
    const res = await request.get(appHref('/atlas/og-card.png'));
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('image/png');
    await page.goto(appHref('/atlas/'), { waitUntil: 'load' });
    const image = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(image).toContain('/atlas/og-card.png');
  });

  test('content is readable with JavaScript switched off', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(appHref('/atlas/projects/'), { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'Atlas Engine' })).toBeVisible();
    await expect(page.getByText('Demonstration content').first()).toBeVisible();
    await page.goto(appHref('/atlas/skills/'), { waitUntil: 'load' });
    await expect(page.getByText('Rune of Light').first()).toBeVisible();
    await page.goto(appHref('/atlas/'), { waitUntil: 'load' });
    await expect(page.getByRole('link', { name: /Enter Adventure Mode/ })).toBeVisible();
    await ctx.close();
  });

  test('keyboard: skip link, focus ring and the index count as navigation', async ({ page }) => {
    await page.goto(appHref('/atlas/skills/'), { waitUntil: 'load' });
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => document.activeElement?.className ?? '');
    expect(focused).toContain('atlas-skip');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(120);
    const afterSkip = await page.evaluate(() => document.activeElement?.id ?? '');
    expect(afterSkip).toBe('atlas-main');
    const current = page.locator('nav.atlas-index a[aria-current="page"]');
    await expect(current).toHaveAttribute('href', appHref('/atlas/skills/'));
    expect(await current.evaluate((el) => getComputedStyle(el).borderColor)).not.toBe('rgba(0, 0, 0, 0)');
  });

  test('mobile 390x844: no horizontal overflow and the room content is readable', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(appHref('/atlas/projects/'), { waitUntil: 'load' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await expect(page.getByRole('heading', { name: 'Atlas Engine' })).toBeVisible();
    const nav = await page.locator('nav.atlas-top-nav').boundingBox();
    expect(nav).not.toBeNull();
    expect(nav!.x + nav!.width).toBeLessThanOrEqual(390);
  });

  test('the Atlas ships no 3D engine and stays inside the 150 KB gzip JS budget', async ({ page }) => {
    await page.goto(appHref('/atlas/'), { waitUntil: 'load' });
    await page.waitForTimeout(400);
    const urls: string[] = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.endsWith('.js')));
    expect(urls.length).toBeGreaterThan(0);
    let gzip = 0;
    for (const url of urls) {
      const res = await page.request.get(url);
      const buf = await res.body();
      gzip += zlib.gzipSync(buf).length;
      expect(buf.toString('utf8')).not.toContain('WebGLRenderer');
    }
    expect(gzip).toBeLessThanOrEqual(150 * 1024);
  });
});

test.describe('M4 — the Cloud Parting, the Atlas key and the help panel', () => {
  test('the opening plays on a first visit, skips, and is remembered', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(appHref('/v3/?quality=low'), { waitUntil: 'load' });
    await expect(page.getByTestId('v3-intro')).toBeVisible();
    await expect(page.getByTestId('v3-intro-skip')).toBeVisible();
    await expect(page.getByTestId('v3-intro-atlas')).toHaveAttribute('href', appHref('/atlas/'));
    await page.getByTestId('v3-intro-skip').click();
    await expect(page.getByTestId('v3-intro')).toHaveCount(0);
    expect(await page.evaluate(() => window.localStorage.getItem('pv-intro-seen'))).toBe('1');
    await page.waitForFunction(() => window.__pixelverse && window.__pixelverse.ready === true, null, { timeout: 120_000 });
    // returning visitor: the opening stays away
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.__pixelverse && window.__pixelverse.ready === true, null, { timeout: 120_000 });
    await expect(page.getByTestId('v3-intro')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('M opens the in-game Atlas, H opens help, Esc closes both', async ({ page }) => {
    await page.goto(appHref('/v3/?quality=low&intro=0'), { waitUntil: 'load' });
    await page.waitForFunction(() => window.__pixelverse && window.__pixelverse.ready === true, null, { timeout: 120_000 });
    await page.keyboard.press('m');
    await expect(page.getByTestId('v3-atlas')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The Atlas' })).toBeVisible();
    await page.getByTestId('v3-atlas-tab-skills').click();
    await expect(page.getByTestId('v3-atlas-room-skills')).toContainText('Rune of Light');
    await expect(page.getByTestId('v3-atlas-full')).toHaveAttribute('href', appHref('/atlas/'));
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('v3-atlas')).toHaveCount(0);
    await page.keyboard.press('h');
    await expect(page.getByTestId('v3-help')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Help &/ })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('v3-help')).toHaveCount(0);
  });
});
