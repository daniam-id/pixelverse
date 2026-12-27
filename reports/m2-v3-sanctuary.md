# PIXELVERSE — M2-V3 / M2-V3.1 / M2-V3.2 / M2-V3.3 Report: Skill Sanctuary on the Art-First HD-2D Hybrid pipeline

**Directive:** Adam, 2026-12-27 (via Captain) — after approving M1-V3.2 (blind review 8.68, all targets met): open a PR for the approved benchmark (`m1-v3-art-first-hybrid` → `main`), then rebuild/re-skin **M2 Skill Sanctuary** on the approved V3 pipeline — V3 plates (sky/clouds/fore), toon-shaded Blender set with 64×64 albedo textures, painted tree billboards, V3 ground, V3 characters, constrained orbit camera, V3 HUD — keeping the M2 systems (height-aware nav, six runes + living effects, constellation, Keeper, blue-hour score, rune SFX, hero shot) and folding the remaining V3.2 polish items into this milestone's art pass. Branch `m2-v3-skill-sanctuary` off `m1-v3-art-first-hybrid` so the benchmark PR stays at `e63c3b9`; stacked PR for M2 based on `m1-v3-art-first-hybrid`; keep the V3 preview live; no merging.

**Status:** M2-V3 built, tested, rendered, pushed (PR #4 open, base `main`); blind review (Subagent 25) scored **8.61 overall** (A 8.4, C 7.1, M1-V3.2 8.68; premium feel 8.3 below the 8.5 target) and recommended another focused art pass. **M2-V3.1 focused fix pass shipped on the same branch** (pixel-art rune VFX, stair/cliff rework, volumetric woken beam, mobile dialogue tap fix, bridge/stream rework, plus the visible minors) and re-reviewed blind by Subagent 26: **M2-V3.1 8.54 overall (A 8.4, C 7.1, M1-V3.2 8.68, M2-V3 8.61) — overall ≥ 8.5 met (marginal), no category below 8 met (lowest 8.3), premium feel 8.4 (target ≥ 8.5) NOT met; recommendation: another small focused pass (stair/cliff, rune stones, hero staging).** See §3. **M2-V3.2 small focused fix pass shipped on the same branch** (stone stair + crisp cliff strata, carved rune stones with legible glyphs, hero staging, Making effect, waterfall, tree fringe, village bench framing, badge copy) — see §1.4; fresh blind re-review by Subagent 27 scored **M2-V3.2 8.44 overall (A 8.4, C 7.1, M1-V3.2 8.68, M2-V3 8.61, M2-V3.1 8.54) — overall ≥ 8.5 NOT met (short 0.06), no category below 8 met (lowest 8.1), premium feel 8.4 (target ≥ 8.5) NOT met; recommendation: another focused pass (tree occlusion/keeper framing, flat cyan arch/altar panels), expected ~8.55–8.6.** See §3b. **M2-V3.3 small focused fix pass shipped on the same branch** (camera-aware tree fade + keeper framing, carved arch/altar glyph plates with six lintel marks, rune effect scale + stone golem, dormant constellation, softer beam, cliff variation, mobile framing, hut windows, HUD polish) — see §1.5; fresh blind re-review by Subagent 28 scored **M2-V3.3 8.57 overall (A 8.4, C 7.1, M1-V3.2 8.68, M2-V3 8.61, M2-V3.1 8.54, M2-V3.2 8.44) — overall ≥ 8.5 met, no category below 8 met (lowest 8.2), premium feel 8.5 met (borderline); recommendation: approve with minor fixes** (hide the prompt in hero/benchmark views — one-line HUD fix, applied in the follow-up commit on the same branch). See §3c. Preview updated in place at the same public URL.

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

### 1.4 M2-V3.2 small focused fix pass (Subagent 26 defects)

| Subagent 26 defect | M2-V3.2 fix |
|---|---|
| **Major 1 — stair/cliff: blurry cliff face, stair reads as a wooden ramp, player can step off onto the cliff face at the stair foot and get stuck, district flips at the cliff base, camera clips into the cliff** | Walkable band: `nearestRamp` only accepts the stair arc when `rad ≥ RAMP_ARC.r − 0.05` (outer half of the arc; the inner half is buried in the cliff) — the cliff face at the stair foot is out of bounds (`sanctuaryStructureHeight(35.13, 13.05)` null, `v3Walkable` false; live probe from (34.25, 13.93) holding `d` stops at (35.07, 13.35) on the flat cliff-foot ground, district stays village). District: `inSanctuary` radius `SANCTUARY.radius − 0.2` (14.8) — flips only on the terrace/bridge. Camera: guard now tests `terrainHeight(cx, cz) + 0.9` for the default orbit and swings yaw to the outward side when the camera would sit inside the cliff. Cliff: `texCliffRock` repainted as thin crisp strata (10 bands, lit lip, dark seam, staggered cracks, warm/cool tones); cliff shader draws warped quantized ledges (`by = y·1.55 + warp`), lit lip, dark seam and sparse staggered vertical cracks. Stair: `build_sanctuary_stair` — 44 limestone tread slabs (0.66 × 0.32, bevel 0.025), `trim` stringer, parapets built from stone blocks (`nb = max(2, round(ln/1.3))`, 0.05 gaps) with limestone caps, single-box posts and piers (3,364 tris). |
| **Major 2 — rune stones: flat saturated purple slabs, additive glyphs blow out to white blobs, six runes not distinguishable** | `texRuneStone` repainted neutral carved stone (warm grey-tan, chisel strokes, hairline cracks, no purple, no cyan veins). `build_sanctuary_rune_stone` adds a carved glyph panel on both faces (weathered frame + top/bottom border strips) for all three variants. `RuneGlyphs` rewritten: 32×32 glyph cells (atlas 192×32), carved dark plate (`#232C4A`) + rims + distinct bright glyphs (light sun, motion chevrons, sound crystal + arcs, weather cloud + rain, making golem with eye holes, gravity pearl + orbit ring), normal blending (not additive), 0.7 m planes on front and back of each stone scaled with the stone scale, `aLit` per rune brightens lit runes. Rune effect sprite 3.0 → 2.4 m, halo 3.9 → 3.2 m. |
| **Major 3 — hero staging: Gravity behind the arch pillar, Making/Light overlap, Sound on the hut roof, Weather over a pine** | Explicit `RUNE_POSITIONS` map — gravity (40.9, −5.83), making (43.32, −6.46), light (45.82, −6.34), motion (50.48, −1.26), weather (46.04, 6.28), sound (48.5, 7.21) — clear of the arch pillar, hut roof and pines; `SANCTUARY_HUT` moved to (51.2, −7.6, rotY −0.6); sanctuary trees moved onto the plateau rim (san-t3 57.2, 4.8; san-t4 54.7, 9.0; san-t5 56.1, 7.0; san-t6 52.4, 10.0; san-t7 54.0, −13.0; san-t8 55.0, −10.5); smoke source and hut light follow the hut. |
| Minor — Making effect reads as floating tiles (golem brief/small) | `drawMaking` rewritten: assemble fast (t < 0.34), hold the golem (0.34–0.72), scatter; larger 6-part golem (head, torso, arms, legs) with eyes, chest core and glow. |
| Minor — spring/waterfall flat tilted cyan slab cut at left edge | `SANCTUARY_WATERFALL` moved to the west rim (34.9, −10.11) → (33.16, −12.04), near-vertical (78°), 2.0 m plane + 2.4 m second layer oriented along the fall with a right-handed basis, stone lip at the rim, pool at the foot, rill from the spring basin to the lip; `texWaterfall` crisper vertical streaks. |
| Minor — right-hand tree magenta fringe + blocks keeper | Tree shader `uMood` lerps to blue hour and pulls warm rim pixels toward a cool moonlit edge; trees moved onto the plateau rim so the keeper is clear at the default camera. |
| Minor — village bench framing crops bridge at bottom edge | `V3_HERO` moved to `[13.2, 11.8, 23.6] → [-1.7, 3.2, -1.6]` — the whole bridge is in frame and the tower spire stays in frame. |
| Minor — badge says "Skill Sanctuary" on Origin Village; stair title/badge mismatch | Badge code **M2-V3.2**; badge name follows the location (`Skill Sanctuary · HD-2D Hybrid` / `Origin Village · HD-2D Hybrid`) so the stair title and badge agree. |

---

### 1.5 M2-V3.3 small focused fix pass (Subagent 27 defects)

| Subagent 27 defect | M2-V3.3 fix |
|---|---|
| **Major 1 — sanctuary play camera occluded by the east/south tree cluster** (full-screen tree clip at 33.0–33.8 s in the gameplay video; camera 0.42/1.10 units from `san-t5` at Rune of Light/Making; Rune of Sound/Motion hidden behind pines) | Camera-aware foliage: the tree vertex shader (and blob-shadow shader) shrinks sanctuary trees (`x > 30`) to zero when they sit between the camera and the traveler (`smoothstep(halfW·0.85, halfW·1.9+0.25, segDist)`) or when the camera is inside their billboard footprint (`smoothstep(halfW+1.2, halfW+3.0, camDist)`); village trees untouched (`aFade = 0`). `src/game/v3/treeFade.ts` mirrors the formula in JS; `window.__pixelverse.treeOcclusion()` returns `{ blocked, minHide, camDist }`. `san-t6` moved from (52.4, 10.0) to (53.6, −11.8) on the north-east rim; `san-t4` changed from broadleaf to pine. Verified: `blocked: []` at all six rune stations and the keeper with the camera settled (`camDist` 16.4–17.1); the gameplay video has no full-screen tree clip. |
| **Major 2 — Keeper dialogue hides the NPC and player behind foreground pines** (`san-t6` on the camera→keeper line) | Same fade: `san-t6` moved off the line and `san-t4` shrinks to ~52% at the keeper camera; the keeper capture and live keeper dialogue show the Keeper and player clearly. |
| **Major 3 — flat cyan `rune_glow` panels on the arch pillars and altar pedestal; the arch's six lintel marks are absent** | Removed the flat `rune_glow` boxes from the arch pillars, keystone and altar pedestal/top; added carved dark plates (`rune_plate` material → `rune_stone` texture, no shadow casting) on the pillar outer faces, the keystone south face, six lintel marks on both faces of the arch ring (angles 20°–160°, one per rune) and four pedestal sides + the altar top. `GlyphPlates` (one merged mesh, 7-cell glyph atlas: six rune glyphs + an eight-point sanctuary star) draws the rune stone plates, the six lintel marks (each brightens when its rune is lit), pillar/keystone star panels, four pedestal rune panels (light/motion/sound/weather) and the altar top star. Plain boxes (no bevel) keep the high-tier triangle count under 150k (149,505). |
| Minor — rune effects oversized at close range; Making golem reads as a robot/UI icon | Rune billboards scale with camera distance (`clamp(dist/15, 0.5, 1.0)`); `drawMaking` redrawn as a stone golem (head with brow and glowing eyes, shoulders, torso, arms, fists, legs, feet, chest core, moss, orbiting pebbles). |
| Minor — dormant constellation reads as a wireframe/network overlay | Thinner lines (0.05), dimmer (0.05), smaller pale-blue twinkling stars (`#BFD2FF`) instead of purple diamonds, plus 10 faint background stars in the same instanced mesh; woken state keeps bright cyan lines + gold stars. |
| Minor — tree billboards coarse at close range | Trees near the camera now shrink out (camera-aware fade); `san-t4` switched from broadleaf to pine (less flat pale highlight). |
| Minor — woken beam is a hard-edged dithered cylinder | Softer edge (`pow(facing, 1.5)`), longer top fade, 8-level dither mixed 50%, core opacity 0.72, wider halo (0.75/1.7 at 0.5). |
| Minor — cliff wall repetitive | Cliff shader adds large-scale outcrops, buttress shading, a deeper every-fourth ledge, a darker base and mossy patches on the face. |
| Minor — mobile sanctuary framing crops the hut/altar | Portrait sanctuary camera biases the target 34% toward the altar, pulls back ×1.46 and widens fov to 56 — the arch, altar crystal, player, rune stones and hut roof are in frame. |
| Minor — hut left window flat/unlit | Timber mullions (cross bars) on both windows; hut point light moved to (50.45, y+2.2, −6.5) so both windows get warm spill. |
| Minor — bold cyan "6" reads as "8"; perf overlay says "M2-V3.1 perf"; village badge subline says "runes · constellation" | Rune counter digit uses Inter (`v3-runes-n`); perf overlay `M2-V3.3`; badge `M2-V3.3` with location-aware subline (`runes · constellation` in the sanctuary, `bell · bridge` in the village). |
| Extra polish | Mobile action buttons `white-space: nowrap`; mobile touch hint "Tap the ground to walk · Tap USE to interact"; rune stone variant 2 cap unified to a flat cap. |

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

## 3b. Independent blind re-review of M2-V3.2 (Subagent 27, fresh, blind)

A third fresh independent blind reviewer (Subagent 27, on-device, $0.00, 146 turns) scored the M2-V3.2 build (`876e156`) and its captures without access to this report, the decisions log or any previous review. Full rubric: `renders/m2-v3/reviewer-rubric.md` (copy in `~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m2-v3/reviewer-rubric.md`).

| # | Criterion | A (2D) | C (hybrid) | M1-V3.2 | M2-V3 | M2-V3.1 | **M2-V3.2** | Δ vs M2-V3.1 |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | Material craftsmanship | — | — | 8.3 | 8.2 | 8.3 | **8.2** | −0.1 |
| 2 | Architectural detail | — | — | 8.5 | 8.4 | 8.4 | **8.3** | −0.1 |
| 3 | Composition | — | — | 8.7 | 8.4 | 8.4 | **8.1** | −0.3 |
| 4 | Character integration | — | — | 8.8 | 8.7 | 8.7 | **8.6** | −0.1 |
| 5 | Atmospheric depth | — | — | 8.8 | 8.7 | 8.7 | **8.7** | 0.0 |
| 6 | Original artistic identity | — | — | 9.0 | 8.9 | 8.9 | **8.9** | 0.0 |
| 7 | Gameplay appearance / cohesion | — | — | 8.5 | 8.2 | 8.4 | **8.2** | −0.2 |
| 8 | Overall premium feel | — | — | 8.6 | 8.3 | 8.4 | **8.4** | 0.0 |
| 9 | Would a player stop and admire it? | — | — | 8.9 | 8.7 | 8.7 | **8.6** | −0.1 |
| | **Overall** | **8.4** | **7.1** | **8.68** | **8.61** | **8.54** | **8.44** | **−0.10** |

**Acceptance targets:** overall ≥ 8.5 **not met** (8.44, short 0.06); no category below 8 **met** (lowest 8.1 Composition); overall premium feel ≥ 8.5 **not met** (8.4, short 0.1). The reviewer's verdict: "not a quality collapse — the village, UI, atmosphere, and identity are strong — but the sanctuary's camera/tree occlusion and focal material rough edges keep the combined score below the bar."

**Location scores:** Origin Village **8.71** (at M1-V3.2 benchmark level; bell pavilion/inn/elder's house/tower 8.7, bridge & stream 8.4, dialogue 8.8, HUD 8.5, mobile layout 8.2); Skill Sanctuary **8.27** (arch 7.8, hut 8.0, altar crystal & dais 7.8, rune stones 8.0, six rune effects 8.2 — Light 8.5, Sound 8.4, Weather 8.4, Motion 8.3, Gravity 8.3, Making 7.4; paving 7.9, right-hand tree cluster 7.5, constellation 8.0 — woken 8.6, dormant 7.5; spring/waterfall 7.7, rim stones & lanterns 8.2, stair/cliff 8.0, woken beam 8.2).

**What the reviewer confirmed fixed / improved:** the three targeted majors moved — rune stones **7.0 → 8.0** (readable glyph plaques, solid silhouettes), stair/cliff **6.5 → 8.0** (dramatic stair climb with village below, banded strata face), rune effects **7.9 → 8.2** (distinct and readable at hero distance), spring/waterfall **6.5 → 7.7**; hero staging no longer lists Gravity behind the arch pillar, Making/Light overlap, Sound on the hut roof or Weather over a pine; the walk-off/stuck bug and district flip are gone (the reviewer ran the full flow without hitting them); the village is at M1-V3.2 level (8.71); mobile interaction flow solid (real `touchscreen.tap` on USE opens the rune dialogue and it stays open, close via tap works, no overlap, no overflow, tap-to-walk works); zero console/page errors, zero failed requests, zero HTTP ≥ 400 on every run; fixed-camera live-vs-capture diffs confirm the served build matches the evidence (sanctuary hero MAD 1.14, sanctuary low 1.55, village mobile 1.14, village bench 4.41, sanctuary medium 5.33, sanctuary mobile 9.20, woken 4.48).

**Ranked defects (M2-V3.2):**
1. **Major — sanctuary play camera occluded by the east/south tree cluster.** `m2-v3-gameplay.mp4` at **33.0–33.8 s** fills the screen with giant green tree pixels while the prompt reads "Rune of Making wakes" (Runes 5/6) — confirmed by frame extraction at 33.4 s. Live: at Rune of Sound the default view hides the player and rune stone behind pines; at Rune of Motion left-orbit hides the player; at Rune of Light/Making the camera sits 0.42/1.10 units from tree `san-t5` (inside its ~2.0 half-width billboard footprint). Root cause: the M2-V3.2 rim trees at (52.4–57.2, 4.8–10.0) sit in the default camera arc for the eastern/southern runes; camera avoidance handles buildings, hut and altar but not trees.
2. **Major — Sanctuary Keeper dialogue hides the NPC and player behind foreground pines.** `sanctuary-keeper.png` and live keeper-dialogue shots show only a sliver of purple robe behind the tree; tree `san-t6` at (52.4, 10.0) lies directly on the camera→keeper line.
3. **Major — flat cyan `rune_glow` panels on the arch and altar read as untextured placeholder quads.** Two bright cyan rectangles on the arch pillars and two on the altar pedestal, no glyph/bevel/frame; the arch dialogue promises "six marks carved into the lintel" but the lintel is plain stone and no six marks are visible.
4. **Minor:** rune effects oversized at close range (Making golem reads as a blocky robot/UI icon); dormant constellation reads as a dark-teal wireframe/network overlay; tree billboards coarse at close range; woken beam is a hard-edged dithered cylinder; cliff wall repetitive; mobile sanctuary framing crops out the hut/altar; hut left window flat/unlit; spring/waterfall under-showcased; rune stone plaques look like pasted UI icons and stone cap shapes are inconsistent; mobile top-right buttons wrap; no mobile movement hint; village bridge/stream flatter than the houses.
5. **Polish:** bold cyan "6" in the rune counter reads as "8 / 6" (DOM is 6/6); **perf overlay still says "M2-V3.1 perf"**; **village badge subline still says "runes · constellation"**; badge subline low-contrast at small sizes; mobile canvas 195×422 upscaled 4×; view button labels read like actions; sanctuary arch/hut/altar simpler than the village.

**Reviewer's recommendation:** **another focused pass needed (not a rebuild)** — fix the tree occlusion/keeper framing (include tree billboards in camera avoidance/pull-in, or move/remove the east cluster, or fade/shrink trees crossing the camera→player line; add a camera test at all six rune stations and the keeper dialogue) and replace the flat cyan `rune_glow` panels with inset glyph plates/emissive textures (six lintel marks on the arch, framed rune panels on the pedestal), plus the secondary polish. Expected: **~8.55–8.6 overall and premium ≥ 8.5**, flipping the recommendation to approve with minor fixes. The reviewer notes the village and UI should not be touched except for the small copy/legibility polish.

**Author's note on the regression:** the M2-V3.2 tree move (san-t3…t8 onto the plateau rim) fixed the right-hand tree fringe/keeper occlusion at the hero camera but placed san-t5/san-t6 in the default play-camera arc for the eastern/southern rune stations and the keeper dialogue — a real regression introduced by this pass, visible in our own gameplay recording. The flat cyan `rune_glow` panels on the arch/altar are pre-existing (not flagged in M2-V3.1) and were not touched in M2-V3.2. Per Adam's directive, this report does not loop into another pass automatically: the scorecard and remaining defects are reported plainly for his decision.

## 3c. Independent blind re-review of M2-V3.3 (Subagent 28, fresh, blind)

A fourth fresh independent blind reviewer (Subagent 28, on-device, $0.00, 96 turns) scored the M2-V3.3 build (`c28fb52`) and its captures without access to this report, the decisions log or any previous review. Full rubric: `renders/m2-v3/reviewer-rubric.md` (copy in `~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m2-v3/reviewer-rubric.md`).

| # | Criterion | A (2D) | C (hybrid) | M1-V3.2 | M2-V3 | M2-V3.1 | M2-V3.2 | **M2-V3.3** | Δ vs M2-V3.2 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | Material craftsmanship | — | — | 8.3 | 8.2 | 8.3 | 8.2 | **8.2** | 0.0 |
| 2 | Architectural detail | — | — | 8.5 | 8.4 | 8.4 | 8.3 | **8.4** | +0.1 |
| 3 | Composition | — | — | 8.7 | 8.4 | 8.4 | 8.1 | **8.3** | +0.2 |
| 4 | Character integration | — | — | 8.8 | 8.7 | 8.7 | 8.6 | **8.7** | +0.1 |
| 5 | Atmospheric depth | — | — | 8.8 | 8.7 | 8.7 | 8.7 | **8.8** | +0.1 |
| 6 | Original artistic identity | — | — | 9.0 | 8.9 | 8.9 | 8.9 | **9.0** | +0.1 |
| 7 | Gameplay appearance / cohesion | — | — | 8.5 | 8.2 | 8.4 | 8.2 | **8.5** | +0.3 |
| 8 | Overall premium feel | — | — | 8.6 | 8.3 | 8.4 | 8.4 | **8.5** | +0.1 |
| 9 | Would a player stop and admire it? | — | — | 8.9 | 8.7 | 8.7 | 8.6 | **8.7** | +0.1 |
| | **Overall** | **8.4** | **7.1** | **8.68** | **8.61** | **8.54** | **8.44** | **8.57** | **+0.13** |

**Acceptance targets:** overall ≥ 8.5 **met** (8.57, +0.07); no category below 8 **met** (lowest 8.2 Material craftsmanship); overall premium feel ≥ 8.5 **met — borderline** (exactly 8.5; village 8.6, sanctuary 8.4, stair/cliff 8.2). The reviewer's verdict: **approve with minor fixes** — "the build meets all three acceptance targets … the live build is clean … the served build matches the captures."

**Location scores:** Origin Village **8.6** (bell pavilion 8.9, inn 8.8, tower 8.6, well 8.5, cobblestone 8.5, characters 8.8, HUD 8.7; bridge 7.6, stream 7.4, guard + torch placement 7.5); Skill Sanctuary **8.5** (arch 8.5, hut 8.0 — roof 8.5 / wall 7.5, altar crystal 7.3, pedestal + dais 8.2, rune stones 8.1, rune effects 8.0–8.8 — Weather 8.8, Light 8.5, Sound 8.4, Making 8.2, Motion 8.0, Gravity 7.9; paving 7.5, right-hand pines 7.8, constellation 8.2 — idle 7.8 / woken 8.7, spring/waterfall 7.6, woken beam 8.3, stair 8.5, cliff walls 7.2, mobile layout 8.3); Stair/Cliff connector **8.3**.

**What the reviewer confirmed fixed / improved:** the M2-V3.2 tree occlusion and keeper framing are fixed — `treeOcclusion()` returns `blocked: []` at all six rune stations and the keeper with the camera settled, and the rim pines fade so the traveler is never covered (live at (52, 6) and (54, 2) `minHide: 0`); the flat cyan `rune_glow` panels are gone (arch 8.5 with keystone, band courses, rune plaques, banners; six lintel marks and star panels read as carved stone); HUD overlaps are resolved (1280×720 toast vs badge/runes/actions clear; mobile sanctuary toast top 172 vs runes chip bottom 158.8 = 13.2 px gap; village toast top 138 vs badge bottom 124.8 = 13.2 px gap); the full interaction loop passed live (bell, well, sign, elder, innkeeper, child, all six runes → woken, awake prompts, keeper, arch plaque, view cycle, sound toggle, Compare href; mobile USE tap opens dialogue and it stays open after 900 ms, Close tap closes, tap-to-walk works; tap targets 72×72 USE and 65×44 Close); zero page errors, zero failed requests, zero HTTP ≥ 400; live-vs-capture diffs match on hero/bench/nohud/low/med (MAD 0.72–4.42, HUD regions 0.00–1.18) and the live HTML script hashes match local `out/v3/index.html`.

**Ranked defects (M2-V3.3):**
1. **Major — sanctuary base materials below the village bar:** flat, bright, repetitive diamond-grid paving (~25% of the hero frame, 7.5); flat pale altar crystal with no facets/glow (7.3); blurry banded cliff walls with vertical panel seams (~40% of the stair frame, bottom quarter of the mobile hero, 7.2); coarse/soft sanctuary pines (7.8).
2. **Major — village bridge/stream:** chunky stepped bridge dominates the play foreground (7.6); flat ribbon stream with the path drawn across it with no bridge/ford (7.4); torch pole/flame occludes the orange guard in play view (7.5).
3. **Minor — prompt leaks into hero/benchmark views (confirmed live, desktop + mobile):** `.pv-prompt` rendered whenever `rt.prompt && !dialogue` without `!rt.hero`; e.g. "E Ring the village bell" stayed over Benchmark/Sanctuary hero after toggling view near an interactable, and mobile "Tap USE Touch the Rune of Weather" over Sanctuary hero. One-line fix in `V3HUD.tsx` — **applied in the follow-up commit on the same branch** (`!rt.hero` guard + E2E assertions; verified live: prompt visible in Play, hidden in Benchmark and Sanctuary hero, visible again back in Play).
4. **Minor:** Rune of Sound swirl doesn't read as "singing crystals" (and Gravity pearl is nearly black/flat); spring/waterfall mostly hidden behind arch/stones; idle constellation is a thin dark wire (woken state is strong); mobile top HUD stack ~19% of screen height and mobile hero cuts the arch; stair HUD says "Origin Village"; desktop loads log repeated `THREE.WebGLRenderer: Texture marked for update but no image data found.` warnings (no errors).
5. **Polish:** woken beam flat rectangular column; hut wall plain plaster; mint-green boxy pedestal; rune effect outlines; arch edge-on in hero view; mobile toast wraps to three lines; stream/path crossing.

**Reviewer's recommendation:** **approve with minor fixes.** Required: hide the prompt in hero/benchmark views (m1, one-line fix). Recommended polish if time allows: vary the sanctuary paving, give the altar crystal facets/inner glow/sparkle, improve the cliff-wall texture resolution/paneling. "Would flip to 'approve' once the prompt leak is fixed; would flip to 'another focused pass needed' if the sanctuary base materials + bridge/stream/guard occlusion are judged below the premium bar (premium 8.4)."

**Follow-up commit (after the blind review):** `V3HUD.tsx` — `.pv-prompt` now also requires `!rt.hero`; `tests/e2e/v3.spec.ts` village test asserts the prompt is hidden in Benchmark and Sanctuary hero views and visible again back in Play. Re-verified: `npx tsc --noEmit` clean, `npm run lint` 0 errors, `npx vitest run` 185/185, `npx playwright test tests/e2e/v3.spec.ts` 4/4, live preview probe `{playPrompt: true, benchmarkPrompt: false, sanctuaryHeroPrompt: false, backToPlayPrompt: true, errors: []}`. The scorecard above is for the blind-reviewed build `c28fb52`; the follow-up commit changes only the HUD prompt condition and the E2E test (captures unaffected).

---

## 4. Verification

| Check | Result | Evidence |
|---|---|---|
| TypeScript | clean | `npx tsc --noEmit` |
| Lint | 0 errors, 20 pre-existing warnings | `npm run lint` |
| Build | static export, 8 routes (`/`, `/v2`, `/v2/a`, `/v2/b`, `/v2/c`, `/v3`, …) | `npm run build` |
| Unit tests | **185/185** across 11 files (new: stair walkable band on the outer half of the arc + cliff face out of bounds + district only on the terrace; tree fade — `blocked: []` at all six rune stations and the keeper, camera inside a tree hides it, far tree stays full size) | `npx vitest run` |
| E2E tests | **33/33** (v3 spec: village boot/walk/bell/Elder/view cycle; sanctuary runes → woken constellation + Keeper; **sanctuary camera: no tree covers the traveler at the six rune stations or the Keeper** (waits for the camera to settle: `camDist` 12–22 and `blocked` empty); mobile 390×844 in a touch context — real `touchscreen.tap` on USE keeps the dialogue open, toast below badge, toast/runes-chip no overlap, no horizontal overflow; gameplay spec: Skill Sanctuary rune teleports updated to the new rune positions) | `npx playwright test` |
| Console errors | none in any capture, test or perf run | scripts + E2E |
| Live walk probe | from (34.25, 13.93) holding `d` stops at (35.07, 13.35) on the flat cliff-foot ground, district stays village; stair-mid `d` blocked; stair-top `w` stays on the band | headless Chromium probe |
| Public preview | updated in place, verified 200 + headless Chromium `ready=true`, zero errors, badge M2-V3.3 | `pubcheck.mjs` |
| Prompt in hero views | hidden in Benchmark and Sanctuary hero, visible in Play (live preview probe `{playPrompt: true, benchmarkPrompt: false, sanctuaryHeroPrompt: false, backToPlayPrompt: true, errors: []}`); E2E asserts the same | `promptcheck.mjs` + `tests/e2e/v3.spec.ts` |
| Blind re-review | Subagent 28: **8.57 overall**, all three acceptance targets met (premium 8.5 borderline); recommendation approve with minor fixes | §3c, `renders/m2-v3/reviewer-rubric.md` |

---

## 5. Performance (SwiftShader software rasterizer — proxies only; real-GPU FPS unverified)

Measured on the shared device under light external CPU load (load average ~1.3 on 4 cores); frame times are proxies only.

| Case | Viewport | Ready | Asset load | Avg ms | p50 | p95 | Calls (main) | Tris | Tex | Geo |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| high-1080 (village play) | 1920×1080 | 2821 | 1875 | 432.3 | 449.4 | 810.1 | 85 (64) | 149,505 | 66 | 49 |
| medium-720 (`res=0.4`) | 1280×720 | 1790 | 1126 | 167.9 | 157.1 | 329.6 | 85 (64) | 147,297 | 66 | 49 |
| low-1080 | 1920×1080 | 2069 | 1374 | 258.2 | 250.8 | 484.6 | 46 (58) | 82,093 | 45 | 46 |
| low-720 (`res=0.4`) | 1280×720 | 1504 | 1100 | 105.0 | 97.8 | 202.9 | 46 (58) | 82,093 | 45 | 46 |
| mobile-low | 390×844 | 1538 | 717 | 59.4 | 53.6 | 112.4 | 43 (58) | 82,021 | 43 | 44 |
| mobile-high | 390×844 | 1485 | 1100 | 117.2 | 107.2 | 265.3 | 82 (64) | 149,433 | 64 | 48 |
| sanctuary-high | 1920×1080 | 3276 | 1824 | 375.4 | 349.8 | 953.3 | 90 (64) | 145,013 | 62 | 57 |
| sanctuary-low | 1920×1080 | 2270 | 1594 | 219.8 | 199.4 | 456.3 | 46 (58) | 77,413 | 42 | 43 |

| Budget | Target | M1-V3.2 | M2-V3 | M2-V3.1 | M2-V3.2 | **M2-V3.3** | Met |
|---|---|---:|---:|---:|---:|---:|---|
| High-tier draw calls | ≤ 120 | 79 | 81 (sanctuary 90) | 85 (sanctuary 84) | 85 (sanctuary 89) | **85** (sanctuary 90) | Yes |
| Low-tier draw calls | ≤ 70 | 42 | 44 (sanctuary low 38) | 46 (sanctuary low 40) | 46 (sanctuary low 45) | **46** (sanctuary low 46) | Yes |
| Triangles | ≤ 150k | 124.7k | 142.5k (low 78.7k) | 144.0k (low 79.3k) | 149.3k (low 81.9k) | **149.5k** (low 82.1k) | Yes (tight) |
| Textures | ≤ 120 | 62 | 63 (low 44) | 66 (low 45) | 66 (low 45) | **66** (low 45) | Yes |
| Initial JS gzip | ≤ 600 KB | 554.5 KB | 569.0 KB (16 files; A 259.9 KB, C 569.1 KB) | 573.1 KB (16 files; A 259.9 KB, C 569.1 KB) | 574.4 KB (16 files; A 259.9 KB, C 569.2 KB) | **576.5 KB** (16 files; A 259.9 KB, C 569.2 KB) | Yes |
| Load to ready (high) | ≤ 3 s | 2.56 s | 3.00 s | 3.03 s | 3.28 s | **2.82 s** (asset load 1.88 s) | Yes |
| Mobile 390×844 low frame avg | ≤ 100 ms | 46.0 ms | 53.2 ms | 58.9 ms | 87.4 ms | **59.4 ms** (p50 53.6, p95 112.4) | Yes |

The M2-V3.3 geometry changes (carved arch/altar plates, hut mullions, unified rune-stone cap) were kept to plain boxes and a non-shadow-casting `rune_plate` material so the high-tier triangle count stays under 150k (149,505 vs 149,297 in M2-V3.2); the new material adds one draw call on the sanctuary (90 high / 46 low). The perf run was taken under light load (load avg ~1.3), so the frame times are more representative than the M2-V3.2 run (which was under load avg 8–16); high-tier ready is 2.82 s (under the 3 s budget).

---

## 6. Renders (`renders/m2-v3/`; lossless PNGs in `~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m2-v3/`)

| File | What it shows |
|---|---|
| `village-bench.png` | 1920×1080 village benchmark framing, HUD on (M2-V3.3 badge, "Origin Village · HD-2D Hybrid", subline "bell · bridge", View: Benchmark, Compare) — whole bridge in frame, tower spire in frame |
| `village-play.png` | 1920×1080 ordinary play view (reworked bridge, calmer stream, herald in frame, sky strip) |
| `village-low.png`, `village-med.png` | Low tier 1920×1080 and medium tier 1280×720 |
| `village-mobile.png` | 390×844 village play view |
| `sanctuary-hero.png`, `sanctuary-hero-nohud.png` | 1920×1080 sanctuary hero framing (HUD on / off): blue-hour sky, arch with six carved lintel marks and star panels, hut at (51.2, −7.6) with paned windows, altar crystal with carved pedestal panels, three carved rune-stone variants with legible glyph plates, ring-mosaic paving, pixel-art rune effects (stone golem for Making), right-edge pine cluster, cloud sea, thin-lined constellation with faint stars |
| `sanctuary-woken.jpg` | Hero framing after all six runes: dithered volumetric beam, gold constellation, active rune effects, "Runes 6 / 6 · Woken" |
| `sanctuary-play.png` | Ordinary play view on the terrace (traveler, Keeper, rune ring, effects) |
| `sanctuary-rune.png`, `sanctuary-keeper.png` | Rune dialogue + toast; Keeper dialogue (Keeper and player clearly visible — the foreground pines fade out) |
| `sanctuary-stair.png` | Mid-stair vista: limestone treads, stone-block parapets with limestone caps, crisp stratified cliff face, village below |
| `sanctuary-mobile.jpg` | 390×844 sanctuary play view (arch, altar crystal, player, rune stones, hut roof; Tap USE, USE button, runes chip, touch hint) |
| `sanctuary-woken.png`, `mobile-sanctuary.png` | Low-tier captures written by the E2E suite (`tests/e2e/v3.spec.ts`) on every run |
| `sanctuary-low.png`, `sanctuary-med.png` | Sanctuary hero at low tier (rune sprites kept) and medium tier |
| `compare-village.jpg` | A · C · M2-V3.3 village benchmark framing stacked |
| `compare-sanctuary.jpg` | M2 Skill Sanctuary on the old M1-R pipeline vs M2-V3.3 (before / after) |
| `m2-v3-gameplay.mp4` | 33.6 s normal gameplay recording (1280×720, medium tier, SwiftShader): village walk, bell, Elder, stair vista, rune dialogue, six runes, woken beam, sanctuary hero — no tree clip |
| `perf.json`, `bundle.json` | Perf table above and bundle sizes |

---

## 7. Known limitations and open items

- **Blind re-review (Subagent 28): 8.57 overall, premium 8.5 (borderline), all targets met — approve with minor fixes (§3c).** Remaining majors per the reviewer: sanctuary base materials (paving 7.5, altar crystal 7.3, cliff walls 7.2, pines 7.8) and the village bridge/stream/guard-torch placement (7.6/7.4/7.5); the required one-line prompt fix is applied in the follow-up commit. Desktop loads still log a repeated `THREE.WebGLRenderer: Texture marked for update but no image data found.` warning (no errors).
- **Real-GPU frame rate unverified** on this GPU-less device; `?perf=1` overlay and `docs/m1-v3-hardware-verification.md` remain the hardware path. High-tier ready time is 2.82 s under light load; triangle count on high is 149.5k against the 150k budget (little headroom for further geometry).
- **Waterfall is on the west cliff face below the rim** (34.9, −10.11) → (33.16, −12.04), near-vertical with a stone lip, pool and spring rill; it is visible from the air/outside the sanctuary rather than in the hero framing, where the rim hides the fall itself.
- **Stair is still steep** — a spiral stair climbing a 13 m cliff; the walkable band is the outer half of the arc and the inner half is buried in the cliff, so the player cannot step onto the cliff face at the foot.
- **Blue-hour is a filter over the same V3 plates** (`sepia + hue-rotate` on the sky/cloud plates, cooler stage gradient, lerped lights/fog); there is no separate night plate. The tree shader adds a cool moonlit rim tint at blue hour.
- **Sanctuary hero framing differs from M2's** (`V3_HERO` at [13.2, 11.8, 23.6] → [-1.7, 3.2, -1.6], fov 38) so the whole bridge and the tower spire stay in frame with the V3 plates; the M2 `SANCTUARY_HERO_SHOT` constant is untouched for the old pipeline.
- **Constellation height lowered** from y 27.5–31 to y 20.8–23.6 and moved over the northern cloud sea so it is visible from the V3 play and hero cameras.
- **Rune stones are static slabs** in the merged set; the carved glyph plates pulse/brighten (`aLit`) and the pixel-art effects float above them. The arch's six lintel marks and the altar pedestal panels brighten as their runes are lit.
- **Mobile portrait sanctuary frame** shows the arch, altar crystal, player, rune stones and hut roof, but not the whole hut (the portrait horizontal fov cannot hold the player and the hut at once).
- **Village bridge/stream and rune plaque inset look** were not changed in M2-V3.3 (the village is untouched except the badge subline).
- **Audio not auditioned by ear**; the sanctuary score and rune SFX are verified by construction and unit tests.
- **Rune, Keeper and arch copy is placeholder** (as in M2).
- **No AI-generated assets**; all plates, textures, sprites and models are code- or script-authored.

---

## 8. Next steps

1. **Adam's decision on M2-V3.3** (PR #4 stays open; the Captain handles the merge after approval). The blind re-review (§3c) scored **8.57 overall / premium 8.5 — all targets met; approve with minor fixes**; the required prompt fix is applied in the follow-up commit. Remaining optional polish if another pass is wanted: sanctuary paving variation, altar crystal facets/glow, cliff-wall texture, village bridge/stream/guard-torch placement.
2. Hardware verification with `?perf=1` on a mid-range laptop and a phone (`docs/m1-v3-hardware-verification.md`).
3. Keep M2's old pipeline branch (`m2-skill-sanctuary`, PR #2) untouched.
