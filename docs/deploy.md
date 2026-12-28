# PIXELVERSE — Deploy and rollback

**Chosen target:** GitHub Pages, public repository, project site at **https://daniam-id.github.io/pixelverse/** (subpath `/pixelverse/`), deployed by GitHub Actions on every push to `main` and by `workflow_dispatch`.

The site is a fully static Next.js export (`output: 'export'` → `out/`). There is no server, no database and no runtime environment variable: everything is baked at build time.

## Build configuration

| Variable | GitHub Pages build | Root build (local dev, tunnel preview) |
|---|---|---|
| `NEXT_PUBLIC_BASE_PATH` | `/pixelverse` | unset |
| `NEXT_PUBLIC_SITE_URL` | `https://daniam-id.github.io/pixelverse` | the preview origin, e.g. `https://<tunnel>.trycloudflare.com` |

- `NEXT_PUBLIC_BASE_PATH` sets Next's `basePath` (prefixes `/_next/*`, `<Link>`, the icon link) and is read by `asset()` in `src/content/paths.ts`, which prefixes every `public/` file referenced by root-absolute path: images, textures, models, art plates, the V2 data files and the fonts (the `@font-face` rules are inlined in `app/layout.tsx` through `asset()` because Next does not rewrite CSS `url()` for `basePath`).
- `NEXT_PUBLIC_SITE_URL` drives canonical, Open Graph and Twitter URLs (`app/atlas/_components/atlasMeta.ts`, `app/layout.tsx`), `robots.txt` and `sitemap.xml`. It includes the subpath on Pages (`https://daniam-id.github.io/pixelverse`), so canonical/OG URLs are `https://daniam-id.github.io/pixelverse/atlas/...` and the OG card is `https://daniam-id.github.io/pixelverse/atlas/og-card.png`.
- Raw `<a>` links that point at app routes (the game skip link, the intro Atlas link, the HUD Compare link, the V2 index cards) go through `asset()`; `next/link` handles `basePath` itself.

```bash
npm ci
npm run build:pages      # NEXT_PUBLIC_BASE_PATH=/pixelverse NEXT_PUBLIC_SITE_URL=https://daniam-id.github.io/pixelverse next build → out/
npm run verify:subpath   # serves out/ under /pixelverse/ and checks every route, asset, link, OG/canonical URL and 404
```

`npm run verify:subpath` (`scripts/verify-subpath.mjs`) writes `renders/m7/subpath-verify.json` and exits non-zero on any failure. It checks:

- every route (`/`, `/v3/`, `/atlas/` + 6 rooms + journal, `/v2/`, `/v2/a|b|c/`) returns 200 and boots (game routes reach `window.__pixelverse.ready === true`);
- every request the browser makes stays under `/pixelverse/` and returns 200 (no 404s on JS, CSS, fonts, textures, models, art or the OG card);
- no root-absolute `href`/`src` in the HTML points outside `/pixelverse/`;
- canonical, `og:url`, `og:image` and `twitter:image` are absolute `https://daniam-id.github.io/pixelverse/...` URLs;
- the game skip link and the in-game Atlas overlay link are `/pixelverse/atlas/`;
- the 404 page (`out/404.html`) is served for unknown paths under `/pixelverse/` with links to `/pixelverse/v3/` and `/pixelverse/atlas/`;
- `robots.txt`, `sitemap.xml`, `.nojekyll`, `icon.svg` and `atlas/og-card.png` are present and correct;
- the Atlas profile page is readable without JavaScript (static HTML carries the room copy).

**Last verified:** 2026-12-28 on the M7 build — 13 routes 200, 0 failed requests, 0 requests outside `/pixelverse/`, 0 console errors, 404 page OK, Atlas no-JS OK (`renders/m7/subpath-verify.json`).

## GitHub Actions workflow

`.github/workflows/pages.yml`:

