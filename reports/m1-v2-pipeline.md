# PIXELVERSE — M1-V2 Report: Artistic Pipeline Redesign

**Directive:** Adam, 2026-12-26T17:05:50Z — freeze M2 and every later milestone, keep PR #1 and #2 open and unmerged, preserve all work, do not begin M3, stop incremental polish on the procedural pipeline, and evaluate three genuinely different production pipelines on the same small playable location (the Origin Village green) with the same character, camera framing and lighting.
**Branch:** `m1-v2-pipeline-experiments` (off `m2-skill-sanctuary` at `a76b75e`; no PR opened, nothing merged).
**Status:** three playable experiments built, verified, recorded and published at public preview URLs. Independent blind review (Subagent 21) has returned: **A 8.4, C 7.1, B 6.3**; it recommends **C's hybrid 2.5D architecture with A's hand-painted 2D art pulled in ("C + A")**, or **A** if the game commits to a fixed-camera 2D adventure — see §7. The M1-R post-fix review (Subagent 20) also returned: 56/100, gate not met. No full-world reconstruction, no PR merge, no M3.

---

## 1. Public preview URLs (verified)

All six builds are static exports served over Cloudflare quick tunnels; every URL below was checked with `curl` (HTTP 200) **and** opened in headless Chromium through the public hostname (title, `window.__pixelverse.ready === true`, zero console errors, screenshot captured).

| Build | URL | What it is |
|---|---|---|
| **M1-R** | https://betting-existence-trees-arbitration.trycloudflare.com | Current M1-R build (`87beaf0`), unchanged |
| **M2** | https://berry-portrait-drilling-dealer.trycloudflare.com | Current M2 Skill Sanctuary build (`a76b75e`), unchanged |
| **M1-V2 hub** | https://high-bottom-sharp-bright.trycloudflare.com/v2/ | Index page linking the three experiments |
| **Experiment A** | https://high-bottom-sharp-bright.trycloudflare.com/v2/a/ | Hand-painted 2D layered plates + parallax + depth-aware sprites |
| **Experiment B** | https://high-bottom-sharp-bright.trycloudflare.com/v2/b/ | Handcrafted 3D geometry + pixel-art textures + 2D characters + cinematic lighting |
| **Experiment C** | https://high-bottom-sharp-bright.trycloudflare.com/v2/c/ | Hybrid 2.5D: painted backdrop plates + depth layers + interactive 3D set + 2D characters |

How to play any experiment: **WASD / arrows** walk, **Shift** sprint, **click the ground** to walk there, **E** interacts (bell, well, signpost, three villagers), **drag** orbits, **wheel** zooms, **B** toggles the shared benchmark framing (`?shot=green` also boots straight into it), **M** mutes. On touch devices a joystick and a **USE** button appear. `?hud=0` hides the HUD, `?quality=low|medium|high` and `?res=0.35…1.5` trade quality for speed on software renderers.

> Note: the quick-tunnel hostnames are ephemeral by design (they live as long as the detached `cloudflared` processes on this device). If a URL stops answering, the same static export is in `out/` and can be re-served with `node scripts/serve-out.mjs` (port 4399) or any static file server.

---

## 2. What each experiment is

