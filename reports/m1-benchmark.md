# PIXELVERSE — Milestone 1 Benchmark Report

**Milestone:** M1 — Visual identity + Origin Village benchmark scene
**Date:** 2026-12-25
**Status:** Ready for Adam's visual approval. Milestone 2 has **not** been started.

---

## 1. What this is

Origin Village is the representative benchmark scene for PIXELVERSE: a floating-island village above a sea of clouds, rendered in the browser with Next.js static export + React Three Fiber / Three.js, built from an original visual identity system. It exists to answer one question before the rest of the world is built:

> Does this feel like a screenshot from a premium handcrafted indie RPG?

Everything in the scene is original and reproducible from this repository: 24 code-drawn pixel materials, six code-drawn pixel characters, a procedural architectural kit, custom GLSL for sky, clouds, water, foliage, terrain, sprites and post-processing, a live Web Audio score and SFX engine, and a self-hosted type system.

All personal content (names, bio, projects, skills, experience, contact) is **clearly labeled placeholder** until Adam supplies real content.

## 2. The four hero screenshots (1920×1080, real browser captures)

| Shot | File | What it shows |
|---|---|---|
| Village Approach | `renders/m1/hero-approach.png` | Establishing view: windmill, Elder's House, the Inn, bell frame, stream and bridge, autumn trees, forested hill, violet-to-peach golden-hour sky |
| The Village Green | `renders/m1/hero-green.png` | The hearth of the village: bell frame, well, cobblestone plaza, lanterns, banners, Elder's House tower and the Inn |
| Windmill & Stream | `renders/m1/hero-windmill.png` | The windmill with turning sails, cottage, stream, cliff edge and cloud sea |
| South Overlook | `renders/m1/hero-overlook.png` | The overlook railing, lantern and banner, waterfall, cloud sea, and the Gate Islet with its glowing portal |

Additional evidence renders:

- `renders/m1/quality-high.png`, `quality-medium.png`, `quality-low.png` — the same frame at each quality tier
- `renders/m1/mobile-gameplay.png` — 390×844 mobile viewport with joystick, Use button and HUD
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
- 48 trees (broadleaf, pine, willow, autumn), 18 rocks, stream with waterfall and mist, cobblestone plaza, paths, bridge
- Terrain heightfield with cliff edges, stream carving, village-green flattening, 4-texture blend (grass, dirt, cobble, cliff rock)
- Distant silhouettes: Gate Islet (portal), Archive Islet, Workshop Islet, Skill Sanctuary, Project Kingdom, Journey Tower, eight distant isles — all vertex-colored haze silhouettes in one draw call

**Rendering** (`src/game/scene/`)
- Sky dome shader (gradient, sun disk + halo, cirrus, stars), cloud sea (scrolling billows + pixel cloud puffs), water (stream, waterfall, mist), foliage (instanced grass, flowers, fireflies, pollen, butterflies, birds, smoke, falling leaves), lighting (directional sun with tight shadow frustum, hemisphere fill, ambient, capped warm point lights, exponential fog)
- Post-processing: bloom + custom grade effect (tilt-shift, god rays, ACES, split-tone, vignette, grain, chromatic aberration)
- Quality tiers High / Medium / Low with budgets, DPR caps, shadow sizes, particle counts and post passes

**Gameplay** (`src/game/systems/`, `src/game/characters/`, `src/game/ui/`)
- Player: WASD/arrows, Shift sprint, click/tap-to-move with A* pathfinding and line-of-sight smoothing, touch joystick, collision against circle/box colliders, terrain and bridge height following, surface-aware footsteps
- Camera: follow with damping and occlusion, orbit ±25° yaw / 25–50° pitch (Q/R, right-drag, two-finger drag), three zoom levels (wheel, pinch, +/-), four hero shots, reduced-motion snapping
- Interaction: proximity prompts, dialogue box with Placeholder badges, bell (toast + chime), keepsake chest (opens, persists, toast), plaques, signpost, well, NPC dialogue (Village Elder, Village Child)
- UI: location chip, sound/help/Atlas buttons, controls hint, hero-shot switcher, toast, help & settings panel (quality, volume, reduced motion), Atlas placeholder panel, loading screen with wordmark, mobile joystick + Use button

**Audio** (`src/game/audio/`, `renders/m1/audio-report.md`)
- Live Web Audio synthesis: 16-bar Origin Village theme (D major, 84 BPM, Karplus-Strong harp, flute melody, pad, bass, shaker, frame drum, sparkle), ambient bed (wind, stream, birds, fireflies), 10 SFX, generated convolution reverb, delay, 16-voice cap, smooth mute/volume, gesture unlock, visibility suspend/resume — zero audio files, ~15 KB gzip

## 4. Evidence

### Automated tests

| Suite | Result |
|---|---|
| Unit (`npm test`) | **157 / 157 passed** across 8 files: palette 5, textures 11, sprites 44, audio 65, kit 6, movement 7, nav 10, camera 9 |
| E2E rendering (`tests/e2e/rendering.spec.ts`) | **8 / 8 passed** — four hero shots at 1920×1080, three quality tiers, auto low-tier selection on SwiftShader |
| E2E gameplay (`tests/e2e/gameplay.spec.ts`) | **10 / 10 passed** — HUD/help/Atlas, WASD + sprint, click-to-move, bell, plaque dialogue, chest, NPC dialogue, orbit/zoom/hero shots, reduced motion, mobile joystick + Use |
| E2E audio (`tests/e2e/audio.spec.ts`) | **4 / 4 passed** — unlock + theme, mute toggle, volume slider, gameplay cues |
| E2E quality (`tests/e2e/quality.spec.ts`) | **4 / 4 passed** — bundle/assets budget, accessibility audit, perf artifact, low-tier frame bound |
| Typecheck / lint | `tsc --noEmit` clean; `eslint` 0 errors (9 warnings, unused vars) |

