# PIXELVERSE — Release notes

**Version:** v1.0.1 · **Release date:** 2026-12-29 · **Previous release:** v1.0.0 (2026-12-28, immutable baseline tag) · **Live site:** https://daniam-id.github.io/pixelverse/ (GitHub Pages, project subpath `/pixelverse/`)

> **Every adventure tells a story.**

PIXELVERSE is a handcrafted HD-2D interactive portfolio world: a small archipelago above a sea of clouds, built as a playable indie RPG. It is Adam Dani's portfolio, but nothing about it reads like a résumé — you walk the island, ring the bell, wake the runes, and the projects are pavilions you can step into.

## What changed in v1.0.1 (2026-12-29)

v1.0.1 is a patch release: the post-release stabilization work (S0–S7) and repository hardening. **No new features, no visual identity, gameplay, art or budget changes** — the v1.0.0 feature set below is unchanged. Hard limits stay: game ≤ 600 KB gzip, Atlas ≤ 150 KB gzip, draw calls 150 / 100 / 70, triangles 400k / 250k / 150k, textures ≤ 120, runtime assets ≤ 30 MiB.

| Item | What changed |
|---|---|
| **S0 — post-release audit** | `reports/post-release-audit-v1.0.0.md` and `docs/stabilization-plan.md`; 42 `*.trycloudflare.com` URLs in 19 tracked files rewritten to `https://daniam-id.github.io/pixelverse` and the tunnel retired; rollback drill on v1.0.0 verified (re-running the last known-good Pages run succeeded; tag deploy rejected by the `github-pages` environment policy); GitHub Release `v1.0.0` created from the existing annotated tag (tag object unchanged); hardware-verification and content-intake docs corrected. |
| **S1 — workflow hardening** | `.github/workflows/pages.yml`: least-privilege job permissions (`contents: read` for build; `pages: write` + `id-token: write` for deploy only), SHA-pinned actions (checkout v7.0.1, setup-node v7.2.0, upload-pages-artifact v5.0.1 with `include-hidden-files: true` so `out/.nojekyll` ships, deploy-pages v5.0.1), `persist-credentials: false`. |
| **S2 — licensing & provenance** | `LICENSE` (MIT, code), `LICENSE-CONTENT` (CC BY-NC-SA 4.0, art and portfolio copy, with the full legal code), `package.json` `"license": "MIT"`, `THIRD_PARTY_NOTICES.md` (MIT runtime packages, Zlib postprocessing, OFL fonts, dev tools), `docs/asset-provenance.md` rewritten (57-row table, M3–M7 rows, corrected sizes: buildings 97,079 B, v2/a 325,726 B, v3 plates 627,697 B, 30 textures 64,145 B, 43 GLBs / 71,330 triangles / 5,228,444 B, 3 themes + 20 SFX), README licence bullet. |
| **S3 — dependency, asset & lint cleanup** | Removed unused `gsap`, `@react-three/drei`, `jsdom`, `@vitejs/plugin-react` and `prettier` (+ `.prettierrc`); lockfile regenerated (404 packages); removed dead V3 textures `bark.png` and `roof_thatch.png` with their generators; `createGrassTuftGeometry` moved to `src/game/world/kit/grassTuft.ts`; all 26 ESLint warnings fixed (**lint 0 errors / 0 warnings**); base-path-aware E2E (`tests/e2e/basePath.ts`, `PW_BASE_PATH`); stale `renders/m1/perf.json` test replaced with a V3 low-tier budget test. **Game bundle 581.9 KB gzip** (from 586.5 KB, −4.6 KB), returning 579.4 KB, Atlas 139.2 KB (worst route unchanged). |
| **S4 — docs & evidence hygiene** | `renders/m6/visual-regression.json` paths and 23 markdown files rewritten to repo-relative paths; stale docs corrected (backlog, decisions, quality gates, visual identity, deploy, README, release notes); M3 gate and S0 audit gate sections added; 48 local links, 0 broken. |
| **S5 — SEO & metadata** | Canonical links on `/`, `/v3/`, `/v2/`, `/v2/a|b|c`; unique titles and descriptions for the three `/v2` experiment rooms; `Person` + `WebSite` JSON-LD; emitted only when `NEXT_PUBLIC_SITE_URL` is set (the Pages build sets it); `docs/deploy.md` robots.txt project-site note, cache-control note and post-deploy checklist items. |
| **S6 — PQF 1.0 salvage (docs/tests)** | `docs/constitution.md` (10 principles), `AGENTS.md`, `docs/architecture.md`, `docs/pqf-operations.md`, `.github/pull_request_template.md`, the normative gate matrix in `docs/quality-gates.md`, `scripts/pqf/budgets.json` (150/100/70 draw calls, 400k/250k/150k triangles, 120 textures, 600 KiB game JS, 150 KiB Atlas JS, 30 MiB runtime assets), `scripts/pqf/core.mjs` + `tests/pqf/core.test.mjs` (`npm run pqf:test`), `.pqf/` ignore. |
| **S7 — automated quality enforcement** | `.github/workflows/quality.yml` runs on every pull request (single job/check `quality`, 30-minute timeout, `contents: read`, SHA-pinned actions, npm + Playwright caches, concurrency cancel-in-progress): typecheck, lint 0/0, unit 257, PQF 10, root build, bundle budget gate (`npm run pqf:bundle`: game ≤ 600 KiB, Atlas ≤ 150 KiB, no three.js in the Atlas), root E2E 61, subpath build + `verify:subpath`, subpath E2E 24 (`PW_BASE_PATH=/pixelverse`). Adds `scripts/pqf/check-bundle.mjs`, `playwright.subpath.config.ts`, `BASE_PATH` support in `scripts/serve-out.mjs`, a `verify-subpath.mjs` settle fix, and documents what is automated vs manual. |
| **Repository hardening** | Secret scanning, push protection, Dependabot alerts and security updates; rulesets `protect-main` (deletion, non-fast-forward, PR-only, **required `quality` status check** with strict up-to-date policy and no bypass actors) and `protect-release-tags` (`refs/tags/v*`); Actions `sha_pinning_required: true`; default workflow permissions `read`; `can_approve_pull_request_reviews: false`; homepage, description and topics; PR #6 closed. |

