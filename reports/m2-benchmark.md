# PIXELVERSE — Milestone 2 Report: Skill Sanctuary

**Milestone:** M2 — Skill Sanctuary (second district of the floating island)
**Date:** 2026-12-26
**Branch:** `m2-skill-sanctuary` (stacked on `m1-visual-benchmark`, PR base `m1-visual-benchmark`)
**Status:** implemented, tested and rendered; stacked PR open for review. The M1-R visual gate is still not met (see `reports/m1-benchmark.md` §0 and `renders/m1r/reviewer-rubric.md`); M2 was continued on the current pipeline per Adam's directive.

---

## 1. What shipped

### World — east-cliff plateau

- `src/game/world/terrain.ts`: the island now extends east (`TERRAIN_BOUNDS.maxX` 40 → 68, east edge `smoothstep(60, 65, x)`) and carries a flat plateau at **y = 14.5 m** centred at **(44, 0)** with radius 15 m (smoothstep over 3.2 m at the rim).
- `src/game/world/sanctuary/layout.ts` (new): the district definition.
  - **Six rune stones** on a 6.4 m ring around the altar: Light, Motion, Sound, Weather, Making, Gravity — each with a name, a skill line, a prompt label, a placeholder body and a 16×16 glyph (0–5).
  - **Altar** at the centre, **ruined arch** at (35.4, 0.2), **Keeper's hut** at (51.4, −7.2), **spring** at (37.2, −9.4) feeding the **waterfall** off the cliff, **Sanctuary Keeper** NPC (`keeper-sanctuary`, character `keeper`) at (47.4, 3.6).
  - **Spiral stone stair**: arc r = 17 from 125° to 175° (8 segments) with a flat 8° apron flush with the village ground, climbing to 14.45 m, then a bridge onto the terrace. The deck height is a function of the angle (`rampArcHeight`) so it is continuous across segment joins.
  - **Constellation** "The Sanctuary Wakes": six stars at y 27.5–31 linked by line segments; each star and link lights when its rune (and the next) is lit; a light beam rises from the altar when all six are lit.
  - **Hero shot** `sanctuary`: camera (31.5, 23.5, 19.5) → target (44.5, 16.2, −0.5), fov 38.
  - **Interactables**: six runes (`kind: 'rune'`), the Keeper (`kind: 'npc'`), the arch plaque (`kind: 'plaque'`) — all `placeholder: true`.
  - Eight sanctuary trees and four rocks, placed on flat ground.
- `village/layout.ts`: merges the sanctuary hero shot, trees, rocks, `structureHeight` (ramp) and the new `rune` interactable kind; `village/build.ts`: sanctuary lights (altar crystal 16/16, six runes 6/7, four lanterns 8/9, hut window warm 8/9, spring 5/6), light priority by distance to the nearer district centre, merged interactables and Keeper NPC. Three village trees that sat on the new ramp/plateau (`tree-east-4/5/6`) were moved to flat ground.

### Navigation and movement

- `src/game/systems/nav.ts`: `NAV_BOUNDS.maxX` 40 → 60; the grid is now **height-aware** — `height` per cell (`walkHeight`), `standable` (centre-only walkability), A* rejects neighbour steps > 0.8 m, `lineOfSight` rejects height jumps > 0.5 m per 0.25 m sample, and a conservative terrain margin (0.75 × player radius) keeps smoothed paths off cliff and ramp edges. `findPath` finishes on the exact target when it is standable and in straight-line reach.
- `src/game/systems/movement.ts`: `tryMove` rejects moves that would change walk height by more than 0.9 m, so the ramp's sides act as walls and the player cannot pop onto the stair from the cliff.
- Result: `findPath` from the village green to the altar, any rune or the Keeper routes through the south corridor, up the apron and along the stair (no cliff jump); the 20-random-target test passes again.

### Scene

