# PIXELVERSE — Milestone 1 Benchmark Report

**Milestone:** M1 — Visual identity + Origin Village benchmark scene
**Date:** 2026-12-25 (M1.1 art pass 2026-12-26; M1.2 art pass 2026-12-26; M1.3 pass 2026-12-26)
**Status:** M1-R Visual Reconstruction complete (see §0 below); fresh blind reviews of the reconstruction recorded in `renders/m1r/reviewer-rubric.md` Part 2 (first pass, 50/100, gate not met) and Part 3 (post-fix re-review at `87beaf0`, **56/100, gate not met**, premium test NO). PR #1 is open and unmerged. Milestone 2 (Skill Sanctuary) is delivered on the stacked branch `m2-skill-sanctuary` (see `reports/m2-benchmark.md`), frozen per Adam's 2026-12-26 M1-V2 directive; the M1-V2 pipeline experiments are reported in `reports/m1-v2-pipeline.md`.

---

## 0. M1-R — Visual Reconstruction (2026-12-26)

After Adam rejected M1 (round-5 blind review: 5/6/4/7/6/7/7/8/7/5, premium test NO), the Captain opened **M1-R**: root-cause analysis, materially different visual experiments A–D compared by a fresh reviewer, select and record a pipeline, reconstruct Origin Village to ≥8/10 on every criterion, re-score with fresh blind reviewers. Scope was held to Origin Village; the engineering foundation, systems, accessibility, performance discipline, palette, typography, wordmark, HUD (8/10) and 2D sprite craft were preserved.

### Post-fix blind review (Subagent 20, returned 2026-12-26T18:28Z)

The post-fix fresh blind review of `87beaf0` scored **56/100** — composition 6, lighting 6, material 4, architecture 6, characters 5, colour 7, depth 6, HUD 5, originality 6, premium test 5 (**NO**). The fix round moved the total 50 → 56 (characters +1, HUD +2, composition +2) but material craft stayed at 4, lighting at 6 and the premium test at 5. The reviewer's single biggest lever: replace flat fills and random single-pixel speckle with deliberate pixel-cluster materials and directional lighting — starting with the cloud sea (make it read as volumetric clouds, not sand), windmill sails, bell, roofs, stone walls and cobblestone — then remove the "Placeholder" text and dev camera bar and restage hero shots 1–3. Full scorecard: `renders/m1r/reviewer-rubric.md` Part 3. **The M1-R gate remains NOT met at `87beaf0`.** This review is of the procedural pipeline; the M1-V2 experiments (`reports/m1-v2-pipeline.md`) target exactly these levers.

### Root causes (`docs/m1r-root-causes.md`)

| ID | Root cause | Evidence |
|---|---|---|
| RC-1 | Dither at three levels (screen-space Bayer in the grade pass, ordered dither in the texture recipes, dithered handovers in the plates) | Round-5 reviewer: "heavy Bayer dither that reads as screen-door noise" on plaster, hillside, cobblestone and cloud sea |
| RC-2 | Simple procedural forms (boxes, prisms, cones) for the buildings | Round-5: kit reads as a stylised 3D prototype, not handcrafted pixel art |
| RC-3 | Flat cloud-sea plane with a noisy tile | Round-5: cloud sea is the brightest, highest-contrast thing in frame |
| RC-4 | Composition treated as a camera problem only | Round-5: cropped landmarks, competing foreground masses |
| RC-5 | Flat sprites with no rim light or staging | Round-5: rim light not evident, characters sparse |
| RC-6 | Code-only restriction blocked hand-painted 2D scene plates | Round-5: the handcrafted 2D plates were the best-rated craft |

### Experiments A–D (`docs/m1r-experiments.md`, renders in `renders/m1r/experiments/`)

| Experiment | What it is | Render | Reviewer (blind, 9 criteria, /90) | Premium test |
|---|---|---|---|---|
| A | Hand-authored pixel-art village sprites in 3D space (+ 2D composition prototype) | `a-village-green.png` (2D), `a-village-green-engine.png` (in-engine) | **66/90** (2D composition) / 43/90 (earlier in-engine capture) | **7 — YES** (2D) / 4 — NO |
| B | 3D kit buildings kept + clean posterized surfaces, calm cloud sea, no dither (`?kit=1`) | `b-village-green.png` | 46/90 | 4 — NO |
| C | Blender 5.0 custom models (bell pavilion, inn) + handcrafted textures (`?models=1`) | `c-village-green.png` | 47/90 | 4 — NO |
| D | AI-assisted (generate → redraw to palette/pixel grid) | — | **blocked**: image generation out of credits, no local generative model; no AI asset ships | — |

