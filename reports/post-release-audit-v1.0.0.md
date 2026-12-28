# PIXELVERSE v1.0.0 — Post-release audit (Phase S0)

**Audit date:** 2026-12-28 · **Baseline:** `main` `2ed92aedb5a2ff5ad74073fa602959a356232ef9` (annotated tag `v1.0.0`) · **Branch:** `post-release-stabilization` · **Live:** https://daniam-id.github.io/pixelverse/
**Scope:** public repository security & licensing; production (functional, accessibility, responsive, browser compatibility, SEO, deployment reliability); performance regressions & real-hardware verification readiness; PQF 1.0 compliance & effectiveness; technical debt, obsolete experimental code, unused assets, dependencies, documentation accuracy; audio quality & overall player experience.
**Boundaries honoured:** no new features, no world expansion, no architectural changes, no branch deletion, no history rewrite, no tag movement, no merge; the audit PR carries the report and docs updates only — fixes wait for Adam's approval of the plan.

**How to read the findings**

- **Severity:** `blocker` (site/repo unsafe or broken) · `major` (significant risk or gap, fix in v1.0.x) · `minor` (fix in v1.0.x/v1.1.0) · `polish` (nice to have).
- **Type:** `verified defect` (confirmed by evidence below) · `recommendation` (improvement, not a defect) · `unverified assumption` (could not be verified on this device).
- **Effort:** `S` (≤ 1 hour) · `M` (half a day) · `L` (multi-day).
- **Evidence:** commands, URLs and `file:line` references; raw evidence JSON lives in the Captain's artifacts (`renders/PIXE-2/audit-v1.0.0/`).

## Executive summary

**No blockers found.** v1.0.0 is live at https://daniam-id.github.io/pixelverse/, contains no secrets or credentials in its working tree or full history, passes the live functional, accessibility, responsive and performance checks, and its deployment/rollback path works (the documented tag-deploy rollback needed a correction, now fixed in `docs/deploy.md`). The audit found **5 major**, **18 minor** and **9 polish** findings; none requires taking the site down.

