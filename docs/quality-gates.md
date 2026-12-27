# PIXELVERSE — Quality Gates (PQF 1.0, V3)

This section is normative for V3 once PQF is approved. Historical M1/M2 results below are preserved as evidence, not the current standard. The original route comparisons remain functional; the canonical quality target is /v3/.

## Gate matrix

| Gate | Acceptance and evidence |
|---|---|
| Static and functional | npm ci, typecheck (0 errors), lint (0 errors; at most 20 existing warnings, no new warnings per review), Vitest and PQF failure-path tests, fresh static export, full Playwright suite for milestones |
| V3 runtime | All required scenarios load correct V3, tier and district/shot; no console/page errors, failed requests or HTTP failures. Existing Village and Sanctuary E2E maintained; extend with Kingdom when M3 integrates. |
| Structural performance | scripts/pqf/budgets.json is the V3 source of truth. Total GPU calls high/medium/low ≤120/100/70 (medium calibrated provisionally), triangles ≤150k, textures ≤120, JS gzip ≤600 KiB, all public runtime assets ≤30 MiB. Warn at 90%; limits inclusive. Legacy src/game/systems/quality.ts retains V1 limits/configuration; do not conflate main-pass mesh estimates and total GPU calls. |
| Fresh measurement | npm run perf rebuilds an immutable clean checkout, measures actual V3 HTTP JS including lazy chunks through settled ready, validates exported public asset bytes, captures metrics on 8 scenarios. SHA, run ID, manifest hash, browser, renderer, viewport, samples and screenshot hash recorded. Never read old renders/m1/perf.json as current evidence. |
| Visual regression | Compare current and immutable approved baseline builds on same CI renderer, viewport, DPR, t=13.5, same shot/position; retain candidate, reference and highlighted diffs. Provisional thresholds: >5% pixels with max RGB channel delta >32 or mean absolute RGB delta >5 triggers REVIEW_REQUIRED. Calibrate on repeated captures; no automatic promotion/threshold changes. These thresholds are not an art quality score. |
| Visual review | Fresh independent rubric (9 existing categories): overall ≥8.5, each ≥8.0, premium ≥8.5; proposed PQF addition each new district ≥8.0 and no unresolved major defect without owner waiver. Compare old districts with accepted baseline, investigate meaningful regression. |
| Gameplay/camera | Prior flows and new flows pass, no critical clipping/occlusion, unreachable interactions or trapped players; real traversal tested in addition to diagnostic teleports. |
| Mobile / accessibility / audio | Touch path, USE/dialogue/keyboard/visible focus, no overflow, contrast, reduced motion and mute; review real device and listening evidence. Any untested assertion is PENDING. |
| Hardware | Target desktop ≥60 FPS, phone ≥30 FPS, high ready ≤3s on named real devices. Software frames diagnostic only; hardware status PENDING until measured. |
| Review / release | Appropriate independent review + verifier per AGENTS.md and docs/pqf-operations.md; exact candidate SHA and owner acceptance. No self-approval or unapproved merge. |

Any failed hard gate blocks normal acceptance; report explicit owner waivers (not machine PASS). No weighted score compensates for failures.

## Run and inspect

- `npm run pqf:test`: dependency-free negative and positive gate tests.
- `npm run perf`: requires npm ci, installed Playwright Chromium, clean committed tracked tree; builds from scratch and writes .pqf/candidate/report.json and PNGs. Do not run while other work uses the same checkout/out or port 4499. `npm run perf:legacy` preserves the original V1 historical harness.
- CI uses same Node/Chromium and runner for immutable baseline checkout and candidate; runs full build, E2E and visual comparison. Artifacts expire after 30 days; retain approved manifest and historical review evidence.
- `node scripts/pqf/compare.mjs .pqf/candidate .pqf/baseline <candidate-sha> <run-id>`: requires both captures produced in one run with identical manifest and environment. Pass `--run-id` to measure.mjs for paired local measurements. A diff is review-required, not an automatic judgement of quality. For intentional improvements the owner may approve a scoped exception through the PR; until then the diff gate is not considered PASS. Future baseline promotions use reviewed commits only.
- M2-V3.3 immutable baseline uses main commit 3666c3f and PR #4. M3 PR #5 is independent; when integrating, append candidate-only scenarios (`candidateOnly: true`) for Kingdom so the candidate is measured and captured without trying to load Kingdom on M2. Inspect those captures manually; only remove the flag and promote the approved commit in a reviewed follow-up.
- See docs/pqf-operations.md for rollout, independent review, waiver, evidence retention and debt. CI and real hardware verification must actually run before claims of readiness.

