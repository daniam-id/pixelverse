# M1-V3.2 — Hardware performance verification protocol

The build device has **no GPU**; every frame time in `reports/m1-v3-benchmark.md` is a SwiftShader software-rasterizer proxy. Real-hardware frame rate is **unverified** until this protocol is run on a real laptop and a real phone.

## What is already in the build

- **`?perf=1` overlay** (read-only, 4 Hz DOM text update; does not change rendering): add `perf=1` to the URL. It shows the quality tier, view mode, fps, average frame time, p95 frame time, draw calls, triangles, textures, geometries, viewport, device pixel ratio and internal render resolution. Bottom-right on desktop; bottom-left above the USE button on mobile.
- **Console API:** `window.__pixelverse.stats()` returns `{ calls, mainCalls, triangles, textures, geometries, frameMs, fps, frameTimes, quality, player, camera, loadMs }`; `window.__pixelverse.getState()` returns the interaction state.
- **Quality tiers:** `?quality=high` (default; 2048² shadow map, bloom, 8 village / 3 sanctuary / 5 kingdom point lights, 760 grass tufts), `?quality=medium` (1024² shadows, 420 tufts), `?quality=low` (no shadows, no bloom, 5 village / 2 sanctuary / 2 kingdom point lights, 180 tufts); `?res=0.4` lowers the internal render resolution (default 0.5).

## Protocol (about 5 minutes per device)

1. Open the play view with the overlay: `https://daniam-id.github.io/pixelverse/v3/?perf=1`
2. Wait ~10 s for the camera to settle and shaders to compile. Read the overlay (fps, avg ms, p95 ms, calls, tris, render resolution).
3. Walk with WASD / the on-screen controls for ~5 s and read the overlay again (moving view).
4. Open the benchmark framing: `https://daniam-id.github.io/pixelverse/v3/?shot=benchmark&perf=1` — wait ~10 s and read the overlay.
5. Repeat step 1–2 with `&quality=medium` and `&quality=low` (and `&res=0.4` if the default is slow on the phone).
6. Screenshot the overlay (or copy `window.__pixelverse.stats()` from the console) and note the device: model / CPU / GPU / browser / OS.

## Pass criteria

| Device | Target | Tier |
|---|---|---|
| Mid-range laptop, 1920×1080 | ≥ 60 fps (avg frame ≤ 16.7 ms) | high (default) |
| Mid-range phone, 390×844 | ≥ 30 fps (avg frame ≤ 33.3 ms) | low (and ideally high) |

If a target is missed, record which tier holds it (`medium` / `low` / `res=0.4`) and the overlay numbers for that tier. The overlay is the evidence; no other tooling is needed.

## What to send back

- Device name, CPU/GPU, browser, OS.
- For each tier: fps, avg ms, p95 ms, calls, tris, render resolution (a screenshot of the overlay is enough).
- Which tier met the target (or the closest).

## Current status

- **Unverified on real hardware.** The numbers below are SwiftShader software-rasterizer proxies from the M6 build (2026-12-28, `renders/m6/perf.json`); they are not representative of a GPU and are recorded only as a baseline for the hardware pass.
  - **High, 1920×1080:** village 596.0 ms avg / 1.5 fps, sanctuary 683.7 ms / 1.4 fps, kingdom 666.3 ms / 1.8 fps; 77–139 draw calls (85–105 main-pass), 116,697–138,447 triangles, 65–81 textures; benchmark route ready in 1.76 s (3.82 s wall).
  - **Medium, 1920×1080:** 365.6–456.9 ms avg / 1.8–2.2 fps; 57–96 draw calls (59–64 main-pass), 154,919–163,585 triangles; benchmark ready in 1.70 s (2.95 s wall).
  - **Low, 1920×1080:** 332.7–390.4 ms avg / 2.0–3.9 fps; 45–69 draw calls (56–67 main-pass), 116,715–123,381 triangles; benchmark ready in 1.96 s (3.17 s wall).
  - **Mobile Low, 390×844 portrait:** 75.0 ms avg / 168.8 ms p95 / 16.2 fps; 45 draw calls, 119,839 triangles; ready in 1.15 s. **844×390 landscape:** 87.9 ms avg / 263.0 ms p95 / 11.9 fps; 48 draw calls, 119,911 triangles; ready in 1.08 s.
  - **Assets:** 9.97 MB total (models 8.15 MB, v3 plates 0.71 MB, art 0.59 MB, assets 0.34 MB, fonts 0.18 MB) — within the 30 MB budget.
- **The 30 FPS mobile target is not met on the SwiftShader proxy** (16.2 fps portrait / 11.9 fps landscape). SwiftShader is a CPU rasterizer on a shared build device; the 30 FPS gate stays pending a hardware pass. What the proxy can control is within budget: low tier is 45–69 draw calls and ~117k–123k triangles, with the internal render resolution at 0.5× (195×422 backing store on a 390×844 viewport).
- The scene at high tier is a ~117k–138k-triangle, 77–139-draw-call, 65–81-texture toon-shaded set with one 2048² shadow map, bloom and up to 8 point lights. Low tier drops shadows/bloom and simplifies the living set (merged static waystone runes, no crystal pedestals, sky-garden flowers folded into the tree mesh, no rune hearts or waterfall lip), and the lazy `V3Kingdom`/`V3Sanctuary` modules **stay mounted and are hidden (`visible={near}`)** when the traveler is far away (hysteresis 34/46 and 30/36 units; M6 soak fix, `docs/decisions.md` D-029). Hardware results will replace the proxies in this report when available.

## Running the hardware pass (Adam)

1. On a mid-range laptop (1920×1080, Chrome/Edge/Firefox) and on a phone (390×844, Chrome/Safari), open the URLs in the protocol above.
2. For each tier, note the overlay numbers or copy `window.__pixelverse.stats()` from the console, and screenshot the overlay.
3. Send the results back in the thread (or paste them into a reply): device model, CPU/GPU, browser, OS, and the per-tier numbers. They will be recorded in `renders/m6/hardware-results.json` and replace the SwiftShader proxies in this document and in `reports/m6-v3-qa.md`.