| # | Severity | Finding | Type | Effort |
|---|---|---|---|---|
| A1 | major | GitHub secret scanning, push protection and Dependabot alerts/security updates are **disabled** on a public repo | verified defect | S |
| A2 | major | `main` has **no branch protection/ruleset**; a direct push deploys to production; tag `v1.0.0` is not protected | verified defect | S |
| A3 | major | Deploy workflow grants `pages: write` + `id-token: write` to both jobs and pins actions by tag, not SHA | verified defect | S |
| A8 | major | **No `LICENSE`** at the repo root (public repo = all rights reserved) while `docs/asset-provenance.md` says "MIT, this repo" | verified defect | S (Adam's decision) |
| D1 | major | PQF 1.0 (PR #6) is **not merged and not effective as implemented**; v1.0.0 has no PR CI, no single budget source, no pinned baseline gate | verified defect | M–L |
| A7 | minor | Internal Capy paths/thread codes/subagent numbers and the owner's commit email are now public in reports/renders/docs | verified defect | M |
| A9 | minor | No third-party licence notices; `gsap` (non-OSI standard licence) is an unused dependency | verified defect | S |
| A10 | minor | `docs/asset-provenance.md` references `renders/PIXE-2/...` paths that do not exist in the repo | verified defect | S |
| A12 | minor | A failing workflow (`quality.yml`) from the unmerged draft PR #6 is active in the public repo's Actions tab | verified defect | S |
| B1 | minor | No canonical link on `/`, `/v3/`, `/v2/`, `/v2/a|b|c`; `/v2/a|b|c` share the root title/description | verified defect | S |
| B2 | minor | `robots.txt` is served at `/pixelverse/robots.txt`; crawlers read only the domain root (`https://daniam-id.github.io/robots.txt` → 404) | verified defect | S |
| B3 | minor | GitHub Pages serves `cache-control: max-age=600` for hashed `_next/static` chunks (no immutable caching) | verified defect | S (host limitation) |
| E1 | minor | Unused dependencies: `gsap`, `@react-three/drei`, `jsdom`, `@vitejs/plugin-react` | verified defect | S |
| E2 | minor | Experimental `/v2/*` routes and the legacy V1 root `/` ship in the production build | verified defect | M (Adam's decision) |
| E3 | minor | Unused assets in `public/` (see §E) | verified defect | S–M |
| E4 | minor | 26 ESLint warnings; `quality.spec.ts` still reads stale `renders/m1/perf.json`; kit-barrel leak pulls `materials.ts` into `/v3/` (~1.6 KB gz) | verified defect | S |
| E5 | minor | Stale docs across `docs/` (hardware doc "unmount", backlog 586.0, decisions Known Limitations, quality-gates M3, asset-provenance table, `renders/PIXE-2/...` refs); hardware doc + content-intake fixed in this PR | verified defect | S–M |
| F1 | minor | Mute/volume are not persisted across reloads (only the intro-seen flag is stored) | verified defect | S |
| F2 | minor | Audio has never been auditioned by ear; no automated level/clipping gate on the music mix | unverified assumption | S (Adam) |
| C1 | minor | Real-GPU frame rate unverified (SwiftShader only); mobile Low proxy 15.1–16.2 fps vs 30 FPS target | unverified assumption | S (Adam) |
| C2 | minor | Bundle headroom targets (540 / 135 KB) still above target: 586.5 / 139.2 KB | verified defect | L |
| B4 | minor | Browser compatibility: Chromium verified; Firefox game boot (headless WebGL disabled on this device) and WebKit/Safari unverified | unverified assumption | S (Adam) |
| B6 | minor | Documented tag-deploy rollback fails on the `github-pages` environment policy (only `main` allowed); docs corrected to the verified procedure | verified defect | S (docs fixed) |
| A4, A5, B5, E6–E8, F3–F5 | polish | Repo metadata, old branches, structured data, dependency refresh, repo size, dead code, listening checklist, volume slider, playthrough notes | recommendation | S–M |

**Verified passes (not findings):** A6 (handoff ref not on remote), A11 (secret scan clean), B7 (live functional: 54/61 E2E + 12/12 direct live checks), B8 (axe 0 violations, contrast ≥ 5.28:1, keyboard pass), B9 (responsive 6/6), B10 (headers/404/OG), C3 (live bundle matches M7), C4 (`?perf=1` overlay live), C5 (150 s soak stable).

**What needs Adam's decision** (details in §H): the licence choice (A8); whether to keep the historical `/v2/*` experiments and the legacy V1 root in the production build (E2); whether to sanitize internal process references in `reports/`/`renders/`/`docs/superpowers/` (A7); whether to close PR #6 and salvage PQF 1.0 into a fresh PR (D1); whether to enable branch protection/required checks and delete or archive the old milestone branches (A2, A5); the real-hardware pass on a laptop and phone (C1, B4) and the audio listening pass (F2); whether to add a `v*` tag policy to the `github-pages` environment (B6).

---

## A. Public repository security & licensing

### A1 — GitHub secret scanning, push protection and Dependabot are disabled · major · verified defect · S

`gh api repos/daniam-id/pixelverse` → `security_and_analysis`: `secret_scanning`, `secret_scanning_push_protection`, `secret_scanning_non_provider_patterns`, `secret_scanning_validity_checks` and `dependabot_security_updates` are all `disabled`; `gh api repos/daniam-id/pixelverse/dependabot/alerts` → 403 "Dependabot alerts are disabled"; `vulnerability-alerts` → 404 "Vulnerability alerts are disabled".

**Impact:** a future commit that accidentally includes a token would not be blocked or flagged by GitHub, and a vulnerable dependency would not raise an alert. Both are free for public repositories.
**Recommendation:** enable secret scanning + push protection + non-provider patterns + validity checks, and Dependabot alerts + security updates (Settings → Code security, or API). Owner/admin action.

### A2 — No branch protection or ruleset on `main`; tag `v1.0.0` unprotected · major · verified defect · S

`gh api repos/daniam-id/pixelverse/branches/main/protection` → 404 "Branch not protected"; `gh api repos/daniam-id/pixelverse/rulesets` → `[]`; `delete_branch_on_merge: false`; `allow_force_pushes` unset. The deploy workflow runs on every push to `main`, so any direct push or force-push to `main` deploys to production immediately. The annotated tag `v1.0.0` (`bda19d8e…` → `2ed92ae`) has no tag protection.

**Impact:** accidental force-push, deletion or unreviewed direct push reaches the live site; the release baseline can be moved or deleted.
**Recommendation:** add a ruleset on `main` (require pull request, block force pushes and deletions, require the CI checks once D1 lands; a solo owner can use "require PR" with 0 approvals + bypass for the owner) and a tag ruleset protecting `refs/tags/v*` (block update/delete). Owner/admin action.

### A3 — Deploy workflow least-privilege and action pinning · major · verified defect · S

`.github/workflows/pages.yml`:

- lines 8–11: workflow-level `permissions` grant `contents: read`, `pages: write`, `id-token: write` to **both** jobs; the `build` job only needs `contents: read` — `pages: write` and `id-token: write` belong on the `deploy` job only.
- lines 22, 24, 38, 51: `actions/checkout@v4`, `actions/setup-node@v4`, `actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4` are pinned by major tag, not by commit SHA; `gh api repos/daniam-id/pixelverse/actions/permissions` → `sha_pinning_required: false`, `allowed_actions: all`.
- `actions/checkout@v4` leaves `persist-credentials: true` by default in the build job (the token stays in `.git/config` for later steps).

**Impact:** a compromised or retagged action could run with `pages: write` + `id-token: write` (OIDC) and deploy to the live site; the build job holds more token scope than it needs.
**Recommendation:** move `pages: write` + `id-token: write` to the `deploy` job only; pin all four actions to full commit SHAs (with a comment naming the version); set `persist-credentials: false` on the build checkout; optionally set `sha_pinning_required: true` and restrict `allowed_actions` to GitHub-authored actions. (Workflow change → v1.0.x fix after approval.)

### A4 — Repository metadata · polish · recommendation · S

`gh api repos/daniam-id/pixelverse` → `homepage: null`, `description: "pixelverse"`, `topics: []`, `has_wiki: true`, `delete_branch_on_merge: false`, all three merge methods enabled. **Recommendation:** set homepage `https://daniam-id.github.io/pixelverse/`, a descriptive description, topics (`portfolio`, `nextjs`, `threejs`, `react-three-fiber`, `webgl`, `pixel-art`, `hd-2d`), disable the unused wiki, enable `delete_branch_on_merge`.

### A5 — Stale branches remain on the remote · polish · recommendation · S

`gh api repos/daniam-id/pixelverse/branches` → 18 branches: `main`, `post-release-stabilization`, `quality-foundation-v1` (PR #6) and 15 historical milestone branches (`m1-audio`, `m1-identity`, `m1-sprites`, `m1-textures`, `m1-v2-pipeline-experiments`, `m1-v3-art-first-hybrid`, `m1-visual-benchmark`, `m1.1-hud`, `m1.1-sprites`, `m2-skill-sanctuary`, `m2-v3-skill-sanctuary`, `m3-v3-project-kingdom`, `m4-v3-atlas`, `m5-v3-living-world`, `m6-v3-qa`, `m7-v3-ship`). No secrets were found on them, but they add clutter and clone size. **Recommendation (Adam's call, no deletion in this audit):** archive or delete the merged milestone branches; keep `quality-foundation-v1` only if PR #6 is kept as a reference.

### A6 — Local Capy handoff ref is not on the remote · polish · verified (not exposed)

`git show-ref` shows a local-only ref `refs/capy/handoff/ckp_01MAXWS5ZF8A9EYX70ZEY47KPB` (`a50c5ece`, "capy handoff …"); `git ls-remote origin 'refs/capy/*'` returns nothing — it was never pushed. No action needed for the public repo; the local ref can be deleted if unwanted.

### A7 — Sensitive/internal information now public · minor · verified defect · M

The repository is public, so everything in the working tree and history is public. Inventory (tracked files, `git grep`):

| Item | Extent | Assessment |
|---|---|---|
| Commit author email `adam.daniamm@gmail.com` | 11 commits (`git log --all --format='%an <%ae>'`); also quoted in `docs/decisions.md:353`, `docs/deploy.md:156`, `docs/quality-gates.md:98` | Owner's own email; already public in history. Recommendation: use GitHub's noreply address for future commits; optionally redact the email from the three doc lines (cosmetic — history keeps it). |
| Capy bot identity `Capy <capy@capy.ai>` | 66 commits | Fine (bot attribution). |
| Internal paths `~/.capy/...` | 22 files, 107 lines (reports, renders rubrics, docs) | Harmless local evidence paths; no credentials. Recommendation: sanitize to repo-relative paths in a docs pass. |
| `pvscratch` | 10 files, 71 lines | Internal scratch directory name. Same recommendation. |
| `renders/m6/visual-regression.json` | 27 `baselinePng` values start with `.capy/...`; 1 contains `.capy/worktrees/jam_01MAQ1X9E1A0TMKVB3ZZRF1YTG/pixelverse/...` (line 483) | Internal worktree path + jam id. Recommendation: rewrite to repo-relative `renders/m5/...`. |
| Thread code `PIXE-2` | 18 files, 47 lines | Internal thread code. Harmless; sanitize if desired. |
| `Subagent N` | 19 files, 99 lines | Internal review-process references. Harmless. |
| `renders/PIXE-2/...` paths | 18 files (docs, reports, rubrics) | Paths that do **not** exist in the repo (they live in the Captain's artifacts). Docs-accuracy defect (E5). |
| `docs/superpowers/` | 2 files, 508 lines (`plans/2026-12-25-pixelverse-m1-visual-benchmark.md`, `specs/2026-12-25-pixelverse-design.md`) | Internal planning/design docs now public. Recommendation: keep as design history or move to a private archive. |
| Device details (`QEMU`, `Cirrus`, `SwiftShader`) | 4 files / 36 files | Deliberate limitation disclosure; fine. |
| Ephemeral tunnel URLs (`*.trycloudflare.com`) | 4 hosts, 42 occurrences in 19 files | **Fixed in this audit:** all rewritten to https://daniam-id.github.io/pixelverse/ and the tunnels retired (see §J). |
| `renders/` evidence | 316 files, 144 MB; repo pack 613 MiB (`git count-objects -vH`), GitHub size 363 MB | Public clone size is large. Recommendation (v1.1.0): consider Git LFS or pruning future evidence; no history rewrite. |

**Impact:** reveals internal tooling/process and the owner's email; no API keys, tokens, passwords, user ids or private URLs were found.
**Recommendation:** sanitize `renders/m6/visual-regression.json` and the `renders/PIXE-2/...` references; decide on `docs/superpowers/`; keep the rest as honest process evidence.

### A8 — No LICENSE at the repository root · major · verified defect · S (Adam's decision)

`ls LICENSE* COPYING* NOTICE*` → none; `package.json` has no `license` field; `gh api repos/daniam-id/pixelverse --jq .license.spdx_id` → `null`. `docs/asset-provenance.md` describes the generators as "Original — `tools/...` (MIT, this repo)" (5 rows) but no MIT licence text exists. A public repository without a licence is **all rights reserved** by default: nobody may legally copy, modify or reuse the code or the art.

**Impact:** legal ambiguity for a public portfolio; the provenance table claims MIT without a licence file.
**Recommendation (Adam decides):** add a root `LICENSE` — e.g. **MIT** for the code (`src/`, `app/`, `scripts/`, `tools/`, `tests/`) and a separate content licence for the art/portfolio copy (e.g. **CC BY-NC-SA 4.0** or **CC BY 4.0** for `public/` art, `renders/`, and the written content; or "all rights reserved" for the portfolio copy), add `"license": "MIT"` (or the chosen SPDX id) to `package.json`, and align the "MIT, this repo" wording in `docs/asset-provenance.md`.

### A9 — Third-party licence notices and the unused GSAP dependency · minor · verified defect · S

Runtime dependency licences (`node_modules/*/package.json`): `next`, `react`, `react-dom`, `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `zustand` → **MIT**; `postprocessing` → **Zlib**; `gsap` → **"Standard 'no charge' license"** (GreenSock's own licence, not OSI). There is no `THIRD_PARTY_NOTICES` file, and the production JS chunks carry almost no licence comments (`grep -l MIT out/_next/static/chunks/*.js` → 2 chunks). `gsap` is **not imported anywhere** in `src/`, `app/`, `scripts/`, `tools/` or `tests/` (see E1) — removing it removes the only non-OSI runtime dependency.

**Impact:** licence-compliance hygiene for a public repo; an unused dependency with a non-OSI licence.
**Recommendation:** remove `gsap` (and the other unused dependencies, E1); add `THIRD_PARTY_NOTICES.md` listing the bundled MIT/Zlib packages and the OFL fonts (licence files already in `public/fonts/licenses/`); optionally add a "Licences" section to the README.

### A10 — Asset provenance accuracy · minor · verified defect · S

`docs/asset-provenance.md` (65 lines) is thorough and accurate on the substance: every asset group is original and reproducible from `tools/` (code-drawn pixel art, Blender 5.0 procedural models, live Web Audio synthesis — zero audio files), no AI-generated art ships (identity plates in `renders/m1/identity/` are code-drawn by `tools/identity/render.ts`; M1-R Experiment D was blocked), no external asset packs, fonts are self-hosted under the SIL OFL 1.1 with the four licence files present in `public/fonts/licenses/` (`OFL-alegreya.txt`, `OFL-inter.txt`, `OFL-jetbrainsmono.txt`, `OFL-pixelifysans.txt`). Gaps: the "MIT, this repo" wording without a root LICENSE (A8); references to `renders/PIXE-2/...` paths that do not exist in the repo (E5); no mention of the third-party runtime licences (A9).

### A11 — Secret scan (working tree + full history) · pass · verified

Re-run on `main` `2ed92ae` on 2026-12-28 (`git rev-list --objects --all`, `git log --all -p`, `git grep`; `gitleaks`/`trufflehog` are not installed on the device, so the scan used the same pattern set as the M7 scan plus filename checks):

- Suspicious filenames ever committed (`.env*`, `*.pem`, `*.key`, `id_rsa`, `id_ed25519`, `credentials`, `secret`, `token`, `.npmrc`, `.netrc`, `*.p12`, `*.pfx`, `*.keystore`, `*.jks`, `.htpasswd`): **none**; no `.env*` in the worktree.
- Token/key patterns in history and tree (`ghp_`, `gho_`, `github_pat_`, `sk-…`, `AKIA…`, `ASIA…`, `xox[baprs]-`, `AIza…`, `-----BEGIN … PRIVATE KEY-----`, `npm_…`, `glpat-…`, `dop_v1_…`): **0 matches**.
- Generic secret assignments (`password`/`secret`/`api_key`/`access_token`/`auth_token`/`private_key`/`client_secret` = "…") in history: **0 matches**.
- Git remote `https://github.com/daniam-id/pixelverse.git`: no embedded credentials.
- GitHub: no deploy keys, no webhooks, no invitations, 1 collaborator (`daniam-id`, the owner), 0 Actions secrets, 0 Actions variables, 1 environment (`github-pages`), default workflow permissions `read`, `can_approve_pull_request_reviews: false`.
- `npm audit` (all and `--omit=dev`): **0 vulnerabilities**.
- No source maps in `out/`; `public/.nojekyll` is the only hidden file in `public/`.

**Result: clean.** No secrets, credentials, tokens or keys in the working tree or history.

### A12 — Failing workflow from the unmerged PR #6 is active · minor · verified defect · S

`gh api repos/daniam-id/pixelverse/actions/workflows` lists two active workflows: `Deploy to GitHub Pages` (`pages.yml`) and **`Pixelverse Quality Foundation`** (`quality.yml`, from the `quality-foundation-v1` branch of draft PR #6). Its run `52116214484` failed (see §D). The workflow is registered on the public repo even though it is not on `main`. **Recommendation:** close PR #6 (or fix/salvage it, §D) so the failing workflow is removed from the Actions tab.

---

## B. Production — functionality, accessibility, responsive, browser compatibility, SEO, deployment reliability

**Method:** live checks against https://daniam-id.github.io/pixelverse/ on 2026-12-28 (Chromium 1260 via Playwright, SwiftShader; `live-verify.mjs`, `live-e2e.mjs`, `axe-audit.mjs`, `keyboard-audit.mjs`, `contrast-check.mjs`, `live-responsive.mjs`, `live-firefox.mjs`; raw JSON in `renders/PIXE-2/audit-v1.0.0/`). The full local E2E suite (61 tests) was also run against the live content through a path-rewriting proxy (`live-proxy.mjs` on `127.0.0.1:4455`) so the root-build assertions could exercise the deployed files.

### B1 — Missing canonical links and shared titles on non-Atlas routes · minor · verified defect · S

`live-verify.json`: `<link rel="canonical">` is present on all 7 Atlas pages (absolute `https://daniam-id.github.io/pixelverse/atlas/...`) but **absent** on `/`, `/v3/`, `/v2/`, `/v2/a/`, `/v2/b/`, `/v2/c/`. `/v2/a|b|c` all inherit the root `<title>` ("PIXELVERSE — Every Adventure Tells a Story") and meta description. OG/Twitter URLs and images are absolute and correct on every route (`og:url` = `https://daniam-id.github.io/pixelverse/`, `og:image` = `.../atlas/og-card.png`).

**Impact:** search engines pick their own canonical for the game and the compare pages; the three `/v2/*` pages are indistinguishable in search results.
**Recommendation:** add `alternates.canonical` (absolute, with trailing slash) to `app/page.tsx`, `app/v3/page.tsx`, `app/v2/page.tsx`, `app/v2/[a|b|c]/page.tsx` and per-page titles/descriptions for `/v2/a|b|c` (or `noindex` the compare pages if E2 removes them in v1.1.0).

### B2 — `robots.txt` is not at the domain root · minor · verified defect · S

`https://daniam-id.github.io/pixelverse/robots.txt` → 200 with `Sitemap: https://daniam-id.github.io/pixelverse/sitemap.xml`; `https://daniam-id.github.io/robots.txt` → **404**. Crawlers only read `robots.txt` at the origin root, so the file is never fetched for this project site. `sitemap.xml` itself is absolute and correct (all 13 URLs under `/pixelverse/`).

**Impact:** the sitemap is not discovered via robots.txt (it can still be submitted manually in Search Console).
**Recommendation:** accept the limitation for a project site (document it), or serve a root-level `robots.txt` from a custom domain / user site; submit the sitemap in Google Search Console.

### B3 — Hashed static chunks are served with `cache-control: max-age=600` · minor · verified defect · S (host limitation)

Response headers on `/pixelverse/_next/static/chunks/*.js` and on HTML: `cache-control: max-age=600` (GitHub Pages default), `strict-transport-security: max-age=31536000; includeSubDomains; preload`, `x-origin-cache: HIT`. HTTP → HTTPS is a 301; `/pixelverse/v3` → `/pixelverse/v3/` is a 301.

**Impact:** repeat visits revalidate hashed chunks every 10 minutes instead of caching them for a year; minor latency cost, not a correctness issue.
**Recommendation:** GitHub Pages does not allow custom `Cache-Control` headers; accept it, or front the site with Cloudflare (the repo already documents Cloudflare Pages as an alternate target) if immutable caching matters. No action needed for v1.0.x.

### B4 — Browser compatibility: Chromium verified; Firefox game boot and WebKit/Safari unverified · minor · unverified assumption · S (Adam)

- **Chromium 1260 (Playwright, SwiftShader):** all functional, accessibility, responsive and performance checks below pass.
- **Firefox (Playwright `firefox-1589`, headless):** static pages pass — `/atlas/`, `/atlas/profile/`, `/atlas/journal/`, `/v2/` return 200 and `/does-not-exist/` returns 404, all with 0 console errors and the correct `<h1>`. The two WebGL pages (`/`, `/v3/`) **cannot boot in this headless Firefox** because the browser refuses a WebGL context (`AllowWebgl2:false restricts context creation on this system`); the app shows its graceful "This page couldn't load" error state instead of a blank page. This is a limitation of the headless Firefox build on this device, not evidence of a site defect — real Firefox on a GPU is unverified.
- **WebKit / Safari:** the Playwright WebKit browser is not installed on this device; iOS Safari is unverified.

**Recommendation:** include Firefox desktop and iOS Safari in Adam's hardware pass (same URLs as `docs/m1-v3-hardware-verification.md`); if a real Firefox fails to create WebGL, capture the console message.

### B5 — No structured data (JSON-LD) · polish · recommendation · S

No `application/ld+json` on any page. **Recommendation:** add a small `Person` + `WebSite` JSON-LD block to the Atlas pages (name, url, sameAs links from `src/content/contact.ts`) once the real content lands.

### B6 — Documented tag-deploy rollback fails on the `github-pages` environment policy · minor · verified defect · S (docs fixed in this PR)

Rollback drill on 2026-12-28: `gh workflow run pages.yml --ref v1.0.0` (run `52262475358`) built the tag successfully but the deploy job failed with `Tag "v1.0.0" is not allowed to deploy to github-pages due to environment protection rules` — the `github-pages` environment's deployment branch policy allows only `main`. Re-running the last known-good run on `main` (run `52256882671`) completed **success** and redeployed the same artifact.

**Impact:** the rollback instructions in `docs/deploy.md` and `docs/release-notes.md` pointed at the tag path, which does not work without a settings change.
**Fixed in this PR:** `docs/deploy.md` and `docs/release-notes.md` now document the verified procedure (re-run the last known-good run on `main`; revert on `main`; tag deploy only after adding a `v*` tag policy to the `github-pages` environment; local rebuild). The optional tag policy remains Adam's call.

### B7 — Live functional verification · pass

- **Full E2E suite against live content** (61 tests via proxy): **54 passed, 7 failed** (12.2 min). All 7 failures are root-build href assertions that expect `/atlas/...` or `/v2/...` while the live site correctly serves `/pixelverse/atlas/...` and `/pixelverse/v2/...` (`tests/e2e/m4.spec.ts:14,117,159,180`, `m5.spec.ts:329,347`, `v3.spec.ts:53`). No product defect; the specs hardcode root paths (test-suite debt — fold into the S-series test fix).
- **Direct live E2E** (`live-e2e.mjs`, explicit `/pixelverse/` URLs): **12/12 pass** — boot/intro/skip/HUD (0 errors), movement (WASD 1.74 m, click-to-move 2.09 m), interactions (bell + Elder dialogue), Journal/Help/Atlas (J/H/M + Esc; in-game Atlas link `/pixelverse/atlas/`), Project Kingdom pavilion panel ("Project I — Atlas Engine", demo chip, closes), fast travel (kingdom waystone → village, 57 m), audio (unlocks on gesture, theme `origin-village`, mute/unmute), reduced motion (`?reduced=1`, static sky), mobile 390×844 (overflow 0, joystick 1.32 m, tap-to-move 4.25 m, USE 72×72, HUD targets ≥ 44), `?perf=1` overlay (calls 48, mainCalls 56, tris 119,911, quality low), Atlas (7 pages 200 with canonical/OG/h1; profile readable without JS, 52,907 bytes), 404 (branded, `/pixelverse/v2/` cards).
- **Routes/links:** 9 routes 200, 0 bad links, 0 outside requests, 0 console errors; 404 branded with `/pixelverse/v3/` and `/pixelverse/atlas/` links; `og-card.png` 200 `image/png`; icon 200; `sitemap.xml` absolute; `robots.txt` at the subpath.

### B8 — Accessibility on the live site · pass

- **axe-core 4.14.1** (`axe-audit.mjs`, live): **0 violations** across 20 states/pages — 9 game states (`v3-play`, `v3-benchmark`, `v3-journal`, `v3-help`, `v3-atlas-overlay`, `v3-dialogue`, `v3-project-panel`, `v3-intro`, `v2-root`), 7 Atlas pages, 2 mobile game states, mobile Atlas. The only `incomplete` items are `color-contrast` on gradient-backed chips (axe cannot compute them), covered by the manual check below.
- **Manual contrast** (`contrast-check.mjs`, live): 37 checks across 7 states, **min 5.28:1**, 0 failures (`.v3-atlas-nav-numeral` / `.v3-atlas-lede` 5.28:1; everything else 5.45–14.89:1).
- **Keyboard** (`keyboard-audit.mjs`, live): pass — first Tab reveals the skip link; skip → `/pixelverse/atlas/`; Atlas skip → `#atlas-main`; Journal/Help/Atlas overlay focus trap + Esc; J→M, M→H, H→Atlas; dialogue focus + `aria-describedby` + return to canvas; project panel focus trap + return; canvas has role/label/describedby/h1; 0 errors; intro opens/closes; joystick moves 7.4 m and stops at 0.

### B9 — Responsive layout on the live site · pass

`live-responsive.mjs`: **6/6 viewports pass** — 390×844, 844×390, 768×1024, 1280×720, 1440×900, 1920×1080. Game, Atlas, Profile and root: 0 horizontal overflow, 0 console errors, no offscreen HUD elements; joystick + USE appear only on the two touch viewports (390×844, 844×390) and are hidden on tablet/desktop.

### B10 — Headers, redirects, 404 and social cards · pass

`strict-transport-security: max-age=31536000; includeSubDomains; preload`; HTTP → HTTPS 301; trailing-slash 301; `x-origin-cache: HIT`; 404 returns HTTP 404 with the branded page and subpath links; OG/Twitter tags absolute on every route; `og-card.png` 200 `image/png`; no source maps in `out/`.

---

## C. Performance regressions & real-hardware verification readiness

**Method:** live bundle measurement (`live-perf.mjs`: resource timing + gzip of every JS/CSS file fetched by the live page), live `?perf=1` overlay + `window.__pixelverse.stats()` on the live build (SwiftShader, Chromium 1260), and a 150 s live memory soak with district teleports. Raw JSON in `renders/PIXE-2/audit-v1.0.0/live-perf.json`.

### C1 — Real-GPU frame rate unverified; mobile Low proxy 15.1–16.2 fps vs 30 FPS target · minor · unverified assumption · S (Adam)

Live `?perf=1` overlay (SwiftShader, 1920×1080, `intro=0&clockrate=0`): **high** calls 77 / mainCalls 85 / 126,971 tris / 2.08 fps / loadMs 3,026; **medium** 57 / 59 / 157,847 / 1.33 fps / 1,834 ms; **low** 48 / 56 / 119,911 / 2.84 fps / 1,664 ms; **mobile Low** (390×844) 45 / 56 / 119,839 / 15.13 fps / 1,216 ms. Overlay present in all four runs; 0 console errors. All tiers are within the accepted budgets (150/100/70 calls; 400k/250k/150k triangles). The 30 FPS mobile target is not met on the SwiftShader proxy (15.1–16.2 fps); real-GPU frame rate is unverified until Adam runs `docs/m1-v3-hardware-verification.md` on a laptop and a phone (the doc now carries the accurate M6 proxy numbers and a "Running the hardware pass (Adam)" section).

### C2 — Bundle headroom targets still missed · minor · verified defect · L

Live bundle (`live-perf.mjs`): `/v3/?quality=low` → 20 JS files, **586.5 KB gzip** (1,942 KB raw), CSS 8.7 KB gzip; returning visitor (`intro=0`) 584.0 KB; `/atlas/` → 8 JS files, **139.2 KB gzip** (461.5 KB raw), CSS 5.4 KB, no three.js. Matches the official `renders/m7/bundle.json` (586.5 / 139.2 KB) — no regression since M7. The M6 headroom targets (540 KB game / 135 KB Atlas) are still missed by 46.5 KB and 4.2 KB; the levers are listed in `docs/stabilization-plan.md` (S7) and `docs/backlog.md` (post stack, terrain/foliage shader modules, kit-barrel leak E4).

### C3 — Live bundle matches official evidence · pass

See C2: 586.5 KB game / 139.2 KB Atlas gzip, identical to `renders/m7/bundle.json`; `/atlas/` loads no three.js.

### C4 — `?perf=1` overlay and stats API work on the live build · pass

All four tiers show the overlay; `window.__pixelverse.stats()` returns calls/mainCalls/triangles/textures/geometries/frameMs/fps/quality/loadMs; 0 console errors. Numbers match the M6 SwiftShader baseline within run-to-run noise (low village 48 calls / 119,911 tris identical).

### C5 — 150 s live memory soak · pass

Low tier, 1280×720, teleporting through village → sanctuary → kingdom every 25 s: JS heap 50.7 → 35.7 → 38.9 → 39.2 → 39.6 → 37.5 → 38.2 MB (no growth trend); geometries 69 → 89 and textures 46 → 59 after the first district cycle, then flat; calls 37–65, triangles 112,779–123,307 cycling with the district; 0 console errors. No leak observed.

---

## D. PQF 1.0 compliance & effectiveness

**Source:** full analysis in the Captain's artifacts (`pqf-analysis.md`, read-only audit of PR #6, its diff, workflow logs and artifacts).

### D1 — PQF 1.0 is not merged and not effective as implemented · major · verified defect · M–L

**What PQF 1.0 is:** a governance + measurement + CI layer — `docs/constitution.md` (10 principles), `AGENTS.md` (agent contract), `docs/architecture.md`, a normative gate matrix in `docs/quality-gates.md`, a single `scripts/pqf/budgets.json` (120/100/70 draw calls, flat 150k triangles, 120 textures, 600 KiB JS, 30 MiB assets), a fresh V3 measurement harness (`scripts/pqf/measure.mjs` + `core.mjs`: clean build, real HTTP JS gzip through settled `ready` including lazy chunks, public-asset byte validation, SHA/run/manifest, 8 scenarios), a pinned baseline manifest (`tests/baselines/manifest.json`, M2-V3.3 `3666c3f`) with PNG diff (`compare.mjs`), PR CI (`.github/workflows/quality.yml`), 7 failure-path tests (`tests/pqf/core.test.mjs`), a PR template and a risk-based review/waiver protocol (`docs/pqf-operations.md`, TD-01…TD-12 debt register).

**Compliance of v1.0.0:** ~40–50 % by artifact, ~70 % by practice. Present: ADRs D-001…D-030, per-milestone gate results, 257 unit / 61 E2E tests, reproducible `scripts/measure-bundle.mjs` (586.5 / 139.2 KB), `scripts/verify-subpath.mjs` (13 routes pass), M6 visual-regression evidence (27 shots + A/B), hardware protocol, backlog. Missing: `AGENTS.md`, `docs/constitution.md`, `docs/architecture.md`, `docs/pqf-operations.md`, `scripts/pqf/*`, `tests/baselines/manifest.json`, `tests/pqf/*`, `.github/pull_request_template.md`, `.github/workflows/quality.yml`; budgets are duplicated in ≥ 6 places (`src/game/systems/quality.ts:14-38`, `scripts/measure-bundle.mjs:103`, `tests/e2e/quality.spec.ts:35-37`, `tests/e2e/m6.spec.ts:248-250`, `docs/quality-gates.md:80`, `README.md:102`, `docs/backlog.md:9-12`); `tests/e2e/quality.spec.ts:86-102` still reads the stale `renders/m1/perf.json` (M1 numbers).

**Effectiveness:** the design would catch real regressions the current repo misses (lazy-chunk JS growth, missing/altered GLBs, stale perf evidence, cross-tier structural drift, visual regressions, PR-time gating). As implemented in PR #6 it is **not effective yet**:

- **CI failure cause:** run `52116214484`, job `161150415428`, step 7 "Fresh V3 build and budget evidence" → `measure.mjs` budget gate FAIL: `sanctuary-play-high: triangles` measured **150,729** vs limit **150,000** (+0.49 %); warnings `village-play-high` 149,505, `village-hero-medium` 147,297, `sanctuary-hero-high` 145,013, JS gzip 591,731 / 614,400. Exit 1 → steps 8–13 skipped (full E2E, baseline checkout/capture, `compare.mjs` never ran); the artifact holds only the candidate report + 8 PNGs. The first run `52115728951` was cancelled mid-step 7.
- **Stale baseline/scenarios:** `tests/baselines/manifest.json:3` pins `approvedCommit: 3666c3f` (M2-V3.3, five milestones old); the 8 scenarios cover only village + sanctuary (no Kingdom, Atlas, day/night, Journal/Help/Atlas overlay, intro, mobile landscape, subpath build).
- **Budgets conflict:** PR's `budgets.json` (120 high calls, flat 150k triangles) would fail v1.0.0 (high max 139 calls, medium 163,585 triangles); v1.0.0's accepted budgets are 150/100/70 calls and 400k/250k/150k triangles.
- **Determinism gaps on v1.0.0:** `measure.mjs` uses `t=13.5`, which freezes only the shader `uTime` — the day/night clock still advances (`SceneV3.tsx:380`, `DAY_SECONDS = 600`, default `clockRate = 1`), so a slow runner can drift into dusk; `intro=0` is not passed (the Cloud Parting plays on first visit unless reduced motion is emulated). Needs `intro=0&clock=golden&clockrate=0`.
- **CI staleness:** `npm run lint -- --max-warnings 20` fails on v1.0.0's 26 warnings; `npm run perf` is reassigned to `measure.mjs` while v1.0.0 documents `perf` as the legacy `scripts/perf.ts`; visual thresholds (`channelDelta 32`, `maxChangedFraction 0.05`, `maxMeanDelta 5`) are stricter than M6's A/B evidence (up to 7.74 % >16 from animation phase).
- **Merge conflicts:** `README.md`, `docs/m1-v3-hardware-verification.md`, `docs/visual-identity.md`, `package.json` conflict with current `main`; `docs/quality-gates.md` auto-merges but its PQF section is stale.
- **Compatibility that still holds:** `getState().variant === 'v3'`, `stats().heroShot`, `teleport`, `district`, `?quality/hud/mute/t/shot`, `View: Play`, `scripts/serve-out.mjs`, `/_next/static/...` paths, sanctuary teleport `[44, 5.2]`, `pngjs` + `@playwright/test` already in devDependencies, and all `public/` files export byte-identical (0 missing / 0 changed, 10.92 MB).

**Recommendation:** **do not merge PR #6 as-is.** Close it (or keep as a reference draft) and salvage into a fresh PR rebased on `2ed92ae` / tag `v1.0.0`, split into:

- **v1.0.x (low-risk docs/tests, no CI/architecture):** `docs/constitution.md`, `AGENTS.md`, `docs/architecture.md` (v1.0.0 content), `docs/pqf-operations.md`, `.github/pull_request_template.md`, normative gate matrix in `docs/quality-gates.md` aligned to current accepted budgets (historical results kept), hardware-protocol extension merged into the current doc, `scripts/pqf/core.mjs` + `budgets.json` (150/100/70 calls, 400k/250k/150k triangles) + `tests/pqf/core.test.mjs`, `.pqf` ignores, `quality.spec.ts` stale-artifact replacement, `pqf:test` script. Effort **S–M** (~0.5–1 day).
- **v1.1.0 (needs calibration + CI):** adapt `measure.mjs` (`intro=0`, `clock=golden&clockrate=0`, expanded v1.0.0 scenarios incl. Kingdom/Atlas/day-night/mobile landscape), re-pin `tests/baselines/manifest.json` to `2ed92ae`/`v1.0.0` with approved baseline PNGs and calibrated thresholds, per-tier budgets in `core.mjs`, `.github/workflows/quality.yml` PR CI (lint 26, typecheck, unit, pqf:test, E2E, perf, baseline capture, compare, artifacts), required status checks/branch protection (owner decision), `perf` naming + docs updates. Effort **M–L** (~1.5–2.5 days + CI calibration runs).
- **Drop:** PR's README rewrite, the M2-V3.3 baseline/scenario set, the stale PQF quality-gates section, the M2 architecture snapshot, the cosmetic `package.json` escape change.

---

## E. Technical debt, obsolete experimental code, unused assets, dependencies, documentation accuracy

**Method:** read-only scan of `public/` (236 files, 10,924,038 B), `package.json`, the import/runtime graph of `src/game`, `npm run lint`, `npm outdated`, `npm audit`, and a link/reference scan of 39 markdown files (41 local links, **0 broken relative links**). Evidence scripts and snapshots are in the Captain's artifacts.

### E1 — Unused dependencies · minor · verified defect · S

| Dependency | Version | Evidence | Action |
|---|---|---|---|
| `@react-three/drei` | 10.7.9 | only occurrence in the repo is `package.json:23`; no import in `src/`, `app/`, `scripts/`, `tools/`, `tests/` | remove; also remove from `README.md:127`, `docs/release-notes.md:105`, `docs/decisions.md:12` (D-002 title), `docs/superpowers/*` |
| `gsap` | 3.15.1 | no import anywhere; GreenSock "Standard 'no charge' license" (non-OSI) — the only non-OSI runtime dependency (A9) | remove |
| `@vitejs/plugin-react` | 6.4.0 | no Vite config, no import | remove |
| `jsdom` | 31.3.0 | `vitest.config.ts` sets `environment: 'node'`; no import | remove |
| `prettier` | 3.10.3 | no script, no CI step; `.prettierrc` is orphaned | remove dep + `.prettierrc`; remove from `README.md:127`, `docs/release-notes.md:105` |

Used and kept: `next`, `react`, `react-dom`, `three`, `@react-three/fiber`, `@react-three/postprocessing`, `postprocessing`, `zustand`; dev: `@playwright/test`, `@types/*`, `axe-core` (`tests/e2e/m6.spec.ts:5`), `eslint` + `eslint-config-next`, `pngjs` (tools + tests), `tsx` (scripts), `typescript`, `vitest`.

### E2 — Experimental `/v2/*` routes and the legacy V1 root `/` ship in the production build · minor · verified defect · M–L (Adam's decision)

`app/` has 13 content routes: `/v3/` (production), `/atlas/` + 5 rooms + `/atlas/journal/` (static), **`/` (legacy M1-R root via `GameLoader` → `PixelverseCanvas`)**, **`/v2/` hub + `/v2/a|b|c/` experiments**, plus 404, robots, sitemap, icon.

| Route | JS gzip | Notes |
|---|---:|---|
| `/` (legacy M1-R root) | 593.1 KB | 19 root-only files, 3,709 lines; 6.6 KB heavier than `/v3/` |
| `/v3/?quality=low` | **586.5 KB** | production (official `renders/m7/bundle.json`) |
| `/v2/` hub | 133.9 KB | no three.js |
| `/v2/a/` | 262.5 KB | 2D canvas variant still pulls three |
| `/v2/b/`, `/v2/c/` | 576.2 KB each | |
| `/atlas/` | 139.2 KB | static, no three.js |

- 15 JS chunks (327.0 KB raw / **109.2 KB gzip**) load only on the legacy root + `/v2/*`; 9 v2-only files (2,165 lines) + 19 root-only files (3,709 lines) + 9 shared root+v2 files (2,115 lines).
- **139 public files (4,191,897 B / 4.19 MB)** are not referenced by production `/v3/`: `public/models/v2/*` (20 files, 2.76 MB), `public/v2/a/*` (27 files, 0.33 MB), `public/v2/c/*` (3 files, 0.30 MB), debug-only `public/models/{bell_pavilion,inn}.glb` (0.17 MB, `?models=1` on root only), `public/art/*` except `trees.png` (14 files, 0.54 MB), `public/assets/textures/*` (73 files, 0.10 MB).
- The HUD "Compare" link (`V3HUD.tsx`) and the root page point at these routes.

**Impact:** larger build surface, 109 KB gzip of dead JS chunks, 4.19 MB of dead public assets, extra maintenance and audit surface. **Recommendation (Adam decides):** keep as documented historical compare pages; **remove from the production build in v1.1.0** (`/` → redirect to `/v3/`, drop `/v2/*`, `src/game/v2/*`, `public/v2/*`, `public/models/v2/*`, the Compare link) — or gate behind a build flag. Do not delete without Adam's confirmation: the compare pages are part of the project history.

### E3 — Unused assets · minor · verified defect · S

- **Truly dead V3 textures (2 files, 2,764 B):** `public/v3/textures/bark.png` (1,739 B — not in `V3_SET_MATERIALS`, no GLB uses `bark`, zero hits in `src/game/v3`; still generated by `tools/pixelart/v3plates.ts:1172`; dead `build_tree_broad`/`build_tree_pine` in `tools/blender/make_v3_set.py:977–1013` never called by `__main__`); `public/v3/textures/roof_thatch.png` (1,025 B — listed in `V3_SET_MATERIALS` at `V3Set.tsx:46` and fetched at runtime, but no v3 GLB uses material `roof_thatch`; also dead entries in `DOUBLE_SIDED` line 57, `CASTER_MATERIALS` line 64, `MEDIUM_CASTER_MATERIALS` line 66).
- **Legacy-only assets:** the 139 files / 4.19 MB listed in E2.
- **Verified fully used:** all 43 `public/models/v3/*.glb` (5.23 MB), all 20 `public/models/v2/*.glb`, all 22 `public/v2/a/props/*.png`, all 15 `public/art/*` (V3 uses `trees.png`), all 72 `public/assets/textures/*.png` + manifest, all 6 sprites + manifest, all 5 fonts + 4 OFL licence texts, both UI SVGs, `og-card.png`, `.nojekyll`.

### E4 — Lint warnings, stale perf test and the kit-barrel bundle leak · minor · verified defect · S

- **Lint:** `npm run lint` → 0 errors, **26 warnings**: 23 `@typescript-eslint/no-unused-vars` (e.g. `app/atlas/contact/page.tsx:5` `SITE_URL`, `app/atlas/page.tsx:5` `SITE_URL`, `scripts/measure-bundle.mjs:54` `gzipKB`, `src/game/scene/BuildingSprites.tsx:6` `sharedUniforms`, `src/game/scene/Foliage.tsx:4` `GLSL_COMMON`, `src/game/scene/World.tsx:12` `useGameStore`, `src/game/systems/GameSystems.tsx:57` `reducedMotion`, `src/game/ui/GameUI.tsx:153` `onCloseOverlay`, `src/game/v3/V3Kingdom.tsx:14,18` `KINGDOM_PAVILIONS`/`PavilionDef`, `src/game/world/kit/buildings.ts:17` `rotXZ`, `src/game/world/village/build.ts:28` `SPRITE_PIECES`, `tests/e2e/m4.spec.ts:1` `Page`, `tests/unit/camera.test.ts:5` `clamp`, `tools/pixelart/buildings.ts:54,343,1672`, `tools/pixelart/scene.ts:253`, `tools/pixelart/v3plates.ts:287`, `tools/textures/generate.ts:6,9,10`) + 3 `react-hooks/exhaustive-deps` (`src/game/scene/CloudSea.tsx:68`, `src/game/scene/PixelArt.tsx:316`, `src/game/systems/GameSystems.tsx:361`). Many point at dead imports/constants.
- **Stale perf test:** `tests/e2e/quality.spec.ts:86–102` still reads `renders/m1/perf.json` (M1 numbers: 43,417 tris, 105 calls) instead of a live V3 measurement — the exact stale-evidence failure mode PQF 1.0 targets (D1).
- **Kit-barrel bundle leak (contradicts D-018):** `src/game/v3/V3Foliage.tsx:7` imports `createGrassTuftGeometry` from the barrel `@/game/world/kit`; the barrel re-exports `./builder`, which value-imports `applyBoxUV`/`applyCylinderUV`/`applyPlaneUV` from `../materials`, so `materials.ts` lands in the `/v3/` route chunk `37hj3z-ovgagn.js` (8,137 B raw / 3.2 KB gz; the `materials.ts` portion is ~1.6 KB gz). `docs/decisions.md:167` (D-018) claims "The V3 route no longer loads `materials.ts` or `artData.ts`" — `artData.ts` is absent, `materials.ts` is back. Moving `createGrassTuftGeometry` (`kit/nature.ts:173–193`, pure THREE) to its own module and importing it directly saves ~1.6 KB gz and restores the invariant.
- **Dead exports in `src/game/v3`:** truly unused `V3_KINGDOM_MODEL_FILES` (`V3Set.tsx:24`), `RUNE_EFFECT_FRAMES` (`runeVfx.ts:330`), `V3_BRIDGE` (`layout.ts:104`); 11 exported-but-same-file-only values; 17 exported types unused outside their file. `src/game/theme/typography.ts` (69 lines) is only imported by `tools/identity/render.ts:13` (not in the app runtime).

### E5 — Documentation accuracy · minor · verified defect · S–M

**Verified accurate:** 0 broken relative markdown links (39 files, 41 local links); `docs/release-notes.md` numbers (257 unit / 61 E2E, 586.5 / 139.2 KB, 16 routes, 27 captures); README live URL; `docs/deploy.md` counts (`~/.capy` 22 files, `pvscratch` 10 files); content flags/counts; `docs/quality-gates.md` M5/M6/M7 numbers; provenance font size and v2/c size; the four OFL licence files.

**Defects (all verified against the current tree / `renders/m6/perf.json` / `renders/m7/`; ✓ = fixed in this PR):**

| Doc:line | Claim | Actual |
|---|---|---|
| `renders/PIXE-2/...` | 48 occurrences in 18 tracked files (docs, reports, rubrics) | directory does not exist in the repo (it is the Captain's artifacts path) |
| `renders/**/*.png` names | 320 `.png` references across 12 docs where the committed files are `.jpg` (or were reviewer scratch files never committed) | historical rubrics/reports |
| `reports/m6-v3-qa.md:264` | `renders/m6/mobile-journal-dpr1.png` | missing; actual files are `renders/m6/mobile-{portrait,landscape}-{play,journal}.png` |
| `docs/quality-gates.md:79` | evidence `mobile-audit.json` | not in the repo (scratch only) |
| `renders/m6/visual-regression.json` | 27 `baselinePng` values start with `.capy/...` (one full worktree path + jam id at line 483) | internal paths, not repo-relative |
| ✓ `docs/m1-v3-hardware-verification.md:38–44` | "Current status" numbers: high 431.2 / 553.2 / 555.0 ms, 77–110 calls, 126,971–136,573 tris, benchmark 1.65 / 1.72 / 2.31 s, mobile 14.9 fps portrait | contradicts `renders/m6/perf.json`: high 596 / 683.7 / 666.3 ms, calls 77–139, tris 126,971–138,447, benchmark load 1,764 / 1,696 / 1,963 ms, mobileLow 16.2 fps portrait / 11.9 landscape — fixed in this PR |
| ✓ `docs/m1-v3-hardware-verification.md:44` | "the lazy `V3Kingdom`/`V3Sanctuary` modules unmount when the traveler is far away" | false: they stay mounted, hidden via `visible={near}` (M6 soak fix, `docs/decisions.md:341`) — fixed in this PR |
| ✓ `docs/m1-v3-hardware-verification.md:9` | low tier "5 point lights, 320 grass tufts" | low: 5 village / 2 sanctuary / 2 kingdom lights (`SceneV3.tsx:806–816`), 180 grass tufts (`V3Foliage.tsx:148`) — fixed in this PR |
| `docs/backlog.md:61` | "Headroom targets: game 586.0 KB vs 540 KB" | M6 number; M7 is 586.5 KB (the table at line 11 is correct) |
| `docs/backlog.md:32–35` | M7 evaluation says lazy-loading the Kingdom/Sanctuary gameplay modules "would change the boot sequence" | contradicts lines 21–23: `V3Kingdom`/`V3Sanctuary` already load lazily behind `useDistrictNear` since M5; the remaining levers are the post stack and terrain/foliage shader modules |
| `docs/decisions.md:152–160` | Known Limitations: "Blender is not installed", "all personal content is placeholder", "visual quality gate is not met … 4–6/10", "Mobile Low tier runs at 4.0 FPS" | stale: Blender 5.0.1 built the v2/v3 models; Demonstration content; M4–M6 scored 8.6+; mobile-low proxy 16.2 / 11.9 fps |
| `docs/decisions.md:167` | D-018 "The V3 route no longer loads `materials.ts` or `artData.ts`" | `materials.ts` is back via the kit barrel (E4) |
| `docs/decisions.md:311` vs `:314` | D-027 22 vs 26 pre-existing warnings | contradictory; current 26 |
| `docs/decisions.md:353`, `docs/deploy.md:156` | commit authors `Capy` 65, `daniam-id` 10 | `git log --all` shows **66** and **11** |
| `docs/decisions.md:145,173,355,357`, `docs/deploy.md:47`, `docs/quality-gates.md:100` | "Tunnels are Cloudflare quick tunnels…", "public preview …", "preview re-synced in place", "the workflow is inert until Pages is enabled", "preview URL in the artifacts report" | stale after the live deploy: the site is live at https://daniam-id.github.io/pixelverse/ (HTTP 200, Actions run `52256882671` success); the tunnels are retired |
| `docs/quality-gates.md` | headings M1, M2, M4, M5, M6, M7 | **no M3 gate section** (M3-V3 / M3-V3.1 results live only in reports/decisions) |
| `docs/quality-gates.md:25` | M1 assets 1.11 MB "(textures 564 KB, art 628 KB, models 172 KB, fonts 200 KB, sprites 196 KB)" | breakdown sums to 1,760 KB vs stated 1.11 MB (`renders/m1/bundle-size.json` `assetsBytes` 1,105,889) |
| `docs/quality-gates.md:41` | M2 "not re-scored for M2; M1-R gate not met … Subagent 20 queued, not returned" | stale: M2-V3 scored 8.44–8.68 |
| `docs/quality-gates.md:49` vs `:63` | M4 22 pre-existing warnings vs M5 "26 warnings (M4 baseline)" | contradictory; current 26 |
| `docs/visual-identity.md:201` | wordmark viewBox "750×168" | actual SVG `viewBox="0 0 710 168"` |
| `docs/visual-identity.md:220,520,543` | `fonts.css` "declares `@font-face` rules"; "ready to import from `app/globals.css` … left to the integration pass" | stale: `@font-face` moved to an inline `<style>` in `app/layout.tsx` via `asset()` (D-030); `fonts.css` holds `:root` vars only and is imported by `app/globals.css:1` |
| `docs/asset-provenance.md:56–65` | "## Rules" at line 56 followed by M1-V3 table rows at 61–65 | broken markdown: rows after the Rules section with no table header |
| `docs/asset-provenance.md` | missing rows for M3 Project Kingdom (14 GLBs `kingdom_*.glb` + `journey_tower.glb`, 1,466.9 KB; `courtyard.png`; M3 runtime/renders), M4 `public/atlas/og-card.png` (350,110 B), M7 `public/.nojekyll` | `grep kingdom_|journey_tower|og-card|nojekyll|courtyard` → 0 hits |
| `docs/asset-provenance.md:9,27,61–63` | buildings.png "104 KB"; v2/a "400 KB total"; v3 plates "350 KB total"; v3 textures "20 set albedos … ≈40 KB total" (lists `bark`); M1-V3 set "18 GLB models, 38.6k triangles, 2.8 MB" | actual: 97,079 B; 325,726 B; 627,697 B; 30 textures 64,145 B (`bark` unused); 43 GLBs, 71,330 tris, 5,228,444 B |
| `docs/asset-provenance.md:15` | audio "16-bar theme + ambient bed + 10 SFX" | 3 themes + night layer + 20 SFX |
| `docs/asset-provenance.md:25` | "Placeholder content" row | stale wording ("Demonstration content") |
| ✓ `docs/content-intake.md:5–8` | "Everything a visitor reads on the Atlas and in the world comes from typed data in `src/content/`. No component holds copy of its own … Nothing in the scene, the Atlas, the Journal or the field journal needs code changes" | false for world copy hardcoded in `src/game/v3/layout.ts` (`V3_INTERACTABLES` bodies), `src/game/world/{sanctuary,kingdom}/layout.ts`, `V3Help.tsx`, `V3Intro.tsx`, `V3HUD.tsx`, Atlas page headings — fixed in this PR (claim scoped to the five portfolio rooms + field journal; world copy named) |
| ✓ `docs/content-intake.md:104` | "`src/content/atlas.ts` — the six Atlas rooms" | `ATLAS_SECTIONS` has **5** entries (profile, projects, skills, experience, contact); the journal is separate — fixed in this PR |
| `README.md:73` | `app/` "Next.js App Router: / (V2 root)" | `/` is the legacy M1-R root (`PixelverseCanvas`); `/v2/` is the hub |
| `README.md:102`, `docs/release-notes.md:50` | "assets 9.97 MB" | `renders/m6/perf.json` `totalBytes` 9,966,309 is a defined subset (assets + fonts + art + models + v3); `public/` total is 10.92 MB (236 files) — label the subset |
| `docs/release-notes.md:48` vs `:29` | "7 Atlas rooms" vs "six rooms + field journal" | both describe 7 Atlas pages (cover + 5 rooms + journal); wording inconsistent |
| `docs/superpowers/*` | M1 spec/plan (2 files, 52 KB): fov 30–35°, "Rejected: Blender-modeled assets", Drei/GSAP/Prettier, planned files that do not exist (`Waterfall.tsx`, `DistantIsles.tsx`, `layout.test.ts`, `interaction.ts`, `Player.tsx`, `HUD.tsx`, `DialogueBox.tsx`, `HelpPanel.tsx`) | stale M1 planning docs; final build uses Blender models, fov 38, no Drei/GSAP/Prettier |

### E6 — Dependency refresh · polish · recommendation · M

`npm outdated`: `three` 0.187.0 → 0.188.0, `@types/three` 0.187.0 → 0.188.0, `eslint` 9.39.5 → 10.17.0, `typescript` 6.0.3 → 7.1.2, `@types/node` 24.19.5 → 26.6.12. `npm audit` (all and `--omit=dev`): **0 vulnerabilities**. Recommendation: keep the pinned versions for v1.0.x; evaluate `three` 0.188 + `@types/three` in v1.1.0 with the visual-regression gate; treat `eslint` 10, `typescript` 7 and `@types/node` 26 as separate major upgrades.

### E7 — Repository size · polish · recommendation · M

`renders/` is 144 MB / 316 tracked files; `git count-objects -vH` → pack 612.94 MiB; GitHub reports 363 MB. Recommendation (v1.1.0): consider Git LFS or pruning future evidence; no history rewrite.

### E8 — Dead code in `src/game/v3` and tools · polish · verified defect · S

Truly unused exports: `V3_KINGDOM_MODEL_FILES` (`V3Set.tsx:24`), `RUNE_EFFECT_FRAMES` (`runeVfx.ts:330`), `V3_BRIDGE` (`layout.ts:104`); 11 exported-but-same-file-only values (`V3_MODEL_FILES`, `districtOfModel`, `V3_DISTRICT_FILES`, `V3_CORE_MODEL_FILES`, `V3_SET_MATERIALS`, `V3SetGroup`, `placementGroup`, `activeSetGroup`, `dioramaSpot`, `waystoneById`, `v3NavGrid`); 17 exported types unused outside their file; `tools/blender/make_v3_set.py` `build_tree_broad`/`build_tree_pine`; `tools/pixelart/v3plates.ts:1172` `bark`; `src/game/theme/typography.ts` only used by `tools/identity/render.ts`.

---

## F. Audio quality & overall player experience

**Method:** offline render of every SFX and the music mix through the real Web Audio graph (`audio-levels.ts`, OfflineAudioContext), live audio checks in `live-e2e.mjs`, and a fresh-eyes playthrough of the live site (boot → intro → movement → interactions → Journal/Help/Atlas → Project Kingdom → fast travel → mobile). Raw output in `renders/PIXE-2/audit-v1.0.0/audio-levels.txt`.

### F1 — Mute and volume are not persisted across reloads · minor · verified defect · S

`src/game/audio/engine.ts:59–60` keeps `muted` and `volume` in memory; the only `localStorage` keys in the V3 app are `pv-intro-seen` (`V3Game.tsx:16`) and the HUD hints key (`V3HUD.tsx:40`). A visitor who mutes the game and reloads gets sound again (until the next gesture unlocks it). `?mute=1` works as a boot override. **Recommendation:** persist `muted` (and `volume` if a slider is added) under a `pv-audio` key, read it at boot, and keep `?mute=1` as an override.

### F2 — Audio has never been auditioned by ear; no automated level/clipping gate · minor · unverified assumption · S (Adam)

Offline render of the real graph: **20 SFX**, peak amplitudes 0.075 (gust, quietest) to 0.274 (bell, loudest), **0 clipped samples**; music mix master 0.8, musicBus 0.7, ambientBus 0.5, sfxBus 0.8, compressor threshold −10 dB, ratio 3. The numbers show healthy headroom and no clipping, but "sounds good" (timbre, mix balance, loop seams, night layer) can only be judged by listening. **Recommendation:** Adam runs the listening checklist below (F3); optionally add a CI check that renders the mix offline and asserts peak ≤ 0.9 and 0 clipped samples.

### F3 — Listening checklist for Adam · polish · recommendation · S

1. `/v3/?intro=0` — theme `origin-village` starts after the first click/keypress; mute/unmute toggles cleanly (no click/pop).
2. Walk village → sanctuary → kingdom: theme changes, ambient bed, bell (loudest SFX), gust (quietest), footsteps, waystone, journal/help/atlas open sounds.
3. Let the day/night clock reach dusk/night (`?clock=golden` or wait): night layer mixes in; check the loop seam.
4. Mobile 390×844: audio unlocks on first touch; mute button reachable; no clipping at full volume.
5. `?reduced=1`: audio still plays; no motion-only cues.
6. Verdict per item: keep / adjust level / replace.

### F4 — No volume slider in the V3 HUD · polish · recommendation · S

The HUD has a mute toggle only (`V3HUD.tsx:268–272`); `engine.setVolume()` exists but nothing in the UI calls it. **Recommendation:** keep mute-only for v1.0.x (it is the accessible minimum); add a volume slider in v1.1.0 if Adam wants one.

### F5 — Fresh-eyes playthrough notes · polish · recommendation · S

The live playthrough (B7) found the flow complete and coherent: boot → intro (skip works, no Atlas link inside the intro) → HUD → movement (WASD + click/tap-to-move) → bell/Elder dialogue → Journal (J) / Help (H) / Atlas (M) with Esc → Project Kingdom pavilion panel with the "Demonstration case study" chip → fast travel via the kingdom waystone → mobile joystick + USE. Notes: (1) the "Compare" HUD link points at the legacy `/v2/` experiments (E2) — consider hiding it in v1.1.0; (2) the skip link ("Skip the island — open the Atlas") is the first focusable element, which is good for keyboard users; (3) the project panel's demo chip is clear and readable at 5.84–7.48:1 contrast.

---

## G. Findings register

| ID | Area | Severity | Type | Effort | Status |
|---|---|---|---|---|---|
| A1 | Security — GitHub scanning/Dependabot | major | verified defect | S | open — owner action |
| A2 | Security — branch/tag protection | major | verified defect | S | open — owner action |
| A3 | Security — workflow least-privilege & pinning | major | verified defect | S | open — v1.0.x fix |
| A4 | Repo metadata | polish | recommendation | S | open |
| A5 | Stale branches | polish | recommendation | S | open — Adam's call |
| A6 | Local handoff ref | — | verified pass | — | pass (not on remote) |
| A7 | Internal info public | minor | verified defect | M | open (tunnel URLs fixed in this PR) |
| A8 | Licensing — no LICENSE | major | verified defect | S | open — Adam's decision |
| A9 | Third-party notices / gsap | minor | verified defect | S | open |
| A10 | Asset provenance accuracy | minor | verified defect | S | open |
| A11 | Secret scan | — | verified pass | — | pass |
| A12 | Failing workflow from PR #6 | minor | verified defect | S | open (close PR #6) |
| B1 | SEO — canonical/titles | minor | verified defect | S | open |
| B2 | SEO — robots.txt at subpath | minor | verified defect | S | open |
| B3 | Caching — max-age=600 | minor | verified defect | S | open (host limitation) |
| B4 | Browser compatibility | minor | unverified assumption | S | open — Adam hardware pass |
| B5 | SEO — JSON-LD | polish | recommendation | S | open |
| B6 | Deploy rollback (tag policy) | minor | verified defect | S | docs fixed in this PR; tag policy optional |
| B7 | Live functional | — | verified pass | — | pass (54/61 + 12/12) |
| B8 | Accessibility live | — | verified pass | — | pass (axe 0, contrast ≥ 5.28:1, keyboard) |
| B9 | Responsive live | — | verified pass | — | pass (6/6) |
| B10 | Headers/404/OG | — | verified pass | — | pass |
| C1 | Hardware perf | minor | unverified assumption | S | open — Adam hardware pass |
| C2 | Bundle headroom | minor | verified defect | L | open |
| C3 | Live bundle | — | verified pass | — | pass |
| C4 | `?perf=1` overlay live | — | verified pass | — | pass |
| C5 | 150 s soak | — | verified pass | — | pass |
| D1 | PQF 1.0 / PR #6 | major | verified defect | M–L | open — Adam's decision |
| E1 | Unused dependencies | minor | verified defect | S | open |
| E2 | Legacy `/` + `/v2/*` routes | minor | verified defect | M | open — Adam's decision |
| E3 | Unused assets | minor | verified defect | S | open |
| E4 | Lint / stale test / kit-barrel leak | minor | verified defect | S | open |
| E5 | Docs accuracy | minor | verified defect | S–M | open (content-intake, hardware doc, deploy.md, release-notes fixed in this PR) |
| E6 | Dependency refresh | polish | recommendation | M | open |
| E7 | Repository size | polish | recommendation | M | open |
| E8 | Dead code | polish | verified defect | S | open |
| F1 | Audio persistence | minor | verified defect | S | open |
| F2 | Audio by ear | minor | unverified assumption | S | open — Adam listening pass |
| F3 | Listening checklist | polish | recommendation | S | provided in §F |
| F4 | Volume slider | polish | recommendation | S | open |
| F5 | Playthrough notes | polish | recommendation | S | provided in §F |

**Totals:** 5 major · 18 minor · 9 polish findings; 9 verified passes. No blockers.

---

## H. Decisions for Adam

| # | Decision | Options | Recommendation |
|---|---|---|---|
| 1 | **Licence (A8)** | (a) MIT for code + CC BY 4.0 for art/portfolio copy; (b) MIT for code + CC BY-NC-SA 4.0 for art/copy; (c) all rights reserved (no LICENSE) | (a) or (b) — add root `LICENSE`, `"license"` in `package.json`, align `docs/asset-provenance.md` |
| 2 | **PQF 1.0 / PR #6 (D1)** | (a) close PR #6 and salvage into a fresh PR split v1.0.x docs/tests + v1.1.0 CI/baseline; (b) keep PR #6 as a reference draft; (c) merge as-is | (a) — PR #6 conflicts with `main`, its CI fails on the 150k triangle budget, and its baseline is five milestones stale |
| 3 | **Legacy routes (E2)** | (a) remove `/` legacy root + `/v2/*` from the production build in v1.1.0 (`/` → redirect to `/v3/`); (b) keep as documented compare pages | (a) in v1.1.0 — saves 109.2 KB gzip JS + 4.19 MB public assets and removes the Compare link |
| 4 | **Internal process references (A7)** | (a) sanitize `renders/m6/visual-regression.json` (27 `.capy/...` paths), `renders/PIXE-2/...` refs and `docs/superpowers/`; (b) keep as honest process evidence | (a) for the machine paths; keep `docs/superpowers/` as design history if you like |
| 5 | **Repo hardening (A1, A2, A5, A12)** | enable secret scanning + push protection + Dependabot; ruleset on `main` (require PR, block force-push/delete) + tag ruleset `v*`; archive/delete merged milestone branches; close PR #6 | all yes — free for public repos, no downside |
| 6 | **Real-hardware + audio pass (C1, B4, F2)** | run `docs/m1-v3-hardware-verification.md` on a laptop and phone (Chrome/Firefox/Safari) and the §F listening checklist; send results back | yes — the only unverified items left |
| 7 | **Tag deploy policy (B6)** | add `v*` tag policy to the `github-pages` environment so `gh workflow run pages.yml --ref v1.0.0` works; or rely on re-run/revert on `main` | optional — the verified rollback path (re-run last known-good run on `main`) works without it |

---

## I. Evidence index

Raw evidence lives in the Captain's artifacts under `renders/PIXE-2/audit-v1.0.0/` (copied from `~/.capy/work/pvscratch/`):

| File | What it shows |
|---|---|
| `live-verify.json` | 9 live routes: status, titles, canonical/OG/Twitter, skip/Atlas links, console errors, failed/outside requests |
| `live-e2e.json` | 12 direct live E2E checks (boot, movement, interactions, journal/help/atlas, project panel, fast travel, audio, reduced motion, mobile, perf overlay, atlas, 404) |
| `live-perf.json` | live bundle gzip (586.5 / 139.2 KB), `?perf=1` overlay high/medium/low/mobile-low, 150 s soak samples |
| `live-responsive.json` | 6 viewports × game/atlas/profile/root: overflow, canvas, offscreen HUD, joystick/USE visibility, errors |
| `live-firefox.json` | Firefox: static pages pass; game pages blocked by headless WebGL (`AllowWebgl2:false`) |
| `axe-audit.json` | axe-core 4.14.1: 0 violations across 20 live states/pages |
| `keyboard-audit.json` | live keyboard/focus audit: skip link, traps, Esc, return focus, canvas semantics |
| `contrast-check.json` | live manual contrast: 37 checks, min 5.28:1, 0 fails |
| `audio-levels.txt` | offline Web Audio render: 20 SFX peaks, 0 clipped samples, mix buses/compressor |
| `pqf-analysis.md` | full PQF 1.0 / PR #6 analysis (diff, CI log, budgets, baseline, salvage plan) |
| `debt-analysis.md` | full technical-debt scan (unused deps/assets/exports, routes, lint, docs accuracy) |
| `audit-run.log` | timestamps and exit codes of the live audit batch |

Repo-side evidence: `renders/m6/perf.json`, `renders/m6/axe-audit.json` (M6 baseline), `renders/m7/bundle.json`, `renders/m7/subpath-verify.json`, `renders/m7/live-verify.json`, `reports/post-release-audit-v1.0.0.md` (this report), `docs/stabilization-plan.md`.

---

## J. Docs URL sweep & tunnel retirement

- **Sweep:** all 4 ephemeral `*.trycloudflare.com` hosts (42 occurrences in 19 tracked files at `2ed92ae` — docs, reports, renders rubrics) were rewritten to the canonical live URL `https://daniam-id.github.io/pixelverse`. Env tables in `docs/deploy.md`, `docs/release-notes.md` and `README.md` now use local origin examples (`http://localhost:3000` / `http://127.0.0.1:4399`) and `NEXT_PUBLIC_SITE_URL` values without a trailing slash. `docs/deploy.md`'s secret-scan table records the sweep and the retirement.
- **Remaining mentions:** `git grep trycloudflare` after the sweep → only prose: `docs/decisions.md:353` (historical D-030 text), `docs/deploy.md:163` (secret-scan table row), `docs/stabilization-plan.md` (S4 acceptance line) and this report. The old URLs remain in git history (ephemeral, dead, no secrets) — no history rewrite.
- **Tunnel retirement:** the preview tunnel (`cloudflared tunnel --url http://127.0.0.1:4411`, pid 820080) and its static server (`serve-dir.mjs …/v3-out 4411`, pid 819869) were stopped; port 4411 is no longer listening. The audit's live-content proxy (`live-proxy.mjs` on 4455, pid 2793703) was stopped too; port 4455 is no longer listening. Unrelated preview servers on 4402/4403/4410 and the machine's system cloudflared were left untouched.
- **Docs updated in this PR:** `docs/deploy.md` (rollback procedure verified by drill, Node 20 deprecation note, secret-scan table), `docs/release-notes.md` (rollback paragraph), `docs/m1-v3-hardware-verification.md` (accurate M6 numbers, "stay mounted, hidden" fix, light/tuft counts, "Running the hardware pass (Adam)"), `docs/content-intake.md` (false "everything comes from `src/content/`" and "six Atlas rooms" claims corrected), `docs/stabilization-plan.md` (new), plus the URL sweep across 19 files.
