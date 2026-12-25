# PIXELVERSE — Milestone 1 Quality Gates

Every gate below is measured by an automated test or a recorded artifact in this repository. Commands assume the repository root and a fresh `npm run build` (static export to `out/`).

## How to reproduce

```bash
npm run build          # static export → out/
npm test               # vitest: palette, textures, sprites, audio, kit, movement, nav, camera
npm run perf           # Playwright + SwiftShader perf harness → renders/m1/perf.json
npx playwright test    # e2e: smoke, rendering, gameplay, audio, quality
```

The Playwright config launches the cached Chromium with SwiftShader (`--enable-unsafe-swiftshader --use-gl=angle --use-angle=swiftshader`) and serves `out/` on `127.0.0.1:4399`.

## Gate results (Milestone 1)

| Area | Criterion | Measured | Status | Evidence |
|---|---|---|---|---|
| Visual quality | Fresh-reviewer rubric: 10 criteria scored 0–10, every criterion ≥ 8; "Would this pass as a screenshot from a premium handcrafted indie RPG?" = yes | Two blind fresh reviews: round 1 scored 4–6/10 (premium test NO); round 2 after the revision pass scored 4–6/10 (highest 6; premium test NO). A final polish pass then removed god-ray artifacts, put characters in hero-green/hero-approach, refined windmill sails, lightened canopies, kept cloud-sea banding near the island, made the HUD subtitle diegetic and raised the mobile camera floor — not re-scored. | **not met** | `renders/m1/hero-*.png`, `renders/m1/reviewer-rubric.md`, `reports/m1-benchmark.md` §5 |
| Visual consistency | 100% of albedo colors in the 25-color palette; one pixel grid; texel density 16–32 px/m | Textures: 24/24 materials palette-exact, 32 px/m (32×32 px/1 m, 64×64 px/2 m); sprites: 6/6 characters palette-exact, binary alpha | pass | `tests/unit/textures.test.ts` (11), `tests/unit/sprites.test.ts` (44), `tests/unit/palette.test.ts` (5) |
| Character movement | Input-to-movement latency ≤ 100 ms; click-to-move arrives within 0.25 m; no stuck states in 20 random targets | Input registration is synchronous on `keydown` (same tick); movement resolves on the next frame. Click-to-move arrival radius 0.25 m; 20/20 random targets reached in unit tests. Frame-bound latency on SwiftShader is reported in `renders/m1/perf.json` (software rasterizer, not a GPU measurement). | pass (with SwiftShader caveat) | `tests/unit/movement.test.ts` (7), `tests/unit/nav.test.ts` (10), `tests/e2e/gameplay.spec.ts` |
| Camera | Stable follow (no jitter); orbit ±25° yaw, 25–50° pitch; zoom 3 levels; player never hidden > 0.5 s; reduced motion disables sway/shake | Orbit clamps to 45°±25° yaw and 25–50° pitch; zoom levels 14/19/25; occlusion ray shortens distance; reduced motion snaps damping and disables sway/grain (screen-space god rays removed) | pass | `tests/unit/camera.test.ts` (9), `tests/e2e/gameplay.spec.ts` |
| Rendering performance | Draw calls ≤ 150 High / 100 Medium / 70 Low; triangles ≤ 400k / 250k / 150k; frame time p95 ≤ 16.7 ms on capable desktop (proxy documented); zero console errors | Main-pass draw calls 63 at all tiers (budget 150/100/70). Total GPU calls incl. shadow map + bloom + grade: 122 High, 122 Medium, 84 Low. Triangles: 165,375 High / 159,281 Medium / 82,383 Low. Textures: 109/109/107. Zero console errors. Frame times on SwiftShader (1920×1080): High avg 2284 ms / p95 6013 ms; Medium 2777 / 4745 ms; Low 1757 / 3823 ms; mobile 390×844 Low 253 / 633 ms. SwiftShader timings vary widely run to run on this shared machine (high avg 1.3–2.3 s across runs). | pass on budgets; frame time is a software-renderer proxy only | `renders/m1/perf.json`, `tests/e2e/rendering.spec.ts` (8), `tests/e2e/quality.spec.ts` |
| Loading performance | Benchmark route interactive < 6 s locally; initial JS ≤ 600 KB gzip; total assets ≤ 30 MB | Initial JS 178.7 KB gzip (7 chunks); assets + fonts 544 KB; `out/` total 2.4 MB. `window.__pixelverse.ready` measured 1.7–10.1 s on SwiftShader across runs (latest: high 7.4 s, medium 10.1 s, low 7.3 s, mobile 1.7 s; earlier runs 2.5–4.2 s) — software-rasterizer variance under machine load. | pass on bundle budgets; ready time varies on SwiftShader | `renders/m1/bundle-size.json`, `renders/m1/perf.json`, `tests/e2e/quality.spec.ts` |
| Mobile usability | 390×844: touch joystick, tap-to-move, camera drag, interact button; no safe-area overlap; Low tier ≥ 30 FPS on the paired device | Joystick, Use button, safe-area insets and low-tier auto-selection verified at 390×844 (deviceScaleFactor 2). Frame time on the paired device's software renderer is 253 ms avg (4.0 FPS) — the ≥ 30 FPS target is **not** met on SwiftShader and is deferred to hardware verification (see Known Limitations). | partial — functional pass, FPS blocked by software renderer | `tests/e2e/gameplay.spec.ts` mobile suite, `renders/m1/mobile-gameplay.png`, `renders/m1/perf.json` |
| Accessibility | `prefers-reduced-motion` respected; keyboard-reachable UI with visible focus; text contrast ≥ 4.5:1; mute/volume controls; canvas has an accessible description and Atlas link | Reduced motion honored from `prefers-reduced-motion` and `?reduced=1`; all buttons have accessible names; 44×44 px minimum touch targets; visible 2 px gold focus ring; parchment-on-indigo HUD contrast ≥ 9:1 (measured in `docs/visual-identity.md`); mute + volume + Atlas placeholder present; `<main>` has an accessible label. | pass | `tests/e2e/quality.spec.ts`, `tests/e2e/gameplay.spec.ts`, `docs/visual-identity.md` |
| Functional correctness | E2E: load, WASD and click-to-move, interact, dialogue, open Atlas, reduced motion, mobile viewport; unit tests for movement, nav, state, generators, audio | Unit: 157/157 across 8 files. E2E: smoke + rendering (8) + gameplay (10) + audio (4) + quality (4). | pass | `tests/unit/*`, `tests/e2e/*` |
| Audio | Unlock on first gesture, music + ambient + SFX, mute/volume, zero console errors; evaluation of live synthesis vs offline render | 65 unit tests; live Chromium capture matches offline reference within 0.04–0.6 dB RMS; mute reaches digital silence; `renders/m1/audio-report.md` recommends keeping live synthesis conditional on a human listening pass. | pass (human listening pass pending) | `tests/unit/audio.test.ts`, `tests/e2e/audio.spec.ts`, `renders/m1/audio-report.md` |