All three share the same location (the village green: bell pavilion, inn, elder's house, stone tower, well, signpost, rune stone, banners, lamps, benches, flower beds, barrels, chest, cart, fences, trees, rocks, stream and bridge), the same traveler and four villagers, the same golden-hour light direction, the same interaction set (ring the bell, draw from the well, read the signpost, talk to the Elder / Innkeeper / Child), and the same benchmark camera: **position (11.5, 11.0, 17.0) → target (−1.5, 4.2, −2.8), fov 38** (for A, the 640×360 view centred on world x = 160 of the 960-wide painted world, which is the same composition the M1-R plate was drawn for).

### Experiment A — hand-painted 2D, layered parallax, depth-aware rendering
- **Assets:** `tools/pixelart/v2plates.ts` (new) composes the M1-R hand-authored pixel-art sprites and plates into a **960×360 world** split into layers: `sky.png` (sky, ridges, floating isles, cloud sea), `back.png` (hazed far trees, hedge, fence), `ground.png` (cliff face, flagstone ground, path, grass, baked contact shadows), 22 individual prop PNGs (`props/*.png` + `world.json` anchors/sort keys/glow sockets) and a 1100×360 `fore.png` (foreground lamp post, flowers, grass blades). 400 KB total.
- **Runtime:** `src/game/v2/SceneA.tsx` — a pure 2D canvas renderer at 640×360 internal, upscaled with `image-rendering: pixelated`. Layers scroll at different parallax rates (sky 0.20, back 0.50, world 1.00, foreground 1.15); props, NPCs and the player are **y-sorted** every frame so the traveler walks behind the bell pavilion, the well, the trees and the inn and in front of them when closer; buildings occlude characters; lantern and window glows are additive, flickering radial gradients; the bell swings as a drawn overlay when rung; the camera follows the player with look-ahead and clamps to the world.
- **Gameplay:** WASD / click-to-move in world pixels, collision against elliptical blockers, prompts, toast, dialogue, bell swing + chime, mobile USE button.

### Experiment B — handcrafted 3D geometry + authored pixel-art textures + 2D characters + cinematic lighting
- **Assets:** `tools/blender/make_v2_set.py` (new, Blender 5.0 headless) authors **20 GLB models** (37k triangles, 2.7 MB) with bevels, curved roofs (sagging ridge, upturned eaves, hip caps, barge boards), timber frames, dormers, balconies, flower boxes, lanterns, banners, a lathe-turned swinging bell, a lathe-turned well with water, barrels, crates, a cart, a rune stone with glowing glyphs, chest, fences, rocks and two tree species. Every part is **UV-mapped at world scale** (1 UV unit = 1 m) so the existing 24-material, 32 px/m pixel-art library (albedo + normal + roughness) tiles on the geometry instead of stretching per face. Materials are mapped by name in `src/game/v2/V2Set.tsx`, with palette-remapped foliage variants (`foliage`, `foliage_light`, `foliage_deep`), emissive windows, and non-metallic gold/iron so they read under the scene lights.
- **Runtime:** `src/game/v2/Scene3D.tsx` — React Three Fiber scene reusing the M1-R terrain shader, stream, foliage scatter, lighting rig (directional sun with shadows, hemisphere, ambient, fog, 8 point lights) and the 3D sky dome, cloud sea, ridge layers, isle field and cloud banks; 2D pixel-art characters via the existing `Sprite` billboard shader (rim light + fog); follow/orbit camera (drag, wheel) and the shared benchmark shot; swinging bell on ring; `V2PostFX` (bloom + a lighter cinematic grade: ACES, split-tone, tilt-shift, vignette, grain — no 128-colour quantisation loop, which both looks cleaner on 3D textures and is much faster on software GL).
- **Gameplay:** WASD / click-to-move in metres with acceleration, circle colliders, stream blocking except at the bridge, prompts, toast, dialogue, bell chime.

### Experiment C — hybrid 2.5D: handcrafted scene plates + depth layers + interactive 3D geometry + pixel-art characters
- **Assets:** the same Blender set and textures as B, plus three hand-painted plates from `tools/pixelart/v2plates.ts`: `public/v2/c/sky.png` (1536×512 dusk sky with sun glow, ridges, floating isles), `clouds.png` (1536×460 cloud sea band) and `fore.png` (1920×420 foreground foliage silhouette with flowers). 297 KB.
- **Runtime:** `src/game/v2/Scene3D.tsx` in `mode="c"` — the same 3D playable set, terrain, water, foliage, lighting and characters, rendered on a **transparent** canvas (alpha preserved through the post-processing chain) over the painted plates; the sky, cloud and foreground plates are DOM layers that shift with camera yaw/pitch for parallax (sky ×46 px, clouds ×96 px, foreground ×120 px at full orbit), the cloud plate is masked at the top so it melts into the sky, and the foreground foliage plate sits in front of the canvas. No 3D sky dome, ridges, isles or cloud sea are rendered in C.

### Shared code
`src/game/v2/state.ts` (runtime + tiny store), `layout.ts` (3D placements, colliders, interactables, NPCs, 2D world bounds/blockers/interactables), `input.ts` (keyboard, pointer drag/click, wheel), `V2HUD.tsx` + `v2.css` (reuses the M1-R HUD styles, adds the experiment badge, benchmark toggle, sound toggle, Compare link), `V2Game.tsx` (boot params, lazy asset loading, audio engine, debug API), `V2GradeEffect.ts` + `V2PostFX.tsx`. Routes: `app/v2/page.tsx` (hub) and `app/v2/{a,b,c}/page.tsx`. Debug API on `window.__pixelverse`: `ready`, `stats()`, `getState()`, `teleport(x,z)`, `interact()`, `setShot('green'|null)`, `audioState()`.

---

## 3. Side-by-side screenshots and recordings

All captures are real browser renders of the built static export (Playwright Chromium, 1920×1080, SwiftShader). Files are in `renders/m1-v2/` (JPEG q92 in the repo; lossless PNGs and the same recordings are in the Captain artifacts at `renders/PIXE-2/m1-v2/`).

| File | Content |
|---|---|
| `final-a.jpg`, `final-b.jpg`, `final-c.jpg` | Benchmark framing, HUD on (normal gameplay appearance) |
| `clean-a.jpg`, `clean-b.jpg`, `clean-c.jpg` | Same framing, HUD off |
| `side-by-side.jpg` | A · B · C at 960×540 each (2880×540) |
| `side-by-side-stacked.jpg` | A / B / C stacked at 1280×720 |
| `side-by-side-with-m1r.jpg` | M1-R baseline · A · B · C (3840×540) |
| `v2a-prompt.jpg`, `v2b-prompt.jpg`, `v2c-prompt.jpg` | Play view, standing at the bell with the prompt visible |
| `v2a-dialogue.jpg`, `v2b-bell.jpg`, `v2c-bell.jpg` | Dialogue open / bell rung with toast |
| `v2a-mobile.jpg`, `v2b-mobile.jpg`, `v2c-mobile.jpg` | 390×844 touch layout with "Tap USE" prompt and USE button |
| `v2-a.mp4`, `v2-b.mp4`, `v2-c.mp4` | 16–18 s gameplay recordings (1280×720, 25 fps): walk, bell, dialogue, click-to-walk, benchmark toggle. B and C recorded at `?quality=medium&res=0.4` because this device has no GPU (see §5). |

---

## 4. Performance measurements

Measured with `~/.capy/work/pvscratch/v2perf.mjs` (headless Chromium, 1920×1080 viewport, **SwiftShader software rasterizer — this device has no GPU**, so frame times are a low-end proxy, not representative of hardware-accelerated browsers). Frame times are the mean/p95 of the last 180 frames after 1.5 s warm-up.

| | **A** (2D canvas) | **B** (3D) | **C** (hybrid) | M1-R baseline (for reference) |
|---|---|---|---|---|
| Internal render size | 640×360 (CSS pixelated) | 960×540 (`res=0.5`) | 960×540 (`res=0.5`) | 640×360 |
| Frame time avg / p95 | **8.2 ms / 15.3 ms** | 417 ms / 725 ms | 389 ms / 942 ms | 405 ms / 560 ms (High) |
| FPS on SwiftShader | **122** | 2.4 | 2.6 | 2.5 |
| Draw calls (total / scene meshes) | 34 / 34 | 415 / 279 | 403 / 267 | 105 / 94 |
| Triangles per frame | 0 | 131,000 | 129,000 | 43,417 |
| Textures / geometries | 32 / 0 | 116 / 142 | 107 / 130 | 97 / 72 |
| Load to ready | **0.19 s** | 2.13 s | 1.91 s | 2.69 s |
| JS loaded (raw / gzip) | 901 KB / **260 KB** | 1,906 KB / **569 KB** | 1,906 KB / **569 KB** | 179 KB gzip initial + lazy scene chunk |
| Images loaded | 791 KB | 913 KB | 621 KB | 1.11 MB assets |
| 3D models | — | 2.75 MB | 2.75 MB | 0.17 MB (2 GLBs, debug only) |
| `out/` static export | 7.4 MB total (shared) | | | 3.6 MB |

Low-end settings measured on the same device: B `?quality=low&res=0.35` → 259 ms avg; C → 174 ms avg; at 1280×720 with `?quality=medium&res=0.4` → B 268 ms, C 162 ms. On a GPU-backed browser the 3D experiments are a ~130k-triangle, ~270-mesh scene with one 2048² shadow map and a bloom pass — comfortably 60 fps territory — but that has **not** been verified on hardware here.

---

## 5. Asset production costs and limitations

**What was produced for M1-V2**
- **Experiment A:** 0 new hand-drawn sprites — it re-composes the existing M1-R pixel-art library (`tools/pixelart/buildings.ts`, `trees.png`, `isles.png`, `sky-dusk.png`, `clouds/*`, `ridges/*`, `sprites/*`) into layers. New code: `tools/pixelart/v2plates.ts` (~450 lines, runs in 4 s, deterministic) and `SceneA.tsx` (~330 lines). Output: 4 plates + 22 prop PNGs + `world.json` = 400 KB.
- **Experiments B and C:** `tools/blender/make_v2_set.py` (~700 lines, runs in 6 s in Blender 5.0 headless) → 20 GLB models, 37k triangles, 2.75 MB. Textures: reused the existing 24-material 32 px/m library (312 KB, albedo + normal + roughness). C adds 3 painted plates (297 KB). Runtime: `V2Set.tsx` (~130 lines), `Scene3D.tsx` (~430 lines), `V2PostFX.tsx` + `V2GradeEffect.ts` (~150 lines).
- **Shared:** `state.ts`, `layout.ts`, `input.ts`, `V2HUD.tsx`, `v2.css`, `V2Game.tsx`, 4 routes (~900 lines total).

**Limitations (honest)**
1. **No AI image generation.** `tools.image.generate` fails with "This organization is out of credits", and there is no local generative model on this device. No AI-generated concept art, textures or sprites were used; every asset is code- or script-authored in this repository. This is the single biggest constraint on "handcrafted" ambition: a human artist (or an image model) would raise material richness, foliage, cloth and character detail beyond what procedural pixel-art code and Blender primitives can reach in one pass.
2. **No Blender rendering on this device.** Blender 5.0.1 runs headless for modelling/export, but Workbench/EEVEE fail (no `libEGL`) and Cycles crashes (illegal instruction), so models were verified only in the browser, not in Blender preview renders.
3. **No GPU.** All frame times are SwiftShader; B and C run at 2.4–2.6 fps at 960×540 on this device (and 4–6 fps at reduced resolution). Real-GPU performance is unverified.
4. **3D foliage and ground are the weakest 3D elements.** The trees are stylised low-poly canopies with a leaf texture (they read as "3D trees", not as the hand-painted 2D tree sprites of M1-R/A); the terrain shader's cobblestone/dirt blend is noisy up close.
5. **C's plates are tuned for the game's constrained orbit camera** (±25° yaw, 25–50° pitch) and shift with yaw/pitch parallax; a free 360° camera would need a cylindrical sky projection or the plates rendered as 3D planes.
6. **2D characters in 3D** use the existing billboard shader (rim light + fog); they sit in the scene but do not receive the 3D point lights, and the traveler's lantern glow is strong at close range.
7. **No human art-direction pass** was possible in this run; the independent blind review (Subagent 21) has returned and is recorded in §7 — its named defects (3D sky band, traveler halo, noisy ground/foliage, bare inn gable, bell/signpost readability, C's cloud seam and foreground plate, A's placeholder striped box on the floating island and mobile letterboxing) are the pre-production fix list.

---

## 6. Recommended pipeline

**Recommendation (author + independent reviewer converge): adopt Experiment C's hybrid 2.5D architecture as the production pipeline, but as a "C + A" hybrid — C's 3D playable set and painted sky/cloud plates with A's hand-painted 2D art pulled in (foliage as billboards, foreground framing, richer cloud-sea treatment, crisp character art and contact shadows). If the product commits to a fixed side-on 2D camera with no orbit/zoom, choose A instead.**

The independent blind reviewer (Subagent 21) scored **A 8.4 / C 7.1 / B 6.3** and recommended exactly this: "adopt C's hybrid 2.5D architecture as the production pipeline — but as a 'C + A' hybrid, not C as shipped. Pull A's hand-painted 2D art into C's 3D set, and do not start full-world production until the shared 3D defects below are fixed and real-GPU performance is verified. If the product commits to a fixed side-on 2D camera (no orbit/zoom), choose A instead." The reviewer's pre-production fix list (priority order): (1) remove/tone down the traveler's lantern halo and let the 2D character shader pick up nearby warm point lights + contact shadows; (2) replace the 3D canopy blobs with A's hand-painted tree/pine/bush sprites as billboards (or 3D trunk + painted canopy) and calm the grass speckle; (3) calm the cobblestone/dirt blend and fix the pale stream bank; (4) repaint the cloud band with a soft irregular top edge, replace the striped box building on the left island, crisp up or remove the blurry top-right orbs, render the plates as 3D planes/cylindrical sky; (5) repaint the foreground plate to match the 3D foliage hue with a soft edge (or drop it for 3D foreground props + painted overhanging branches); (6) texture the inn's right gable and roof backside, calm the elder's house shingle roof, make the bell read as a bell, redesign the signpost, simplify the pavilion base railing, fix the tower proportions/brick scale; (7) fix mobile HUD overflow and give A's fallback tier a portrait layout; (8) verify C on a real GPU (mid-range laptop + mobile) before committing — if the 3D tier cannot hold 60 fps, ship A's 2D layered renderer as the low tier and keep C for capable devices.

The author's original recommendation (C with five corrections) is consistent with the reviewer's verdict; the reviewer's stronger point is that **A's hand-painted art is the quality benchmark today** (8.4 average, every criterion ≥ 8.0) and should be the art source for C's 3D layer rather than being left behind.

Why C:
- **It keeps the game's signature identity.** The dusk sky, floating isles and cloud sea are the most original part of PIXELVERSE's look, and they read best as hand-painted plates (C's sky/cloud plate is cleaner and more atmospheric than B's 3D ridges/cloud sea, which look jagged at 960×540).
- **It gives a real playable 3D space.** Unlike A, the player moves through real geometry with an orbit camera, real shadows, lantern light pools, depth-correct occlusion and buildings that hold up from any angle — the bell pavilion, inn, tower and well are genuinely crafted objects (curved roofs, timber frames, dormers, balconies, lanterns, banners).
- **It is the most extensible.** New districts reuse the Blender set + material library; the painted backdrop is a small, cheap, art-directable asset (3 plates, 297 KB) that can be repainted per district or time of day without touching gameplay geometry.
- **Cost profile is balanced.** 569 KB gzip JS, 2.75 MB models (shared across districts), 297 KB plates, ~2 s load on this device, 267 scene meshes / 129k triangles — well within a 60 fps budget on real hardware.

Corrections to apply before any full-world work (not started; awaiting Adam's approval):
1. **Foliage:** replace the 3D canopy blobs with the M1-R hand-painted tree sprites as 3D-space billboards (or a hybrid: 3D trunk + painted canopy billboard). M1-R's 2D trees are visibly better than the 3D ones and already exist.
2. **Ground:** calm the cobblestone/dirt blend (fewer, larger clusters; stronger path shape) so close-ups read as clean pixel-art stone rather than noise.
3. **Character integration:** let the 2D character shader sample the nearest 2–3 point lights (or bake a warm rim from the lantern direction) and tone down the traveler's lantern halo.
4. **Backdrop depth:** render the C plates as 3D planes at fixed depth (or a cylindrical sky) so the backdrop responds to pitch and a wider orbit without DOM parallax limits.
5. **Hardware verification:** measure B/C on a real GPU before committing; if the 3D tier cannot hold 60 fps on mid-range hardware, keep C's painted backdrop + 2D props (A) as the low tier.

When A or B would be the better pick:
- **A** if the product decides on a fixed-camera 2D adventure (Zelda-like / classic RPG framing): A is the most cohesive, fastest (122 fps on software GL, 260 KB JS, 0.2 s load) and cheapest to run, and its composition is the strongest single image. Its cost is world scope: every new building/prop needs a new hand-painted sprite and the camera cannot orbit.
- **B** if the product wants a fully 3D camera (360° orbit, cinematic fly-throughs) and is willing to invest in a 3D sky/atmosphere pass; B is the most conventional engine pipeline and scales to arbitrary viewpoints, but its backdrop is currently its weakest part.

---

## 7. Independent assessment (Subagent 21, blind reviewer)

**Returned 2026-12-26T21:47Z.** The reviewer inspected all benchmark PNGs, composites, close-ups, mobile shots, the three recordings (frame contact sheets), `v2-perf.json`, the M1-R baseline, and opened all three live URLs in headless Chromium (benchmark + normal play, orbit, zoom, walking; zero console errors). Full rubric: `renders/m1-v2/reviewer-rubric.md` (also in the Captain artifacts at `renders/PIXE-2/m1-v2/reviewer-rubric.md`).

| Criterion (0–10) | A — 2D layered | B — 3D | C — hybrid 2.5D |
|---|---:|---:|---:|
| Material craftsmanship | **8.0** | 6.5 | 6.5 |
| Architectural detail | **8.5** | 7.5 | 7.5 |
| Composition | **9.0** | 6.5 | 7.5 |
| Character integration | **8.5** | 5.5 | 5.5 |
| Atmospheric depth | **8.0** | 5.5 | 7.5 |
| Original artistic identity | **8.5** | 6.5 | 8.0 |
| Gameplay appearance / cohesion | **8.0** | 6.5 | 6.5 |
| Overall premium feel | **8.5** | 6.5 | 7.0 |
| Would a player stop and admire the world | **8.5** | 6.0 | 7.5 |
| **Average** | **8.4** | **6.3** | **7.1** |

**Reviewer's verdict:** A wins on visual quality today (most cohesive, crisp, warm, complete image; best characters, composition, identity; 122 fps on SwiftShader, 0.2 s load, 260 KB gzip JS) but its ceiling is structural (flat 2D, fixed camera, 960 px strip with visible edges, single-pose characters, broken mobile letterboxing). C is the best 3D option (painted sky + windmill island restore the "village above the clouds" identity; real 3D play space and extensibility) but is held back by the shared 3D noise and the flat, hard-edged foreground plate / cloud seam. B is third (good 3D buildings, weakest sky, least cohesive). **Recommended path: C's hybrid architecture + A's 2D foliage/foreground/cloud/character art, after the pre-production fix list and real-GPU verification; if the game is fixed-camera 2D, take A.**

**Top defects named per experiment:**
- **A:** (1) placeholder striped box building on the center-left floating island (from the existing M1-R `isles.png` art); (2) flat, bright, dune-like cloud sea band with 1–2 px waterfall threads that read as hanging ropes; (3) mobile letterboxing (16:9 game squeezed into a ~390×219 strip) + clipped HUD — plus the repetitive cobblestone foreground on desktop.
- **B:** (1) noisy, jagged 3D sky band (cut-off stalactite islands, sawtooth purple ridges, glitchy cyan waterfall streaks, flat mustard sky); (2) washed-out traveler halo — the main character is the least readable sprite; (3) noisy cobblestone/dirt ground + speckled blobby foliage (the big right foreground tree hides the stream); also bare inn gable + flat blue roof triangle, wicker-like elder's house roof, bell reads as a golden blob, signpost reads as a wooden cross, squat tower.
- **C:** (1) same shared 3D set noise as B; (2) foreground plate is flat, repetitive, different hue, hard top edge, covers the stream; (3) cloud sea plate has a straight horizontal top seam on the left and a flat peach band; plus the same placeholder striped box on the left island and blurry top-right orbs.

**Reviewer's fairness caveats:** (a) maturity confound — A reuses the iterated M1-R 2D art library (0 new sprites) while B/C's 3D set is a first pass with procedural textures; (b) capture environment — B/C benchmark PNGs are 960×540 internal upscaled and their recordings are `res=0.4`, so they look softer than A's crisp 640×360 upscale; real-GPU image quality and frame rate are unverified; (c) all three share the HUD, characters and layout.

**Fixes applied after the review (this branch, `1dca7e7`+):** mobile HUD compacted under 520 px (Compare hidden, smaller plaque/buttons) and A's portrait letterbox bands blended into a sky/ground gradient; mobile screenshots re-captured. The remaining fix list is **not** started — it is pre-production work awaiting Adam's pipeline decision.

**Author's self-assessment (not independent, written before the reviewer returned):** A cohesion/composition/character 9, craft 7, scalability 4, perf 10; B craft 8, composition 7, character 6, atmosphere 6, scalability 9; C craft 8, composition 8, character 6, atmosphere 8, identity 9, scalability 9. The independent reviewer scored A higher than I did on craft (8.0 vs 7) and B/C lower on character integration (5.5 vs 6) and B lower on atmosphere (5.5 vs 6) — the reviewer's read is the one to trust.

## 8. What was not done (per directive)

- No PR was opened, merged or closed; PR #1 (`m1-visual-benchmark`, head `87beaf0`) and PR #2 (`m2-skill-sanctuary`, head `a76b75e`) remain open and unmerged.
- M2 is frozen; no M2 changes were made.
- M3 was not started; no full-world reconstruction was started; the experiments live only on `m1-v2-pipeline-experiments`.
- No existing work was removed: the M1-R/M2 routes, assets, tests and docs are untouched; the v2 experiments are additive (`app/v2/*`, `src/game/v2/*`, `public/v2/*`, `public/models/v2/*`, `tools/pixelart/v2plates.ts`, `tools/blender/make_v2_set.py`, `reports/m1-v2-pipeline.md`, `renders/m1-v2/`).

## 9. Verification performed

- `npx tsc --noEmit` clean; `npm run build` succeeds (static export, 8 routes incl. `/v2`, `/v2/a`, `/v2/b`, `/v2/c`).
- Gameplay script (`~/.capy/work/pvscratch/v2play.mjs`) on all three: keyboard walk moves the player, bell prompt appears at the bell, `E` rings the bell (toast "The bell rings out across the valley."), Elder prompt appears, `E` opens the dialogue, `E` closes it, click-to-move walks toward the clicked ground point, `B` toggles the benchmark framing on and off; **zero console errors** on all three.
- Mobile 390×844: all three boot, show the "Tap USE" prompt and the USE button, zero console errors.
- Public URLs: `curl` 200 for `/v2/`, `/v2/a/`, `/v2/b/`, `/v2/c/`, `world.json`, plates, GLB and manifests; headless Chromium through the public hostnames reached `ready === true` with zero console errors for A, B and C; M1-R and M2 public URLs load and render their current builds.
- Recordings: 3 × 16–18 s mp4 (1280×720) captured from the live builds.
