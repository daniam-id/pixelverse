# PIXELVERSE — Milestone 1 Quality Gates

Every gate below is measured by an automated test or a recorded artifact in this repository. Commands assume the repository root and a fresh `npm run build` (static export to `out/`).

## How to reproduce

```bash
npm ci                 # install exactly what package-lock.json pins
npx tsc --noEmit       # typecheck
npm run lint           # eslint: 0 errors, 0 warnings
npm test               # vitest: palette, textures, sprites, pixelart, audio, kit, movement, nav, camera
npm run pqf:test       # PQF core checks (node --test)
npm run build          # static export → out/
node scripts/measure-bundle.mjs   # gzip bundle measurement → renders/m7/bundle.json
npm run pqf:bundle     # bundle budget gate over renders/m7/bundle.json + scripts/pqf/budgets.json
npx playwright test    # e2e: smoke, rendering, gameplay, audio, quality, M4–M6
npm run build:pages && npm run verify:subpath   # /pixelverse/ export + subpath checks
PW_BASE_PATH=/pixelverse npx playwright test --config playwright.subpath.config.ts tests/e2e/m4.spec.ts tests/e2e/m5.spec.ts tests/e2e/v3.spec.ts
```

`.github/workflows/quality.yml` runs exactly these commands on every pull request as one job, `quality` (see "Automated enforcement (S7)" below). The Playwright config launches the cached Chromium with SwiftShader (`--enable-unsafe-swiftshader --use-gl=angle --use-angle=swiftshader`) and serves `out/` on `127.0.0.1:4399`; `playwright.subpath.config.ts` serves the subpath build under `/pixelverse/` on `127.0.0.1:4417`.

## Normative gate matrix (PQF 1.0)

The single normative reference for what a change must pass. Budgets come from `scripts/pqf/budgets.json`; the historical milestone results below are kept as evidence and are not rewritten.

| Gate | Criterion | Limit / target | Source of truth | When |
|---|---|---|---|---|
| Typecheck | `npx tsc --noEmit` | 0 errors | `tsconfig.json` | every PR |
| Lint | `npm run lint` | 0 errors; 0 warnings (the 26 pre-existing warnings were removed in S3, TD-12 done) | `eslint.config.mjs` | every PR |
| Unit tests | `npx vitest run` | all pass | `tests/unit/` | every PR |
| PQF core tests | `npm run pqf:test` | all pass | `tests/pqf/core.test.mjs` | every PR (quality.yml) |
| E2E | `npx playwright test` (root build) + `PW_BASE_PATH=/pixelverse npx playwright test --config playwright.subpath.config.ts tests/e2e/m4.spec.ts tests/e2e/m5.spec.ts tests/e2e/v3.spec.ts` (subpath build) | all pass | `tests/e2e/`, `playwright.config.ts`, `playwright.subpath.config.ts` | every PR |
| Build | `npm run build` | static export succeeds: 16 routes + `robots.txt` + `sitemap.xml` + `404.html` | `next.config.ts` | every PR |
| Subpath build | `npm run build:pages && npm run verify:subpath` | all checks pass | `scripts/verify-subpath.mjs` | every PR (quality.yml) |
| Bundle | game `/v3/` ≤ 600 KB gzip; Atlas `/atlas/` and `/atlas/projects/` ≤ 150 KB gzip with no three.js | hard limits; headroom targets 540 / 135 KB tracked in `docs/backlog.md` | `scripts/measure-bundle.mjs` → `renders/m7/bundle.json`, gated by `npm run pqf:bundle` (`scripts/pqf/check-bundle.mjs`) against `scripts/pqf/budgets.json` | every PR (quality.yml) |
| Draw calls | high ≤ 150, medium ≤ 100, low ≤ 70 | `scripts/pqf/budgets.json` | `?perf=1` / `window.__pixelverse.stats()` | every PR touching rendering, assets or quality tiers |
| Triangles | high ≤ 400k, medium ≤ 250k, low ≤ 150k | `scripts/pqf/budgets.json` | same | same |
| Textures | ≤ 120 | `scripts/pqf/budgets.json` | same | same |
| Runtime assets | ≤ 30 MiB | `scripts/pqf/budgets.json` | `public/` total | every PR adding assets |
| Accessibility | axe-core 0 violations; contrast ≥ 4.5:1; keyboard reachable with visible focus; reduced motion | `tests/e2e/m6.spec.ts`, manual contrast check | every PR touching UI |
| Visual regression | no unapproved change vs the approved baseline | M6 evidence (`renders/m6/visual-regression.json`); pinned baseline + compare in v1.1.0 | every PR touching rendering or art |
| Real hardware | desktop ≥ 60 fps, mobile ≥ 30 fps | `docs/m1-v3-hardware-verification.md` | PENDING until Adam's hardware pass |
| Audio | listening pass | `reports/post-release-audit-v1.0.0.md` §F checklist | PENDING until Adam's listening pass |
| Evidence | exact SHA, commands, artifacts, limitations in the PR/report | `.github/pull_request_template.md` | every PR |

**Waivers:** an owner-approved PR comment with exact SHA, scenario, justification, expiry and linked follow-up; a waiver never becomes a machine PASS. **Unmeasured checks are PENDING, not PASS.**

### Automated enforcement (S7)