- `src/game/scene/Sanctuary.tsx` (new): the district built from procedural primitives merged into vertex-coloured batches.
  - **One static mesh** for the stair (deck, side, rails, pillars), ruined arch, Keeper's hut, spring basin, altar dais, four rune lanterns, two banners and twelve rim stones; one additive mesh for the arch glyphs; spring water disc, scrolling waterfall plane and foam; the altar crystal (rotating/pulsing, grows when woken).
  - **Six rune stones**: merged body + glyph plane sampled from a 96×16 runtime glyph atlas; they bob and turn slowly and their glyph brightens when lit.
  - **Six living rune effects** (instanced where repeated): light prism + three orbiting rays; five orbiting stones; three singing crystals + two expanding rings; weather bubble + cloud + falling rain; eight blocks that self-assemble into a golem and scatter; gravity well + eight infalling motes.
  - **Constellation**: instanced stars (gold when lit, violet when dark), vertex-coloured line segments (bright when both ends are lit), light beam when woken.
  - **Low-tier LOD** (`quality === 'low'`): rune stones and rune effects are merged into the static mesh as static primaries, and arch glyphs, foam, crystal highlight and particles are skipped — keeps the low tier at 65 main-pass draw calls.
- `src/game/scene/Terrain.tsx`: cobblestone terrace disc (radius 9.6 at the plateau height).
- `src/game/scene/World.tsx`: mounts `<Sanctuary library={library} />`.

### Gameplay, state and HUD

- `store.ts`: `runesLit: string[]`, `sanctuaryWoken`, `district: 'village' | 'sanctuary'`, `lightRune(id)`, `setSanctuaryWoken`, `setDistrict`.
- `GameSystems.tsx`: `rune` interaction lights the rune once, plays the `rune` SFX, toasts "… wakes — look up at the constellation." and opens the rune dialogue; at six runes it sets `sanctuaryWoken` and toasts "The Sanctuary wakes — the constellation is complete."; per-frame district detection switches the music theme (`origin-village` ↔ `sanctuary`); debug API exposes `runesLit`, `sanctuaryWoken`, `district`.
- `GameUI.tsx`: HUD title/subtitle switch to **Skill Sanctuary / Where the Runes Wake** in the district or on the sanctuary hero shot; the hero-shot switcher gains a **Sanctuary** button; the help panel mentions the Sanctuary.
- `PixelverseCanvas.tsx`: pressing E to close a dialogue no longer re-triggers the interactable behind it (`inputState.interactQueued` is cleared when the dialogue/help/atlas is closed via the interact key).

### Audio

- `types.ts`: theme `'sanctuary'`, SFX `'rune'`.
- `sfx.ts`: `rune` chime (523.25 Hz partial + 783.99/1046.5 Hz tones + noise).
- `music.ts`: `SANCTUARY_BPM = 66`, `SANCTUARY_BARS = 8`, `SANCTUARY_LOOP_SECONDS`, `SANCTUARY_PROGRESSION` (Bm7, Gmaj7, Dmaj9, A6, Bm7, Gmaj7, Em9, A7sus4), `SANCTUARY_MELODY`, `buildSanctuaryScore(seed)` — pad, bass, harp arpeggios, harpHigh and a sparse melody, deterministic per seed.
- `engine.ts`: `playMusic('sanctuary')` switches the score at runtime; `startMusic` picks the score by theme.

---

## 2. Verification

| Check | Result | Evidence |
|---|---|---|
| Unit tests | **175/175** across 10 files (163 existing + 12 new in `tests/unit/sanctuary.test.ts`) | `npx vitest run` |
| E2E tests | **29/29** (28 existing + "Skill Sanctuary: runes wake the constellation and the Keeper speaks") | `npx playwright test` |
| TypeScript | clean | `npx tsc --noEmit` |
| Lint | 0 errors, 19 pre-existing warnings | `npm run lint` |
| Perf — main-pass draw calls | **94 High / 94 Medium / 65 Low** (budget 150 / 100 / 70) | `renders/m1/perf.json` |
| Perf — total GPU calls | 105 High / 105 Medium / 80 Low | `renders/m1/perf.json` |
| Perf — triangles | **43,417 High / 37,751 Medium / 28,627 Low** (budget 400k / 250k / 150k) | `renders/m1/perf.json` |
| Perf — textures | 97 / 97 / 93 | `renders/m1/perf.json` |
| Load (`__pixelverse.ready`) | 2.7 s High / 2.4 s Medium / 2.0 s Low / 1.6 s mobile (SwiftShader) | `renders/m1/perf.json` |
| Mobile 390×844 Low | 83 ms avg / 158 ms p95 (12.1 FPS on SwiftShader), mainCalls 65, total calls 72 | `renders/m1/perf.json` |
| Bundle | initial JS **178.7 KB gzip** (7 chunks; the scene chunk is lazy, so unchanged), assets 1.11 MB, `out/` 3.6 MB | `renders/m1/bundle-size.json` |
| Console errors | none in any capture or test | E2E + capture scripts |

