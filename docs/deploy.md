# PIXELVERSE — Deploy and rollback

**Chosen target:** GitHub Pages, public repository, project site at **https://daniam-id.github.io/pixelverse/** (subpath `/pixelverse/`), deployed by GitHub Actions on every push to `main` and by `workflow_dispatch`.

The site is a fully static Next.js export (`output: 'export'` → `out/`). There is no server, no database and no runtime environment variable: everything is baked at build time.

## Build configuration

| Variable | GitHub Pages build | Root build (local dev) |
|---|---|---|
| `NEXT_PUBLIC_BASE_PATH` | `/pixelverse` | unset |
| `NEXT_PUBLIC_SITE_URL` | `https://daniam-id.github.io/pixelverse` | the local origin, e.g. `http://localhost:3000` (dev) or `http://127.0.0.1:4399` (static preview) |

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

**Last verified:** 2026-12-28 on the M7 build — 13 routes 200, 0 failed requests, 0 requests outside `/pixelverse/`, 0 console errors, 404 page OK, Atlas no-JS OK (`renders/m7/subpath-verify.json`). **Live after deploy (2026-12-28):** https://daniam-id.github.io/pixelverse/ — all 9 routes 200, branded 404, `og-card.png` 200, `robots.txt` + `sitemap.xml` absolute, `/v3/` boots with 0 console errors / 0 failed requests / 0 requests outside `/pixelverse/`, absolute canonical/OG/Twitter, Atlas readable without JS; Actions run `52256882671` success (see `reports/post-release-audit-v1.0.0.md`). **Live after deploy (2026-12-29, v1.0.1):** run `52442508365` on `main` `d3a36d8` — 17 routes/static files 200, branded 404, canonical + JSON-LD on `/`, `/v3/`, `/v2/`, `/v2/a/` and `/atlas/`, live `/v3/` assets matching the release build, 7 pages in Chromium with 0 console errors / 0 failed requests / 0 requests outside `/pixelverse/`.

## GitHub Actions workflow

`.github/workflows/pages.yml`:

- **Triggers:** `push` to `main`, `workflow_dispatch`.
- **Permissions:** `contents: read`, `pages: write`, `id-token: write`.
- **Concurrency:** group `pages`, `cancel-in-progress: false`.
- **Build job:** checkout → Node 24 with npm cache → `npm ci` → `npm run build` with `NEXT_PUBLIC_BASE_PATH=/pixelverse` and `NEXT_PUBLIC_SITE_URL=https://daniam-id.github.io/pixelverse` → `touch out/.nojekyll` → `actions/upload-pages-artifact@v3` from `out/`.
- **Deploy job:** `needs: build`, environment `github-pages`, `actions/deploy-pages@v4`.

The workflow deploys on every push to `main` (GitHub Pages enabled with **Source: GitHub Actions**, `build_type=workflow`). It does not push to `main`, does not change visibility and does not create tokens. **Note (post-release audit):** the S1 hardening PR moves `pages: write` + `id-token: write` to the deploy job only, sets `persist-credentials: false` on the build checkout, and pins the actions to commit SHAs on the Node 24 majors (`actions/checkout` v7.0.1, `actions/setup-node` v7.2.0, `actions/upload-pages-artifact` v5.0.1 with `include-hidden-files: true` so `.nojekyll` stays in the artifact, `actions/deploy-pages` v5.0.1); see `reports/post-release-audit-v1.0.0.md` §A3.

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

