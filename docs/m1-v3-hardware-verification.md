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

- **Unverified on hardware.** SwiftShader proxies on the build device (1920×1080 high: 370.2 ms avg / 2.7 fps proxy, 79 draw calls, 124,711 triangles, 62 textures; low: 214.5 ms, 42 calls, 68,361 triangles; mobile 390×844 low: 46.0 ms avg / 21.7 fps proxy, 39 calls; ready 2.56 s high, 1.42 s mobile low).
- The scene is a ~125k-triangle, 79-draw-call, 62-texture toon-shaded set with one 2048² shadow map, bloom and 8 point lights at high tier; low tier drops shadows/bloom to 42 draw calls and ~68k triangles. Hardware results will replace the proxies in the report when available.


## PQF 1.0 extension
Use an approved candidate's exact commit and verified preview, not a mutable historical tunnel. At each quality tier capture 60 seconds of actual gameplay and transitions (Village, Sanctuary, and newly accepted districts), plus 10-minute mobile session for thermal/stability observations. Record browser version, model/GPU/OS, viewport/DPR, quality, renderer, average FPS, frame p95, ready time (cold and warm), asset load, calls/triangles/textures/geometries before/after transitions. Report crashes, stutters, control issues and trend. Retain screenshots/metrics with commit in milestone report. Software data is diagnostic only; hardware remains PENDING unless a named device is measured.
