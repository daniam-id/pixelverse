# PIXELVERSE — Milestone 1 Benchmark Report

**Milestone:** M1 — Visual identity + Origin Village benchmark scene
**Date:** 2026-12-25 (M1.1 art pass 2026-12-26; M1.2 art pass 2026-12-26)
**Status:** M1.2 art pass complete; fresh-reviewer gate re-scored in round 4 (see §5). Milestone 2 has **not** been started.

---

## 1. What this is

Origin Village is the representative benchmark scene for PIXELVERSE: a floating-island village above a sea of clouds, rendered in the browser with Next.js static export + React Three Fiber / Three.js, built from an original visual identity system. It exists to answer one question before the rest of the world is built:

> Does this feel like a screenshot from a premium handcrafted indie RPG?

Everything in the scene is original and reproducible from this repository: 24 handcrafted pixel-art material atlases, six code-drawn pixel characters, a handcrafted pixel-art plate pipeline (`tools/pixelart/`: sky plate, trees, distant isles, cloud banks, cloud sea, ridges, signs, windmill sail), a procedural architectural kit rendered through a unified pixel-art pass (640×360 internal target, integer nearest upscale, 95-colour palette quantisation with ordered Bayer dither), custom GLSL for sky, clouds, water, foliage, terrain, sprites and post-processing, a live Web Audio score and SFX engine, and a self-hosted type system.

All personal content (names, bio, projects, skills, experience, contact) is **clearly labeled placeholder** until Adam supplies real content.

## 2. The four hero screenshots (1920×1080, real browser captures)

| Shot | File | What it shows |
|---|---|---|
| Village Approach | `renders/m1/hero-approach.png` | Establishing view on the unified pixel grid: indigo starry sky plate, hazy layered ridges, golden cloud sea, distant isles with the Journey Tower lighthouse and waterfalls, windmill with pixel-art sails, Elder's House, the Inn, bell frame, stream and bridge, pixel-art trees, traveler on the green |
| The Village Green | `renders/m1/hero-green.png` | The hearth of the village: bell frame, well, cobblestone plaza, lanterns, banners, Elder's House tower, the Inn with its teal tiled roof, the traveler (lantern glow + contact shadow), the elder and the child under the bell, with sky, cloud sea and distant isles visible behind |
| Windmill & Stream | `renders/m1/hero-windmill.png` | The windmill with cream cloth sails (lattice, folds, red trim) fully in frame, cottage, layered cloud banks with golden rims and violet undersides, golden cloud sea, hazy ridges, distant isles with the Journey Tower lighthouse, and the starry sky plate |
| South Overlook | `renders/m1/hero-overlook.png` | The overlook foreground (autumn tree, willow, banner, lantern), the golden cloud sea, and the Gate Islet rising out of the clouds with its rune-marked arch, swirl portal, rune stones, trees, waterfall and violet root underside |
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
| High | 71 (budget 150) | 129 | 95,957 (budget 400k) | 123 | 336 ms | 960 ms | 2.9 s |
| Medium | 71 (budget 100) | 129 | 89,873 (budget 250k) | 123 | 300 ms | 794 ms | 2.1 s |
| Low | 70 (budget 70) | 93 | 46,099 (budget 150k) | 120 | 209 ms | 887 ms | 2.4 s |
| Mobile 390×844 Low | 70 | 79 | 45,563 | 118 | 158 ms | 435 ms | 1.4 s |

**Honest caveat:** the paired device has no GPU (QEMU Cirrus VGA, SwiftShader). These frame times are a low-end proxy and are **not** representative of hardware-accelerated browsers; the 60 FPS desktop target is verified by budget compliance (draw calls, triangles, textures, post passes), not by GPU timing. SwiftShader timings vary widely run to run on this shared machine (the M1.2 run measured 336 ms High avg / 960 ms p95, versus 1201 / 3265 ms in the M1.1 run of the same harness; the 640×360 internal target also reduces the graded pixel count 9×). The mobile ≥ 30 FPS gate is not met on SwiftShader and needs a hardware device pass.

### Loading and bundle

- Initial JS: **178.7 KB gzip** (7 chunks) — budget 600 KB
- Assets + fonts + pixel-art plates: **1.96 MB** (textures 336 KB, art 1.4 MB, fonts 200 KB, sprites 196 KB) — budget 30 MB
- `out/` total: 4.1 MB
- Benchmark route ready (`window.__pixelverse.ready`): 1.4–2.9 s on SwiftShader in the latest run (high 2.9 s, medium 2.1 s, low 2.4 s, mobile 1.4 s; earlier runs 1.7–10.1 s; software rasterizer, machine-load dependent)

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