Fresh blind experiment reviewer (Subagent 18) verdict: exp-4 (A 2D composition) is the only experiment that passes the premium test — clean authored clusters, disciplined palette, readable characters, floating-world set pieces; exp-1/2/3 were marked down for heavy dither/speckle noise in trees, clouds, sky and ground and for the flat brown/olive hillside. Bottom line: build on exp-4's craft and palette discipline, borrow exp-3's wide establishing viewpoint and focal light pool, break the stage row into a layered angled diorama with stronger directional golden-hour light, and clean up the residual sky/cloud dithering. Full scorecard: `renders/m1r/reviewer-rubric.md` Part 1.

### Pipeline selected (`docs/decisions.md` D-015)

**Experiment A + the shared B surface work:** hand-authored pixel-art village sprites placed in 3D space, clean posterized terrain, calm layered cloud sea, no dither, lowered hills, recomposed cameras.

- **Sprites:** `tools/pixelart/buildings.ts` draws 19 village pieces pixel by pixel (bell pavilion, inn, stone tower, elder's house, windmill, cottage, workshop, storehouse, well, lamp post, banners, signpost, bench, barrels, flower bed, fence, rune stone, chest, cart) with flat posterized bands, hand-placed clusters, no ordered dither, light from the upper left and cool violet shadow sides; packed into `public/art/buildings.png` (4×6 atlas, 256×224 cells) and rendered as instanced Y-billboards in 3D space (`src/game/scene/BuildingSprites.tsx`) with anchors, contact shadows, fog and warm tint. The 3D kit pieces for those kinds are skipped while their colliders and light sockets stay.
- **No dither anywhere:** every ordered-dither handover in the hand-drawn plates (trees, clouds, sky, isles, ridges, sail) replaced by a low-frequency 2×2 cluster threshold (`cluster()` in `tools/pixelart/palette.ts`, periodic for wrapping strips); screen-space `uDither = 0`; the 2D composition prototype regenerated from the same plates.
- **Clean posterized terrain:** `tools/textures/recipes/m1r.ts` (grass, dirt path, cobblestone, cliff rock — 3–4 flat bands, no dither, calmer grass/dirt) swapped into `generate.ts`; `src/game/scene/Terrain.tsx` rewritten as a custom ground shader that samples the four atlases on the 32 px/m world grid, blends by the terrain mask, and applies a posterized directional light wash (warm west/sun side, cool violet east shadow) plus additive warm light pools from the village lanterns/windows; stream-bank dirt/rock narrowed so the north-east hill stays grass; hills lowered (east `2.2 + 2.0·smoothstep(4,−16,z)`, north `3.2`, NW `1.4`), stream control heights lowered, vertex-colour noise reduced.
- **Calm layered cloud sea:** `src/game/scene/CloudSea.tsx` rewritten as a calm banded shader (5–6 flat bands, ridged multi-scale noise, no dither, haze fade); `PixelArt.tsx` cloud layers gained two sector-placed foreground `near` banks (south and west) so the village sits above a cloud sea with foreground occlusion.
- **Characters and staging:** `Sprite.tsx` rim-light rewrite (warm left/top rim, cool right rim); three ambient NPCs added (keeper, herald, stranger) beside the traveler, elder and child; banners no longer render 3D cloths.
- **Recomposed hero shots:** approach `(20,21,44)→(−4,5.5,−5)` fov 34; green `(11.5,11,17)→(−1.5,4.2,−2.8)` fov 38; windmill `(0,12.5,25)→(−14,5.5,8.5)` fov 38; overlook `(0,9,14)→(−13,3,38)` fov 40.
- **Fix round after the first M1-R blind review (Subagent 19, 50/100):** tree canopy per-pixel luminance noise replaced with 4×4 cluster noise (no 1px speckle); windmill sails rewritten as a solid screen-space-scanned rotated rectangle (no lattice holes/checkerboard) with clean cream/parchment/shade bands, red trim and timber bars; bell gold bands widened with a crown shadow; grass-atlas flowers removed and instanced flowers cut to 64/36/16 in warm cream/gold tints; cloud-sea shader adds a sun-facing billow slope term before the 6-band quantisation; green camera pulled back so the inn is fully in frame; windmill camera raised so the autumn tree no longer blocks the character; overlook camera moved closer so the gate islet and arch are large and centred.

### Before / after (identical cameras)

`renders/m1r/before-after/` holds the same four hero cameras rendered on the M1.3 head `dc0508f` (`m13-*.png`) and on the M1-R reconstruction (`m1r-*.png`): the 3D kit boxes, dithered plaster/stone/roofs, screen-door cobblestone and noisy cloud sea are replaced by hand-drawn sprites, clean posterized ground with a directional light wash and light pools, a calm banded cloud sea and clean trees/sky.

### M1-R evidence renders

| Shot | File |
|---|---|
| Hero shots 1920×1080 (no HUD) | `renders/m1/hero-approach.png`, `hero-green.png`, `hero-windmill.png`, `hero-overlook.png` |
| Hero shot with desktop HUD | `renders/m1/hero-green-hud.png` |
| Unstaged gameplay (follow camera, desktop HUD) | `renders/m1r/gameplay-follow.png` |
| Mobile 390×844 gameplay | `renders/m1/mobile-gameplay.png`, `renders/m1r/mobile-390x844.png` |
| Quality tiers | `renders/m1/quality-high.png`, `quality-medium.png`, `quality-low.png` |
| Experiments A–D | `renders/m1r/experiments/` |
| Before/after identical cameras | `renders/m1r/before-after/` |
| Contact sheets | `renders/m1/art-contact-sheet.png`, `renders/m1/textures-contact-sheet.png`, `renders/m1/sprites-contact-sheet.png` |

### M1-R measurements

| Metric | M1.3 (dc0508f) | M1-R | Budget |
|---|---|---|---|
| Main-pass draw calls (high / medium / low) | 71 / 71 / 70 | **57 / 57 / 55** | ≤ 150 / 100 / 70 |
| Total GPU calls (high / medium / low) | 129 / 129 / 93 | **94 / 94 / 76** | — |
| Triangles (high / medium / low) | 96,805 / 90,721 / 46,523 | **34,733 / 29,067 / 20,993** | ≤ 400k / 250k / 150k |
| Textures (high / medium / low) | 123 / 123 / 120 | **94 / 94 / 90** | — |
| Load ready (high / medium / low) | 3.1 / 2.5 / 2.1 s | **2.5 / 2.2 / 1.8 s** | < 6 s |
| Mobile 390×844 low tier frame time | 84 ms avg / 163 p95 (11.8 FPS) | **80 ms avg / 187 p95 (12.6 FPS)** | ≥ 30 FPS on hardware (SwiftShader proxy only) |
| Initial JS gzip | 178.7 KB | **178.7 KB** | ≤ 600 KB |
| Assets + fonts + plates | 1.85 MB | **1.11 MB** | ≤ 30 MB |
| `out/` total | 4.0 MB | **3.5 MB** | — |
| Unit tests | 163/163 | **163/163** | all pass |
| E2E tests | 28/28 | **28/28** | all pass |
| tsc / lint | clean / 0 errors | **clean / 0 errors** (19 pre-existing warnings) | clean |

### M1-R fresh blind review

**Subagent 19 (first M1-R pass): 50/100 — gate NOT met.** Composition 4, lighting 6, material 4, architecture 6, characters 4, colour 7, depth 6, HUD 3, originality 6, premium test 4 — NO. Full scorecard and the defect→fix table: `renders/m1r/reviewer-rubric.md` Part 2.

**Fix round (commit `87beaf0`):** tree canopy per-pixel noise → 4×4 cluster noise; windmill sails rewritten as a solid rotated rectangle; stronger bell shading; grass-atlas flowers removed and instanced flowers cut to 64/36/16 warm cream/gold; cloud-sea billow slope; recomposed green/windmill/overlook cameras. Re-verified at `87beaf0`: unit 163/163, E2E 28/28, tsc clean, lint 0 errors (19 warnings), perf mainCalls 57/57/55, total GPU calls 94/94/76, triangles 34,733/29,067/20,993, textures 94/94/90, load 2.5/2.2/1.8 s; mobile 390×844 low 80 ms avg / 187 p95; initial JS 178.7 KB gzip, assets 1.11 MB, `out/` 3.5 MB.

**Post-fix fresh blind review (Subagent 20):** spawned 2026-12-26 14:37 UTC on the post-fix renders (`review-m1r/shot-1..7.png` (scratch, not committed)); it remained **queued for a worker** and had not started when the M2 branch was committed. `renders/m1r/reviewer-rubric.md` Part 3 is reserved for its scorecard. Per Adam's directive, no further M1-R polish loop was started without his say-so; the M1-R gate therefore remains **not met** at `87beaf0`.

---

## 1. What this is

Origin Village is the representative benchmark scene for PIXELVERSE: a floating-island village above a sea of clouds, rendered in the browser with Next.js static export + React Three Fiber / Three.js, built from an original visual identity system. It exists to answer one question before the rest of the world is built:

> Does this feel like a screenshot from a premium handcrafted indie RPG?

Everything in the scene is original and reproducible from this repository: 24 handcrafted pixel-art material atlases, six code-drawn pixel characters, a handcrafted pixel-art plate pipeline (`tools/pixelart/`: sky plate, trees, distant isles, cloud banks, cloud sea, ridges, signs, windmill sail), a procedural architectural kit rendered through a unified pixel-art pass (640×360 internal target, integer nearest upscale, 95-colour palette quantisation with ordered Bayer dither), custom GLSL for sky, clouds, water, foliage, terrain, sprites and post-processing, a live Web Audio score and SFX engine, and a self-hosted type system.

All personal content (names, bio, projects, skills, experience, contact) is **clearly labeled placeholder** until Adam supplies real content.

## 2. The four hero screenshots (1920×1080, real browser captures)

| Shot | File | What it shows |
|---|---|---|
| Village Approach | `renders/m1/hero-approach.png` | Establishing view on the unified pixel grid: indigo starry sky plate, hazy layered ridges, calm golden cloud sea with a pale horizon haze, distant isles with the Journey Tower lighthouse and waterfalls, windmill with pixel-art sails, Elder's House, the Inn, bell frame, stream and bridge, pixel-art trees, traveler on the green; the red-roofed house, windmill and lighthouse are all fully in frame |
| The Village Green | `renders/m1/hero-green.png` | The hearth of the village: bell frame, well, cobblestone plaza, lanterns, banners, Elder's House tower, the Inn with its teal tiled roof, the traveler (lantern glow + contact shadow), the elder and the child under the bell, with sky, cloud sea and distant isles visible behind |
| Windmill & Stream | `renders/m1/hero-windmill.png` | The windmill with cream cloth sails (lattice, folds, red trim) fully in frame, the stream and bridge in the foreground, cottage, calm golden cloud sea, hazy ridges, distant isles with the Journey Tower lighthouse separated from the top sail, and the starry sky plate |
| South Overlook | `renders/m1/hero-overlook.png` | The overlook foreground (autumn tree, willow, banner, lantern), the calm golden cloud sea with a pale horizon haze, hazy ridges, and the Gate Islet rising out of the clouds with its full rune-marked arch, swirl portal, rune stones, trees, waterfall and violet root underside |
| Village Green + desktop HUD | `renders/m1/hero-green-hud.png` | 1920×1080 capture with the normal gameplay HUD: title plaque and three icon buttons only (the hero-shot switcher and key-hint strip are dev-only and hidden in hero shots) |

Additional evidence renders:

- `renders/m1/quality-high.png`, `quality-medium.png`, `quality-low.png` — the same frame at each quality tier
- `renders/m1/mobile-gameplay.png` — 390×844 mobile viewport with joystick, Use button, HUD, the traveler and the bell pavilion with the child NPC in frame
- `renders/m1/art-contact-sheet.png` — contact sheet of the pixel-art plates (sky plate, cloud banks, cloud sea, ridges, isles, trees, signs, sail)
- `renders/m1/identity/*.png` — six 1920×1080 visual-identity plates (moodboard, palette, character proportions, architectural language, iconography, lighting & magic)
- `renders/m1/textures-contact-sheet.png`, `renders/m1/sprites-contact-sheet.png` — asset contact sheets
- `renders/m1/audio-offline/*` — spectrograms, waveform and analysis for the Origin Village theme and SFX
- `renders/m1/perf.json`, `renders/m1/bundle-size.json` — measurements

## 3. What shipped

**Visual identity** (`docs/visual-identity.md`, `renders/m1/identity/`)
- 25-color master palette with five location color scripts (`src/game/theme/palette.ts`)
- Four self-hosted OFL typefaces: Pixelify Sans (wordmark), Alegreya + italic (narrative/display), Inter (UI), JetBrains Mono (numerals) — 154.7 KB total
- Original pixel wordmark (`public/assets/ui/wordmark.svg`) and lantern mark (`mark.svg`)
- Character proportions: 48×64 grid, 1:2.5 head-to-body, anchor (24, 58), four-direction silhouettes
- Architectural language: limestone plinths, timber framing, terracotta and teal roofs, lanterns, rune stones, banners, cobblestone, stream and waterfall

**World** (`src/game/world/`)
- Six buildings: Elder's House (tower + gable), Inn (three-storey with balconies), Cottage, Workshop (forge + chimney), Storehouse, Windmill (turning sails)
- 20 props: bell frame, well, signpost, sign board, rune stone, overlook platform, chest, cart, benches, barrels/crates, flowerbeds, lamp posts, fences, banners
- 48 trees (broadleaf, pine, willow, autumn) rendered as instanced pixel-art Y-billboards with wind sway, lighting tint, fog and contact shadows (colliders kept); 18 rocks, stream with waterfall and mist, cobblestone plaza, paths, bridge
- Terrain heightfield with cliff edges, stream carving, village-green flattening, 4-texture blend (grass, dirt, cobble, cliff rock); grass is quantised to a 0.2 m pixel grid with ordered Bayer dithering so hills read as pixel art
- Pixel-art plates (`tools/pixelart/`, `public/art/`): hand-painted sky plate `sky/sky-dusk.png` (1024×256: indigo→violet→rose→peach→gold bands with Bayer handovers, sun glow, 52 stars, cloud streaks), tree/foliage atlas (8 sprites), distant-isle atlas (Gate Islet with rune-marked arch, rune stones and swirl portal; Archive; Workshop; Sanctuary; Journey Tower lighthouse with light beams; far isle), ridge silhouettes (3 hazed layers with dithered bottom fades), cloud-bank strips (4 layers) + 512×512 golden-orange cloud-sea tile with violet troughs, sign boards with a 3×5 pixel font (INN, WINDMILL, GREEN, ELDER, STORE, WORK, ARRIVAL, OVERLOOK), windmill sail (lattice, cloth folds, tears, red trim)
- Handcrafted building/terrain texture atlases (`tools/textures/`, `public/assets/textures/`): all 24 materials rewritten as pixel-art atlases — ashlar courses with ink mortar and bevels, wavy cliff strata, scalloped terracotta/teal roof tiles, layered thatch, wood planks with knots and nails, plaster wash with cracks and drips, grass tufts and flowers, boot-printed dirt path, cobblestone, rune glyphs, fabric patterns, gold
- Distant isles: Gate Islet, Archive Islet, Workshop Islet, Skill Sanctuary, Journey Tower and eight far isles as instanced pixel-art billboards with haze and fog; cloud banks drift in four layers around the island

**Rendering** (`src/game/scene/`)
- Unified pixel-art render pass: 640×360 internal render target (195×422 on 390×844 mobile) upscaled by integer nearest (3× desktop, 2× mobile) with `image-rendering: pixelated`; `PixelverseGradeEffect` quantises every pixel to the 95-colour render palette (ART sprite colours + master ramp steps) with 4×4 ordered Bayer dither on the pixel grid, then runs the cinematic post (ACES, split-tone, tilt-shift, vignette, grain) before the upscale; textures use nearest filtering with nearest-mipmap mipmaps
- Sky dome samples the hand-painted sky plate (mapped to the visible elevation band) plus sun glow, halo, soft shafts and disk; cloud sea samples the golden-orange pixel-art tile with drifting UVs and distance haze; cloud banks (4 instanced layers with golden rims, violet undersides and drift); ridges (3 hazed layers with dithered bottom fades); water (stream, waterfall, mist); foliage (instanced grass, flowers, fireflies, pollen, butterflies, birds, smoke, falling leaves); lighting (directional sun with tight shadow frustum, hemisphere fill with cool violet ground, ambient, capped warm point lights, exponential fog)
- Post-processing: bloom + custom grade effect (tilt-shift, ACES, split-tone with cool violet shadow fill, vignette, grain, chromatic aberration, palette quantisation + ordered dither)
- Quality tiers High / Medium / Low with budgets, DPR caps, shadow sizes, particle counts and post passes

**Gameplay** (`src/game/systems/`, `src/game/characters/`, `src/game/ui/`)
- Player: WASD/arrows, Shift sprint, click/tap-to-move with A* pathfinding and line-of-sight smoothing, touch joystick, collision against circle/box colliders, terrain and bridge height following, surface-aware footsteps
- Camera: follow with damping and occlusion, orbit ±25° yaw / 25–50° pitch (Q/R, right-drag, two-finger drag), three zoom levels (wheel, pinch, +/-), four hero shots, reduced-motion snapping
- Interaction: proximity prompts (keyboard "E" on desktop, "Tap USE" touch chip on mobile), dialogue box with a small muted "Placeholder content" label in the footer, bell (toast + chime), keepsake chest (opens, persists, toast), plaques, signpost, well, NPC dialogue (Village Elder, Village Child); in-world copy is diegetic while placeholder content is labeled by the footer label and the muted toast "Placeholder" tag
- UI: location plaque, sound/help/Atlas buttons, toast, help & settings panel (quality, volume, reduced motion), Atlas placeholder panel, loading screen with wordmark, mobile joystick + navy/gold USE button; the hero-shot switcher and key-hint strip are dev-only tools hidden in hero shots

**Audio** (`src/game/audio/`, `renders/m1/audio-report.md`)
- Live Web Audio synthesis: 16-bar Origin Village theme (D major, 84 BPM, Karplus-Strong harp, flute melody, pad, bass, shaker, frame drum, sparkle), ambient bed (wind, stream, birds, fireflies), 10 SFX, generated convolution reverb, delay, 16-voice cap, smooth mute/volume, gesture unlock, visibility suspend/resume — zero audio files, ~15 KB gzip

## 4. Evidence

### Automated tests

| Suite | Result |
|---|---|
| Unit (`npm test`) | **163 / 163 passed** across 9 files: palette 5, textures 11, sprites 44, pixelart 6, audio 65, kit 6, movement 7, nav 10, camera 9 |
| E2E rendering (`tests/e2e/rendering.spec.ts`) | **9 / 9 passed** — four hero shots at 1920×1080, desktop HUD capture, three quality tiers, auto low-tier selection on SwiftShader |
| E2E gameplay (`tests/e2e/gameplay.spec.ts`) | **10 / 10 passed** — HUD/help/Atlas, WASD + sprint, click-to-move, bell, plaque dialogue, chest, NPC dialogue, orbit/zoom/hero shots, reduced motion, mobile joystick + Use |
| E2E audio (`tests/e2e/audio.spec.ts`) | **4 / 4 passed** — unlock + theme, mute toggle, volume slider, gameplay cues |
| E2E quality (`tests/e2e/quality.spec.ts`) | **4 / 4 passed** — bundle/assets budget, accessibility audit, perf artifact, low-tier frame bound |
| Typecheck / lint | `tsc --noEmit` clean; `eslint` 0 errors (8 warnings, unused vars) |

### Rendering performance (SwiftShader software renderer, 1920×1080)

| Tier | Main-pass draw calls | Total GPU calls | Triangles | Textures | Frame avg | Frame p95 | Load |
|---|---|---|---|---|---|---|---|
| High | 71 (budget 150) | 129 | 96,805 (budget 400k) | 123 | 332 ms | 801 ms | 3.1 s |
| Medium | 71 (budget 100) | 129 | 90,721 (budget 250k) | 123 | 265 ms | 872 ms | 2.5 s |
| Low | 70 (budget 70) | 93 | 46,523 (budget 150k) | 120 | 201 ms | 542 ms | 2.1 s |
| Mobile 390×844 Low | 70 | 81 | 46,267 | 119 | 84 ms | 163 ms | 1.6 s |

**Honest caveat:** the paired device has no GPU (QEMU Cirrus VGA, SwiftShader). These frame times are a low-end proxy and are **not** representative of hardware-accelerated browsers; the 60 FPS desktop target is verified by budget compliance (draw calls, triangles, textures, post passes), not by GPU timing. SwiftShader timings vary widely run to run on this shared machine (the M1.3 run measured 332 ms High avg / 801 ms p95, the M1.2 run 336 / 960 ms, versus 1201 / 3265 ms in the M1.1 run of the same harness; the 640×360 internal target also reduces the graded pixel count 9×). The mobile ≥ 30 FPS gate is not met on SwiftShader and needs a hardware device pass.

### Loading and bundle

- Initial JS: **178.7 KB gzip** (7 chunks) — budget 600 KB
- Assets + fonts + pixel-art plates: **1.85 MB** (textures 332 KB, art 1.3 MB, fonts 200 KB, sprites 196 KB) — budget 30 MB
- `out/` total: 4.0 MB
- Benchmark route ready (`window.__pixelverse.ready`): 1.6–3.1 s on SwiftShader in the latest run (high 3.1 s, medium 2.5 s, low 2.1 s, mobile 1.6 s; earlier runs 1.7–10.1 s; software rasterizer, machine-load dependent)

### Visual consistency

- 24 / 24 texture albedos are 100% palette-exact, tileable, with non-flat unit-length normal maps; texel density 32 px/m
- 6 / 6 sprite atlases are 100% palette-exact with binary alpha; 48×64 frames, anchor (24, 58)
- Pixel-art plates (sky, trees, isles, signs, sail, cloud strips, cloud sea, ridges) are 100% palette-exact against the ART palette, deterministic (byte-identical rebuilds) and in sync with `public/art/manifest.json` (`tests/unit/pixelart.test.ts`, 6 tests)
- One pixel grid for the whole frame: 640×360 internal target upscaled 3× nearest to 1920×1080 (2× on mobile), every pixel quantised to the 95-colour render palette with ordered Bayer dither; 3D geometry uses the same 25-color master palette for vertex tints and haze silhouettes

### Accessibility

- `prefers-reduced-motion` and `?reduced=1` disable damping, sway (including tree billboard sway) and grain
- All buttons have accessible names; 44×44 px minimum touch targets; visible 2 px gold focus ring on keyboard focus
- Parchment-on-indigo HUD contrast ≥ 9:1; dialogue parchment-on-ink ≥ 10:1 (measured in `docs/visual-identity.md`)
- Mute + volume controls; `<main>` has an accessible label; dialogue, help and Atlas use dialog roles; toast uses `role="status"`

## 5. Visual review rubric

Five independent fresh reviewers (no part in building the scene) scored the 1920×1080 screenshots blind against ten anchored criteria. Round 1 reviewed the first complete render; round 2 the revision pass; round 3 the M1.1 art pass; round 4 the M1.2 art pass (strict pixel-art render pass + hand-painted plates); round 5 the M1.3 de-noise + focal-architecture pass. Full notes and justifications: `renders/m1/reviewer-rubric.md`.

| Criterion | R1 | R2 | R3 (M1.1) | R4 (M1.2) | R5 (M1.3) |
|---|---|---|---|---|---|
| 1. Composition & visual hierarchy | 5 | 6 | 5 | 5 | 5 |
| 2. Lighting & atmosphere | 5 | 6 | 5 | 6 | 6 |
| 3. Material & texture craft | 4 | 5 | 4 | 4 | 4 |
| 4. Architecture & environment design | 6 | 6 | 6 | 6 | 7 |
| 5. Character integration | 5 | 4 | 5 | 6 | 6 |
| 6. Color harmony & palette discipline | 6 | 6 | 5 | 7 | 7 |
| 7. Depth & sense of place | 4 | 5 | 5 | 6 | 7 |
| 8. UI/HUD craft | 5 | 5 | 4 | **8** | **8** |
| 9. Originality & signature identity | 5 | 5 | 5 | 7 | 7 |
| 10. "Premium handcrafted indie RPG screenshot" test | 4 — NO | 5 — NO | 4 — NO | 4 — NO | 5 — **NO** |

**Gate status: NOT MET.** The gate requires every criterion ≥ 8 and question 10 = YES. Round 5 (fresh blind reviewer, Subagent 15) scored 4–8/10: only UI/HUD craft reaches the bar (8); the other nine criteria score 4–7 and the premium-screenshot question is **NO** (5/10).

**What the M1.3 pass changed and what the reviewer said.** The pass lowered the global dither (0.055 → 0.02), reduced tilt-shift blur (0.85 → 0.25/0.15/0) and grain (0.002), added a speckle-cleanup pass to every texture atlas (isolated 1–2 px noise replaced by the neighbourhood majority; cobblestone mortar/glints in 2×2 clusters), rebuilt the cloud-sea tile as a calm low-contrast billow sea with a pale horizon haze and removed the ridge base band, redrew the Journey Tower lighthouse (taller tapered tower, lantern room with mullions, narrow warm beams) and rebuilt the bell pavilion with a lathe-turned gold bell (flared lip, bright rim, dark inner cavity, clapper, dark backdrop), and recomposed hero-approach, hero-windmill and hero-overlook. The round-5 reviewer kept HUD at 8 ("clean, legible and minimal… the one area that already looks shippable"), raised architecture and depth to 7 and the premium test from 4 to 5, and praised the handcrafted 2D layer ("genuinely good… clean pixel art", "genuinely appealing" golden-hour palette). The remaining gap is the 3D surface read: the reviewer still sees "heavy Bayer dither that reads as screen-door noise" on plaster, hillsides, cobblestones and especially the cloud sea (the dither is now baked into the texture recipes and the cloud-sea tile rather than the screen-space pass), weak atlas entries (grass speckle, dirt-path blobs, wavy brick), competing/cropped hero compositions (red foreground roof, cloud sea filling three-quarters of hero-overlook, cropped inn roof/bridge), and landmarks/characters that are too small in the wide shots.

**Honest gap, single biggest remaining lever, and pipeline assessment.**
- **Single biggest remaining lever (reviewer's own words):** kill the dither noise on 3D surfaces and the cloud sea — replace per-pixel Bayer dither with clean, deliberate pixel-cluster shading (3–4 posterized light bands per material) and rebuild the in-scene cloud sea from the calmer cloud-bank plates. The noise currently sits on top of every hero frame and caps material craft at 4.
- **Can the current pipeline reach the bar?** Partly. The pipeline (procedural Three.js kit + code-drawn pixel-art atlases + hand-painted plates + unified 640×360 pixel grid) has already produced shippable HUD (8), palette (7), originality (7), depth (7) and architecture (7). A focused **no-dither posterized-shading pass** — removing ordered dither from the texture recipes and cloud-sea tile, shading each material in 3–4 flat value bands with hand-placed cluster transitions, rebuilding the cloud sea from the cloud-bank language, and restaging the hero shots around one focal point with more NPCs and larger landmarks — is the most plausible route to 7–8 on materials, lighting and composition within this pipeline. It is not guaranteed to clear every criterion at 8: the procedural 3D kit's simple forms (flat isle shelves, plain gate slab, box-and-roof buildings) and the small character scale in wide shots are structural limits.
- **Different production method if the bar must be cleared reliably:** hand-paint the four hero frames as 2D pixel-art scene plates (or move the village itself to a 2D HD-2D tile/sprite pipeline) and keep the 3D scene for gameplay — the reviewer's feedback has consistently rated the handcrafted 2D layer 7–8 and the 3D surface read 4–6 across five rounds.

No further art loop was started without a decision; Milestone 2 has not been started.

## 6. Decisions and trade-offs

Recorded in `docs/decisions.md` (D-001 … D-014). Highlights:

- **Procedural pipeline + handcrafted pixel-art sprites** (D-005, D-010): code-drawn textures/sprites and procedural geometry were evaluated against AI generation, licensed packs, Blender and hand-painting; procedural won on originality, palette exactness, reproducibility and iteration speed. After round 2 showed the procedural organic forms (trees, hills, cloud sea, distant isles) could not reach the bar, the M1.1 pass moved those forms to a handcrafted pixel-art generator (`tools/pixelart/`) rendered as billboards/cross-planes, and added a pixel-grid dither to the terrain grass shader. The specific fixes are recorded in D-010.
- **Live Web Audio synthesis kept** (D-008): zero audio files, ~15 KB gzip, objective signal analysis clean; a human listening pass is the remaining condition, with an offline-render fallback already built.
- **No physics engine** (D-003): custom kinematic controller + A* nav grid — deterministic, testable, no WASM.
- **Draw-call accounting** (D-011): main-pass meshes (71 High / 71 Medium / 70 Low) vs total GPU calls (125 High / 125 Medium / 89 Low) are both reported; sign boards are merged into one mesh and the low tier skips tree contact-shadow instances to stay inside the 70-call budget.
- **Hero shots are authored poses** (D-012) that may sit outside the walkable area.
- **Unified pixel-art render pass + hand-painted plates** (D-013): after round 3, the Captain chose option (b)+(c) — one pixel grid for the whole frame (640×360 → 3× nearest), 95-colour palette quantisation with ordered Bayer dither, a hand-painted sky plate, rebuilt cloud/ridge plates, rewritten texture atlases and HUD cleanup.
- **M1.3 de-noise + focal-architecture pass** (D-014): after round 4, the Captain directed one final internal pass — lower global dither/tilt/grain, speckle-cleanup pass on every texture atlas, calm low-contrast cloud-sea tile with pale horizon haze, ridge base band removed, lighthouse and bell rebuilt, hero shots recomposed — then re-score (round 5: 5/6/4/7/6/7/7/8/7/5, premium NO).

## 7. Known limitations

- No GPU on the paired device: frame times are SwiftShader proxy measurements; 60 FPS desktop and 30 FPS mobile need hardware verification.
- The pixel-art sprites are code-drawn pixel by pixel (palette-indexed, deterministic) rather than painted by hand; the character sprites are unchanged from M1 (only grounding, scale and lantern glow were improved in M1.1).
- The visual quality gate result is recorded in §5 (round 5: 4–8/10, only UI/HUD at 8, premium test NO).
- Audio has not been auditioned by ear; evaluation is by construction, objective signal analysis and live Chromium capture.
- All personal content is placeholder and visibly labeled.
- Only Origin Village exists; the Atlas is a labeled placeholder panel. Skill Sanctuary, Project Kingdom, Journey Tower, Archive Islet, Workshop Islet and the Gate Islet are distant silhouettes only.
- No opening cinematic yet (planned for a later milestone).

## 8. What Adam is being asked to approve

1. The **visual identity** — palette, typography, wordmark, character proportions, architectural language, lighting and magic — as the direction for the whole world.
2. The **Origin Village benchmark scene** — specifically whether the four hero screenshots feel like a premium handcrafted indie RPG screenshot and meet the bar to expand production. The fresh-reviewer gate is **not met** after the M1.3 pass (round 5: 4–8/10, only UI/HUD at 8, premium test NO). Adam is asked whether to (a) accept the current benchmark as the M1 baseline with the known gap, (b) direct a no-dither posterized-shading pass on the existing pipeline (the single biggest remaining lever in §5), or (c) move the hero frames to a different production method (hand-painted 2D pixel-art scene plates or a 2D HD-2D village pipeline) while keeping the 3D scene for gameplay.
3. The **audio direction** — live synthesized score and SFX, pending a human listening pass (rendered WAVs are reproducible via `tools/audio/render-offline.ts`).

**Not started until approved:** Milestone 2 (Skill Sanctuary, Atlas, real content pass, opening cinematic, world expansion).
