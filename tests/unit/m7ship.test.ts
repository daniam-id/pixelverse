import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { BASE_PATH, asset } from '@/content/paths';

describe('M7 — ship readiness', () => {
  it('asset() prefixes a root-absolute path with the deploy base path', () => {
    expect(BASE_PATH).toBe((process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, ''));
    expect(asset('/atlas/')).toBe(`${BASE_PATH}/atlas/`);
    expect(asset('/fonts/Inter-latin.woff2')).toBe(`${BASE_PATH}/fonts/Inter-latin.woff2`);
  });

  it('ships the release notes, deploy guide and README', () => {
    const root = process.cwd();
    const notes = fs.readFileSync(path.join(root, 'docs/release-notes.md'), 'utf8');
    const deploy = fs.readFileSync(path.join(root, 'docs/deploy.md'), 'utf8');
    const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
    expect(notes).toContain('v1.0.0');
    expect(notes).toContain('Adventure Mode');
    expect(notes).toContain('Atlas Quick Access Mode');
    expect(notes).toContain('docs/deploy.md');
    expect(deploy).toContain('v1.0.0');
    expect(deploy).toContain('Rollback');
    expect(deploy).toContain('NEXT_PUBLIC_BASE_PATH');
    expect(readme).toContain('renders/m6/renders/golden-village.jpg');
    expect(readme).toContain('npm run build:pages');
  });

  it('keeps the GitHub Pages workflow wired to the /pixelverse/ subpath', () => {
    const root = process.cwd();
    const wf = fs.readFileSync(path.join(root, '.github/workflows/pages.yml'), 'utf8');
    expect(wf).toContain('NEXT_PUBLIC_BASE_PATH: /pixelverse');
    expect(wf).toContain('NEXT_PUBLIC_SITE_URL: https://daniam-id.github.io/pixelverse');
    expect(wf).toContain('actions/upload-pages-artifact');
    expect(wf).toContain('actions/deploy-pages');
    expect(wf).toContain('pages: write');
    expect(wf).toContain('id-token: write');
    expect(fs.existsSync(path.join(root, 'public/.nojekyll'))).toBe(true);
  });
});