---

# Historical quality gate results (original document)

## Milestone 1 Quality Gates

Every gate below is measured by an automated test or a recorded artifact in this repository. Commands assume the repository root and a fresh `npm run build` (static export to `out/`).

## How to reproduce

```bash
npm run build          # static export → out/
npm test               # vitest: palette, textures, sprites, pixelart, audio, kit, movement, nav, camera
npm run perf           # Playwright + SwiftShader perf harness → renders/m1/perf.json
npx playwright test    # e2e: smoke, rendering, gameplay, audio, quality
```

The Playwright config launches the cached Chromium with SwiftShader (`--enable-unsafe-swiftshader --use-gl=angle --use-angle=swiftshader`) and serves `out/` on `127.0.0.1:4399`.

## Gate results (Milestone 1)

| Area | Criterion | Measured | Status | Evidence |
|---|---|---|---|---|
| Visual quality | Fresh-reviewer rubric: 10 criteria scored 0–10, every criterion ≥ 8; "Would this pass as a screenshot from a premium handcrafted indie RPG?" = yes | Five blind fresh reviews: round 1 scored 4–6/10 (premium test NO); round 2 scored 4–6/10 (highest 6; NO); round 3 after the M1.1 art pass scored 4–6/10 (highest 6; NO); round 4 after the M1.2 art pass scored 4–8/10 (only UI/HUD at 8; NO); round 5 after the M1.3 de-noise + focal-architecture pass (lower global dither/tilt/grain, speckle-cleanup pass on every texture atlas, calm low-contrast cloud-sea tile with pale horizon haze, ridge base band removed, lighthouse and bell rebuilt, hero shots recomposed) scored **5 / 6 / 4 / 7 / 6 / 7 / 7 / 8 / 7 / 5** — UI/HUD craft stays at 8, architecture and depth rose to 7, the premium test rose from 4 to 5, but material craft stayed at 4 and composition at 5, and the premium-screenshot question is **NO**. The single biggest remaining lever is the dither baked into the texture recipes and cloud-sea tile (screen-door noise on plaster, hillsides, cobblestones and the cloud sea) plus hero framing/landmark scale. | **not met** | `renders/m1/hero-*.png`, `renders/m1/hero-green-hud.png`, `renders/m1/mobile-gameplay.png`, `renders/m1/reviewer-rubric.md`, `reports/m1-benchmark.md` §5 |
| Visual consistency | 100% of albedo colors in the 25-color palette; one pixel grid; texel density 16–32 px/m | Textures: 24/24 materials palette-exact, 32 px/m (32×32 px/1 m, 64×64 px/2 m); sprites: 6/6 characters palette-exact, binary alpha; pixel-art plates (sky, trees, isles, signs, sail, cloud strips, cloud sea, ridges) 100% palette-exact (ART palette) and deterministic; whole frame rendered on one 640×360 pixel grid (195×422 mobile) upscaled by integer nearest, quantised to the 95-colour render palette with **no dither** (M1-R: `uDither = 0`; band transitions are authored in the plates with a low-frequency 2×2 cluster threshold); M1-R adds the 19-piece building sprite atlas (`public/art/buildings.png`, palette-exact) | pass | `tests/unit/textures.test.ts` (11), `tests/unit/sprites.test.ts` (44), `tests/unit/palette.test.ts` (5), `tests/unit/pixelart.test.ts` (6), `tests/e2e/rendering.spec.ts` (canvas 640×360, CSS 1920×1080, `image-rendering: pixelated`) |
| Character movement | Input-to-movement latency ≤ 100 ms; click-to-move arrives within 0.25 m; no stuck states in 20 random targets | Input registration is synchronous on `keydown` (same tick); movement resolves on the next frame. Click-to-move arrival radius 0.25 m; 20/20 random targets reached in unit tests. Frame-bound latency on SwiftShader is reported in `renders/m1/perf.json` (software rasterizer, not a GPU measurement). | pass (with SwiftShader caveat) | `tests/unit/movement.test.ts` (7), `tests/unit/nav.test.ts` (10), `tests/e2e/gameplay.spec.ts` |
| Camera | Stable follow (no jitter); orbit ±25° yaw, 25–50° pitch; zoom 3 levels; player never hidden > 0.5 s; reduced motion disables sway/shake | Orbit clamps to 45°±25° yaw and 25–50° pitch; zoom levels 14/19/25; occlusion ray shortens distance; reduced motion snaps damping and disables sway/grain (screen-space god rays removed) | pass | `tests/unit/camera.test.ts` (9), `tests/e2e/gameplay.spec.ts` |
| Rendering performance | Draw calls ≤ 150 High / 100 Medium / 70 Low; triangles ≤ 400k / 250k / 150k; frame time p95 ≤ 16.7 ms on capable desktop (proxy documented); zero console errors | M1-R: main-pass draw calls **57 High / 57 Medium / 55 Low** (budget 150/100/70). Total GPU calls incl. shadow map + bloom + grade: **94 High, 94 Medium, 76 Low**. Triangles: **34,733 High / 29,067 Medium / 20,993 Low**. Textures: **94/94/90**. Zero console errors. Frame times on SwiftShader (1920×1080): High avg 264 ms / p95 551 ms; Medium 241 / 659 ms; Low 196 / 289 ms; mobile 390×844 Low 80 / 187 ms (12.6 FPS). SwiftShader timings vary widely run to run on this shared machine. (M1.3 was 71/71/70 main calls, 129/129/93 total calls, 96,805/90,721/46,523 triangles, 123/123/120 textures.) | pass on budgets; frame time is a software-renderer proxy only | `renders/m1/perf.json`, `tests/e2e/rendering.spec.ts` (9), `tests/e2e/quality.spec.ts` |
| Loading performance | Benchmark route interactive < 6 s locally; initial JS ≤ 600 KB gzip; total assets ≤ 30 MB | M1-R: initial JS **178.7 KB gzip** (7 chunks); assets + fonts + pixel-art plates **1.11 MB** (textures 564 KB, art 628 KB, models 172 KB, fonts 200 KB, sprites 196 KB); `out/` total **3.5 MB**. `window.__pixelverse.ready` measured **2.5 s high / 2.2 s medium / 1.8 s low / 1.4 s mobile** on SwiftShader in the latest run; earlier runs ranged 1.7–10.1 s under machine load. | pass on bundle budgets; ready time varies on SwiftShader | `renders/m1/bundle-size.json`, `renders/m1/perf.json`, `tests/e2e/quality.spec.ts` |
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
| Visual quality | Fresh-reviewer rubric ≥ 8 on every criterion | **not re-scored for M2**; M1-R gate not met (Subagent 19: 50/100, premium test NO; Subagent 20 post-fix re-review queued, not returned) | not met / pending | `renders/m1r/reviewer-rubric.md`, `reports/m1-benchmark.md` §0, `renders/m2/` |

