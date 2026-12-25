# PIXELVERSE — Milestone 1 Benchmark Report

**Milestone:** M1 — Visual identity + Origin Village benchmark scene
**Date:** 2026-12-25 (M1.1 art pass 2026-12-26)
**Status:** M1.1 art pass complete; fresh-reviewer gate re-scored in round 3 (see §5). Milestone 2 has **not** been started.

---

## 1. What this is

Origin Village is the representative benchmark scene for PIXELVERSE: a floating-island village above a sea of clouds, rendered in the browser with Next.js static export + React Three Fiber / Three.js, built from an original visual identity system. It exists to answer one question before the rest of the world is built:

> Does this feel like a screenshot from a premium handcrafted indie RPG?

Everything in the scene is original and reproducible from this repository: 24 code-drawn pixel materials, six code-drawn pixel characters, a handcrafted pixel-art sprite pipeline (`tools/pixelart/`: trees, distant isles, cloud banks, cloud sea, ridges, signs, windmill sail), a procedural architectural kit, custom GLSL for sky, clouds, water, foliage, terrain, sprites and post-processing, a live Web Audio score and SFX engine, and a self-hosted type system.

All personal content (names, bio, projects, skills, experience, contact) is **clearly labeled placeholder** until Adam supplies real content.

## 2. The four hero screenshots (1920×1080, real browser captures)

| Shot | File | What it shows |
|---|---|---|
| Village Approach | `renders/m1/hero-approach.png` | Establishing view: windmill with pixel-art sails, Elder's House, the Inn with its readable INN sign, bell frame, stream and bridge, pixel-art trees, dithered grass hill, violet ridge silhouettes, distant isles with the Journey Tower and waterfalls, traveler with lantern glow on the green |
| The Village Green | `renders/m1/hero-green.png` | The hearth of the village: bell frame, well, cobblestone plaza, lanterns, banners, Elder's House tower, the Inn, the traveler (lantern glow + contact shadow), the elder and the child under the bell |
| Windmill & Stream | `renders/m1/hero-windmill.png` | The windmill with cream cloth sails (lattice, folds, red trim), cottage, stream, layered cloud banks with golden rims and violet undersides, cloud sea, violet ridges and distant isles |
| South Overlook | `renders/m1/hero-overlook.png` | The overlook foreground (autumn tree, willow, banner, lantern), the cloud sea, layered cloud banks, and the Gate Islet rising out of the clouds with its arch pillars, trees, waterfall and violet root underside |
| Village Green + desktop HUD | `renders/m1/hero-green-hud.png` | 1920×1080 capture with the full desktop HUD: title card, icon buttons, controls hint, hero-shot switcher |

Additional evidence renders:

- `renders/m1/quality-high.png`, `quality-medium.png`, `quality-low.png` — the same frame at each quality tier
- `renders/m1/mobile-gameplay.png` — 390×844 mobile viewport with joystick, Use button, HUD, the traveler and the bell pavilion with the child NPC in frame
- `renders/m1/art-contact-sheet.png` — contact sheet of the pixel-art scene sprites (trees, isles, cloud strips, ridges, signs, sail)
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
- Pixel-art scene sprites (`tools/pixelart/`, `public/art/`): tree/foliage atlas (8 sprites), distant-isle atlas (Gate Islet, Archive, Workshop, Sanctuary, Journey Tower, far isle), ridge silhouettes (3 layers), cloud-bank strips (4 layers) + 512×512 cloud-sea tile, sign boards with a 3×5 pixel font (INN, WINDMILL, GREEN, ELDER, STORE, WORK, ARRIVAL, OVERLOOK), windmill sail (lattice, cloth folds, tears, red trim)
- Distant isles: Gate Islet, Archive Islet, Workshop Islet, Skill Sanctuary, Journey Tower and eight far isles as instanced pixel-art billboards with haze and fog; cloud banks drift in four layers around the island

**Rendering** (`src/game/scene/`)
- Sky dome shader (gradient, sun disk + halo, cirrus, stars, soft sky shafts), cloud sea (tileable dithered pixel-art plane with drifting UVs and distance haze), cloud banks (4 instanced layers with golden rims, violet undersides and drift), water (stream, waterfall, mist), foliage (instanced grass, flowers, fireflies, pollen, butterflies, birds, smoke, falling leaves), lighting (directional sun with tight shadow frustum, hemisphere fill, ambient, capped warm point lights, exponential fog)
- Post-processing: bloom + custom grade effect (tilt-shift, ACES, split-tone with cool violet shadow fill, vignette, grain, chromatic aberration)
- Quality tiers High / Medium / Low with budgets, DPR caps, shadow sizes, particle counts and post passes