**Release baseline and rollback.** `v1.0.0` stays the immutable baseline tag (`bda19d8e` → `2ed92ae`). v1.0.1 is the current production version (`main` `d3a36d8`, deploy run `52442508365`, verified live on 2026-12-29). The rollback target is the last verified deployment — the v1.0.0 deploy on `main` `2ed92ae`, run `52256882671` (re-run verified success on 2026-12-28): re-run that run on `main` or revert `main` to the previous good commit; tag deploy still needs a `v*` policy on the `github-pages` environment (not enabled). No rollback drill has been run against v1.0.1. Procedure in [`docs/deploy.md`](deploy.md).

**Known limitations (unchanged).** Real-GPU frame rate is unverified (SwiftShader proxies only); audio has not been auditioned by ear; every sample section is labelled Demonstration content until real content arrives; the bundle headroom targets (540 KB game / 135 KB Atlas gzip) are still above target — game 581.9 KB, Atlas 139.2 KB — while the hard limits (600 / 150 KB) pass.

**Verification.** The v1.0.1 release PR's `quality` workflow run is green on the final head (typecheck, lint 0/0, unit 257, PQF 10, root build, bundle 581.9 / 139.2 KB, root E2E 61, subpath build + `verify:subpath`, subpath E2E 24); the annotated tag `v1.0.1` was created on the merged `main` commit (`d3a36d8`) after Adam's merge approval, the Pages deploy run `52442508365` on that commit succeeded, and the live site was verified on 2026-12-29 (17 routes/static files 200, branded 404, canonical + JSON-LD, 7 pages in Chromium with 0 console errors / 0 failed requests / 0 requests outside `/pixelverse/`).