## Notes on measurement definitions

- **Main-pass draw calls** (`stats().mainCalls`) counts visible meshes in the scene graph — the number an artist controls. **Total GPU calls** (`stats().calls`) is `renderer.info.render.calls` accumulated across the shadow map, main pass, bloom mip chain and grade pass in one frame (`gl.info.autoReset = false`, reset at frame start).
- **Frame times** are measured with `performance.now()` deltas between `requestAnimationFrame` callbacks in headless Chromium on the paired device's SwiftShader software rasterizer. They are a low-end proxy; the 60 FPS desktop target is verified by budget compliance, not by GPU timing.
- **Loading** is `window.__pixelverse.ready === true`, set after the first four rendered frames with all textures, sprites and audio engine loaded.

## Known limitations

- The paired device has no GPU (QEMU Cirrus VGA, SwiftShader). 60 FPS on capable desktop hardware is not directly measured; it is inferred from draw-call, triangle and texture budgets and from the software-renderer proxy.
- The mobile Low tier runs at 11.8 FPS on SwiftShader; the ≥ 30 FPS mobile gate needs a hardware device pass.
- The visual quality gate after M1-R is recorded in `renders/m1r/reviewer-rubric.md` Part 2 and `reports/m1-benchmark.md` §0 (M1.3 round 5 was 5/6/4/7/6/7/7/8/7/5, premium test NO; M1-R replaced the dithered 3D kit with hand-authored pixel-art sprites in 3D space, a clean posterized ground shader, a calm banded cloud sea and no dither).
- Audio has not been auditioned by ear; evaluation is by construction, objective signal analysis and live Chromium capture (`renders/m1/audio-report.md`).
- Real portfolio content is not yet available; every personal string is visibly labeled Placeholder.
- Blender 5.0.1 was installed via apt for M1-R Experiment C; its two procedural models (`public/models/bell_pavilion.glb`, `inn.glb`) ship behind the debug-only `?models=1` flag and are not used in normal boot. In normal boot the village buildings and props are hand-authored pixel-art sprites from `tools/pixelart/buildings.ts` rendered as billboards in 3D space, the ground is a custom posterized shader over clean atlases, and trees, isles, cloud banks, cloud sea, ridges, signs and windmill sails are handcrafted pixel-art plates (see `docs/decisions.md` D-015).