**Gameplay** (`src/game/systems/`, `src/game/characters/`, `src/game/ui/`)
- Player: WASD/arrows, Shift sprint, click/tap-to-move with A* pathfinding and line-of-sight smoothing, touch joystick, collision against circle/box colliders, terrain and bridge height following, surface-aware footsteps
- Camera: follow with damping and occlusion, orbit ±25° yaw / 25–50° pitch (Q/R, right-drag, two-finger drag), three zoom levels (wheel, pinch, +/-), four hero shots, reduced-motion snapping
- Interaction: proximity prompts, dialogue box with a "Placeholder content" badge, bell (toast + chime), keepsake chest (opens, persists, toast), plaques, signpost, well, NPC dialogue (Village Elder, Village Child); in-world copy is diegetic while placeholder content is labeled by the dialogue badge and the toast "Placeholder" tag
- UI: location chip, sound/help/Atlas buttons, controls hint, hero-shot switcher, toast, help & settings panel (quality, volume, reduced motion), Atlas placeholder panel, loading screen with wordmark, mobile joystick + Use button (refined pixel-art styling)

**Audio** (`src/game/audio/`, `renders/m1/audio-report.md`)
- Live Web Audio synthesis: 16-bar Origin Village theme (D major, 84 BPM, Karplus-Strong harp, flute melody, pad, bass, shaker, frame drum, sparkle), ambient bed (wind, stream, birds, fireflies), 10 SFX, generated convolution reverb, delay, 16-voice cap, smooth mute/volume, gesture unlock, visibility suspend/resume — zero audio files, ~15 KB gzip

## 4. Evidence

### Automated tests

| Suite | Result |
|---|---|
| Unit (`npm test`) | **162 / 162 passed** across 9 files: palette 5, textures 11, sprites 44, pixelart 5, audio 65, kit 6, movement 7, nav 10, camera 9 |
| E2E rendering (`tests/e2e/rendering.spec.ts`) | **9 / 9 passed** — four hero shots at 1920×1080, desktop HUD capture, three quality tiers, auto low-tier selection on SwiftShader |
| E2E gameplay (`tests/e2e/gameplay.spec.ts`) | **10 / 10 passed** — HUD/help/Atlas, WASD + sprint, click-to-move, bell, plaque dialogue, chest, NPC dialogue, orbit/zoom/hero shots, reduced motion, mobile joystick + Use |
| E2E audio (`tests/e2e/audio.spec.ts`) | **4 / 4 passed** — unlock + theme, mute toggle, volume slider, gameplay cues |
| E2E quality (`tests/e2e/quality.spec.ts`) | **4 / 4 passed** — bundle/assets budget, accessibility audit, perf artifact, low-tier frame bound |
| Typecheck / lint | `tsc --noEmit` clean; `eslint` 0 errors (9 warnings, unused vars) |

### Rendering performance (SwiftShader software renderer, 1920×1080)

| Tier | Main-pass draw calls | Total GPU calls | Triangles | Textures | Frame avg | Frame p95 | Load |
|---|---|---|---|---|---|---|---|
| High | 71 (budget 150) | 125 | 95,693 (budget 400k) | 120 | 1201 ms | 3265 ms | 4.2 s |
| Medium | 71 (budget 100) | 125 | 89,609 (budget 250k) | 120 | 966 ms | 2378 ms | 3.0 s |
| Low | 70 (budget 70) | 89 | 45,835 (budget 150k) | 117 | 678 ms | 1391 ms | 3.2 s |
| Mobile 390×844 Low | 70 | 79 | 45,563 | 116 | 156 ms | 313 ms | 1.9 s |

**Honest caveat:** the paired device has no GPU (QEMU Cirrus VGA, SwiftShader). These frame times are a low-end proxy and are **not** representative of hardware-accelerated browsers; the 60 FPS desktop target is verified by budget compliance (draw calls, triangles, textures, post passes), not by GPU timing. SwiftShader timings also vary widely run to run on this shared machine (high-tier average ranged 1.3–2.3 s and ready time 4.0–7.4 s across runs of the same build). The mobile ≥ 30 FPS gate is not met on SwiftShader and needs a hardware device pass.

