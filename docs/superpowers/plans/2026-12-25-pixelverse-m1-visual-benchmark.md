# PIXELVERSE Milestone 1 — Visual Identity and Origin Village Benchmark Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish PIXELVERSE's original visual identity and prove it with a browser-rendered, exceptionally polished Origin Village benchmark scene that earns Adam's visual approval before any other district is built.

**Architecture:** A Next.js static-export app hosts a client-only React Three Fiber canvas. The world is composed from a procedural modular kit and code-drawn pixel-art textures and sprites — with alternative production methods allowed wherever quality demands — lit by a custom sky, cloud, water, and lighting stack and finished with a warm cinematic post chain. A typed content layer feeds both Adventure Mode and the Atlas.

**Tech Stack:** Next.js (App Router, static export), TypeScript strict, React Three Fiber, Three.js, Drei, @react-three/postprocessing, GSAP, Zustand, custom Web Audio engine, Vitest, Playwright, ESLint, Prettier, npm.

**Spec:** `docs/superpowers/specs/2026-12-25-pixelverse-design.md` (the approved design proposal; the Captain drive holds the illustrated version at `plans/pixelverse-design-proposal.html`) plus Adam's approval requirements of 2026-12-25.

## Global Constraints

- **Quality over technical purity.** The code-driven pipeline is the default, not a constraint. If procedural geometry, code-drawn textures, or synthesized audio cannot reach the benchmark, evaluate alternatives (hand-authored PNG atlases, offline-rendered audio, Blender if installed, licensed assets with recorded provenance) and record the decision in `docs/decisions.md`.
- **Original art only.** No AI-generated art ships; image generation is for moodboard and concept exploration only. No external asset packs unless licensed and recorded in `docs/asset-provenance.md`.
- **Placeholders stay labeled.** All personal content is clearly labeled placeholder until Adam provides real content.
- **No expansion before approval.** Origin Village is the only playable district in M1. Journey Tower and the satellite islets may appear in the distance only. Do not start M2 until Adam approves the benchmark scene visually.
- **Provenance.** Every shipped asset is recorded in `docs/asset-provenance.md` as procedural, code-drawn, authored, or licensed.
- **Accessibility.** Respect `prefers-reduced-motion`; keyboard-accessible UI; WCAG AA contrast for text; mute and volume controls.
- **No backend.** No database, no CMS, no analytics by default.
- **Device reality.** The paired device is a QEMU VM with software WebGL (SwiftShader). Performance is measured as a low-end proxy plus budget compliance and documented as a known limitation; the 60 FPS target applies to capable desktop hardware.
- **Tooling.** npm only (pnpm and bun are cloud-only). Playwright uses the cached Chromium at `~/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`.
- **Git.** Commit per task or small series; push the working branch and open a PR when the milestone is ready for review. Never merge without Adam's approval.

## Review Focus

1. **Software WebGL on the paired device.** The scene must stay interactive under SwiftShader; verify frame time and confirm the Low tier engages automatically.
2. **Mixed pixel density.** Sprites, textures, and UI must share one pixel grid; verify at 1920×1080 and 390×844.
3. **Character occlusion and depth.** Sprites must sort correctly against 3D geometry — walk behind buildings and trees without popping.
4. **Reduced motion and keyboard-only visitors.** The scene and UI must remain usable with motion disabled and without a pointer.
5. **Placeholder content leaking as fact.** Every placeholder string must be visibly labeled as placeholder in both the scene and the Atlas.

## Roadmap

| Milestone | Scope | Gate |
|---|---|---|
| **M1** | Visual identity + Origin Village benchmark scene | Adam's visual approval |
| M2 | Skill Sanctuary: six runes as living effects, Keeper, constellation, audio theme | Visual review |
| M3 | Project Kingdom: gate, courtyard, three project pavilions, Banner Wind, lookout | Visual review |
| M4 | Opening cinematic (Cloud Parting), intro skip, Atlas (Quick Access Mode) with all sections | Functional + visual review |
| M5 | Day/night cycle, secrets, keepsakes, discoveries, threads, chests, fast travel, full audio | Functional review |
| M6 | QA: accessibility, mobile, performance, visual regression, real content pass | Quality gates |
| M7 | Polish and ship: deploy, release notes, rollback target | Ship |

## M1 Tasks