## Two doors

| Door | Where | What it is |
|---|---|---|
| **Adventure Mode** | `/v3/` | The playable island: Origin Village, the Skill Sanctuary, the cliff stair, the gorge bridge and Project Kingdom, with a living day/night clock, the Lantern Tide, the beacon path, keepsakes, discoveries, threads, the Journal and live-synthesised audio. WebGL + keyboard/touch. |
| **Atlas Quick Access Mode** | `/atlas/` | The quiet door: a parchment map room with Profile, Projects, Skills, Experience, Contact and the Field journal. Static HTML, readable in seconds, no WebGL, works with JavaScript off. |

The two doors link to each other everywhere: the game's skip link, HUD, Help panel, Atlas overlay and Journal open the Atlas; every Atlas room has an "Enter the world" link back to the island.

## Milestone history and blind scores

Every milestone was reviewed by a fresh, blind reviewer against a rubric written for that milestone; the scores below are the approved review heads.

| Milestone | What it delivered | Blind review |
|---|---|---|
| **M1 — Visual benchmark** | Origin Village benchmark scene, pixel-art pipeline, audio engine, HUD, mobile controls | Five blind rounds; round 5 scored 5 / 6 / 4 / 7 / 6 / 7 / 7 / 8 / 7 / 5, premium test **NO** — gate not met. M1-R reconstruction (hand-authored pixel-art village in 3D space) scored 50/100 → 56/100, premium **NO** — gate not met. |
| **M1-V2 — Pipeline experiments** | Three playable takes on the village green: A hand-painted 2D, B handcrafted 3D, C hybrid 2.5D | A **8.4** / C **7.1** / B **6.3** (Subagent 21) |
| **M1-V3 — Art-first HD-2D hybrid** | C's 3D foundation + A's painted art, toon-shaded and merged by material | **8.4** → V3.1 **8.56** → V3.2 **8.68** |
| **M2 — Skill Sanctuary** | East-cliff plateau district, six runes, constellation, blue-hour score | M2-V3 **8.61** → V3.1 **8.54** → V3.2 **8.44** → V3.3 **8.57** (premium 8.5, approve with minor fixes) |
| **M3 — Project Kingdom** | Gate, bridge, great hall, three project pavilions with dioramas, herald, lookout, Journey Tower | M3-V3 **8.34** → V3.1 **8.53** → release-readiness head **8.60** (premium 8.5, approve with minor fixes) |
| **M4 — The Cloud Parting, onboarding and the Atlas** | Opening cinematic, intro skip, the Atlas (six rooms + field journal), in-game Atlas overlay, Help panel | **8.62** overall, Atlas **8.50** (approve with minor fixes) |
| **M5 — The living world** | Ten-minute day/night clock, Lantern Tide, beacon path, keepsakes, discoveries, threads, chests, fast travel, crystal puzzle, sky-garden, night stranger, Journal, audio night mix | **8.62** (approve with minor fixes) |
| **M6 — QA pass** | Accessibility, mobile, performance, visual regression, real-content readiness; one fresh independent review of the whole product | Whole-product **8.6** (M5 8.62), QA criteria avg **8.1** (accessibility 7.3, mobile 8.7, performance 8.8, visual regression 8.0, content readiness 7.6, functional 8.1); verdict request changes — 0 blocker, 3 major, 6 minor; all nine defects fixed and re-verified |
| **M7 — Polish and ship** | Release notes, README, GitHub Pages deploy (subpath `/pixelverse/`), 404/robots/sitemap, secret scan, rollback procedure, tag `v1.0.0` | This release |

## What is in v1.0.0 (unchanged in v1.0.1)