`.github/workflows/quality.yml` (job `quality`) runs on every pull request and on `workflow_dispatch`. It is the required check on `protect-main` (applied 2026-12-29 after Adam's approval; see `docs/pqf-operations.md`).

| Enforced automatically by `quality.yml` | How |
|---|---|
| Typecheck, lint (0 errors / 0 warnings), unit tests, PQF core tests | `npx tsc --noEmit`, `npm run lint`, `npx vitest run`, `npm run pqf:test` |
| Root build and bundle budgets | `npm run build`, `node scripts/measure-bundle.mjs`, `npm run pqf:bundle` (game ≤ 600 KiB, Atlas ≤ 150 KiB, no three.js in the Atlas) |
| Root E2E: smoke, rendering, gameplay, audio, quality, M4–M6 | `npx playwright test` — includes axe-core 0 violations, keyboard/focus, contrast, mobile 390×844, V3 low-tier draw-call/triangle/texture budgets, initial JS and runtime asset budgets |
| Subpath build, subpath checks and base-path E2E | `npm run build:pages`, `npm run verify:subpath`, `PW_BASE_PATH=/pixelverse npx playwright test --config playwright.subpath.config.ts tests/e2e/m4.spec.ts tests/e2e/m5.spec.ts tests/e2e/v3.spec.ts` |

| Still manual or human judgment | Why / where |
|---|---|
| Visual regression against the approved baseline | M6 evidence is the current reference; pinned baseline + same-runner comparator land in v1.1.0 (`measure.mjs`, `compare.mjs`) |
| Independent code review, fresh visual review, verifier | Required by risk level (`docs/constitution.md` §8, `AGENTS.md`); art, camera feel and gameplay quality are not machine-judgeable |
| Real hardware fps and thermals | `docs/m1-v3-hardware-verification.md` — PENDING until Adam's laptop + phone pass |
| Audio listening pass | `reports/post-release-audit-v1.0.0.md` §F checklist — PENDING |
| Waivers and owner acceptance | Owner-approved PR comment with SHA, scenario, justification, expiry, follow-up |
| Content and artistic direction | `docs/content-intake.md`, copy, art and scope decisions |
| Post-deploy live check | `pages.yml` deploys `main`; the `docs/deploy.md` checklist is manual |
| Review of workflow changes | A PR that edits `quality.yml` can weaken its own checks; the optional `workflows` rule in `docs/pqf-operations.md` pins the workflow from `main` |

## Gate results (Milestone 1)

| Area | Criterion | Measured | Status | Evidence |
|---|---|---|---|---|
| Visual quality | Fresh-reviewer rubric: 10 criteria scored 0–10, every criterion ≥ 8; "Would this pass as a screenshot from a premium handcrafted indie RPG?" = yes | Five blind fresh reviews: round 1 scored 4–6/10 (premium test NO); round 2 scored 4–6/10 (highest 6; NO); round 3 after the M1.1 art pass scored 4–6/10 (highest 6; NO); round 4 after the M1.2 art pass scored 4–8/10 (only UI/HUD at 8; NO); round 5 after the M1.3 de-noise + focal-architecture pass (lower global dither/tilt/grain, speckle-cleanup pass on every texture atlas, calm low-contrast cloud-sea tile with pale horizon haze, ridge base band removed, lighthouse and bell rebuilt, hero shots recomposed) scored **5 / 6 / 4 / 7 / 6 / 7 / 7 / 8 / 7 / 5** — UI/HUD craft stays at 8, architecture and depth rose to 7, the premium test rose from 4 to 5, but material craft stayed at 4 and composition at 5, and the premium-screenshot question is **NO**. The single biggest remaining lever is the dither baked into the texture recipes and cloud-sea tile (screen-door noise on plaster, hillsides, cobblestones and the cloud sea) plus hero framing/landmark scale. | **not met** | `renders/m1/hero-*.png`, `renders/m1/hero-green-hud.png`, `renders/m1/mobile-gameplay.png`, `renders/m1/reviewer-rubric.md`, `reports/m1-benchmark.md` §5 |
| Visual consistency | 100% of albedo colors in the 25-color palette; one pixel grid; texel density 16–32 px/m | Textures: 24/24 materials palette-exact, 32 px/m (32×32 px/1 m, 64×64 px/2 m); sprites: 6/6 characters palette-exact, binary alpha; pixel-art plates (sky, trees, isles, signs, sail, cloud strips, cloud sea, ridges) 100% palette-exact (ART palette) and deterministic; whole frame rendered on one 640×360 pixel grid (195×422 mobile) upscaled by integer nearest, quantised to the 95-colour render palette with **no dither** (M1-R: `uDither = 0`; band transitions are authored in the plates with a low-frequency 2×2 cluster threshold); M1-R adds the 19-piece building sprite atlas (`public/art/buildings.png`, palette-exact) | pass | `tests/unit/textures.test.ts` (11), `tests/unit/sprites.test.ts` (44), `tests/unit/palette.test.ts` (5), `tests/unit/pixelart.test.ts` (6), `tests/e2e/rendering.spec.ts` (canvas 640×360, CSS 1920×1080, `image-rendering: pixelated`) |
| Character movement | Input-to-movement latency ≤ 100 ms; click-to-move arrives within 0.25 m; no stuck states in 20 random targets | Input registration is synchronous on `keydown` (same tick); movement resolves on the next frame. Click-to-move arrival radius 0.25 m; 20/20 random targets reached in unit tests. Frame-bound latency on SwiftShader is reported in `renders/m1/perf.json` (software rasterizer, not a GPU measurement). | pass (with SwiftShader caveat) | `tests/unit/movement.test.ts` (7), `tests/unit/nav.test.ts` (10), `tests/e2e/gameplay.spec.ts` |
| Camera | Stable follow (no jitter); orbit ±25° yaw, 25–50° pitch; zoom 3 levels; player never hidden > 0.5 s; reduced motion disables sway/shake | Orbit clamps to 45°±25° yaw and 25–50° pitch; zoom levels 14/19/25; occlusion ray shortens distance; reduced motion snaps damping and disables sway/grain (screen-space god rays removed) | pass | `tests/unit/camera.test.ts` (9), `tests/e2e/gameplay.spec.ts` |
| Rendering performance | Draw calls ≤ 150 High / 100 Medium / 70 Low; triangles ≤ 400k / 250k / 150k; frame time p95 ≤ 16.7 ms on capable desktop (proxy documented); zero console errors | M1-R: main-pass draw calls **57 High / 57 Medium / 55 Low** (budget 150/100/70). Total GPU calls incl. shadow map + bloom + grade: **94 High, 94 Medium, 76 Low**. Triangles: **34,733 High / 29,067 Medium / 20,993 Low**. Textures: **94/94/90**. Zero console errors. Frame times on SwiftShader (1920×1080): High avg 264 ms / p95 551 ms; Medium 241 / 659 ms; Low 196 / 289 ms; mobile 390×844 Low 80 / 187 ms (12.6 FPS). SwiftShader timings vary widely run to run on this shared machine. (M1.3 was 71/71/70 main calls, 129/129/93 total calls, 96,805/90,721/46,523 triangles, 123/123/120 textures.) | pass on budgets; frame time is a software-renderer proxy only | `renders/m1/perf.json`, `tests/e2e/rendering.spec.ts` (9), `tests/e2e/quality.spec.ts` |
| Loading performance | Benchmark route interactive < 6 s locally; initial JS ≤ 600 KB gzip; total assets ≤ 30 MB | M1-R: initial JS **178.7 KB gzip** (7 chunks); assets + fonts + pixel-art plates **1.11 MB** (`renders/m1/bundle-size.json` `assetsBytes` 1,105,889 B); `out/` total **3.5 MB**. `window.__pixelverse.ready` measured **2.5 s high / 2.2 s medium / 1.8 s low / 1.4 s mobile** on SwiftShader in the latest run; earlier runs ranged 1.7–10.1 s under machine load. | pass on bundle budgets; ready time varies on SwiftShader | `renders/m1/bundle-size.json`, `renders/m1/perf.json`, `tests/e2e/quality.spec.ts` |
| Mobile usability | 390×844: touch joystick, tap-to-move, camera drag, interact button; no safe-area overlap; Low tier ≥ 30 FPS on the paired device | Joystick, navy/gold Use button, "Tap USE" touch prompt (no keyboard keycap), safe-area insets and low-tier auto-selection verified at 390×844 (deviceScaleFactor 2); reduced HUD footprint (joystick 104 px, USE 72 px, tighter cards). Portrait follow camera widens FOV to 46° and pulls back 1.32× so the traveler, the bell pavilion and an NPC stay in frame. Frame time on the paired device's software renderer is 80 ms avg / 187 ms p95 (12.6 FPS) — the ≥ 30 FPS target is **not** met on SwiftShader and is deferred to hardware verification (see Known Limitations). | partial — functional pass, FPS blocked by software renderer | `tests/e2e/gameplay.spec.ts` mobile suite, `renders/m1/mobile-gameplay.png`, `renders/m1/perf.json` |
| Accessibility | `prefers-reduced-motion` respected; keyboard-reachable UI with visible focus; text contrast ≥ 4.5:1; mute/volume controls; canvas has an accessible description and Atlas link | Reduced motion honored from `prefers-reduced-motion` and `?reduced=1`; all buttons have accessible names; 44×44 px minimum touch targets; visible 2 px gold focus ring; parchment-on-indigo HUD contrast ≥ 9:1 (measured in `docs/visual-identity.md`); mute + volume + Atlas placeholder present; `<main>` has an accessible label. | pass | `tests/e2e/quality.spec.ts`, `tests/e2e/gameplay.spec.ts`, `docs/visual-identity.md` |
| Functional correctness | E2E: load, WASD and click-to-move, interact, dialogue, open Atlas, reduced motion, mobile viewport; unit tests for movement, nav, state, generators, audio | M1-R: unit **163/163** across 9 files (incl. 6 pixel-art generator tests); E2E **28/28** (smoke 1 + rendering 9 + gameplay 10 + audio 4 + quality 4); tsc clean; lint 0 errors. | pass | `tests/unit/*`, `tests/e2e/*` |
| Audio | Unlock on first gesture, music + ambient + SFX, mute/volume, zero console errors; evaluation of live synthesis vs offline render | 65 unit tests; live Chromium capture matches offline reference within 0.04–0.6 dB RMS; mute reaches digital silence; `renders/m1/audio-report.md` recommends keeping live synthesis conditional on a human listening pass. | pass (human listening pass pending) | `tests/unit/audio.test.ts`, `tests/e2e/audio.spec.ts`, `renders/m1/audio-report.md` |

## Gate results (Milestone 2 — Skill Sanctuary)

Measured on branch `m2-skill-sanctuary` (stacked on `m1-visual-benchmark`). Full report: `reports/m2-benchmark.md`.

| Area | Criterion | Measured | Status | Evidence |
|---|---|---|---|---|
| Functional correctness | Unit + E2E + typecheck + lint | Unit **175/175** (10 files, incl. 12 new sanctuary tests: layout, ramp continuity, nav route up the ramp without a cliff jump, state, score); E2E **29/29** (new "Skill Sanctuary: runes wake the constellation and the Keeper speaks"); tsc clean; lint 0 errors (19 pre-existing warnings) | pass | `tests/unit/sanctuary.test.ts`, `tests/e2e/gameplay.spec.ts`, `renders/m2/sanctuary.png` |
| Rendering performance | Draw calls ≤ 150 / 100 / 70; triangles ≤ 400k / 250k / 150k; zero console errors | mainCalls **94 High / 94 Medium / 65 Low**; total GPU calls 105 / 105 / 80; triangles **43,417 / 37,751 / 28,627**; textures 97 / 97 / 93; zero console errors. Low tier uses a LOD (rune stones/effects merged into the static mesh, particles skipped). SwiftShader frame times: High 405 ms avg / 560 p95, Medium 250 / 508, Low 224 / 305, mobile 390×844 83 / 158 (12.1 FPS) | pass on budgets; frame time is a software-renderer proxy only | `renders/m1/perf.json`, `tests/e2e/rendering.spec.ts` |
| Loading performance | Initial JS ≤ 600 KB gzip; assets ≤ 30 MB | initial JS **178.7 KB gzip** (7 chunks; scene chunk is lazy), assets 1.11 MB, `out/` 3.6 MB; ready 2.7 s High / 2.4 s Medium / 2.0 s Low / 1.6 s mobile on SwiftShader | pass | `renders/m1/bundle-size.json`, `renders/m1/perf.json` |
| Navigation | Paths reach the Sanctuary without cliff jumps; 20 random targets still reached | Height-aware nav grid (A* step ≤ 0.8 m, line-of-sight height jump ≤ 0.5 m per 0.25 m, conservative terrain margin); movement rejects > 0.9 m steps; path from the village green to the altar routes up the apron and stair | pass | `tests/unit/nav.test.ts`, `tests/unit/sanctuary.test.ts` |
| Visual quality | Fresh-reviewer rubric ≥ 8 on every criterion | M2-V3 scored **8.44–8.68** across the four V3 passes (M2-V3 8.44, M2-V3.1 8.54, M2-V3.2 8.44, M2-V3.3 8.57); the old M2 pipeline was frozen | not met / pending | `renders/m1r/reviewer-rubric.md`, `reports/m1-benchmark.md` §0, `renders/m2/` |

## Gate results (Milestone 3 — Project Kingdom)

Measured on branch `m3-v3-project-kingdom` (PR #5), two passes: M3-V3 and M3-V3.1. Full reports: `reports/m3-v3-project-kingdom.md`, `reports/m3-v31-project-kingdom.md`; blind reviews: `renders/m3-v3/reviewer-rubric.md`, `renders/m3-v31/reviewer-rubric.md`.

| Area | Criterion | Measured | Status | Evidence |
|---|---|---|---|---|
| Functional correctness | Unit + E2E + typecheck + lint | M3-V3: unit **197/197** (12 files, incl. 12 new `kingdom.test.ts`), E2E **35/35**; M3-V3.1: unit **208/208** (13 files, incl. 11 new `m3v31.test.ts`), E2E **35/35** | pass | `tests/unit/kingdom.test.ts`, `tests/unit/m3v31.test.ts`, `tests/e2e/v3.spec.ts` |
| Bundle budgets | Game route ≤ 600 KB gzip | M3-V3 **587.6 KB gzip** (16 files); M3-V3.1 **595.6 KB gzip** (4.4 KB headroom) | pass | `renders/m3-v3/bundle.json`, `renders/m3-v31/bundle.json` |
| Rendering performance | Draw calls ≤ 120 high / ≤ 70 low (report budget; official gate 150/70); triangles ≤ 150k; textures ≤ 120; mobile-low frame ≤ 100 ms (proxy) | M3-V3.1: high calls max **117** (kingdom), low max **67**; triangles max **136,211**; textures max **74**; mobile-low frame 72.9 ms | pass | `renders/m3-v31/perf.json` |
| Visual quality | Fresh blind review: overall ≥ 8.5, no category < 8, kingdom ≥ 8.5 | M3-V3 **8.34** overall (kingdom 7.9) — not met; M3-V3.1 **8.53** overall (kingdom 8.5, min category 8.3, premium 8.4) — met (marginal) | M3-V3 not met; M3-V3.1 met | `renders/m3-v3/reviewer-rubric.md`, `renders/m3-v31/reviewer-rubric.md` |
| Renders | Capture set for the kingdom | `renders/m3-v3/`, `renders/m3-v31/` (JPG captures + `m3-v3-gameplay.mp4`, `perf.json`, `bundle.json`) | pass | `renders/m3-v3/`, `renders/m3-v31/` |

## Gate results (Milestone 4 — the Cloud Parting, onboarding and the Atlas)

Measured on branch `m4-v3-atlas` (PR #7). Full report: `reports/m4-v3-atlas.md`; blind review: `renders/m4/reviewer-rubric.md`.

| Area | Criterion | Measured | Status | Evidence |
|---|---|---|---|---|
| Functional correctness | Unit + E2E + typecheck + lint | Unit **220/220** (15 files, incl. 6 new `m4atlas.test.ts`); E2E **42/42** (incl. 6 new `m4.spec.ts` + contrast/metadata/content checks); tsc clean; lint 0 errors (22 pre-existing warnings at the M4 build; 26 on the final head); build 15 static routes | pass | `tests/unit/m4atlas.test.ts`, `tests/e2e/m4.spec.ts` |
| Bundle budgets | Game route ≤ 600 KB gzip; Atlas route ≤ 150 KB gzip with no 3D engine | Game `/v3/` first visit **595.9 KB gzip** (20 files); Atlas `/atlas/` **139.2 KB gzip** (8 files, no `WebGLRenderer`); Atlas HTML 9.1 KB + CSS 5.0 KB gzip | pass (hard limits); headroom targets 540 / 135 KB recorded in `docs/backlog.md` | `renders/m4/bundle.json`, `scripts/measure-bundle.mjs`, `tests/e2e/m4.spec.ts` |
| Accessibility | Static pages: landmarks, skip link, focus ring, `aria-current`, heading order, AA contrast; in-game panels: dialog roles, focus trap, Esc; reduced motion | Skip link → `main`, 3 px focus ring, landmarks, labelled SVGs, `aria-current`, focus-trapped dialog pass; all parchment text ≥ 4.5:1 (numerals `#7a4a10`, sepia `#6b4f2f`, wax `#93302a`); opening honours `prefers-reduced-motion` (static card, no animation); Atlas readable with JavaScript off | pass | `tests/e2e/m4.spec.ts` (contrast, no-JS, keyboard, mobile) |
| Metadata | Per-room title, description, canonical, Open Graph, Twitter card, OG image served | `og:type`, `og:url`, `og:image` (1200 × 630 + alt), `og:site_name`, `twitter:card=summary_large_image`, canonical on all six rooms; `/atlas/og-card.png` 200 | pass | `tests/e2e/m4.spec.ts`, `app/atlas/_components/atlasMeta.ts` |
| Content | No placeholder-style copy or source-file references in user-facing text; demonstration content labelled | Every sample room carries the "Demonstration content" band; link rows read "demonstration link" / "Not published yet"; no `src/content`, "to be linked", "placeholder", "lorem" in rendered text | pass | `tests/e2e/m4.spec.ts`, `tests/unit/m4atlas.test.ts` |
| Visual quality | Fresh blind review: overall ≥ 8.5, Atlas ≥ 8.5, no category < 8, opening reads as a signature moment, no world regression | **8.62 overall** (material 8.4, architecture 8.4, composition 8.5, character 8.5, atmosphere 8.9, identity 9.0, gameplay 8.6, premium 8.5, stop-and-admire 8.8); **Atlas 8.50** (craft 8.4, typography 8.7, readability 8.9, accessibility 8.3, content 8.2); opening 8.2, onboarding 8.6, in-game Atlas 8.5; no world regression | pass — verdict "approve with minor fixes"; the three majors (OG metadata, copy, numeral contrast) fixed before merge | `renders/m4/reviewer-rubric.md` |
| Performance headroom | Gradual −10 % target: game 540 KB, Atlas 135 KB (hard limits unchanged) | 595.9 KB / 139.2 KB at merge — targets not yet met; levers recorded | tracked in `docs/backlog.md` | `renders/m4/bundle.json` |

## Gate results (Milestone 5 — the living world)

Measured on branch `m5-v3-living-world` (PR #8). Full report: `reports/m5-v3-living-world.md`; blind review: `renders/m5/reviewer-rubric.md`.

| Area | Criterion | Measured | Status | Evidence |
|---|---|---|---|---|
| Functional correctness | Unit + E2E + typecheck + lint | Unit **244/244** (16 files, incl. 24 new `m5living.test.ts`); E2E **53/53** (incl. 9 new `m5.spec.ts`); tsc clean; lint 0 errors / 26 warnings (M4 baseline); build 16 static routes (adds `/atlas/journal`) | pass | `tests/unit/m5living.test.ts`, `tests/e2e/m5.spec.ts` |
| Bundle budgets | Game route ≤ 600 KB gzip; Atlas route ≤ 150 KB gzip with no 3D engine | Game `/v3/` **585.2 KB gzip** (20 files), returning 582.7 KB (19 files); Atlas `/atlas/` **137.2 KB gzip** (7 files), worst Atlas route `/atlas/projects/` 139.2 KB (8 files), no `WebGLRenderer`; lazy audio engine, lazy `V3Kingdom`/`V3Sanctuary`, lazy Journal | pass (hard limits); headroom targets 540 / 135 KB still above target — tracked in `docs/backlog.md` | `renders/m5/bundle.json`, `scripts/measure-bundle.mjs` |
| Rendering performance | Draw calls ≤ 120 high / 70 low; triangles ≤ 150 k; textures ≤ 120; mobile-low frame ≤ 100 ms (proxy) | high `calls` village 77 · sanctuary 109 · kingdom 91 · beacon path 87; low 48 / 63 / 48; triangles max 136 401; textures max 79; mobile-low 77.4 ms avg / 183.2 p95 (SwiftShader proxy) | pass on budgets; frame time is a software-renderer proxy only | `renders/m5/perf.json` |
| Living world | One clock drives sun, colour, fog, veil, lanterns, windows, fireflies, NPC schedules, music; golden hour unchanged | `dayState(0)` reproduces the M4 golden-hour values; phases golden/dusk/night/dawn/day; Lantern Tide wave from the windmill; NPC night spots; night stranger night-only; beacon path at the lookout at night | pass | `tests/unit/m5living.test.ts`, `tests/e2e/m5.spec.ts`, `renders/m5/*` |
| Content | 8–12 keepsakes, 10–15 discoveries, 3–4 threads, 4–5 chests, 4 waystones, secrets; typed data in `src/content/`; demonstration content labelled | 10 keepsakes, 14 discoveries, 4 threads, 5 chests, 4 waystones, Keeper's Song, sky-garden, night stranger, bell at dusk, beacon path; field journal carries the demonstration band | pass | `src/content/{keepsakes,discoveries,threads}.ts`, `tests/unit/m5living.test.ts`, `tests/e2e/m5.spec.ts` |
| Audio | New cues, night layer, night mix follows the clock, mute/volume | 8 new SFX recipes (`SFX_IDS` 12 → 20) rendered clean in the audio unit suite; `NightLayer` + `NIGHT_INSTRUMENT_FACTOR` + ambient night mix; `setNightMix` follows the clock (E2E) | pass (not auditioned by ear) | `tests/unit/audio.test.ts`, `tests/e2e/m5.spec.ts` |
| Accessibility | Reduced motion (no sway, static sky, reduced particles), keyboard Journal, AA contrast, mobile 390×844 | `?reduced=1` / `prefers-reduced-motion` sets `uReduced`: grass tufts, pollen, fireflies and trees all multiply sway by `(1 − uReduced)` (fully still); sky plates static (`transform: none`); Journal focus trap + Esc + `J`; parchment contrast AA; mobile HUD and journal fit 390×844 with the four tabs in one row (no horizontal overflow) | pass | `tests/e2e/m5.spec.ts`, `renders/m5/mobile-journal.jpg` |
| Visual quality | Fresh blind review: overall ≥ 8.5, no category < 8, premium ≥ 8.5, living world cohesive, no golden-hour regression | Subagent 33 (fresh, blind) on `22e8266`: overall **8.62** (≥ 8.5), min category 8.3, premium 8.5, additions avg 8.40 (L1 8.0 · L2 9.0 · L3 8.0 · L4 8.7 · L5 8.3); golden-hour regression none; verdict **approve with minor fixes**. Defects M1 (day/dawn readability), m1–m6, p1–p7 fixed or documented in `reports/m5-v3-living-world.md` §5; day/dawn separation, reduced-motion foliage, mobile tabs, crystal hint, tide timing, captures, Journal badge and night windows addressed on the branch | pass (after fixes) | `renders/m5/reviewer-rubric.md`, `reports/m5-v3-living-world.md` §5 |

## Gate results (Milestone 6 — QA pass)

Measured on branch `m6-v3-qa` (PR #9). Full report: `reports/m6-v3-qa.md`; blind review: `renders/m6/reviewer-rubric.md`.

| Area | Criterion | Measured | Status | Evidence |
|---|---|---|---|---|
| Accessibility | axe-core 0 violations; contrast ≥ 4.5:1; keyboard reachable with visible focus; skip links; canvas description; reduced motion | axe-core 4.14.1: **0 violations** on 19 states/pages (game play/benchmark/journal/help/atlas overlay/dialogue/project panel/intro, V2 root, 7 Atlas rooms, mobile play/journal, mobile Atlas); manual contrast **5.28–14.89:1** (min `.v3-atlas-nav-numeral` / `.v3-atlas-lede` 5.28; project panel 5.84–11.55; Help `dt` 5.33); first Tab = skip link visible → `/atlas/`; Atlas skip link → `#atlas-main`; Journal focus trap (26 Tabs), Esc; Help focus trap (10 Tabs, Shift+Tab wraps); modal guards (one panel at a time, dialogue/project block toggles); dialogue and project panel focus on open + return to canvas; canvas `role="img"` + label + description; `<h1>`; mute/USE labels; reduced motion (`prefers-reduced-motion` + `?reduced=1`): static sky, still foliage, 70 % less grain, 15 % speed animations | pass | `tests/e2e/m6.spec.ts`, `{axe-audit,contrast-check,keyboard-audit}.json` (scratch, not committed) |
| Mobile | 390×844 portrait + 844×390 landscape: joystick, tap-to-move, camera drag, USE, no overflow/overlap, journal fits, HUD targets ≥ 44px | portrait: overflow 0, no off-screen HUD, 19 overlap pairs clear, HUD buttons ≥ 44×44 (View 72.3×44, Sound 67.4×44, Journal 58×44, Atlas 45.4×44, `?` 44×44), joystick 104×104 at (14,722), drag moves 1.42 m and stops (varies with SwiftShader frame timing; > 0.5 m every run), tap-to-move 2.12 m, camera drag +0.36 rad, USE rings the bell, journal 370×760 bottom 802 ≤ 844, tabs overflow 0; landscape: overflow 0, no overlap, `?` 44×44, tap-to-move 0.80 m, journal 804×335 bottom 363 ≤ 390; 0 console errors | pass | `tests/e2e/m6.spec.ts`, `renders/m6/mobile-{portrait,landscape}-{play,journal}.png`, `mobile-audit.json` (scratch, not committed) |
| Performance | Draw calls ≤ 150 high / 100 medium / 70 low; triangles ≤ 400k / 250k / 150k; benchmark < 6 s; JS ≤ 600 KB; Atlas ≤ 150 KB; assets ≤ 30 MB; zero console errors; 10-min soak | high max **139 calls** (sanctuary) / 138,447 tris; medium max **96 calls** / 163,585 tris; low max **69 calls** / 123,381 tris; spot checks high 137, medium 97, low 68; benchmark ready 1.76 / 1.70 / 1.96 s (wall 3.82 / 2.95 / 3.17 s); game **586.0 KB gzip** (20 files), returning 583.6 KB; Atlas **139.2 KB** (8 files), no Three.js; assets **9.97 MB**; 0 console errors; 10-minute soak: heap 14.6 → 13.8 MB, geometries/textures flat at 89 / 59 after the one-time district load (leak on district remount found and fixed), 0 errors | pass on budgets; frame times are SwiftShader proxies only | `renders/m6/perf.json`, `renders/m6/bundle.json`, `renders/m6/memory-soak.json` |
| Frame time (proxy) | p95 ≤ 16.7 ms on capable desktop (proxy on paired device); Low ≥ 30 FPS on the paired device (SwiftShader proxy) | high 596–684 ms avg; medium 366–457 ms; low 333–390 ms; mobile low 75.0 ms avg / 168.8 p95 (16.2 fps) portrait, 87.9 ms / 263.0 p95 (11.9 fps) landscape — **30 FPS not met on the SwiftShader proxy**; real-GPU FPS pending | pending hardware | `renders/m6/perf.json`, `docs/m1-v3-hardware-verification.md` |
| Visual regression | No regressions in Origin Village, Skill Sanctuary, Project Kingdom, M4, M5 vs approved baselines | 27 shots vs M5 lossless captures + deterministic A/B (M5 build `3d406b5` vs M6 build, settled camera): A/B ≤ 3.19 MAD / ≤ 7.74 % on every shot (largest: waystone-village 3.19, day-village 3.13, night-stranger 2.94 — animation phase + low-tier rune merge); Atlas/Journal 0.00–0.34 MAD; kingdom 0.18–0.38; sanctuary 0.14–0.49; medium crystals 1.67 / sky-garden 0.46 (bloom off, stone casters dropped, merged runes); low 0.39–3.19; primary single-frame set 15 pass / 8 review / 4 fail vs the M5 PNGs — the 4 fails are framing (crystals 15.84, sky-garden 14.29: the M5 baseline PNGs were captured ~3.2 s after `setCamera`, before the camera lerp converged at SwiftShader frame rates; settled re-captures differ by 16.76 / 32.73 MAD, confirming framing), beacon sweep phase (2.06) and the expected low-tier rune merge (waystone-village 3.27); no regressions | pass | `renders/m6/visual-regression.json`, `renders/m6/diffs/` |
| Functional correctness | Unit + E2E + typecheck + lint + build on final head | Unit **254/254** (17 files, incl. 10 new `m6qa.test.ts`); E2E **61/61** (full suite, incl. 8 new `m6.spec.ts`); tsc clean; lint 0 errors / 26 warnings; build 16 static routes | pass | `tests/unit/m6qa.test.ts`, `tests/e2e/m6.spec.ts` |
| Content readiness | Content model ready for real content; every placeholder labelled in scene and Atlas; intake checklist | typed data in `src/content/*.ts`; Demonstration content band on profile/projects/skills/experience/contact/journal; "Demonstration case study" chip + note in the project panel; note in the in-game Atlas overlay; flags `PROFILE.demonstration`, `PROJECTS[i].demonstration`, `SKILLS_DEMO`, `CONTACT.demonstration`, `EXPERIENCE_DEMO`, `JOURNAL_DEMO` all wired (overlay note shows only while any displayed section is demo); no fabricated employers/dates/metrics/links; `docs/content-intake.md` field-by-field checklist + how to flip flags | pass | `docs/content-intake.md`, `tests/e2e/m6.spec.ts`, `tests/unit/m6qa.test.ts` |
| Review | Fresh independent review of the final build (whole product) | Subagent 34 (fresh, blind) on `2fc50cc`: whole-product **8.6** (M5 8.62), QA avg **8.1** (accessibility 7.3, mobile 8.7, performance 8.8, visual regression 8.0, content readiness 7.6, functional 8.1); verdict **request changes** — 0 blocker, 3 major (D1 project-panel axe/contrast/focus, D2 Atlas numeral contrast, D3 Help focus trap), 6 minor (D4 modal stacking, D5 content flags, D6 visual-regression recheck note, D7 44px mobile targets, D8 pinch copy, D9 dialogue focus). All 9 fixed in `699e34e` and re-verified (axe 0 on 19 states/pages incl. project panel + dialogue; contrast ≥ 5.28:1; Help trap, modal guards, dialogue/project focus; HUD buttons ≥ 44×44; unit 254/254; E2E 61/61); no second review (one fresh review per milestone; the reviewer's closing condition is met) | pass (after fixes) | `renders/m6/reviewer-rubric.md`, `reports/m6-v3-qa.md` §10 |

## Gate results (Milestone 7 — Polish and ship)

Measured on branch `m7-v3-ship` (PR for v1.0.0). Release notes: `docs/release-notes.md`; deploy/rollback: `docs/deploy.md`; decision: `docs/decisions.md` D-030.

| Area | Criterion | Measured | Status | Evidence |
|---|---|---|---|---|
| Functional correctness | Unit + E2E + typecheck + lint + build on final head | Unit **257/257** (18 files, incl. 3 new `m7ship.test.ts`); E2E **61/61** (full suite, 6.3 min); tsc clean; lint 0 errors / 26 warnings; root build 16 static routes + `robots.txt` + `sitemap.xml` + `404.html` | pass | `tests/unit/m7ship.test.ts`, `renders/m7/bundle.json` |
| Subpath build (GitHub Pages target) | `NEXT_PUBLIC_BASE_PATH=/pixelverse` build serves every route and asset under `/pixelverse/`; absolute canonical/OG/Twitter URLs; 404; robots; sitemap; `.nojekyll`; Atlas readable without JS; no root-absolute links escaping the subpath | 13 routes 200 (root, `/v3/`, `/atlas/` + 5 rooms + journal = 7 Atlas pages, `/v2/`, `/v2/a/`, `/v2/b/`, `/v2/c/`); 0 failed requests; 0 requests outside `/pixelverse/`; 0 console errors; 404 page OK with `/pixelverse/v3/` and `/pixelverse/atlas/` links; `og-card.png`, `robots.txt`, `sitemap.xml`, `.nojekyll`, `icon.svg` 200; canonical/`og:image`/`twitter:image` absolute `https://daniam-id.github.io/pixelverse/...`; skip link and in-game Atlas link `/pixelverse/atlas/`; Atlas no-JS 52,937 bytes | pass | `renders/m7/subpath-verify.json`, `scripts/verify-subpath.mjs` |
| Bundle budgets | Game route ≤ 600 KB gzip; Atlas route ≤ 150 KB gzip with no 3D engine | Game `/v3/?quality=low` **586.5 KB gzip** (20 files), returning 584.0 KB (19 files); Atlas `/atlas/` **139.2 KB gzip** (8 files, no `WebGLRenderer`); hard limits pass; headroom targets 540 / 135 KB still above target (levers in `docs/backlog.md`) | pass (hard limits) | `renders/m7/bundle.json`, `scripts/measure-bundle.mjs` |
| Metadata and static pages | Absolute canonical/OG/Twitter under the site URL; OG card served; robots + sitemap; branded 404; `.nojekyll` | `metadataBase` + Open Graph + Twitter card in `app/layout.tsx`; `app/robots.ts`; `app/sitemap.ts` (9 absolute paths); `app/not-found.tsx` (plain anchors through `asset()`); `public/.nojekyll` | pass | `renders/m7/subpath-verify.json` |
| Deploy readiness | GitHub Actions Pages workflow (deploys on push to `main`); one-step commands for GitHub Pages / Vercel / Cloudflare Pages; rollback procedure with tag `v1.0.0`; cache/headers notes | `.github/workflows/pages.yml` (push `main` + `workflow_dispatch`, `contents: read` / `pages: write` / `id-token: write`, concurrency `pages`, build → `upload-pages-artifact@v3`, deploy → `deploy-pages@v4`; hardened in S1); `docs/deploy.md` | pass | `.github/workflows/pages.yml`, `docs/deploy.md` |
| Secret scan | No secrets, credentials, tokens or keys in the working tree or full git history | 0 suspicious filenames ever committed; no `.env*` in the worktree; 0 token/key pattern matches; 0 generic secret assignments in history; no emails in tracked text; remote has no credentials; authors `Capy <capy@capy.ai>` (66) and `daniam-id <adam.daniamm@gmail.com>` (11); the owner's own commit email appears in the history and three doc lines; internal evidence paths and ephemeral tunnel URLs only (sanitized in the post-release audit) | pass | `docs/deploy.md` § Secret scan |
| Docs | Release notes, README refresh, deploy/rollback docs, decision log, backlog | `docs/release-notes.md` (v1.0.0), `README.md` (screenshots from approved M6 renders, two doors, quick start, subpath build, structure, quality, deploy, limitations, provenance), `docs/deploy.md`, `docs/decisions.md` D-030, `docs/backlog.md` | pass | `docs/release-notes.md`, `README.md`, `docs/deploy.md` |
| Live deploy | GitHub Pages serves the subpath build | Live at https://daniam-id.github.io/pixelverse/ (workflow run `52256882671`, success); `/v3/`, `/atlas/`, `/atlas/journal/`, `/robots.txt`, `/sitemap.xml`, `/404.html` 200; preview tunnel retired | pass | `renders/m7/live-verify.json`, `reports/post-release-audit-v1.0.0.md` §B |

## Gate results (Post-release audit — S0, 2026-12-28)

Baseline `main` `2ed92ae` (tag `v1.0.0`), live at https://daniam-id.github.io/pixelverse/. Full report: `reports/post-release-audit-v1.0.0.md`; plan: `docs/stabilization-plan.md`.

| Area | Criterion | Measured | Status | Evidence |
|---|---|---|---|---|
| Live functional | Full E2E suite against the live content + direct live checks | Full suite 54/61 via path-rewriting proxy (7 failures are root-build href assertions vs the correct `/pixelverse/` links); direct live E2E **12/12**; 9 routes 200, 0 console errors, 0 outside requests | pass | `reports/post-release-audit-v1.0.0.md` §B7 |
| Accessibility (live) | axe-core 0 violations; contrast ≥ 4.5:1; keyboard | axe-core 4.14.1 **0 violations** on 20 live states/pages; manual contrast min **5.28:1** (37 checks); keyboard pass | pass | §B8 |
| Responsive (live) | 6 viewports 390×844 → 1920×1080 | 6/6 pass, 0 overflow, 0 errors | pass | §B9 |
| Browser compatibility | Chromium + Firefox + WebKit | Chromium verified; Firefox static pages pass, game boot unverified (headless WebGL disabled on the device); WebKit/Safari unverified | partial — hardware pass pending | §B4 |
| Performance (live) | Bundle ≤ 600 / 150 KB; budgets; soak | Game **586.5 KB** gzip / Atlas **139.2 KB** gzip (= M7 evidence); `?perf=1` overlay live on all tiers; 150 s soak flat (heap 35.7–39.6 MB) | pass (real-GPU fps unverified) | §C |
| Security & licensing | Secret scan; GitHub settings; licence | Secret scan clean (tree + full history, 0 tokens, `npm audit` 0); scanning/push protection/Dependabot and branch/tag rulesets were disabled at audit time (enabled after); no `LICENSE` at audit time (added in S2) | findings → S1/S2 | §A |
| Docs & evidence | URL sweep; rollback drill; stale docs | 42 tunnel URLs in 19 files rewritten; rollback drill: tag deploy rejected by the `github-pages` environment policy, re-run of the last known-good run on `main` succeeded; docs corrected | pass | §B6, §J |

## Gate results (S7 — automated quality enforcement, 2026-12-28)

Branch `s7-quality-enforcement`, PR #18. Workflow `.github/workflows/quality.yml`, single job/check `quality`.

| Check | Result | Evidence |
|---|---|---|
| PR run on the clean code head `f23ddbd8` | **success** | run `52318847648` (16.6 min) — typecheck, lint 0/0, unit 257, PQF 10, root build, bundle 581.9 / 139.2 KB, root E2E 61, subpath build + `verify:subpath`, subpath E2E 24 |
| Local gate on `f23ddbd8` | **pass** | tsc clean · lint 0/0 · vitest 257/257 · pqf:test 10/10 · build OK · bundle 581.9 / 139.2 KB · pqf:bundle PASS · playwright 61 passed (6.5 min) · build:pages + verify:subpath passed · subpath E2E 24 passed (2.6 min) |
| Final head (revert + docs + `verify-subpath` settle fix) | **success** | PR #18 `quality` check — run ID in the PR body; tree = `f23ddbd8` + docs + the `scripts/verify-subpath.mjs` robustness fix |

**Intentional regression demonstrations** — temporary commits on the PR branch, each reverted before the next; the final head contains none of them (tree identical to `f23ddbd8` plus docs):

| Regression | Commit | Run | Failing step | Failure |
|---|---|---|---|---|
| Base-path: plain `<a href="/atlas/profile/">` instead of `<Link>` on the Atlas cover | `8ae45d53` | `52322029631` | `Verify subpath build` | `FAIL atlas: root-absolute links outside /pixelverse/: /atlas/profile/` — the root E2E suite passed first |
| Bundle budget: 42 KiB incompressible probe imported by `/v3/` | `8f028adf` | `52323913968` | `Bundle budget gate` | `FAIL game first visit JS gzip bytes: measured 639386, limit 614400`; `FAIL atlas projects JS gzip bytes: measured 185958, limit 153600` |
| Type error: `const typeProbe: number = 'not a number'` | `c134c2bd` | `52324474237` | `Typecheck` | `error TS2322: Type 'string' is not assignable to type 'number'` |
| Lint error: conditional `useState` | `7dd89edf` | `52324690359` | `Lint` | `react-hooks/rules-of-hooks` error, exit 1 |
| Unit failure: `DEMO_LABEL` changed to `'Demo content'` | `ff35fdba` | `52324920016` | `Unit tests` | `tests/unit/m4atlas.test.ts` — `expected 'Demo content' to be 'Demonstration content'` |

Run URLs: `https://github.com/daniam-id/pixelverse/actions/runs/<id>`. The base-path run shows the root E2E suite passing before `Verify subpath build` fails — the root build cannot see base-path regressions; the subpath steps catch them.

The first final-head run (`52325344724`) failed in `Verify subpath build` on a slow-runner timing flake: Next.js `<Link>` prefetches were still pending after the 6 s settle window, and a same-URL prefetch reset the document's recorded status. `scripts/verify-subpath.mjs` now keys requests by request object (no same-URL clobbering) and waits up to 20 s for pending requests; the re-run on the final head passed.

## Gate results (v1.0.1 patch release, 2026-12-29)

Branch `release-v1.0.1` off `main` (`3b298ec`), release PR #19. Patch release: post-release stabilization S0–S7 and repository hardening; no new features, no visual identity, gameplay, art or budget changes.

| Gate | Result | Evidence |
|---|---|---|
| `quality` workflow on the release PR head | **success** | PR #19 `quality` check — run ID in the PR body: typecheck, lint 0/0, unit 257, PQF 10, root build, bundle 581.9 / 139.2 KB, root E2E 61, subpath build + `verify:subpath`, subpath E2E 24 |
| Version | `1.0.1` | `package.json`, `package-lock.json` (root `version` and `packages[""].version`) |
| Release notes | v1.0.1 section dated 2026-12-29 | `docs/release-notes.md` — S0–S7 + repository hardening, baseline/rollback, unchanged limitations |
| Rollback target | last verified deployment: v1.0.0 deploy on `main` `2ed92ae`, run `52256882671` (re-run verified success 2026-12-28); current production v1.0.1 (`main` `d3a36d8`, run `52442508365`) | `docs/deploy.md`, `README.md`, `docs/release-notes.md`, `docs/decisions.md` |
| Docs | D-031, backlog v1.0.1 column, applied protection settings | `docs/decisions.md`, `docs/backlog.md`, `docs/pqf-operations.md`, `docs/stabilization-plan.md` |
| Tag and deploy | `v1.0.1` annotated tag on the merged `main` commit (`d3a36d8`), GitHub Release `v1.0.1`, Pages deploy run `52442508365` success, live verified 2026-12-29 | created after Adam's merge approval; evidence in the release report |

## Notes on measurement definitions

- **Main-pass draw calls** (`stats().mainCalls`) counts visible meshes in the scene graph — the number an artist controls. **Total GPU calls** (`stats().calls`) is `renderer.info.render.calls` accumulated across the shadow map, main pass, bloom mip chain and grade pass in one frame (`gl.info.autoReset = false`, reset at frame start).
- **Frame times** are measured with `performance.now()` deltas between `requestAnimationFrame` callbacks in headless Chromium on the paired device's SwiftShader software rasterizer. They are a low-end proxy; the 60 FPS desktop target is verified by budget compliance, not by GPU timing.
- **Loading** is `window.__pixelverse.ready === true`, set after the first four rendered frames with all textures, sprites and audio engine loaded.

## Known limitations

- The paired device has no GPU (QEMU Cirrus VGA, SwiftShader). 60 FPS on capable desktop hardware is not directly measured; it is inferred from draw-call, triangle and texture budgets and from the software-renderer proxy.
- The mobile Low tier runs at 11.9–16.2 FPS (75.0 ms portrait / 87.9 ms landscape) on SwiftShader; the ≥ 30 FPS mobile gate needs a hardware device pass.
- The visual quality gate after M1-R is recorded in `renders/m1r/reviewer-rubric.md` Part 2 and `reports/m1-benchmark.md` §0 (M1.3 round 5 was 5/6/4/7/6/7/7/8/7/5, premium test NO; M1-R replaced the dithered 3D kit with hand-authored pixel-art sprites in 3D space, a clean posterized ground shader, a calm banded cloud sea and no dither).
- Audio has not been auditioned by ear; evaluation is by construction, objective signal analysis and live Chromium capture (`renders/m1/audio-report.md`).
- Real portfolio content is not yet available; every sample section is labelled Demonstration content in the Atlas and in the game, and `docs/content-intake.md` lists what Adam must supply.
- Blender 5.0.1 was installed via apt for M1-R Experiment C; its two procedural models (`public/models/bell_pavilion.glb`, `inn.glb`) ship behind the debug-only `?models=1` flag and are not used in normal boot. In normal boot the village buildings and props are hand-authored pixel-art sprites from `tools/pixelart/buildings.ts` rendered as billboards in 3D space, the ground is a custom posterized shader over clean atlases, and trees, isles, cloud banks, cloud sea, ridges, signs and windmill sails are handcrafted pixel-art plates (see `docs/decisions.md` D-015).