Four independent fresh reviewers (no part in building the scene) scored the 1920×1080 screenshots blind against ten anchored criteria. Round 1 reviewed the first complete render; round 2 the revision pass; round 3 the M1.1 art pass; round 4 the M1.2 art pass (strict pixel-art render pass + hand-painted pixel-art plates). Full notes and justifications: `renders/m1/reviewer-rubric.md`.

| Criterion | Round 1 | Round 2 | Round 3 (M1.1) | Round 4 (M1.2) |
|---|---|---|---|---|
| 1. Composition & visual hierarchy | 5 | 6 | 5 | 5 |
| 2. Lighting & atmosphere | 5 | 6 | 5 | 6 |
| 3. Material & texture craft | 4 | 5 | 4 | 4 |
| 4. Architecture & environment design | 6 | 6 | 6 | 6 |
| 5. Character integration | 5 | 4 | 5 | 6 |
| 6. Color harmony & palette discipline | 6 | 6 | 5 | 7 |
| 7. Depth & sense of place | 4 | 5 | 5 | 6 |
| 8. UI/HUD craft | 5 | 5 | 4 | **8** |
| 9. Originality & signature identity | 5 | 5 | 5 | 7 |
| 10. "Premium handcrafted indie RPG screenshot" test | 4 — **NO** | 5 — **NO** | 4 — **NO** | 4 — **NO** |

**Gate status: NOT MET.** The gate requires every criterion ≥ 8 and question 10 = YES. Round 4 (fresh blind reviewer, Subagent 13) scored 4–8/10: only UI/HUD craft reaches the bar (8); the other nine criteria score 4–7 and the premium-screenshot question is **NO**.