**The island**
- **Origin Village** — the bell pavilion, the inn, the Elder's house, the windmill, the well, the signpost, the villagers, the stream and the overlook.
- **The Skill Sanctuary** — a raised stone terrace on the east cliff reached by the cliff stair: six rune stones (Light, Motion, Sound, Weather, Making, Gravity), the Keeper's hut, the ruined arch, the spring and waterfall, the sky-garden behind the waterfall, and the constellation that wakes when all six runes are lit.
- **Project Kingdom** — the gorge bridge, the gatehouse, the great hall, the banner terrace, the three project pavilions (Atlas Engine, Lantern Forge, Star Orrery) with their live miniatures and inspection panels, the herald, the lookout and the Journey Tower.
- **The living world** — a ten-minute island day (`?clock=golden|dusk|night|dawn|day`, `?clockrate=0` to freeze): sun, fog, sky veil, lanterns, windows, fireflies, NPC schedules and the music night mix all follow one clock. At dusk the Lantern Tide lights the village lamps in a wave; at night the beacon path reveals itself from the lookout.
- **Keepsakes, discoveries and threads** — 10 keepsakes, 14 discoveries and 4 light threads that tick off as you walk; nothing can be failed. 5 chests, 4 waystones with fast travel from the Journal, the Keeper's Song crystal puzzle, the sky-garden and the night stranger.
- **The Journal (J)** — Keepsakes / Discoveries / Threads / Travel tabs, a "new since last opened" badge, keyboard operable with a focus trap.
- **Audio** — live Web Audio synthesis, no audio files: 20 SFX, three location themes (Origin Village, Sanctuary, Kingdom), a night layer and instrument mix, mute and volume controls. Unlocks on the first gesture.
- **The Atlas** — `/atlas/` cover, `/atlas/profile/`, `/atlas/projects/`, `/atlas/skills/`, `/atlas/experience/`, `/atlas/contact/` and `/atlas/journal/`; static parchment pages with the island chart, readable without JavaScript; the same typed content as the in-game Atlas overlay (M) and project panels.
- **The V2 experiments** — `/v2/` keeps the three M1-V2 pipeline experiments (A 2D, B 3D, C hybrid) as a compare page linked from the HUD.

**Quality**
- **Accessibility** — axe-core 4.14.1: 0 violations on 19 states/pages (game play/benchmark/journal/help/Atlas overlay/dialogue/project panel/intro, V2 root, 7 Atlas pages (cover + five rooms + journal), mobile play/journal/Atlas); manual contrast ≥ 5.28:1 on every gradient-backed element; skip links; Journal, Atlas and Help focus traps; modal guards; dialogue and project panel focus management; canvas role/label/description; `prefers-reduced-motion` and `?reduced=1` (static sky, still foliage, 70 % less grain, 15 % speed animations).
- **Mobile** — 390×844 portrait and 844×390 landscape: touch joystick, tap-to-move, camera drag, USE button, 44×44 HUD targets, no overflow or overlap, Journal fits, tabs fit one row.
- **Performance budgets** — draw calls high 139 / medium 96 / low 69 (budgets 150 / 100 / 70); triangles high 138,447 / medium 163,585 / low 123,381 (budgets 400k / 250k / 150k); benchmark route ready 1.70–1.96 s (budget < 6 s); game route 586.5 KB gzip (20 files; hard 600 KB), returning 584.0 KB; Atlas 139.2 KB gzip (hard 150 KB, no Three.js); assets 9.97 MB (the `renders/m6/perf.json` subset: assets + fonts + art + models + v3; `public/` total is 10.92 MB; budget 30 MB); zero console errors; 10-minute memory soak pass (heap 14.6 → 13.8 MB, geometries/textures flat after a one-time district load).
- **Visual regression** — 27 captures compared with the approved M5 baselines plus a deterministic A/B (M5 build vs M6 build, same settled camera): A/B ≤ 3.19 MAD / ≤ 7.74 %; Atlas and Journal identical; no regressions.
- **Tests** — 257 unit tests (18 files), 61 E2E tests (9 files, Playwright + Chromium), typecheck clean, lint 0 errors.