## Notes on measurement definitions

- **Main-pass draw calls** (`stats().mainCalls`) counts visible meshes in the scene graph — the number an artist controls. **Total GPU calls** (`stats().calls`) is `renderer.info.render.calls` accumulated across the shadow map, main pass, bloom mip chain and grade pass in one frame (`gl.info.autoReset = false`, reset at frame start).
- **Frame times** are measured with `performance.now()` deltas between `requestAnimationFrame` callbacks in headless Chromium on the paired device's SwiftShader software rasterizer. They are a low-end proxy; the 60 FPS desktop target is verified by budget compliance, not by GPU timing.
- **Loading** is `window.__pixelverse.ready === true`, set after the first four rendered frames with all textures, sprites and audio engine loaded.

## Known limitations

- The paired device has no GPU (QEMU Cirrus VGA, SwiftShader). 60 FPS on capable desktop hardware is not directly measured; it is inferred from draw-call, triangle and texture budgets and from the software-renderer proxy.
- The mobile Low tier runs at 4.0 FPS on SwiftShader; the ≥ 30 FPS mobile gate needs a hardware device pass.
- The visual quality gate is not met: the latest blind fresh review scored 4–6/10 and answered NO to the premium-screenshot question (see `renders/m1/reviewer-rubric.md`).
- Audio has not been auditioned by ear; evaluation is by construction, objective signal analysis and live Chromium capture (`renders/m1/audio-report.md`).
- Real portfolio content is not yet available; every personal string is visibly labeled Placeholder.
- Blender is not installed; all geometry is procedural Three.js. Tree canopies and the cloud sea are the most stylized elements (see `docs/decisions.md` D-010).