### Loading and bundle

- Initial JS: **178.7 KB gzip** (7 chunks) — budget 600 KB
- Assets + fonts + pixel-art atlases: **1.56 MB** — budget 30 MB
- `out/` total: 3.7 MB
- Benchmark route ready (`window.__pixelverse.ready`): 1.9–4.2 s on SwiftShader in the latest run (earlier runs 1.7–10.1 s; software rasterizer, machine-load dependent)

### Visual consistency

- 24 / 24 texture albedos are 100% palette-exact, tileable, with non-flat unit-length normal maps; texel density 32 px/m
- 6 / 6 sprite atlases are 100% palette-exact with binary alpha; 48×64 frames, anchor (24, 58)
- Pixel-art scene atlases (trees, isles, signs, sail, cloud strips, cloud sea, ridges) are 100% palette-exact against the ART palette, deterministic (byte-identical rebuilds) and in sync with `public/art/manifest.json` (`tests/unit/pixelart.test.ts`)
- One pixel grid for all pixel art; 3D geometry uses the same 25-color palette for vertex tints and haze silhouettes

### Accessibility

- `prefers-reduced-motion` and `?reduced=1` disable damping, sway (including tree billboard sway) and grain
- All buttons have accessible names; 44×44 px minimum touch targets; visible 2 px gold focus ring on keyboard focus
- Parchment-on-indigo HUD contrast ≥ 9:1; dialogue parchment-on-ink ≥ 10:1 (measured in `docs/visual-identity.md`)
- Mute + volume controls; `<main>` has an accessible label; dialogue, help and Atlas use dialog roles; toast uses `role="status"`

## 5. Visual review rubric

Three independent fresh reviewers (no part in building the scene) scored the 1920×1080 screenshots blind against ten anchored criteria. Round 1 reviewed the first complete render; round 2 the revision pass; round 3 the M1.1 art pass. Full notes and justifications: `renders/m1/reviewer-rubric.md`.

| Criterion | Round 1 | Round 2 | Round 3 (after M1.1 art pass) |
|---|---|---|---|
| 1. Composition & visual hierarchy | 5 | 6 | 5 |
| 2. Lighting & atmosphere | 5 | 6 | 5 |
| 3. Material & texture craft | 4 | 5 | 4 |
| 4. Architecture & environment design | 6 | 6 | 6 |
| 5. Character integration | 5 | 4 | 5 |
| 6. Color harmony & palette discipline | 6 | 6 | 5 |
| 7. Depth & sense of place | 4 | 5 | 5 |
| 8. UI/HUD craft | 5 | 5 | 4 |
| 9. Originality & signature identity | 5 | 5 | 5 |
| 10. "Premium handcrafted indie RPG screenshot" test | 4 — **NO** | 5 — **NO** | 4 — **NO** |

**Gate status: NOT MET.** The gate requires every criterion ≥ 8 and question 10 = YES. Round 3 (fresh blind reviewer, Subagent 9) scored 4–6/10 (highest 6) and answered **NO** to the premium-screenshot question.

**What the M1.1 art pass changed and what the reviewer said.** The pass replaced the procedural organic forms with handcrafted pixel-art sprites (trees/foliage, distant isles with Gate Islet arch/waterfall/roots, ridge silhouettes, cloud-bank strips, a tileable cloud-sea, in-world sign boards with a pixel font, windmill sails with lattice/cloth folds/tears), added a pixel-grid dither to the terrain grass, rebalanced lighting/grade, recomposed the hero shots, widened the mobile portrait camera, and made in-world copy diegetic while keeping placeholder content labeled. The round-3 reviewer called the 2D sprite art "the best craft in the project" and "genuinely nice pixel art", and rated architecture 6/10, but the screenshots as a whole still read as a promising prototype: the 3D buildings/terrain/sky/cloud-sea surfaces (smooth-shaded bell, box-and-roof buildings with blurry textures, pale flat sky, flat purple ridge cutouts, visible cloud-sea tiling and a dark trough patch in hero-overlook), the demo-style desktop camera switcher and key-hint strip, and the mobile HUD (visible "PLACEHOLDER" badge, keyboard "E" prompt on touch, plain USE button, heavy coverage) keep the overall read below the bar.