The new E2E test boots the build at `quality=low`, teleports to the Sanctuary, checks the HUD title/subtitle, lights the Weather rune (dialogue + toast + placeholder label), talks to the Keeper, lights the other five runes, asserts `runesLit.length === 6`, `sanctuaryWoken === true`, `district === 'sanctuary'`, the "The Sanctuary wakes" toast, switches to the Sanctuary hero shot and writes `renders/m2/sanctuary.png`.

---

## 3. Renders (`renders/m2/`)

| File | What it shows |
|---|---|
| `sanctuary-hero.png` | 1920×1080 hero shot, no HUD: terrace, altar crystal, six rune stones, ruined arch, Keeper's hut, spring/waterfall, constellation lines |
| `sanctuary-hero-hud.png` | Same shot with the HUD ("Skill Sanctuary / Where the Runes Wake", Sanctuary button in the switcher) |
| `sanctuary-woken.png` | Hero shot after all six runes are lit: light beam from the altar, lit constellation, active rune effects |
| `sanctuary.png` | E2E capture (1280×720, HUD) of the woken Sanctuary on the low tier |
| `ramp.png` | Foot of the spiral stair, follow camera |
| `sanctuary-keeper.png` | Keeper dialogue ("Sanctuary Keeper", placeholder body + label) |
| `sanctuary-rune.png` | Rune dialogue ("Rune of Weather", placeholder body + label) |
| `mobile-sanctuary.png` | 390×844 low tier at the Sanctuary |

---

## 4. Known limitations and open items

- **M1-R visual gate is not met.** The fresh blind review of the M1-R fix round (Subagent 19) scored **50/100** (composition 4, lighting 6, material 4, architecture 6, characters 4, colour 7, depth 6, HUD 3, originality 6, premium test 4 — NO). The post-fix re-review (Subagent 20) was queued for a worker since 14:37 UTC and had not started when this branch was committed; `renders/m1r/reviewer-rubric.md` Part 3 and `reports/m1-benchmark.md` §0 remain pending until it returns. No further M1-R polish loop was started without Adam's say-so.
- **M2 has no fresh blind review yet.** The Sanctuary was built on the current pipeline (hand-authored sprites + posterized ground + calm cloud sea) per Adam's directive to keep M2 moving; it has not been scored against the 10-criterion rubric.
- **Blue-hour palette not applied to the sky.** The design spec calls for a blue-hour palette (indigo/teal/rune cyan/moonlit stone) in the Sanctuary; the district currently shares the village's golden-hour sky and lighting. The rune cyan, teal roofs/banners, violet stone accents and the woken beam carry the palette instead.
- **Ramp entry step.** Near the apron the stair's outer edge is up to ~0.75 m above the terrain, so a player walking onto the stair from the side steps up that much (within the 0.9 m movement limit). The nav path routes via the apron; the pop is visible only if the player walks at the stair's side.
- **Frame times are SwiftShader proxies.** The paired device has no GPU; High tier measures ~405 ms avg / 560 ms p95 (2.5 FPS) on SwiftShader, Medium 250/508, Low 224/305, mobile 83/158. Budget compliance (draw calls, triangles, textures) is the hardware-independent gate.
- **Audio not auditioned by ear.** The sanctuary score and rune SFX are verified by construction and unit tests only.
- **Placeholder content.** All rune, Keeper and arch copy is labeled placeholder.

---

## 5. Next steps

1. Record Subagent 20's post-fix M1-R scorecard when it returns (Part 3 + `reports/m1-benchmark.md` §0) and present the M1-R outcome to Adam with options (the hand-painted 2D scene-plate pipeline remains the reliable alternative if the 3D-sprite pipeline cannot clear the gate).
2. Get a fresh blind review of the Skill Sanctuary (and the M1-R + M2 stack together) once the visual direction is settled.
3. Apply the blue-hour sky/lighting treatment to the Sanctuary if the art direction is approved.
4. Human listening pass on the sanctuary score and rune SFX.