## Run, build and test locally

Requires Node 24 (or ≥ 20.9) and npm.

```bash
npm ci                 # install dependencies
npm run dev            # dev server at http://localhost:3000 (root base path)
npm run build          # static export → out/ (root base path)
npm run serve          # serve out/ at http://127.0.0.1:4399
npm test               # vitest unit suite (257 tests)
npm run e2e            # Playwright E2E suite (61 tests; needs the cached Chromium or PLAYWRIGHT_CHROMIUM_EXECUTABLE)
npm run typecheck      # tsc --noEmit
npm run lint           # eslint
node scripts/measure-bundle.mjs   # gzip bundle measurement → renders/m7/bundle.json
```

**Subpath build (the GitHub Pages target):**

```bash
npm run build:pages    # NEXT_PUBLIC_BASE_PATH=/pixelverse NEXT_PUBLIC_SITE_URL=https://daniam-id.github.io/pixelverse next build
npm run verify:subpath # serves out/ under /pixelverse/ and checks every route, asset, link, OG/canonical URL and 404 → renders/m7/subpath-verify.json
```

Environment variables (build time):

| Variable | Root build (local dev) | GitHub Pages build |
|---|---|---|
| `NEXT_PUBLIC_BASE_PATH` | unset | `/pixelverse` |
| `NEXT_PUBLIC_SITE_URL` | the local origin, e.g. `http://localhost:3000` | `https://daniam-id.github.io/pixelverse` |

`NEXT_PUBLIC_SITE_URL` drives canonical, Open Graph and Twitter URLs and `sitemap.xml`; `NEXT_PUBLIC_BASE_PATH` drives Next's `basePath` plus every public asset URL through `asset()` (`src/content/paths.ts`).

## Deploy and rollback