- **Triggers:** `push` to `main`, `workflow_dispatch`.
- **Permissions:** `contents: read`, `pages: write`, `id-token: write`.
- **Concurrency:** group `pages`, `cancel-in-progress: false`.
- **Build job:** checkout → Node 24 with npm cache → `npm ci` → `npm run build` with `NEXT_PUBLIC_BASE_PATH=/pixelverse` and `NEXT_PUBLIC_SITE_URL=https://daniam-id.github.io/pixelverse` → `touch out/.nojekyll` → `actions/upload-pages-artifact@v3` from `out/`.
- **Deploy job:** `needs: build`, environment `github-pages`, `actions/deploy-pages@v4`.

The workflow is inert until the repository has Pages enabled with **Source: GitHub Actions** (`build_type=workflow`). It does not push to `main`, does not change visibility and does not create tokens.

## One-step deploy per target

### GitHub Pages (chosen)

One-time setup (after the M7 PR is merged into `main`):

```bash
gh api -X POST repos/daniam-id/pixelverse/pages -f build_type=workflow
```

Deploy (the push to `main` that merged the PR already triggers it; to deploy or redeploy on demand):

```bash
gh workflow run pages.yml --repo daniam-id/pixelverse --ref main
gh run watch --repo daniam-id/pixelverse
```

Local pre-flight (optional, same build the workflow runs):

```bash
npm run build:pages && npm run verify:subpath
```

### Vercel

```bash
npx vercel --prod
```

- Framework preset: Next.js; `output: 'export'` is served as static files from `out/`.
- Set `NEXT_PUBLIC_SITE_URL=https://<project>.vercel.app` (or the custom domain) and leave `NEXT_PUBLIC_BASE_PATH` unset (root deploy). For a subpath deploy set both accordingly.
- Rollback: Dashboard → Deployments → previous deployment → **Promote to Production** (instant), or `npx vercel rollback`.

### Cloudflare Pages

```bash
NEXT_PUBLIC_SITE_URL=https://<project>.pages.dev npm run build
npx wrangler pages deploy out --project-name pixelverse
```

- Build command `npm run build`, output directory `out`, `NEXT_PUBLIC_SITE_URL=https://<project>.pages.dev`, `NEXT_PUBLIC_BASE_PATH` unset (root deploy).
- Rollback: Dashboard → Workers & Pages → `pixelverse` → Deployments → previous deployment → **Rollback to this deployment**.

## Rollback procedure

**Rollback target:** the annotated tag **`v1.0.0`** on the shipped commit (the merge commit of the M7 PR on `main`). It is the known-good static export; every route, asset, OG URL and the 404 page were verified on it before tagging.

```bash
git fetch --tags
git show v1.0.0 --stat --oneline | head -5
```

### GitHub Pages

Pick one, in order of preference:

1. **Re-run the workflow on the tag** (redeploys the exact `v1.0.0` build without touching `main`):
   ```bash
   gh workflow run pages.yml --repo daniam-id/pixelverse --ref v1.0.0
   gh run watch --repo daniam-id/pixelverse
   ```
2. **Revert the offending commit on `main`** (keeps history honest and redeploys automatically):
   ```bash
   git revert <bad-sha> && git push origin main
   ```
3. **Local rebuild of the tag and manual artifact deploy:** `git checkout v1.0.0 && npm ci && npm run build:pages && npm run verify:subpath`, then upload `out/` as a Pages artifact from a workflow run on the tag (or push a revert commit).

The previous deployment is also listed in the repository's **Actions → Deploy to GitHub Pages** history; re-running that run redeploys the same artifact.

### Vercel

Dashboard → Project → **Deployments** → choose the previous good deployment → **Promote to Production** (instant rollback, no rebuild). CLI: `npx vercel rollback`.

### Cloudflare Pages

Dashboard → **Workers & Pages** → project → **Deployments** → choose the previous good deployment → **Rollback to this deployment** (instant, no rebuild).

## Cache and headers notes

