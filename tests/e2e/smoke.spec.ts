import { test, expect } from '@playwright/test';
import { appHref } from './basePath';
import fs from 'node:fs';
import path from 'node:path';

test('scaffold renders a WebGL canvas without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));

  await page.goto(appHref('/'));
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(2500);

  const info = await page.evaluate(() => {
    const c = document.querySelector('canvas') as HTMLCanvasElement | null;
    if (!c) return null;
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    return {
      width: c.width,
      height: c.height,
      hasGL: Boolean(gl),
      renderer: gl ? gl.getParameter(gl.RENDERER) : null,
    };
  });
  expect(info?.hasGL).toBe(true);
  expect(info?.width).toBeGreaterThan(0);

  fs.mkdirSync(path.resolve('renders/m1'), { recursive: true });
  await page.screenshot({ path: path.resolve('renders/m1/scaffold.png') });
  expect(errors).toEqual([]);
});