**What the M1.2 art pass changed and what the reviewer said.** The pass put the whole frame on one pixel grid (640×360 internal target, integer 3× nearest upscale to 1920×1080, 2× on mobile), quantised every pixel to a 95-colour render palette with 4×4 ordered Bayer dither, and replaced the remaining procedural surfaces with hand-painted pixel-art plates: a new 1024×256 sky plate (indigo→violet→rose→peach→gold bands, sun glow, stars, cloud streaks), rebuilt golden-orange cloud banks and cloud-sea tile with violet troughs, hazed layered ridges with dithered bottom fades, redrawn gate arch / Journey Tower lighthouse / rune stones / island undersides, and all 24 building and terrain texture recipes rewritten as handcrafted pixel-art atlases. The HUD was cleaned up: the hero-shot switcher and key-hint strip are dev-only, mobile shows a "Tap USE" touch chip and a navy/gold USE button, the orange "PLACEHOLDER" badge became a small muted "Placeholder content" label, and the mobile footprint shrank. Hero shots were recomposed, cool violet shadow fill and sprite rim light strengthened, birds enlarged, the child NPC moved out from behind the bell, and rune stones added to the gate isle. The round-4 reviewer rated the HUD 8/10 ("clean and confident… clearly handcrafted"), raised palette discipline and originality to 7, characters and depth to 6, and called the handcrafted 2D layer (sprites, trees, signs, sky plate, cloud banks, HUD) "genuinely premium-feeling". The remaining gap is concentrated in the 3D surface read and the cloud sea: per-pixel dithering on cobblestone, timber, stone, plaster, grass and cliff turns the dominant surfaces into static (the reviewer noted quality-low.png reads cleaner than quality-high.png, i.e. the high tier's added dithering hurts craft); the high-contrast cloud-sea tile reads as camo rather than clouds and flattens depth; the ridge plate's dithered base shows as a "barcode" band in hero-overlook; hero-overlook crops the gate arch crown; hero-approach keeps a cropped red roof and a dead cliff corner; the lighthouse reads like a second windmill; and the bell pavilion does not read as a bell.

**Honest gap and next method.** The M1.2 pass proved the unified pixel-art pipeline and the hand-painted plates work (HUD reached the bar; palette, originality, characters and depth all rose), but it also showed that applying a global palette-quantise + dither on top of high-frequency 3D textures makes the 3D surfaces noisier, not cleaner. The next pass should therefore be a **de-noise + focal-architecture pass** on the existing pipeline rather than another asset rewrite:
- **Cloud sea and horizon**: rebuild the cloud-sea tile in the smoother, lower-contrast language of the cloud-bank plate (large soft value steps, clear sun-side highlight and violet shadow, atmospheric fade to a pale haze band at the horizon) and remove the ridge plate's hard dithered base.
- **De-noise 3D surfaces**: cut per-pixel dither on the 3D surfaces (lower `uDither` or disable it on high, use larger pixel clusters and fewer value steps in the cobblestone/grass/cliff/plaster/stone/timber atlases), simplify the inn's timber lattice, and rebuild the bell pavilion so the bell has a clear silhouette and warm rim against a darker interior.
- **Recompose and fix landmarks**: pull back/tilt up hero-overlook so the full gate arch and islet sit inside the frame; remove the cropped red roof and dead cliff corner from hero-approach; separate the lighthouse islet from the windmill's top sail and bring the stream into hero-windmill; redesign the lighthouse (taller tapered tower, lantern room, warm rotating beams) so it does not read as a windmill.

No further art loop was started without a decision; Milestone 2 has not been started.

## 6. Decisions and trade-offs

Recorded in `docs/decisions.md` (D-001 … D-013). Highlights:

- **Procedural pipeline + handcrafted pixel-art sprites** (D-005, D-010): code-drawn textures/sprites and procedural geometry were evaluated against AI generation, licensed packs, Blender and hand-painting; procedural won on originality, palette exactness, reproducibility and iteration speed. After round 2 showed the procedural organic forms (trees, hills, cloud sea, distant isles) could not reach the bar, the M1.1 pass moved those forms to a handcrafted pixel-art generator (`tools/pixelart/`) rendered as billboards/cross-planes, and added a pixel-grid dither to the terrain grass shader. The specific fixes are recorded in D-010.
- **Live Web Audio synthesis kept** (D-008): zero audio files, ~15 KB gzip, objective signal analysis clean; a human listening pass is the remaining condition, with an offline-render fallback already built.
- **No physics engine** (D-003): custom kinematic controller + A* nav grid — deterministic, testable, no WASM.
- **Draw-call accounting** (D-011): main-pass meshes (71 High / 71 Medium / 70 Low) vs total GPU calls (125 High / 125 Medium / 89 Low) are both reported; sign boards are merged into one mesh and the low tier skips tree contact-shadow instances to stay inside the 70-call budget.
- **Hero shots are authored poses** (D-012) that may sit outside the walkable area.
- **Unified pixel-art render pass + hand-painted plates** (D-013): after round 3, the Captain chose option (b)+(c) — one pixel grid for the whole frame (640×360 → 3× nearest), 95-colour palette quantisation with ordered Bayer dither, a hand-painted sky plate, rebuilt cloud/ridge plates, rewritten texture atlases and HUD cleanup.

## 7. Known limitations

- No GPU on the paired device: frame times are SwiftShader proxy measurements; 60 FPS desktop and 30 FPS mobile need hardware verification.
- The pixel-art sprites are code-drawn pixel by pixel (palette-indexed, deterministic) rather than painted by hand; the character sprites are unchanged from M1 (only grounding, scale and lantern glow were improved in M1.1).
- The visual quality gate result is recorded in §5 (round 4: 4–8/10, only UI/HUD at 8, premium test NO).
- Audio has not been auditioned by ear; evaluation is by construction, objective signal analysis and live Chromium capture.
- All personal content is placeholder and visibly labeled.
- Only Origin Village exists; the Atlas is a labeled placeholder panel. Skill Sanctuary, Project Kingdom, Journey Tower, Archive Islet, Workshop Islet and the Gate Islet are distant silhouettes only.
- No opening cinematic yet (planned for a later milestone).

## 8. What Adam is being asked to approve

1. The **visual identity** — palette, typography, wordmark, character proportions, architectural language, lighting and magic — as the direction for the whole world.
2. The **Origin Village benchmark scene** — specifically whether the four hero screenshots feel like a premium handcrafted indie RPG screenshot and meet the bar to expand production. The fresh-reviewer gate is **not met** after the M1.2 art pass (round 4: 4–8/10, only UI/HUD at 8, premium test NO). Adam is asked whether to (a) accept the current benchmark as the M1 baseline with the known gap, (b) direct the next de-noise + focal-architecture pass described in §5, or (c) pause the visual bar and proceed to M2 with the current look.
3. The **audio direction** — live synthesized score and SFX, pending a human listening pass (rendered WAVs are reproducible via `tools/audio/render-offline.ts`).

**Not started until approved:** Milestone 2 (Skill Sanctuary, Atlas, real content pass, opening cinematic, world expansion).