**Current production version:** v1.0.1 — `main` `d3a36d8` (merge of PR #19), deployed by run `52442508365` (push on `main`, success, 2026-12-29T03:38:20Z → 03:39:21Z) and verified live on 2026-12-29: 17 routes/static files 200, branded 404, canonical + JSON-LD on `/`, `/v3/`, `/v2/`, `/v2/a/` and `/atlas/`, live `/v3/` assets matching the release build, and 7 pages in Chromium with 0 console errors / 0 failed requests / 0 requests outside `/pixelverse/`.

**Historical baseline:** the annotated tag **`v1.0.0`** (`bda19d8e` → `2ed92ae`) and GitHub Release `v1.0.0` (2026-12-28) — the immutable baseline tag, never moved.

**Rollback target (last verified deployment):** the previous proven-healthy deployment — the **v1.0.0 deploy on `main` `2ed92ae`, run `52256882671`** (push on `main`, created 2026-12-28T08:28:31Z; re-run attempt 2 completed **success** 2026-12-28T09:07:45Z). If v1.0.1 has a problem, roll back to that deployment: re-run the last known-good run on `main`, or revert `main` to the previous good commit and let `pages.yml` deploy. No rollback drill has been run against v1.0.1 itself; the drill below was run against v1.0.0 on 2026-12-28.

```bash
git fetch --tags
git show v1.0.0 --stat --oneline | head -5   # historical baseline tag
git log --oneline -5 origin/main             # current main (v1.0.1 = d3a36d8)
```

### GitHub Pages

Pick one, in order of preference:

1. **Re-run the last known-good workflow run** (redeploys the exact artifact from `main` without touching the tree):
   ```bash
   gh run list --repo daniam-id/pixelverse --workflow pages.yml --limit 5   # find the good run on main
   gh run rerun <run-id> --repo daniam-id/pixelverse
   gh run watch <run-id> --repo daniam-id/pixelverse
   ```
   Verified on 2026-12-28: re-running run `52256882671` (the v1.0.0 deploy on `main` `2ed92ae`) completed **success** (attempt 2, 09:07:45Z) and redeployed the same artifact. The previous deployments are also listed in **Actions → Deploy to GitHub Pages**. The v1.0.1 deployment is run `52442508365` on `main` `d3a36d8` (success, 2026-12-29); it has not been re-run or rolled back in a drill.
2. **Revert the offending commit on `main`** (keeps history honest and redeploys automatically):
   ```bash
   git revert <bad-sha> && git push origin main
   ```
3. **Tag deploy (requires a one-time environment policy change):** the `github-pages` environment's deployment branch policy allows only `main`. The tag path was tested once, against **`v1.0.0`** on 2026-12-28: `gh workflow run pages.yml --ref v1.0.0` (run `52262475358`, `workflow_dispatch` on ref `v1.0.0`, head `2ed92ae`, created 2026-12-28T09:05:13Z) built the tag successfully but the deploy job failed with `Tag "v1.0.0" is not allowed to deploy to github-pages due to environment protection rules` (audit §B6). No tag-deploy test has been run against `v1.0.1`. To make tag deploys work, add a tag policy once:
   ```bash
   gh api -X POST repos/daniam-id/pixelverse/environments/github-pages/deployment-branch-policies -f name='v*' -f type=tag
   gh workflow run pages.yml --repo daniam-id/pixelverse --ref v1.0.1
   ```
   (This is a settings change — decide it with Adam; it is not enabled by default.)
4. **Local rebuild of the tag and manual artifact deploy:** `git checkout v1.0.1 && npm ci && npm run build:pages && npm run verify:subpath`, then upload `out/` as a Pages artifact from a workflow run on `main` (or push a revert commit). Not exercised in a drill.

### Vercel

Dashboard → Project → **Deployments** → choose the previous good deployment → **Promote to Production** (instant rollback, no rebuild). CLI: `npx vercel rollback`.

### Cloudflare Pages

Dashboard → **Workers & Pages** → project → **Deployments** → choose the previous good deployment → **Rollback to this deployment** (instant, no rebuild).

## Cache and headers notes

- **GitHub Pages** serves the repository's static files with GitHub's own caching; custom response headers are not configurable on Pages. Hashed `_next/static/*` files are content-addressed (a new build produces new names), so stale caches self-heal on the next HTML load; HTML is revalidated by GitHub Pages' default short cache. `.nojekyll` is present so `_next/` is served as-is. **Measured (post-release audit):** GitHub Pages sends `cache-control: max-age=600` on both HTML and hashed `_next/static` chunks (no immutable caching) and `strict-transport-security: max-age=31536000; includeSubDomains; preload`; HTTP → HTTPS and trailing-slash redirects are 301s. The immutable headers below only apply if the site moves to a host that allows custom headers.
- **`robots.txt` on a project site:** the file is served at `https://daniam-id.github.io/pixelverse/robots.txt`, but crawlers only read `robots.txt` at the origin root (`https://daniam-id.github.io/robots.txt` → 404 on GitHub Pages project sites). The `Sitemap:` line is therefore not discovered via robots.txt — submit `https://daniam-id.github.io/pixelverse/sitemap.xml` manually in Google Search Console (Adam). A root-level `robots.txt` would need a custom domain or a user site.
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

## Secret scan (before the repository goes public; re-run in the post-release audit)

Run on the M7 branch on 2026-12-28 and re-run on `main` (`2ed92ae`) in the post-release audit on 2026-12-28, working tree and full git history (`git rev-list --objects --all`, `git log --all -p`, `git grep`):

| Check | Result |
|---|---|
| Suspicious filenames ever committed (`.env*`, `*.pem`, `*.key`, `id_rsa`, `id_ed25519`, `credentials`, `secret`, `token`, `.npmrc`, `.netrc`, `*.p12`, `*.pfx`, `*.keystore`, `*.jks`, `.htpasswd`) | none |
| `.env*` files in the working tree | none |
| Token/key patterns in history and working tree (`ghp_`, `gho_`, `github_pat_`, `sk-…`, `AKIA…`, `ASIA…`, `xox[baprs]-`, `AIza…`, `-----BEGIN … PRIVATE KEY-----`, `npm_…`, `glpat-…`, `dop_v1_…`) | 0 matches |
| Generic secret assignments (`password` / `secret` / `api_key` / `access_token` / `auth_token` / `private_key` / `client_secret` = "…") in history | 0 matches |
| Emails in tracked text files | none |
| Git remote | `https://github.com/daniam-id/pixelverse.git` — no embedded credentials |
| Commit authors | `Capy <capy@capy.ai>` (66) and `daniam-id <adam.daniamm@gmail.com>` (11) — the repository owner's own GitHub identity |
| Internal references | `~/.capy/...` evidence paths in reports/rubrics and one worktree path in `renders/m6/visual-regression.json` were rewritten to repo-relative paths in the post-release audit (S4); internal thread codes (`PIXE-2`) and subagent numbers remain in reports/rubrics. No API keys, no Capy thread/user ids, no `/home/ubuntu` paths. Ephemeral `*.trycloudflare.com` preview URLs (4 hosts, 42 occurrences in 19 files) were rewritten to the canonical live URL in the post-release audit (S0); the tunnels are retired. |

**Result: clean — no secrets, credentials, tokens, keys or private URLs in the working tree or history.** The internal paths were harmless local evidence references, not credentials, and were sanitized to repo-relative paths in the post-release audit. The ephemeral tunnel URLs were rewritten to the canonical live URL and the tunnels retired; see `reports/post-release-audit-v1.0.0.md` for the full security, licensing and hardening findings (GitHub secret scanning, Dependabot, branch protection, action pinning).

## Post-deploy verification checklist

1. `https://daniam-id.github.io/pixelverse/` → 200; `/pixelverse/v3/` → 200; `/pixelverse/atlas/` and all six rooms + `/atlas/journal/` → 200.
2. `curl -sI https://daniam-id.github.io/pixelverse/atlas/og-card.png` → 200 `image/png`; the Atlas HTML carries `og:image` = `https://daniam-id.github.io/pixelverse/atlas/og-card.png` and the matching canonical.
3. `/pixelverse/v3/` boots in Chromium with zero console errors, zero failed requests, no request outside `/pixelverse/`; the skip link and in-game Atlas link go to `/pixelverse/atlas/`.
4. `/pixelverse/atlas/profile/` is readable with JavaScript disabled.
5. `/pixelverse/does-not-exist/` returns the branded 404 page with links to `/pixelverse/v3/` and `/pixelverse/atlas/`.
6. `/pixelverse/robots.txt` and `/pixelverse/sitemap.xml` carry the `https://daniam-id.github.io/pixelverse` URLs (note: crawlers read `robots.txt` only at the origin root — submit the sitemap in Search Console; see Cache and headers notes).
7. `/`, `/v3/`, `/v2/`, `/v2/a/`, `/v2/b/`, `/v2/c/` carry a `<link rel="canonical">` under `https://daniam-id.github.io/pixelverse/...` and unique titles/descriptions for `/v2/a|b|c`; the root layout emits `Person` + `WebSite` JSON-LD.
8. Tag `v1.0.1` exists on the shipped commit (`git ls-remote --tags origin v1.0.1`); tag `v1.0.0` remains the immutable baseline (`git ls-remote --tags origin v1.0.0`).
