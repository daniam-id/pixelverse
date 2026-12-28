# M1-V3.2 — Hardware performance verification protocol

The build device has **no GPU**; every frame time in `reports/m1-v3-benchmark.md` is a SwiftShader software-rasterizer proxy. Real-hardware frame rate is **unverified** until this protocol is run on a real laptop and a real phone.

## What is already in the build

- **`?perf=1` overlay** (read-only, 4 Hz DOM text update; does not change rendering): add `perf=1` to the URL. It shows the quality tier, view mode, fps, average frame time, p95 frame time, draw calls, triangles, textures, geometries, viewport, device pixel ratio and internal render resolution. Bottom-right on desktop; bottom-left above the USE button on mobile.
- **Console API:** `window.__pixelverse.stats()` returns `{ calls, mainCalls, triangles, textures, geometries, frameMs, fps, frameTimes, quality, player, camera, loadMs }`; `window.__pixelverse.getState()` returns the interaction state.
- **Quality tiers:** `?quality=high` (default), `?quality=medium` (1024² shadows), `?quality=low` (no shadows, no bloom, 5 point lights, 320 grass tufts); `?res=0.4` lowers the internal render resolution (default 0.5).

## Protocol (about 5 minutes per device)

1. Open the play view with the overlay: `https://lid-grows-extension-sofa.trycloudflare.com/v3/?perf=1`
2. Wait ~10 s for the camera to settle and shaders to compile. Read the overlay (fps, avg ms, p95 ms, calls, tris, render resolution).
3. Walk with WASD / the on-screen controls for ~5 s and read the overlay again (moving view).
4. Open the benchmark framing: `https://lid-grows-extension-sofa.trycloudflare.com/v3/?shot=benchmark&perf=1` — wait ~10 s and read the overlay.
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

- **Unverified on hardware.** SwiftShader proxies on the build device (M6 build, 2026-12-28; `renders/m6/perf.json`):
  - **High, 1920×1080:** village 431.2 ms avg / 2.6 fps, sanctuary 553.2 ms / 1.2 fps, kingdom 555.0 ms / 1.2 fps; 77–110 draw calls (85 main-pass), 126,971–136,573 triangles, 65–79 textures; benchmark route ready in 1.65 s (3.47 s wall).
  - **Medium, 1920×1080:** 454.9–554.9 ms avg; 68–83 draw calls (56–67 main-pass), 120,149–127,121 triangles; benchmark ready in 1.72 s.
  - **Low, 1920×1080:** 293.8–366.1 ms avg / 2.1–5.4 fps; 45–65 draw calls (56–61 main-pass), 116,715–122,983 triangles; benchmark ready in 2.31 s.
  - **Mobile Low, 390×844 portrait:** 76.6 ms avg / 185.3 ms p95 / 14.9 fps; 45 draw calls, 119,839 triangles; ready in 1.15 s. **844×390 landscape:** 87.3 ms avg / 197.1 ms p95 / 11.9 fps; 48 draw calls, 119,911 triangles; ready in 1.13 s.
  - **Assets:** 9.97 MB total (models 8.15 MB, v3 plates 0.71 MB, art 0.59 MB, JS chunks 0.34 MB, fonts 0.18 MB) — within the 30 MB budget.
- **The 30 FPS mobile target is not met on the SwiftShader proxy** (14.9 fps portrait / 11.9 fps landscape). SwiftShader is a CPU rasterizer on a shared build device and is not representative of a phone GPU; the 30 FPS gate stays pending a hardware pass. What the proxy can control is within budget: low tier is 45–65 draw calls and ~117k–123k triangles, with the internal render resolution at 0.5× (195×422 backing store on a 390×844 viewport).
- The scene at high tier is a ~127k–137k-triangle, 77–110-draw-call, 65–79-texture toon-shaded set with one 2048² shadow map, bloom and 8 point lights. Low tier drops shadows/bloom and simplifies the living set (merged static waystone runes, no crystal pedestals, sky-garden flowers folded into the tree mesh, no rune hearts or waterfall lip), and the lazy `V3Kingdom`/`V3Sanctuary` modules unmount when the traveler is far away (hysteresis 34/46 and 30/36 units). Hardware results will replace the proxies in the report when available.