### Task 1: Repository scaffold and browser proof harness

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `.prettierrc`, `.gitignore`, `app/layout.tsx`, `app/page.tsx`, `app/globals.css`, `src/game/PixelverseCanvas.tsx`, `playwright.config.ts`, `vitest.config.ts`, `tests/e2e/smoke.spec.ts`, `docs/decisions.md`, `docs/asset-provenance.md`, `docs/superpowers/specs/2026-12-25-pixelverse-design.md`, `docs/superpowers/plans/2026-12-25-pixelverse-m1-visual-benchmark.md`
- Test: `tests/e2e/smoke.spec.ts`

**Interfaces:**
- Produces: `npm run dev`, `npm run build`, `npm run test` (Vitest), `npm run e2e` (Playwright), `npm run assets` (generators), `npm run lint`.

- [ ] **Step 1: Scaffold the app.** Next.js App Router with `output: 'export'`, `images: { unoptimized: true }`, TypeScript strict, path alias `@/*` → `src/*`. Install `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `gsap`, `zustand`; dev deps `vitest`, `@playwright/test`, `eslint`, `prettier`, `tsx`.
- [ ] **Step 2: Render a proof canvas.** `app/page.tsx` dynamically imports `PixelverseCanvas` with `ssr: false`; the canvas shows a lit cube and an orbit camera.
- [ ] **Step 3: Write the smoke test.** `tests/e2e/smoke.spec.ts` loads `/`, waits for `canvas`, asserts no console errors, saves `renders/m1/scaffold.png`.
- [ ] **Step 4: Verify.** `npm run build` exits 0; `npm run e2e -- tests/e2e/smoke.spec.ts` passes; screenshot shows the cube.
- [ ] **Step 5: Commit** the scaffold, docs, and smoke test.

### Task 2: Visual identity system

**Files:**
- Create: `docs/visual-identity.md`, `src/game/theme/palette.ts`, `src/game/theme/typography.ts`, `public/fonts/*`, `app/globals.css` tokens, `renders/m1/identity/*.png`
- Test: `tests/unit/palette.test.ts`

**Interfaces:**
- Produces: `PALETTE` (25 named colors with hex), `LOCATION_SCRIPTS`, `FONT_ROLES`; identity guide sections: architectural language, environmental motifs, character proportions, typography, iconography, color relationships, lighting behavior, magical effects.

- [ ] **Step 1: Write the identity guide.** Cover all eight required dimensions with concrete rules and examples: architectural language (stone plinths, timber frames, terracotta and teal roofs, lantern brackets, rune-carved lintels, windmill sails, banner shapes), environmental motifs (floating islets, cloud sea, waterfalls into clouds, lanterns, rune stones, sky-rays, birds), character proportions (48–64 px sprites, 1:2.5 head-to-body, cloak/satchel/lantern silhouette), typography (custom SVG wordmark, Pixelify Sans or Silkscreen display, Alegreya narrative, Inter UI, JetBrains Mono), iconography (pixel icons for skills, keepsakes, discoveries, map markers), color relationships (25-color palette and location scripts), lighting behavior (golden-hour key, cool fill, warm practicals, emissive magic), magical effects (rune glow, portal swirl, fireflies, motes).
- [ ] **Step 2: Export tokens.** `palette.ts` exports the 25 colors and location scripts; `palette.test.ts` asserts 25 unique colors and that every location script color is in the palette.
- [ ] **Step 3: Produce concept renders.** Moodboard, palette sheet, character proportion sheet, architectural language sheet, iconography sheet, lighting and magic behavior sheet under `renders/m1/identity/`.
- [ ] **Step 4: Review.** A fresh reviewer checks the guide and renders against the rubric; fix gaps.
- [ ] **Step 5: Commit.**

### Task 3: Texture generator and material library

**Files:**
- Create: `tools/textures/generate.ts`, `tools/textures/palette.ts`, `tools/textures/recipes/{stone,wood,roof,grass,dirt,water,foliage,fabric,metal,parchment}.ts`, `tools/textures/contactSheet.ts`, `public/assets/textures/*.png`, `renders/m1/textures-contact-sheet.png`
- Test: `tests/unit/textures.test.ts`

**Interfaces:**
- Produces: `generateTexture(recipe: MaterialId, seed: number): { albedo: Uint8Array; normal: Uint8Array; roughness: Uint8Array; width: number; height: number }`; `MATERIAL_IDS`; `writeAtlas(outDir)`.

- [ ] **Step 1: Write failing tests.** Determinism (same recipe and seed → identical bytes), palette compliance (every albedo pixel is in `PALETTE`), tileability (left/right and top/bottom edges match), normal map derived from height, 16–32 px/m texel density metadata.
- [ ] **Step 2: Implement the generator and recipes.** Palette ramps, Bayer dithering only in falloff bands, top-left baked light, no anti-aliasing.
- [ ] **Step 3: Generate the contact sheet** at 4× zoom and review it. If any material cannot reach the benchmark by code, evaluate an alternative (hand-authored PNG atlas, AI-assisted concept then redrawn) and record the decision in `docs/decisions.md`.
- [ ] **Step 4: Verify.** `npm run test -- textures` passes; contact sheet reviewed.
- [ ] **Step 5: Commit.**

### Task 4: Sprite toolkit and character cast

**Files:**
- Create: `tools/sprites/kit.ts`, `tools/sprites/characters/{traveler,elder,keeper,herald,child,stranger}.ts`, `tools/sprites/export.ts`, `public/assets/sprites/*.png`, `renders/m1/sprites-contact-sheet.png`
- Test: `tests/unit/sprites.test.ts`

**Interfaces:**
- Produces: `SpriteSheet { id: string; fw: number; fh: number; frames: Record<AnimName, { n: number; ax: number; ay: number }>; atlas: Uint8Array }`; `ANIMS = ['idle_down','idle_up','idle_left','idle_right','walk_down','walk_up','walk_left','walk_right','interact']`.

- [ ] **Step 1: Write failing tests.** Frame counts per animation, palette compliance, consistent bounds, 4-direction coverage, deterministic export.
- [ ] **Step 2: Implement the toolkit.** Palette-indexed pixel maps, part-based animation (head bob, leg swing, arm swing, cloak sway), palette swaps.
- [ ] **Step 3: Author the cast.** Traveler (player) and Elder are required for the benchmark; Keeper, Herald, child, and night-only stranger follow.
- [ ] **Step 4: Export atlases and contact sheet** at 4× zoom; review silhouette, readability at gameplay distance, and animation frames.
- [ ] **Step 5: Verify and commit.**

### Task 5: Procedural geometry kit (village kit)

**Files:**
- Create: `src/game/world/kit/{house,windmill,bridge,tree,rock,lantern,fence,banner,chest,well,signpost,flowerbed,grassTuft}.ts`, `src/game/world/kit/index.ts`, `src/game/world/materials.ts`
- Test: `tests/unit/kit.test.ts`

**Interfaces:**
- Produces: `KitPiece { group: THREE.Group; colliders: Collider[]; sockets: Record<string, THREE.Vector3>; bounds: THREE.Box3 }`; each factory takes `{ seed: number; variant?: string }`; `Collider = { type: 'circle'; x: number; z: number; r: number } | { type: 'box'; x: number; z: number; w: number; d: number; rot: number }`.

- [ ] **Step 1: Write failing tests.** Deterministic output per seed, bounds non-empty, colliders present for solid pieces, sockets inside bounds.
- [ ] **Step 2: Build the kit.** Six village buildings (Elder's house, windmill, cottage, workshop, storehouse, inn) plus bridge, trees, rocks, lanterns, fences, banners, chest, well, signpost, flowerbeds, grass tufts.
- [ ] **Step 3: Preview in the browser** with the material library; review silhouettes and detail.
- [ ] **Step 4: Verify and commit.**

### Task 6: Rendering stack — sky, clouds, terrain, water, foliage, lighting, post

**Files:**
- Create: `src/game/scene/{SkyDome,CloudSea,Terrain,Water,Waterfall,Foliage,DistantIsles,Lighting,PostFX}.tsx`, `src/game/scene/shaders/*.glsl.ts`, `src/game/systems/quality.ts`
- Test: `tests/e2e/rendering.spec.ts`

**Interfaces:**
- Produces: `<World />` scene components; `QualityTier = 'high' | 'medium' | 'low'`; `useQuality()` returns the active tier and `setTier`.

- [ ] **Step 1: Sky and clouds.** Sky dome shader (gradient, sun, stars), cloud sea (scrolling noise, billboard puffs, fog), distant isles.
- [ ] **Step 2: Terrain and water.** Heightfield terrain with triplanar pixel texture and grass sway; stream, waterfall, and foam; reflections.
- [ ] **Step 3: Lighting and post.** Directional sun with tight shadow frustum, hemisphere fill, warm point lights, emissive materials, bloom, tilt-shift DOF, color grading, vignette, grain, god rays; quality tiers.
- [ ] **Step 4: Verify.** Screenshots at High, Medium, Low; `renderer.info` stats; no console errors.
- [ ] **Step 5: Commit.**

### Task 7: Origin Village benchmark scene composition

**Files:**
- Create: `src/game/world/village/layout.ts`, `src/game/world/village/Village.tsx`, `src/game/scene/World.tsx`, `src/game/scene/CameraRig.tsx`
- Test: `tests/unit/layout.test.ts`

**Interfaces:**
- Produces: `VILLAGE_LAYOUT` (buildings, paths, stream, bridge, overlook, trees, props, lights, NPC spawns, hero camera poses), `HERO_SHOTS: { id: string; position: [number, number, number]; target: [number, number, number]; fov: number }[]`.

- [ ] **Step 1: Author the layout.** Six buildings, village green with bell and lamp post, stone bridge, stream and waterfall, south overlook, trees and foliage, rocks, fences, banners, lanterns, distant isles, cloud sea, birds, butterflies, fireflies.
- [ ] **Step 2: Compose the hero shots.** Four wallpaper angles: village approach, village green, windmill and stream, south overlook.
- [ ] **Step 3: Verify.** Screenshots of all four hero shots plus mobile; composition checklist (three depth layers, leading lines, warm focal point, silhouette test).
- [ ] **Step 4: Commit.**

### Task 8: Player controller, camera, collision, nav, interaction

**Files:**
- Create: `src/game/systems/{input,movement,collision,nav,camera,interaction}.ts`, `src/game/characters/{Player,Sprite}.tsx`, `src/game/state/store.ts`, `src/game/ui/{HUD,DialogueBox,HelpPanel}.tsx`
- Test: `tests/unit/{movement,nav}.test.ts`, `tests/e2e/gameplay.spec.ts`

**Interfaces:**
- Produces: `movePlayer(state, input, dt)`, `findPath(from, to): Vec2[]`, `CameraRig` states `follow | orbit | focus | cinematic`, `interactables: Interactable[]`, `useGameStore`.

- [ ] **Step 1: Write failing tests.** Movement acceleration/deceleration, collision against colliders, A* path on the nav graph, click-to-move arrival within 0.25 m, no stuck states across 20 random walkable targets.
- [ ] **Step 2: Implement.** WASD/arrows, Shift sprint, click/tap-to-move, touch joystick, orbit ±25° yaw and 25–50° pitch, wheel/pinch zoom, interact prompt, dialogue box, plaque and chest interaction, reduced motion.
- [ ] **Step 3: Verify.** E2E tests pass; input latency ≤ 100 ms; screenshots.
- [ ] **Step 4: Commit.**

### Task 9: Audio prototype and evaluation

**Files:**
- Create: `src/game/audio/{engine,music,sfx}.ts`, `renders/m1/audio-report.md`
- Test: `tests/unit/audio.test.ts`, `tests/e2e/audio.spec.ts`

**Interfaces:**
- Produces: `AudioEngine { unlock(): Promise<void>; setMuted(muted: boolean): void; setVolume(v: number): void; playMusic(theme: ThemeId): void; playSfx(id: SfxId): void }`.

- [ ] **Step 1: Build the engine.** Web Audio graph with voice cap, generated reverb impulse, mute/volume, mobile unlock on first gesture.
- [ ] **Step 2: Compose the Origin Village theme.** Warm plucked harp, flute pad, soft percussion; ambient bed (wind, birds, water, fireflies); SFX (footsteps by surface, UI, dialogue blips, chest, bell).
- [ ] **Step 3: Evaluate.** Compare live synthesis against offline-rendered audio (ffmpeg or sample-based) on emotional engagement and professional craft; record the decision and known limitations in `docs/decisions.md` and `renders/m1/audio-report.md`.
- [ ] **Step 4: Verify.** Unit tests pass; mute/unlock E2E passes; listening report written.
- [ ] **Step 5: Commit.**

### Task 10: Quality gates, evidence package, and visual approval request

**Files:**
- Create: `tests/e2e/quality.spec.ts`, `scripts/perf.ts`, `docs/quality-gates.md`, `renders/m1/*.png`, `reports/m1-benchmark.md`

- [ ] **Step 1: Run the gate suite.** Visual rubric by a fresh reviewer, palette compliance, pixel density, screenshots at 1920×1080 and 390×844, frame time and draw calls/triangles/memory, load timings, accessibility checks, functional E2E.
- [ ] **Step 2: Write the report.** Measurements, known limitations (software WebGL on the paired device), decisions, and the four hero screenshots.
- [ ] **Step 3: Present for visual approval.** Send Adam the screenshots and report; stop. Do not start M2 until approved.

## Quality Gates (Measurable Acceptance Criteria)

| Area | Criterion | How it is measured |
|---|---|---|
| Visual quality | Fresh-reviewer rubric: 10 criteria scored 0–10; every criterion ≥ 8; "Would this pass as a screenshot from a premium handcrafted indie RPG?" = yes | Blind review of 1920×1080 screenshots against anchored rubric |
| Visual consistency | 100% of albedo colors in the 25-color palette; one pixel grid; texel density 16–32 px/m | Automated palette test on atlases; visual check at 1:1 |
| Character movement | Input-to-movement latency ≤ 100 ms; no foot sliding; click-to-move arrives within 0.25 m; no stuck states in 20 random targets | Deterministic unit tests + Playwright |
| Camera | Stable follow (no jitter); orbit ±25° yaw, 25–50° pitch; zoom 3 levels; player never hidden > 0.5 s; reduced motion disables sway/shake | Unit + E2E camera regression tests |
| Rendering performance | Draw calls ≤ 150 High / 100 Medium / 70 Low; triangles ≤ 400k / 250k / 150k; frame time p95 ≤ 16.7 ms on capable desktop (documented proxy on the paired device); zero console errors | `renderer.info`, Playwright perf harness, 10-minute memory soak |
| Loading performance | Benchmark route interactive < 6 s locally; initial JS ≤ 600 KB gzip; total assets ≤ 30 MB | Playwright timing + bundle report |
| Mobile usability | 390×844 viewport: touch joystick, tap-to-move, camera drag, interact button; no safe-area overlap; Low tier ≥ 30 FPS on the paired device | Playwright mobile emulation + screenshots |
| Accessibility | `prefers-reduced-motion` respected; keyboard-reachable UI with visible focus; text contrast ≥ 4.5:1; mute/volume controls; canvas has an accessible description and Atlas link | Automated axe/contrast checks + manual keyboard pass |
| Functional correctness | E2E: load, skip intro, WASD and click-to-move, interact, dialogue, open Atlas, reduced motion, mobile viewport; unit tests for movement, nav, state, generators, audio | Vitest + Playwright |

## Known Limitations to Document

- The paired device has no GPU (QEMU Cirrus VGA, software WebGL via SwiftShader); 60 FPS on capable desktop hardware is verified by budget compliance and proxy measurements, not by real GPU timing.
- Blender is not installed on the device; procedural geometry is the default, with alternatives evaluated if quality falls short.
- Real portfolio content is not yet available; all personal content is clearly labeled placeholder.
- Audio quality is judged by a listening report and rubric; if live synthesis falls short, the offline-render alternative is evaluated.

## Execution Notes

- Follow the Superpowers workflow: subagent-driven-development (or executing-plans) for tasks, TDD for systems, requesting-code-review before the milestone PR, verification-before-completion before claiming done.
- Use the MengTo skills per task: `build-hybrid-game-assets`, `build-isometric-arpg`, `pixel-game`, `pixel-game-shaders`, `animated-pixel-backgrounds`, `3d-sky-background`, `ride-particles-and-clouds`, `3d-modular-buildings`, `animate-procedural-birds`, `perching-butterfly`, `3d-falling-leaves`, `3d-retina-resolution`, `build-game-camera-controls`, `build-game-audio-feedback`, `author-game-foley`, `build-wayfinder-hud`, `character-turnaround-sheet`, `3d-wood-lighting-scorecard`, `light-shallow-focus-groves`, `ui/no-ai-design-slop`, `ui/audit-ai-design-slop`, `test-playable-web-games`, `optimize-threejs-games`, `build-mobile-threejs-games`, `workflow/workflow-score-to-target`, `codex/iterate-until-verified`. Skills live at `~/.capy/work/mengto-skills/agent-skills/<category>/<skill>/SKILL.md`.
- Org skills live at `~/.capy/drive/org-adam-s-workspace/skills/<name>/SKILL.md` (impeccable, antislop, better-*, build-design, variant, state-machine, break, interface-review, viewport-audit, etc.).
- Keep `docs/decisions.md` current with technical decisions, trade-offs, and known limitations.