### Rendering performance (SwiftShader software renderer, 1920×1080)

| Tier | Main-pass draw calls | Total GPU calls | Triangles | Textures | Frame avg | Frame p95 | Load |
|---|---|---|---|---|---|---|---|
| High | 63 (budget 150) | 122 | 141,475 (budget 400k) | 109 | 1300 ms | 4839 ms | 4.2 s |
| Medium | 63 (budget 100) | 122 | 135,381 (budget 250k) | 109 | 1079 ms | 3860 ms | 3.4 s |
| Low | 63 (budget 70) | 84 | 70,267 (budget 150k) | 107 | 791 ms | 2579 ms | 2.7 s |
| Mobile 390×844 Low | 63 | 69 | 69,273 | 105 | 222 ms | 574 ms | 1.4 s |

**Honest caveat:** the paired device has no GPU (QEMU Cirrus VGA, SwiftShader). These frame times are a low-end proxy and are **not** representative of hardware-accelerated browsers; the 60 FPS desktop target is verified by budget compliance (draw calls, triangles, textures, post passes), not by GPU timing. The mobile ≥ 30 FPS gate is not met on SwiftShader and needs a hardware device pass.

### Loading and bundle

- Initial JS: **178.7 KB gzip** (7 chunks) — budget 600 KB
- Assets + fonts: **544 KB** — budget 30 MB
- `out/` total: 2.4 MB
- Benchmark route ready (`window.__pixelverse.ready`): 1.4–4.2 s on SwiftShader

### Visual consistency

- 24 / 24 texture albedos are 100% palette-exact, tileable, with non-flat unit-length normal maps; texel density 32 px/m
- 6 / 6 sprite atlases are 100% palette-exact with binary alpha; 48×64 frames, anchor (24, 58)
- One pixel grid for all pixel art; 3D geometry uses the same 25-color palette for vertex tints and haze silhouettes

### Accessibility

- `prefers-reduced-motion` and `?reduced=1` disable damping, sway, grain and god rays
- All buttons have accessible names; 44×44 px minimum touch targets; visible 2 px gold focus ring on keyboard focus
- Parchment-on-indigo HUD contrast ≥ 9:1; dialogue parchment-on-ink ≥ 10:1 (measured in `docs/visual-identity.md`)
- Mute + volume controls; `<main>` has an accessible label; dialogue, help and Atlas use dialog roles; toast uses `role="status"`

## 5. Visual review rubric

A fresh reviewer (no part in building the scene) scored the 1920×1080 screenshots blind against ten anchored criteria. Full notes: `renders/m1/reviewer-rubric.md`.

<!-- RUBRIC_TABLE -->

## 6. Decisions and trade-offs

Recorded in `docs/decisions.md` (D-001 … D-012). Highlights:

- **Procedural pipeline kept** (D-005, D-010): code-drawn textures/sprites and procedural geometry were evaluated against AI generation, licensed packs, Blender and hand-painting; procedural won on originality, palette exactness, reproducibility and iteration speed. Where it fell short (tree canopies, cloud sea, distant isles, waterfall, banner cloth) the specific fix is recorded in D-010.
- **Live Web Audio synthesis kept** (D-008): zero audio files, ~15 KB gzip, objective signal analysis clean; a human listening pass is the remaining condition, with an offline-render fallback already built.
- **No physics engine** (D-003): custom kinematic controller + A* nav grid — deterministic, testable, no WASM.
- **Draw-call accounting** (D-011): main-pass meshes (63) vs total GPU calls (122 High / 84 Low) are both reported.
- **Hero shots are authored poses** (D-012) that may sit outside the walkable area.

## 7. Known limitations

- No GPU on the paired device: frame times are SwiftShader proxy measurements; 60 FPS desktop and 30 FPS mobile need hardware verification.
- Tree canopies and the cloud sea are the most stylized elements; they read as handcrafted low-poly/pixel art rather than painted foliage or volumetric clouds.
- Audio has not been auditioned by ear; evaluation is by construction, objective signal analysis and live Chromium capture.
- All personal content is placeholder and visibly labeled.
- Only Origin Village exists; the Atlas is a labeled placeholder panel. Skill Sanctuary, Project Kingdom, Journey Tower, Archive Islet, Workshop Islet and the Gate Islet are distant silhouettes only.
- No opening cinematic yet (planned for a later milestone).

## 8. What Adam is being asked to approve

1. The **visual identity** — palette, typography, wordmark, character proportions, architectural language, lighting and magic — as the direction for the whole world.
2. The **Origin Village benchmark scene** — specifically whether the four hero screenshots feel like a premium handcrafted indie RPG screenshot and meet the bar to expand production.
3. The **audio direction** — live synthesized score and SFX, pending a human listening pass (rendered WAVs are reproducible via `tools/audio/render-offline.ts`).

**Not started until approved:** Milestone 2 (Skill Sanctuary, Atlas, real content pass, opening cinematic, world expansion).