**Honest gap and next alternative production method.** The remaining gap is not in the sprite art but in the 3D scene surfaces and the HUD presentation: the buildings, terrain, sky and cloud sea are still procedural Three.js meshes/shaders with pixel textures, so pixel density and shading style are inconsistent with the crisp 2D sprites. The next production method, if the Captain/Adam choose to continue toward the gate, is one of:
- **Full 2D HD-2D pipeline**: render the village itself as handcrafted pixel-art isometric tiles/sprites (buildings, terrain, props) composited in the same 3D camera, keeping 3D only for depth/lighting — the approach that matches the reviewer's "unify around handcrafted pixel art" note.
- **Strict pixel-art render pass**: keep the 3D kit but replace the remaining procedural textures with hand-drawn pixel-art atlases, add a pixelation/quantisation post-process (low-res render target upscaled with nearest-neighbour, palette quantisation, dithered sky/cloud shaders), and redraw the bell, gate pillars and sail cloth as pixel sprites.
- **Offline-authored art**: author or commission the hero buildings, sky and cloud sea as painted pixel-art plates/atlases outside the browser and ship them as static assets (recorded in `docs/asset-provenance.md`).

No further art loop was started without a decision; Milestone 2 has not been started.

## 6. Decisions and trade-offs

Recorded in `docs/decisions.md` (D-001 … D-012). Highlights:

- **Procedural pipeline + handcrafted pixel-art sprites** (D-005, D-010): code-drawn textures/sprites and procedural geometry were evaluated against AI generation, licensed packs, Blender and hand-painting; procedural won on originality, palette exactness, reproducibility and iteration speed. After round 2 showed the procedural organic forms (trees, hills, cloud sea, distant isles) could not reach the bar, the M1.1 pass moved those forms to a handcrafted pixel-art generator (`tools/pixelart/`) rendered as billboards/cross-planes, and added a pixel-grid dither to the terrain grass shader. The specific fixes are recorded in D-010.
- **Live Web Audio synthesis kept** (D-008): zero audio files, ~15 KB gzip, objective signal analysis clean; a human listening pass is the remaining condition, with an offline-render fallback already built.
- **No physics engine** (D-003): custom kinematic controller + A* nav grid — deterministic, testable, no WASM.
- **Draw-call accounting** (D-011): main-pass meshes (71 High / 71 Medium / 70 Low) vs total GPU calls (125 High / 125 Medium / 89 Low) are both reported; sign boards are merged into one mesh and the low tier skips tree contact-shadow instances to stay inside the 70-call budget.
- **Hero shots are authored poses** (D-012) that may sit outside the walkable area.

## 7. Known limitations

- No GPU on the paired device: frame times are SwiftShader proxy measurements; 60 FPS desktop and 30 FPS mobile need hardware verification.
- The pixel-art sprites are code-drawn pixel by pixel (palette-indexed, deterministic) rather than painted by hand; the character sprites are unchanged from M1 (only grounding, scale and lantern glow were improved in M1.1).
- The visual quality gate result is recorded in §5 (round 3).
- Audio has not been auditioned by ear; evaluation is by construction, objective signal analysis and live Chromium capture.
- All personal content is placeholder and visibly labeled.
- Only Origin Village exists; the Atlas is a labeled placeholder panel. Skill Sanctuary, Project Kingdom, Journey Tower, Archive Islet, Workshop Islet and the Gate Islet are distant silhouettes only.
- No opening cinematic yet (planned for a later milestone).

## 8. What Adam is being asked to approve

1. The **visual identity** — palette, typography, wordmark, character proportions, architectural language, lighting and magic — as the direction for the whole world.
2. The **Origin Village benchmark scene** — specifically whether the four hero screenshots feel like a premium handcrafted indie RPG screenshot and meet the bar to expand production. The fresh-reviewer gate is **not met** after the M1.1 art pass (round 3: 4–6/10, premium test NO). Adam is asked whether to (a) accept the current benchmark as the M1 baseline with the known gap, (b) direct the next production method listed in §5 (full 2D HD-2D pipeline, strict pixel-art render pass, or offline-authored art), or (c) pause the visual bar and proceed to M2 with the current look.
3. The **audio direction** — live synthesized score and SFX, pending a human listening pass (rendered WAVs are reproducible via `tools/audio/render-offline.ts`).

**Not started until approved:** Milestone 2 (Skill Sanctuary, Atlas, real content pass, opening cinematic, world expansion).