The deploy target is **GitHub Pages** (public repository, project site at https://daniam-id.github.io/pixelverse/), deployed by `.github/workflows/pages.yml` on every push to `main` and by `workflow_dispatch`. Full instructions, one-step commands for GitHub Pages / Vercel / Cloudflare Pages, cache notes and the rollback procedure are in [`docs/deploy.md`](deploy.md).

**Rollback target:** the last verified deployment — the v1.0.0 deploy on `main` `2ed92ae`, run `52256882671` (re-run verified success on 2026-12-28). v1.0.1 is the current production version (`main` `d3a36d8`, deploy run `52442508365`); `v1.0.0` remains the immutable baseline tag. To roll back GitHub Pages, re-run the last known-good `Deploy to GitHub Pages` run on `main` or revert the offending commit on `main` and let the workflow redeploy; deploying a tag directly needs a one-time `github-pages` environment tag policy (the default branch policy allows only `main`; the 2026-12-28 tag-deploy test against `v1.0.0`, run `52262475358`, was rejected with `Tag "v1.0.0" is not allowed to deploy to github-pages due to environment protection rules`). No rollback drill has been run against v1.0.1. Vercel and Cloudflare Pages roll back instantly to the previous deployment from their dashboards. Details in `docs/deploy.md`.

## Known limitations

- **Real-GPU frame rate is unverified.** The build device has no GPU; every frame time is a SwiftShader software-rasterizer proxy. The mobile Low tier proxy is 16.2 fps portrait (75.0 ms avg / 168.8 ms p95) and 11.9 fps landscape (87.9 ms / 263.0 ms) — the ≥ 30 FPS mobile target is **not met on the proxy** and stays pending a hardware run. The `?perf=1` overlay and the 5-minute protocol in [`docs/m1-v3-hardware-verification.md`](m1-v3-hardware-verification.md) are the verification path.
- **Audio has not been auditioned by ear.** It is evaluated by construction, signal analysis and live Chromium capture; a human listening pass is pending.
- **Real portfolio content is pending.** Nothing was fabricated: every sample section is labelled **Demonstration content** in the Atlas and in the game, and the labels disappear when the matching flags are flipped. [`docs/content-intake.md`](content-intake.md) lists exactly what to supply and how to land it.
- **Bundle headroom targets** (540 KB game / 135 KB Atlas gzip) are still above target; the hard limits (600 / 150 KB) pass. The remaining levers are recorded in [`docs/backlog.md`](backlog.md).
- **Low/medium tier trade-offs:** the low tier merges the four waystone runes into one static mesh (no rotation/scale pulse), skips crystal pedestals, folds sky-garden flowers into the tree mesh and skips rune hearts and the waterfall lip; the medium tier drops bloom and limits set shadow casters. High tier keeps everything.
- **The V2 experiments** (`/v2/`, `/v2/a/`, `/v2/b/`, `/v2/c/`) are the historical M1-V2 compare pages, kept for reference; they are not the main experience.

## Provenance and credits

- **Original work.** Every shipped asset is original and reproducible from this repository: pixel-art textures, sprites and plates are code-drawn by generators in `tools/`; the 3D sets are procedural Blender scripts (`tools/blender/`); audio is live Web Audio synthesis (no audio files); the runtime is original TypeScript/React/Three.js. No AI-generated art ships; no external asset packs are used. The full table is in [`docs/asset-provenance.md`](asset-provenance.md).
- **Fonts.** Pixelify Sans, Alegreya (roman + italic), Inter and JetBrains Mono are self-hosted under the **SIL Open Font License 1.1**; license files are in `public/fonts/licenses/` (`OFL-*.txt`).
- **Open-source stack.** Next.js 16, React 19, Three.js, @react-three/fiber, @react-three/postprocessing, postprocessing, zustand; development: TypeScript, Vitest, Playwright, axe-core, ESLint, tsx.
- **Author.** Adam Dani ([daniam-id](https://github.com/daniam-id)). Built with the Capy crew (Captain Capy-pixelverse and its subagents) as a milestone-driven project; the decision log is in [`docs/decisions.md`](decisions.md), the quality gates in [`docs/quality-gates.md`](quality-gates.md), and the milestone reports in `reports/`.

## Documentation index

| Document | What it covers |
|---|---|
| [`README.md`](../README.md) | What PIXELVERSE is, screenshots, quick start, structure |
| [`docs/deploy.md`](deploy.md) | Deploy target, workflow, one-step commands per host, rollback, cache notes, secret scan |
| [`docs/content-intake.md`](content-intake.md) | What real content to send and how to land it |
| [`docs/m1-v3-hardware-verification.md`](m1-v3-hardware-verification.md) | The `?perf=1` overlay and the 5-minute hardware FPS protocol |
| [`docs/asset-provenance.md`](asset-provenance.md) | Every asset group, its method and license |
| [`docs/quality-gates.md`](quality-gates.md) | Gate results for every milestone, the normative gate matrix and the S7 automated enforcement |
| [`docs/pqf-operations.md`](pqf-operations.md) | PQF 1.0 operations: automated vs manual gates, protection settings, hardware protocol, debt register |
| [`docs/constitution.md`](constitution.md) | The 10 engineering principles and decision hierarchy |
| [`docs/architecture.md`](architecture.md) | v1.0.0 architecture snapshot |
| [`docs/stabilization-plan.md`](stabilization-plan.md) | Post-release stabilization plan S0–S10 and the v1.1.0 roadmap |
| [`docs/decisions.md`](decisions.md) | Decision log D-001 → D-032 |
| [`docs/backlog.md`](backlog.md) | Remaining polish items and bundle headroom levers |
| [`reports/m6-v3-qa.md`](../reports/m6-v3-qa.md) | The M6 QA report (accessibility, mobile, performance, visual regression, content readiness, review) |
| [`reports/post-release-audit-v1.0.0.md`](../reports/post-release-audit-v1.0.0.md) | The v1.0.0 post-release audit (security, production, performance, PQF, debt, audio) and [`docs/stabilization-plan.md`](stabilization-plan.md) |