- **GitHub Pages** serves the repository's static files with GitHub's own caching; custom response headers are not configurable on Pages. Hashed `_next/static/*` files are content-addressed (a new build produces new names), so stale caches self-heal on the next HTML load; HTML is revalidated by GitHub Pages' default short cache. `.nojekyll` is present so `_next/` is served as-is.
- **If the site moves to Vercel or Cloudflare Pages**, set these headers (Cloudflare Pages / Netlify `_headers` format; Vercel `vercel.json` `headers`):

  ```
  /_next/static/*
    Cache-Control: public, max-age=31536000, immutable
  /fonts/*
    Cache-Control: public, max-age=604800
  /art/*, /assets/*, /v3/*, /models/*, /v2/*
    Cache-Control: public, max-age=604800
  /*
    Cache-Control: public, max-age=0, must-revalidate
  ```

  (One rule per path in the real `_headers` file; the comma-separated line above is shorthand for the docs.)

## Secret scan (before the repository goes public)

Run on the M7 branch on 2026-12-28, working tree and full git history (`git rev-list --objects --all`, `git log --all -p`, `git grep`):

| Check | Result |
|---|---|
| Suspicious filenames ever committed (`.env*`, `*.pem`, `*.key`, `id_rsa`, `id_ed25519`, `credentials`, `secret`, `token`, `.npmrc`, `.netrc`, `*.p12`, `*.pfx`, `*.keystore`, `*.jks`, `.htpasswd`) | none |
| `.env*` files in the working tree | none |
| Token/key patterns in history and working tree (`ghp_`, `gho_`, `github_pat_`, `sk-…`, `AKIA…`, `ASIA…`, `xox[baprs]-`, `AIza…`, `-----BEGIN … PRIVATE KEY-----`, `npm_…`, `glpat-…`, `dop_v1_…`) | 0 matches |
| Generic secret assignments (`password` / `secret` / `api_key` / `access_token` / `auth_token` / `private_key` / `client_secret` = "…") in history | 0 matches |
| Emails in tracked text files | none |
| Git remote | `https://github.com/daniam-id/pixelverse.git` — no embedded credentials |
| Commit authors | `Capy <capy@capy.ai>` (65) and `daniam-id <adam.daniamm@gmail.com>` (10) — the repository owner's own GitHub identity |
| Internal references | `~/.capy/...` evidence paths in reports/rubrics (21 files), `pvscratch` (8 files), one worktree path in `renders/m6/visual-regression.json`, ephemeral `*.trycloudflare.com` preview URLs in docs/rubrics (17 files). No API keys, no Capy thread/user ids, no `/home/ubuntu` paths, no `capy.ai` links. |

**Result: clean — no secrets, credentials, tokens, keys or private URLs in the working tree or history.** The internal paths and ephemeral tunnel URLs are harmless local evidence references, not credentials.

## Post-deploy verification checklist

1. `https://daniam-id.github.io/pixelverse/` → 200; `/pixelverse/v3/` → 200; `/pixelverse/atlas/` and all six rooms + `/atlas/journal/` → 200.
2. `curl -sI https://daniam-id.github.io/pixelverse/atlas/og-card.png` → 200 `image/png`; the Atlas HTML carries `og:image` = `https://daniam-id.github.io/pixelverse/atlas/og-card.png` and the matching canonical.
3. `/pixelverse/v3/` boots in Chromium with zero console errors, zero failed requests, no request outside `/pixelverse/`; the skip link and in-game Atlas link go to `/pixelverse/atlas/`.
4. `/pixelverse/atlas/profile/` is readable with JavaScript disabled.
5. `/pixelverse/does-not-exist/` returns the branded 404 page with links to `/pixelverse/v3/` and `/pixelverse/atlas/`.
6. `/pixelverse/robots.txt` and `/pixelverse/sitemap.xml` carry the `https://daniam-id.github.io/pixelverse` URLs.
7. Tag `v1.0.0` exists on the shipped commit (`git ls-remote --tags origin v1.0.0`).
