# PIXELVERSE — M2-V3 / M2-V3.1 Report: Skill Sanctuary on the Art-First HD-2D Hybrid pipeline

**Directive:** Adam, 2026-12-27 (via Captain) — after approving M1-V3.2 (blind review 8.68, all targets met): open a PR for the approved benchmark (`m1-v3-art-first-hybrid` → `main`), then rebuild/re-skin **M2 Skill Sanctuary** on the approved V3 pipeline — V3 plates (sky/clouds/fore), toon-shaded Blender set with 64×64 albedo textures, painted tree billboards, V3 ground, V3 characters, constrained orbit camera, V3 HUD — keeping the M2 systems (height-aware nav, six runes + living effects, constellation, Keeper, blue-hour score, rune SFX, hero shot) and folding the remaining V3.2 polish items into this milestone's art pass. Branch `m2-v3-skill-sanctuary` off `m1-v3-art-first-hybrid` so the benchmark PR stays at `e63c3b9`; stacked PR for M2 based on `m1-v3-art-first-hybrid`; keep the V3 preview live; no merging.

**Status:** M2-V3 built, tested, rendered, pushed (PR #4 open, base `main`); blind review (Subagent 25) scored **8.61 overall** (A 8.4, C 7.1, M1-V3.2 8.68; premium feel 8.3 below the 8.5 target) and recommended another focused art pass. **M2-V3.1 focused fix pass shipped on the same branch** (pixel-art rune VFX, stair/cliff rework, volumetric woken beam, mobile dialogue tap fix, bridge/stream rework, plus the visible minors) and re-reviewed blind by Subagent 26: **M2-V3.1 8.54 overall (A 8.4, C 7.1, M1-V3.2 8.68, M2-V3 8.61) — overall ≥ 8.5 met (marginal), no category below 8 met (lowest 8.3), premium feel 8.4 (target ≥ 8.5) NOT met; recommendation: another small focused pass (stair/cliff, rune stones, hero staging).** See §3. Preview updated in place at the same public URL.

---

## 1. What shipped

### 1.1 Skill Sanctuary on the V3 pipeline (new route content under `/v3/`)

- **Handcrafted Blender set (`tools/blender/make_v3_set.py` → `public/models/v3/`):** nine new GLBs, toon-shaded with the existing 64×64 albedo textures (2 m UV tiles): `sanctuary_altar` (two-step dais, pedestal with rune inlays, top slab), `sanctuary_arch` (two 4.4 m pillars with rune glyphs, nine-segment arch ring, keystone, rubble), `sanctuary_hut` (round plaster hut, teal conical roof, door, two glowing windows, chimney), `sanctuary_rune_stone` (slate slab with cap, base, edge trims, glyph frame, base rocks), `sanctuary_lantern` (timber post, iron cage, `rune_glow` lamp), `sanctuary_spring` (stone basin, rim, spout, mossy rocks), `sanctuary_rim_stone` (terrace ring stone), `sanctuary_stair` (spiral stone stair, 8 arc segments + bridge onto the terrace, rail posts and rails, stone piers down to the terrain, landing at the foot), and `bridge` (low stone arch footbridge over the village stream, 2.7 m deck, low kerbs, end posts, arch ribs, bank rocks). New `rune_glow` material/texture (cyan emissive) and a shorter, dimmer `lamp_post`.
- **Merged into the V3 set (`src/game/v3/V3Set.tsx`):** all sanctuary placements and the bridge are merged by material into the same ~20 draw-call buckets as the village (the stair uses an explicit `y` = plateau height); `rune_glow` is an emissive cyan material; `window_glow` emissive lowered 0.72 → 0.55.
- **Sanctuary dynamics (`src/game/v3/V3Sanctuary.tsx`):** six rune glyph planes merged into one mesh with a per-vertex `aLit` attribute (pulsing unlit, bright when lit); the six living rune effects (light prism + three orbiting rays, five orbiting stones, three singing crystals + two expanding rings, weather bubble + cloud + rain, eight self-assembling golem blocks, gravity well + eight infalling motes) as instanced meshes with V3 palette; low-tier LOD merges the effects into one vertex-coloured mesh; altar crystal (rotating/pulsing octahedron + inner core, grows when woken); constellation "The Sanctuary Wakes" as six instanced octahedral stars + six box-beam links (vertex-coloured, bright when both ends lit) + a light beam when woken; spring water disc, scrolling waterfall plane and foam.
- **Layout (`src/game/v3/layout.ts`):** sanctuary placements (altar, arch, hut, spring, stair, 6 rune stones, 4 lanterns, 2 teal banners, 11 rim stones), bridge placement, 8 sanctuary trees + 3 bushes as painted billboards, sanctuary colliders, Keeper NPC (`keeper-sanctuary`), six rune interactables + Keeper + arch plaque, `V3_HERO_SANCTUARY` (M2's sanctuary framing lowered to `[30.5, 20.6, 20.5] → [44.5, 16.4, -0.5]`, fov 38 so the cloud sea stays in frame), `V3_CONSTELLATION` (an arc over the northern cloud sea at y 20.8–23.6, tuned to stay in frame from the V3 cameras), `V3_OCCLUDERS` (pavilion, inn, elder's house, tower, sanctuary hut, altar).
- **Height-aware navigation kept (`src/game/v3/layout.ts`, `SceneV3.tsx`):** the V3 route now uses the M2 nav system — `buildNavGrid` over the V3 colliders, `isWalkablePoint` for movement, `walkHeight` for ground height (village bridge, overlook deck, sanctuary stair), a 0.9 m step limit, and `findPath` for click-to-walk (waypoint following). The player can walk from the village green up the spiral stair to the plateau; the cliff is blocked.
- **Camera (`SceneV3.tsx`):** play camera pitch lowered to 0.2 rad (range 0.16–0.72) so the sky/cloud sea stays in frame; occlusion pull-in in front of tall volumes (fixes the pavilion roof filling the frame and hiding the traveler); plateau avoidance — when the default orbit would put the camera inside the cliff, it swings to the outward side of the plateau (the stair climb reads as a vista over the village); portrait distance ×1.12; three hero views (play → village benchmark → sanctuary) cycled by the HUD button / `B` / `?shot=benchmark|sanctuary`.
- **District, state, audio, HUD (`V3Game.tsx`, `V3HUD.tsx`, `v2/state.ts`, `v3.css`):** `runesLit`, `sanctuaryWoken`, `district`, `heroShot` in the V3 runtime; district detection switches the music theme (`origin-village` ↔ `sanctuary` blue-hour score, 66 BPM B minor); rune interaction lights the rune once, plays the `rune` SFX, toasts "… wakes — look up at the constellation." and opens the rune dialogue; at six runes the Sanctuary wakes ("The Sanctuary wakes — the constellation is complete."); Keeper and arch plaque dialogues; HUD title/subtitle switch to **Skill Sanctuary / Where the Runes Wake**, badge **M2-V3 · Skill Sanctuary · HD-2D Hybrid**, a "Runes n / 6 · Woken" chip in the sanctuary, view-cycle button (Benchmark view → Sanctuary view → Play view), `M1-V2` link (fixes the "0ompare" glyph), `?perf=1` overlay labelled M2-V3; blue-hour mood over the same V3 plates in the sanctuary (cooler sky/cloud filter, indigo haze, deeper vignette, extended cloud plate so the cloud sea fills the horizon behind the plateau).
- **V3 ground (`V3Terrain.tsx`):** plateau top restored to grass with a cobblestone terrace (the shared masks mark everything east of x = 35 as cliff rock); ground lighting `side` term clamped so the plateau is not thrown into violet shadow at x = 44; stream water in the terrain shader (scrolling water texture along the stream, foam at the banks, calmer 4 m tile); cobblestone terrace disc at the plateau.

### 1.2 V3.2 polish items folded into this art pass

| Reviewer item (Subagent 24) | What changed |
|---|---|
| Camera occlusion behind the pavilion + foreground clipping | Occluder pull-in for the pavilion, inn, elder's house, tower, sanctuary hut and altar; play pitch lowered to 0.2 so the herald is fully in frame; plateau avoidance on the stair. |
| Grass texture soft/blotchy + dense repetitive tufts | Grass repainted with crisp blade clusters and subtle dithered patches; tufts reduced 900 → 760 (high) / 420 / 180 and varied 0.55–1.6× scale; tuft tint calmed. |
| Elder's house roof flat orange slab | New terracotta shingle texture: 4 rows × 4 tiles per 2 m, per-tile tone variation, highlight top edge, deep shadow row, scalloped bottom. |
| Stream/bridge has no water | Water ribbon in the terrain shader (flowing, foam edges) + low stone arch footbridge model at the bridge crossing. |
| Tower brick soft + conical roof seam | Limestone repainted with crisp mortar, per-brick tone, highlight/shadow edges; cylindrical/lathe UVs now use integer tiles around the circumference so cone/shaft seams are continuous. |
| Pavilion roof hip seam + blue banner over the inn window | Seamless lathe/cyl UVs; `banner-inn` moved from (8.8, −1.8) to (10.6, −0.4) — clear of the inn's ground-floor window. |
| Herald's lantern pole bright/tall | Lamp post shortened (2.28 m), lantern scaled 0.82, `window_glow` emissive 0.72 → 0.55, bridge lamp light 7 → 5. |
| Play-view sky thin strip | Play pitch 0.27 → 0.2 rad; plate shift clamp keeps the sky/cloud sea in frame. |
| Mobile bottom third empty ground | Portrait camera kept at ×1.12 with the bridge and path in the foreground; the sanctuary mobile view shows the terrace, rune ring and cloud sea. |
| "Compare" glyph reads "0ompare" | Link label is now `M1-V2` (title "Compare with the M1-V2 experiments"). |
| Rock purple patches | `cliff_rock` tones warmed/desaturated; `rune_stone` repainted as slate grey-violet with cyan veins. |

---

### 1.3 M2-V3.1 focused fix pass (Subagent 25 defects)

| Subagent 25 defect | M2-V3.1 fix |
|---|---|
| **Major 1 — rune effects read as flat geometric placeholders** | Replaced the instanced primitives with code-drawn pixel-art VFX: `src/game/v3/runeVfx.ts` builds a 48×48 px × 8-frame × 6-effect atlas in the ART palette (light prism + rays, orbiting stones, singing crystals + rings, weather bubble + cloud + rain, self-assembling golem blocks, gravity well + motes) plus a glow texture; `RuneBillboards` renders all six as merged billboard quads (1 draw call for sprites, 1 for halos) with shader-animated frames and a lit boost; `RuneHearts` adds an instanced octahedral heart per rune in its colour. Low tier keeps the sprite billboards (no halos) — the low tier no longer drops the effects. |
| **Major 2 — stair/cliff** | `build_sanctuary_stair` rebuilt: 44 real steps (tread 0.46, rise 0.34), solid stringer, tall outer parapet (1.0 + cap + posts) on the drop side, low wall (0.56) on the cliff side, tall parapets both sides on the bridge, flush bridge deck, piers to the terrain, foot landing + threshold slab, 4° flat top landing level with the bridge (`RAMP_TOP_FLAT`, mirrored in Blender `arc_h`). `RAMP_HALF_WIDTH` 1.5 → 1.3 (visual half 1.9, parapets at ±1.74) so the player stays on the deck. Cliff: `aCliff` attribute displaces the cliff ring inward by noise, the cliff ring is forced rock, and the shader draws cylindrical rock UVs with strata bands, cracks and mossy ledges; `CliffRocks` adds 18 face rocks + 8 rim rocks. |
| **Major 3 — woken beam flat translucent rectangle** | `makeBeamMaterial` ShaderMaterial: facing-ratio core, vertical fade, flow, streaks, 2×2 Bayer dither, additive; two cylinders (halo r 1.15→0.5, core r 0.46→0.2, height 30) + 16 rising instanced motes. |
| **Major 4 — mobile dialogue tap bug** | `V3HUD.tsx`: `openedAt` ref — Close ignores clicks within 350 ms of opening and stops pointerdown propagation; `v3.css` on ≤720 px moves the dialogue above USE (`bottom: max(100px, safe-area + 92px)`). Verified with a real `touchscreen.tap` on USE (E2E + check script): dialogue stays open, Close/USE overlap 0. |
| **Major 5 — village bridge + stream** | `build_bridge` rebuilt: 2.9 m deck, 8 tight slabs, low solid parapets (0.46) + caps, end posts + caps + finials, 7 voussoirs per side + arch underside (crown 0.62), abutments, bank rocks; deck profile lowered to 0.86 − 0.66 t² (matching `structureHeight`), walkable width \|lx\| ≤ 1.2. Stream shader: wider soft blend, two-layer scrolling water, depth gradient, darker teal, edge foam, ripples, wet bank ring. |
| Minor — pavilion occlusion | `avoidOccluders` swings to the tangent and stands the camera opposite the player when within r + 0.8; occluders extended with inn/elder's-house wings; pull `max(3.4, dist·t − r − 0.9)`. Verified: player visible, camera outside the pavilion. |
| Minor — monotonous paving | Concentric ring mosaic in the terrace shader (`aTerrace`): ring width 1.05, per-stone hash tone, dark joints, moss, cracks. |
| Minor — right-hand tree dominates hero | `san-t4` (58.6, 8.6, 0.82), `san-t5` (57.2, 1.2, 0.95), `san-t6` (54.5, 8.0, 0.8), `san-t7` (49.5, −11.5, 0.9) — the big tree is now a smaller tree at the frame edge (~10 % width). |
| Minor — 1280×720 toast overlaps badge; mobile toast overlaps runes chip | `@media (max-width: 1440px)` toast `top: max(132px, safe-area + 124px)`; mobile sanctuary toast top 172. Verified overlap 0 at 1280×720 and 390×844. |
| Minor — "M1-V2" glyph reads "M1-V8"/"M1-V3" | Link label is now **Compare** in the body font (`v3-compare`). |
| Minor — woken prompt unchanged | Prompt reads `Rune — awake` when the Sanctuary is woken (`Rune of Gravity — awake`). |
| Minor — low tier drops rune effects | Low tier renders the sprite billboards (no halos). |
| Minor — repetitive purple rune stones | Three Blender variants (slab, split slab, obelisk) alternating with scales [1.0, 0.96, 1.06]; `texRuneStone` repainted calmer slate blue-grey with fewer cyan veins. |
| Minor — blue-hour reads as pink dusk | Cooler stage gradient; sky/cloud plates filtered `sepia + hue-rotate` to blue hour; blue grade overlay; cooler haze; `V3Lights` lerps sun/fill/hemisphere/fog to cool in the sanctuary. |
| Minor — flat waterfall | New `texWaterfall` (64×128), 2.5 m plane + 2.9 m second layer (opacity 0.45), scrolling, foam/mist puffs; spring disc uses the water texture. |
| Polish — hut roof polka dots/door, flat altar crystal, button label | Smoke source moved to the chimney (the "polka dots" were smoke puffs); hut door planks/hinges/handle; altar crystal halo + brighter core; view button labels **View: Play / Benchmark / Sanctuary**; badge **M2-V3.1**; perf overlay **M2-V3.1 perf**; asset query `?v=33`. |

---

## 2. Independent blind review (Subagent 25, fresh, blind)

A fresh independent blind reviewer (Subagent 25, on-device, $0.00, 106 turns) scored the live build and the captures without access to this report, the decisions log or any previous review. Full rubric: `renders/m2-v3/reviewer-rubric.md` (copy in `~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m2-v3/reviewer-rubric.md`).

| # | Criterion | A (2D) | C (hybrid) | M1-V3.2 | **M2-V3** |
|---|---|---:|---:|---:|---:|
| 1 | Material craftsmanship | — | — | 8.3 | **8.2** |
| 2 | Architectural detail | — | — | 8.5 | **8.4** |
| 3 | Composition | — | — | 8.7 | **8.4** |
| 4 | Character integration | — | — | 8.8 | **8.7** |
| 5 | Atmospheric depth | — | — | 8.8 | **8.7** |
| 6 | Original artistic identity | — | — | 9.0 | **8.9** |
| 7 | Gameplay appearance / cohesion | — | — | 8.5 | **8.2** |
| 8 | Overall premium feel | — | — | 8.6 | **8.3** |
| 9 | Would a player stop and admire it? | — | — | 8.9 | **8.7** |
| | **Overall** | **8.4** | **7.1** | **8.68** | **8.61** |

**Acceptance targets:** overall ≥ 8.5 **met** (8.61, +0.11); no category below 8 **met** (lowest 8.2); overall premium feel ≥ 8.5 **not met** (8.3, −0.2). M2-V3 sits 0.07 below the M1-V3.2 pipeline benchmark: the village holds it (8.62), the new sanctuary is weaker (8.34).

**Sanctuary-only:** 8.34 average (material 8.0, architecture 8.2, composition 8.3, character 8.6, atmosphere 8.6, identity 8.8, gameplay/readability 8.0, premium 8.1, stop-and-admire 8.5). Arch 8.8, hut 8.2, grass 8.3, lanterns/banners 8.4, altar 7.8, rune stones 7.8, paving 7.4, waterfall 7.0, rune effects 6.5, beam 6.5, stair/cliff 6.5.

**Village polish check (11 folded-in items):** fixed 3 (pavilion hip seam + banner off inn window, play-view sky strip, purple rock patches); partly fixed 8 (camera occlusion, grass tufts, elder's roof, stream + bridge, tower seam, herald's lantern pole, mobile bottom third, Compare glyph); not fixed 0; regressed 0.

**Ranked defects:**
1. **Major — rune effects read as flat geometric placeholders** (white diamond + lines, beige dots, white squares, white triangles, black circle + purple ring) — the centrepiece of the sanctuary.
2. **Major — stair/cliff:** narrow ramp with painted steps, one-sided parapet, huge flat green cliff face with stretched grass texture, player clips into the stair edge; weakest view.
3. **Major — woken beam:** flat translucent cyan rectangle with hard vertical edges over the hut/clouds.
4. **Major — mobile dialogue tap bug:** tapping USE opens the dialogue on pointerdown and the tap-up lands on the Close button (Close 299–364 × 778–822 overlaps USE 302–374 × 750–822), closing it immediately; dialogue never stays open on touch.
5. **Major — village bridge + stream:** heavy black gaps, blocky parapets, oversized in play view; stream is a flat hard-edged blue ribbon.
6. Minor — pavilion occlusion still fails (camera pulls in to 5.39 m but ends inside the pavilion footprint; bell fills frame, player hidden; elder/tower/hut occlusion works).
7. Minor — sanctuary paving monotonous tile grid; 8. Minor — big right-hand tree dominates ~30–35 % of the sanctuary hero; 9. Minor — 1280×720 rune toast overlaps the M2-V3 badge by 40.6×30.7 px, mobile toast overlaps the runes chip by 4.3×25.8 px; 10. Minor — "M1-V2" link glyph reads "M1-V8"/"M1-V3"; 11. Minor — woken prompt still says "Touch the Rune of …"; 12. Minor — low tier drops the rune effects; 13. Minor — repetitive purple rune stones; 14. Minor — blue-hour reads as pink dusk; 15. Minor — flat waterfall; 16. Polish — hut roof polka dots/door, flat altar crystal, button label, mobile capture cut, tower top clipped, elder roof light wedge.

**Live verification by the reviewer:** HTTP 200, `ready === true`, 0 console/page errors, 0 failed requests on every load; WASD, click-to-walk, bell → toast, Elder dialogue, mute, view cycle, all six runes → `sanctuaryWoken === true` + woken toast, Keeper + arch dialogues, stair climb bottom→top→bridge→terrace (`district` → sanctuary), cliff blocked at radius 13.41, occlusion, `?shot=sanctuary`/`benchmark`, low/medium, `?perf=1`, mobile 390×844 DPR 2 (no horizontal overflow). Live `?shot=sanctuary` vs `sanctuary-hero.png`: MAD 2.78, p95 33, 7.49 % > 16; village-bench MAD 1.04; village-play MAD 0.74 — served build matches the evidence.

**Reviewer's recommendation:** **another art pass needed (focused, not a rebuild)** — would flip to "approve with minor fixes" once the rune effects, stair/cliff, beam, mobile dialogue tap bug, and the 1280×720 toast/badge overlap + "M1-V2" glyph are fixed.

## 3. Independent blind re-review of M2-V3.1 (Subagent 26, fresh, blind)

A second fresh independent blind reviewer (Subagent 26, on-device, $0.00, 128 turns) scored the M2-V3.1 build (`04cedf1`) and its captures without access to this report, the decisions log or any previous review. Full rubric: `renders/m2-v3/reviewer-rubric.md` (copy in `~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m2-v3/reviewer-rubric.md`).

| # | Criterion | A (2D) | C (hybrid) | M1-V3.2 | M2-V3 | **M2-V3.1** | Δ vs M2-V3 |
|---|---|---:|---:|---:|---:|---:|---:|
| 1 | Material craftsmanship | — | — | 8.3 | 8.2 | **8.3** | +0.1 |
| 2 | Architectural detail | — | — | 8.5 | 8.4 | **8.4** | 0.0 |
| 3 | Composition | — | — | 8.7 | 8.4 | **8.4** | 0.0 |
| 4 | Character integration | — | — | 8.8 | 8.7 | **8.7** | 0.0 |
| 5 | Atmospheric depth | — | — | 8.8 | 8.7 | **8.7** | 0.0 |
| 6 | Original artistic identity | — | — | 9.0 | 8.9 | **8.9** | 0.0 |
| 7 | Gameplay appearance / cohesion | — | — | 8.5 | 8.2 | **8.4** | +0.2 |
| 8 | Overall premium feel | — | — | 8.6 | 8.3 | **8.4** | +0.1 |
| 9 | Would a player stop and admire it? | — | — | 8.9 | 8.7 | **8.7** | 0.0 |
| | **Overall** | **8.4** | **7.1** | **8.68** | **8.61** | **8.54** | **−0.07** |

**Acceptance targets:** overall ≥ 8.5 **met** (8.54, +0.04, marginal); no category below 8 **met** (lowest 8.3); overall premium feel ≥ 8.5 **not met** (8.4, −0.1). The pass improved gameplay appearance (+0.2), premium feel (+0.1) and material (+0.1) through the HUD/mobile/flow fixes and the sanctuary materials, but the two core sanctuary weaknesses — the stair/cliff transition and the rune stones — remain, so the overall is effectively flat vs M2-V3 (−0.07).

**Location scores:** Origin Village **8.7** (strongest part; inn 8.9, pavilion 8.8, tower 8.6, elder's house 8.6, bridge & stream 8.4, characters 8.8, trees 8.7, sky 8.9); Skill Sanctuary **8.1** (arch 8.5, hut 8.4, altar & dais 8.4, paving 8.6, rune effects 7.9 avg — light 8.4, weather 8.2, gravity 8.2, motion 7.8, sound 7.8, making 7.0; rune stones 7.0; spring/waterfall 6.5; stair/cliff 6.5; right-hand tree 7.5; constellation 8.5; sky 8.5; keeper 8.5). HUD/UI 8.6.

**What the reviewer confirmed fixed:** mobile dialogue tap bug (real `touchscreen.tap` on USE opens the dialogue, it stays open, Close works); HUD overlaps (1280×720 toast 17.3 px below the badge and clear of the runes chip; mobile toast 25.4 px below the runes chip; prompt 38 px above USE; perf overlay clears the HUD); low-tier rune effects present; blue-hour reads as blue hour; ring-mosaic paving 8.6; woken beam + constellation strong; zero console/page errors and zero failed requests on every load; served build matches the captures (village-play MAD 0.18, village-bench 0.79, sanctuary-hero 1.54, sanctuary-hero-nohud 2.71, sanctuary-low 0.50; stats match `perf.json` exactly for sanctuary high/low).

**Ranked defects (M2-V3.1):**
1. **Major — stair/cliff transition:** the cliff face is a huge (~40 % of frame) blurry, smeared texture; the stair reads as a steep wooden plank ramp, not stone steps; the player can step off the ramp onto the cliff face at the stair foot — live probe from (34.25, 13.93) moved to (35.13, 13.05) (r = 15.78), flipped the district to "Skill Sanctuary" while still on the cliff base, and got stuck; the gameplay video shows cliff-face walking (13.5–15.0 s) and the camera clipping into the cliff (15.5 s). Root cause: the walkable ramp arc (r = 17 ± 1.3 → 15.7–18.3) overlaps the cliff ring (r = 12.2–17.8); the camera-swing guard only applies below `SANCTUARY.y − 1.0`.
2. **Major — rune stones:** six central objects read as flat saturated purple slabs with grey panels; the 16×16 additive glyphs blow out to white cloud-like blobs at hero/play distance; the six runes are not visually distinguishable.
3. **Major — hero staging:** Gravity pokes out of the arch's right pillar as a black blob; Making tiles overlap the Light prism; Sound rings sit on the hut roof; Weather bubble overlaps a pine.
4. **Minor:** Making effect reads as floating tiles (golem brief/small); spring/waterfall is a flat tilted cyan slab cut at the left edge; right-hand tree has a magenta fringe and blocks the keeper at the default camera; village bench framing crops the bridge at the bottom edge; badge says "Skill Sanctuary" on the Origin Village screen; stair title says "Origin Village" while the badge says "Skill Sanctuary".
5. **Polish:** weather cloud flat / noisy ring; sanctuary clouds repetitive; constellation lines thin un-woken; keeper is a recolour of the innkeeper; mobile canvas renders at 195×422 on DPR 2; benign THREE warnings.

**Reviewer's recommendation:** **another focused pass needed (small, targeted scope)** — the build is close (overall 8.54, village at M1-V3.2 quality, HUD/mobile/flow fixes verified) but premium feel is 0.1 short and the stair/cliff bug + rune stones sit in the most visible places. What would flip it: (1) crisp cliff texture + stone stair + keep the player on the stair + fix the district trigger + prevent camera clipping; (2) carved stone rune stones with legible distinct glyphs; (3) clean hero staging of the six effects; (4) the minor fixes. Expected: premium ~8.6–8.7, overall ~8.65–8.75.

## 4. Verification

| Check | Result | Evidence |
|---|---|---|
| TypeScript | clean | `npx tsc --noEmit` |
| Lint | 0 errors, 19 pre-existing warnings | `npm run lint` |
| Build | static export, 8 routes (`/`, `/v2`, `/v2/a`, `/v2/b`, `/v2/c`, `/v3`, …) | `npm run build` |
| Unit tests | **183/183** across 11 files | `npx vitest run` |
| E2E tests | **32/32** (v3 spec: village boot/walk/bell/Elder/view cycle; sanctuary runes → woken constellation + Keeper; mobile 390×844 in a touch context — real `touchscreen.tap` on USE keeps the dialogue open, toast below badge, toast/runes-chip no overlap, no horizontal overflow) | `npx playwright test` |
| Console errors | none in any capture, test or perf run | scripts + E2E |
| Public preview | updated in place, verified 200 + headless Chromium `ready=true`, zero errors, badge M2-V3.1 | `pubcheck.mjs` |

---

## 5. Performance (SwiftShader software rasterizer — proxies only; real-GPU FPS unverified)

Measured on the shared device under moderate external CPU load; treat frame times as ±20%.

| Case | Viewport | Ready | Asset load | Avg ms | p50 | p95 | Calls (main) | Tris | Tex | Geo |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| high-1080 (village play) | 1920×1080 | 3026 | 1776 | 414.9 | 420.7 | 811.2 | 85 (58) | 143,961 | 66 | 49 |
| medium-720 (`res=0.4`) | 1280×720 | 1524 | 1080 | 167.0 | 160.9 | 302.5 | 85 (58) | 141,753 | 65 | 49 |
| low-1080 | 1920×1080 | 1867 | 1234 | 241.8 | 243.1 | 453.1 | 46 (52) | 79,265 | 45 | 46 |
| low-720 (`res=0.4`) | 1280×720 | 1548 | 1048 | 103.1 | 96.9 | 202.3 | 46 (52) | 79,265 | 45 | 46 |
| mobile-low | 390×844 | 1384 | 700 | 58.9 | 52.5 | 110.3 | 43 (52) | 79,193 | 42 | 43 |
| mobile-high | 390×844 | 1586 | 708 | 113.6 | 105.8 | 203.5 | 82 (58) | 143,889 | 63 | 47 |
| sanctuary-high | 1920×1080 | 2796 | 1849 | 327.7 | 318.0 | 632.8 | 84 (58) | 139,475 | 59 | 53 |
| sanctuary-low | 1920×1080 | 2388 | 1614 | 212.0 | 185.4 | 451.8 | 40 (52) | 74,591 | 39 | 39 |

| Budget | Target | M1-V3.2 | M2-V3 | **M2-V3.1** | Met |
|---|---|---:|---:|---:|---|
| High-tier draw calls | ≤ 120 | 79 | 81 (sanctuary 90) | **85** (sanctuary 84) | Yes |
| Low-tier draw calls | ≤ 70 | 42 | 44 (sanctuary low 38) | **46** (sanctuary low 40) | Yes |
| Triangles | ≤ 150k | 124.7k | 142.5k (low 78.7k) | **144.0k** (low 79.3k) | Yes |
| Textures | ≤ 120 | 62 | 63 (low 44) | **66** (low 45) | Yes |
| Initial JS gzip | ≤ 600 KB | 554.5 KB | 569.0 KB (16 files; A 259.9 KB, C 569.1 KB) | **573.1 KB** (16 files; A 259.9 KB, C 569.1 KB) | Yes |
| Load to ready (high) | ≤ 3 s | 2.56 s | 3.00 s | **3.03 s** (asset load 1.78 s; shared-machine load) | At the limit |
| Mobile 390×844 low frame avg | ≤ 100 ms | 46.0 ms | 53.2 ms | **58.9 ms** (p50 52.5, p95 110.3) | Yes |

The pixel-art rune billboards cost one extra draw call on high (85 vs 81) and two on low (46 vs 44); the sanctuary hero is 84 calls / 139.5k tris at high and 40 calls / 74.6k tris at low.

---

## 6. Renders (`renders/m2-v3/`; lossless PNGs in `~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m2-v3/`)

| File | What it shows |
|---|---|
| `village-bench.png` | 1920×1080 village benchmark framing, HUD on (M2-V3.1 badge, View: Benchmark, Compare) |
| `village-play.png` | 1920×1080 ordinary play view (reworked bridge, calmer stream, herald in frame, sky strip) |
| `village-low.png`, `village-med.png` | Low tier 1920×1080 and medium tier 1280×720 |
| `village-mobile.png` | 390×844 village play view |
| `sanctuary-hero.png`, `sanctuary-hero-nohud.png` | 1920×1080 sanctuary hero framing (HUD on / off): blue-hour sky, arch, hut, altar crystal, three rune-stone variants, ring-mosaic paving, pixel-art rune effects, waterfall, smaller right-hand tree, cloud sea, constellation |
| `sanctuary-woken.jpg` | Hero framing after all six runes: dithered volumetric beam, gold constellation, active rune effects, "Runes 6 / 6 · Woken" |
| `sanctuary-play.png` | Ordinary play view on the terrace (traveler, Keeper, rune ring, effects) |
| `sanctuary-rune.png`, `sanctuary-keeper.png` | Rune dialogue + toast; Keeper dialogue |
| `sanctuary-stair.png` | Mid-stair vista: real stone steps, tall outer parapet, rock cliff face, village below |
| `sanctuary-mobile.jpg` | 390×844 sanctuary play view (Tap USE, USE button, runes chip) |
| `sanctuary-woken.png`, `mobile-sanctuary.png` | Low-tier captures written by the E2E suite (`tests/e2e/v3.spec.ts`) on every run |
| `sanctuary-low.png`, `sanctuary-med.png` | Sanctuary hero at low tier (rune sprites kept) and medium tier |
| `compare-village.jpg` | A · C · M2-V3.1 village benchmark framing stacked |
| `compare-sanctuary.jpg` | M2 Skill Sanctuary on the old M1-R pipeline vs M2-V3.1 (before / after) |
| `m2-v3-gameplay.mp4` | 32.3 s normal gameplay recording (1280×720, medium tier, SwiftShader): village walk, bell, Elder, stair vista, rune dialogue, six runes, woken beam, sanctuary hero |
| `perf.json`, `bundle.json` | Perf table above and bundle sizes |

---

## 7. Known limitations and open items

- **Blind re-review (Subagent 26): 8.54 overall, premium feel 8.4 — still below the 8.5 premium target.** Remaining majors: stair/cliff transition (blurry cliff face, stair reads as a wooden ramp, the player can step off the ramp onto the cliff face at the stair foot and get stuck, district flips to Skill Sanctuary on the cliff base, camera can clip into the cliff near the top), rune stones (flat saturated purple slabs, additive glyphs blow out to white blobs, six runes not distinguishable), hero staging (Gravity behind the arch pillar, Making/Light overlap, Sound on the hut roof, Weather over a pine); minors: Making effect legibility, flat spring slab, right-hand tree magenta fringe + keeper occlusion, village bench crops the bridge, badge copy on the village, stair title/badge mismatch.
- **Real-GPU frame rate unverified** on this GPU-less device; `?perf=1` overlay and `docs/m1-v3-hardware-verification.md` remain the hardware path. High-tier ready time is at the 3 s budget under shared-machine load.
- **Cliff face close-up is still soft** (cylindrical rock UVs stretch at the stair); the stair view reads as a rock cliff with strata and rocks rather than a flat green wall.
- **Right-hand tree is reduced, not gone** — a smaller tree still sits at the right frame edge (~10 % width).
- **Blue-hour is a filter over the same V3 plates** (`sepia + hue-rotate` on the sky/cloud plates, cooler stage gradient, lerped lights/fog); there is no separate night plate.
- **Sanctuary hero framing differs from M2's** (camera lowered from y 23.5 to 20.6) so the cloud sea stays in frame with the V3 plates; the M2 `SANCTUARY_HERO_SHOT` constant is untouched for the old pipeline.
- **Constellation height lowered** from y 27.5–31 to y 20.8–23.6 and moved over the northern cloud sea so it is visible from the V3 play and hero cameras.
- **Bridge in the village foreground:** the low stone bridge sits on the camera–player diagonal from the default play camera; it reads as a foreground element on desktop and fills the lower-middle on mobile portrait.
- **Rune stones are static slabs** in the merged set; the glyphs pulse/brighten and the pixel-art effects float above them.
- **Audio not auditioned by ear**; the sanctuary score and rune SFX are verified by construction and unit tests.
- **Rune, Keeper and arch copy is placeholder** (as in M2).
- **No AI-generated assets**; all plates, textures, sprites and models are code- or script-authored.

---

## 8. Next steps

1. **Recommended: a small M2-V3.2 pass** on the reviewer's three majors — (a) stair/cliff: crisp hand-painted rock strata, a stone stair, walkable band kept on the outer side of the stair (block stepping onto the cliff), district trigger only on the terrace, camera-swing guard extended to the full ramp height; (b) rune stones: carved stone material in the blue-hour palette, larger/clearer distinct glyphs without additive blow-out; (c) hero staging: move Gravity clear of the arch pillar, separate Making/Light, move Sound off the hut roof, keep Weather clear of the pine; plus the minors (Making legibility, spring basin/waterfall, tree fringe + occluder, village bench framing, badge copy, stair title). The reviewer expects this to move premium to ~8.6–8.7 and overall to ~8.65–8.75.
2. Adam's decision on M2-V3.1 (PR #4 stays open; the Captain handles the merge after approval).
3. Hardware verification with `?perf=1` on a mid-range laptop and a phone (`docs/m1-v3-hardware-verification.md`).
4. Keep M2's old pipeline branch (`m2-skill-sanctuary`, PR #2) untouched.
