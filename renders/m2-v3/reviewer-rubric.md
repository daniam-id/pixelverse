# PIXELVERSE M2-V3.1 — Blind Visual Review Rubric

**Reviewer:** independent art director / visual reviewer (blind — no access to author reports, decisions, notes, or previous rubrics)
**Date:** 2026-12-27
**Build:** https://lid-grows-extension-sofa.trycloudflare.com/v3/ (branch `m2-v3-skill-sanctuary`, served `out/v3/index.html` byte-identical to the checkout)
**Scope:** one build, two locations — Origin Village (existing V3 benchmark) and Skill Sanctuary (east-cliff plateau) — on the "Art-First HD-2D Hybrid" (C + A) pipeline. Focused fix pass on M2-V3.

---

## §0 Materials inspected and method

### Captures inspected (lossless PNGs, `renders/PIXE-2/m2-v3/`)
- **Village:** `village-bench.png` (1920×1080), `village-play.png` (1920×1080), `village-low.png` (1920×1080, play view), `village-med.png` (1280×720, play view), `village-mobile.png` (390×844).
- **Sanctuary:** `sanctuary-hero.png` (1920×1080), `sanctuary-hero-nohud.png` (1920×1080), `sanctuary-woken.png`, `sanctuary-play.png`, `sanctuary-rune.png`, `sanctuary-keeper.png`, `sanctuary-stair.png` (all 1920×1080), `sanctuary-low.png` (1920×1080), `sanctuary-med.png` (1280×720), `sanctuary-mobile.png` (390×844).
- **Comparison sheets:** `compare-village.jpg` (A / C / M2-V3.1), `compare-sanctuary.jpg` (pre-V3 pipeline vs M2-V3.1).
- **Video:** `m2-v3-gameplay.mp4` (32.28 s, 1280×720, 25 fps, h264, medium tier, SwiftShader) — contact sheet at 2 s intervals plus full-res frames at 12.5–16.0 s (stair transition).
- **Telemetry:** `perf.json` (8 runs), `bundle.json` (v3 16 files, 1916.2 KB raw / 573.1 KB gzip; v2a 901.2/259.9; v2c 1906.3/569.1).
- **Baselines:** `m1-v2/final-a.png`, `final-c.png`; `m1-v3/v3-bench.png`, `v3-play.png`, `v3-mobile.png`, `v3-low.png`, `v3-med.png`.

### Crops inspected (2–4×, generated from the captures)
Sanctuary: arch, hut, altar + dais, front-left/right rune stones, Making/Light/Sound/Weather/Gravity rune effects (4× hero crops), paving, right-hand tree, constellation (un-woken and woken), spring/waterfall, rim stones, HUD top-left/top-right (hero, play, rune, woken), woken beam, dialogue boxes (Rune of Weather, Sanctuary Keeper), toasts, controls hint, stair/cliff, stair-side village. Village: bridge/stream, bench centre, inn, HUD. Mobile: top and bottom thirds of both locations.

### Live verification (headless Chromium 1260, Playwright 1.66.1, SwiftShader flags)
- **19 primary page loads** (results.json): 1280×720 high full flow; 1920×1080 high/medium/low × (sanctuary hero + perf, village benchmark, sanctuary play); 1280×720 medium/low × (sanctuary, benchmark); 1920×1080 high stateful flow; 390×844 DPR 2 touch flow; mobile perf; mobile DPR 1 captures.
- **6 follow-up loads** (followup.json): 1920 high/low hero with HUD, 1920 high play + rune dialogue, 1280 high dialogue/toast with long wait, 1280 medium stair arc (135°–170° + walk-up), mobile long-wait dialogue/toast.
- **3 village-play captures** (high 1920, low 1920, medium 1280), **6 rune-effect captures** (1280 high), **2 probes** (dialogue animation timeline; stair/cliff walk-off).
- **Checks:** HTTP status, `window.__pixelverse.ready === true`, console errors, page errors, failed requests, non-2xx responses, `getState()`, `stats()`, canvas resolution, HUD rects and pairwise overlaps, real `touchscreen.tap` on USE, live-vs-capture full-frame diffs (MAD, p95, % pixels > 16).
- **Source read only to drive the live build:** `src/game/v3/*` (debug API `window.__pixelverse`, selectors, rune/stair layout, HUD CSS), `src/game/world/sanctuary/layout.ts`, `src/game/world/terrain.ts`, `src/game/ui/ui.css`. No author reports, decisions log, notes, or previous rubrics were opened.
- **Note on M2-V3 evidence:** M2-V3 captures were not in the review packet (only M1-V2/M1-V3 baselines and the two compare sheets). §4 therefore compares against the M2-V3 scorecard given in the brief and the M1-V3.2 village baseline, and flags what cannot be attributed with certainty.

---

## §1 Scorecard

| # | Criterion | A (hand-painted 2D) | C (earlier hybrid 2.5D) | M1-V3.2 pipeline | M2-V3 | **M2-V3.1** | Δ vs M2-V3 |
|---|-----------|:---:|:---:|:---:|:---:|:---:|:---:|
| 1 | Material craftsmanship | — | — | 8.3 | 8.2 | **8.3** | +0.1 |
| 2 | Architectural detail | — | — | 8.5 | 8.4 | **8.4** | 0.0 |
| 3 | Composition | — | — | 8.7 | 8.4 | **8.4** | 0.0 |
| 4 | Character integration | — | — | 8.8 | 8.7 | **8.7** | 0.0 |
| 5 | Atmospheric depth | — | — | 8.8 | 8.7 | **8.7** | 0.0 |
| 6 | Original artistic identity | — | — | 9.0 | 8.9 | **8.9** | 0.0 |
| 7 | Gameplay appearance / cohesion | — | — | 8.5 | 8.2 | **8.4** | +0.2 |
| 8 | Overall premium feel | — | — | 8.6 | 8.3 | **8.4** | +0.1 |
| 9 | Would a player stop and admire it? | — | — | 8.9 | 8.7 | **8.7** | 0.0 |
| | **Overall (mean of 9)** | **8.4** | **7.1** | **8.68** | **8.61** | **8.54** | **−0.07** |

*A/C per-category scores were not provided in the brief; only their overall anchors (8.4 and 7.1) are shown.*

### Acceptance targets verdict
| Target | Result | Verdict |
|---|---|---|
| Overall ≥ 8.5 | **8.54** (+0.04) | **Met** (marginal) |
| No category below 8 | lowest **8.3** (material) | **Met** |
| Overall premium feel ≥ 8.5 | **8.4** (−0.1) | **Not met** |

### Comparison to the anchors
- **vs A (hand-painted 2D, 8.4): +0.14.** The build is clearly more ambitious and richer than A: 3D depth, golden-hour/blue-hour lighting, a second location, a full rune sequence with a constellation/beam payoff, and a polished HUD. A is more consistent in material quality; M2-V3.1's sanctuary has weaker assets (cliff, rune stones, spring) that A never has to show, but the village and the woken moment are well above A.
- **vs C (earlier hybrid 2.5D, 7.1): +1.44.** Not a close comparison: M2-V3.1 is far cleaner, more cohesive, better lit, and better composed than C's noisy textures and blobby trees.
- **vs M1-V3.2 pipeline (8.68): −0.14.** The village matches M1-V3.2 (same assets, same quality; see §5 diff 0.79 MAD on the bench). The two-location build sits slightly below the village-only benchmark because the sanctuary's weak assets (cliff/stair, rune stones, spring) and the hero's rune-effect overlaps pull material/composition/premium down.
- **vs M2-V3 (8.61): −0.07 on my scorecard.** The pass improves gameplay appearance (+0.2) and premium feel (+0.1) through HUD/mobile/flow fixes, but material, architecture, composition, character, atmosphere, identity and stop-and-admire are flat, and the sanctuary's core weaknesses (cliff/stair, rune stones) remain. The overall is effectively flat vs M2-V3.

---

## §2 Per-location and per-set-piece scores

### Location scores
| Location | Score | Summary |
|---|:---:|---|
| **Origin Village** | **8.7** | The strongest part of the build. Rich warm golden-hour village with the inn, bell pavilion, tower, elder's house, well, bridge/stream, six characters, flowers, trees, cloud sea and floating islands. Cohesive, detailed, atmospheric. Minor: bench framing crops the bridge at the bottom edge; badge copy says "Skill Sanctuary" on the village. |
| **Skill Sanctuary** | **8.1** | Strong hero/play/woken composition and atmosphere (arch, hut, altar/dais, paving, constellation, beam, blue-hour cloud sea, village visible below the cliff). Held back by the cliff/stair transition (blurry cliff, wooden ramp, walk-off/stuck bug, camera clip in video), flat purple rune stones with illegible white blob glyphs, the Making tile-ring effect, the flat spring slab, and the hero's rune-effect overlaps (Gravity behind the arch, Sound on the hut roof, Making/Light overlapping). |

### Per-set-piece scores
| Set piece | Score | Notes |
|---|:---:|---|
| Village — inn | 8.9 | Teal shingle roof with dormers, timber framing, stone base, lit windows, flower boxes, barrels, sign; best single asset. |
| Village — bell pavilion | 8.8 | Tiered teal roof, golden bell, banners, steps, lanterns, timber posts. |
| Village — stone tower | 8.6 | Block courses, balcony, conical roof, reads well behind the pavilion. |
| Village — elder's house | 8.6 | Terracotta roof, timber, lit window, chimney. |
| Village — well / signpost / fences / cart | 8.5 | Clean props, good scale and placement. |
| Village — bridge & stream | 8.4 | Stone bridge with railings and posts; stream is a blue band with foam, slightly flat; bridge cropped at the bottom edge in the bench shot. |
| Village — characters (traveler, elder, child, innkeeper, herald) | 8.8 | Crisp sprites, blob shadows, warm rim light, good scale and placement. |
| Village — trees / foliage / flowers | 8.7 | Painted billboards, varied species, grass tufts and flowers. |
| Village — sky / cloud sea / floating islands | 8.9 | Golden-hour plates, islands with waterfalls, warm haze, birds. |
| Sanctuary — arch | 8.5 | Block courses, keystone, banners, cyan plaque; the Gravity effect pokes out of the right pillar in the hero. |
| Sanctuary — hut | 8.4 | Blue conical roof with ribs, cream walls, wooden door, lit windows, chimney; walls are plain. |
| Sanctuary — altar & dais | 8.4 | Cyan crystal, pedestal, ring of stone blocks with posts; crystal is flat/simple in the hero, stronger when woken. |
| Sanctuary — rune stones (6) | **7.0** | Flat saturated purple slabs with grey panels; glyphs are 16×16 additive-blended sprites that blow out to white cloud-like blobs at hero/play distance; not distinguishable as six runes. |
| Sanctuary — rune effects | 7.9 avg | Light 8.4 (prism + colour fan reads well), Weather 8.2 (cloud in a dashed bubble; flat cream cloud, noisy ring), Gravity 8.2 (dark pearl + purple ring reads well, but half-hidden behind the arch in the hero), Motion 7.8 (ring of stones + core), Sound 7.8 (dotted rings + crystals, reads as floating tiles at distance), Making 7.0 (mostly a ring/cluster of 7×7 px square tiles; the assembled golem is brief and small). |
| Sanctuary — paving | 8.6 | Concentric ring mosaic + cobble tiles, per-stone tone, moss, cracks; one of the best sanctuary materials. |
| Sanctuary — rim stones / benches | 8.4 | Clean stone benches with dark outlines. |
| Sanctuary — lamp posts / lanterns / banners | 8.4 | Cyan lanterns, blue banners with gold diamonds, good accents. |
| Sanctuary — right-hand tree | 7.5 | Flat round canopy, cut off at the right edge; magenta/pink fringe on the canopy's left edge (edge chromatic aberration in the grade or texture edge); sits between the default camera and the keeper at (47.4, 3.6), blocking the altar/keeper. |
| Sanctuary — constellation | 8.5 | Subtle dark-teal lines + purple diamonds un-woken (near-invisible in play view); bright cyan/white and clear when woken. |
| Sanctuary — spring / waterfall | **6.5** | Flat tilted pale-cyan slab with streaks, cut off at the left edge; reads as a glass pane/ice slab, not a spring or waterfall; no basin or rock surround visible. |
| Sanctuary — stair / cliff | **6.5** | Cliff face is a huge (≈40% of frame) blurry, smeared low-detail texture with pixelated edges; stair is a steep wooden plank ramp, not stone steps; player can step off the ramp onto the cliff face and get stuck; video shows cliff-face walking and camera clipping into the cliff. |
| Sanctuary — grass / flowers / foreground | 8.4 | Tufts, small flowers, dark vignette; good on high/medium, sparser on low. |
| Sanctuary — sky / clouds / floating islands | 8.5 | Blue-hour plates, cloud sea, islands with tower/waterfalls; clouds are repetitive soft blobs compared to the village. |
| Sanctuary — keeper | 8.5 | Good sprite, but a recolour of the innkeeper (purple robe + cyan belt). |
| HUD / UI (both locations) | 8.6 | Clean, crisp, legible; no overlaps at 1280/1920/mobile; mobile layout wraps cleanly; badge copy mismatch on the village. |

---

## §3 Ranked defects

### Major

**M1. Stair/cliff transition: blurry cliff face + walk-off/stuck + camera clip.**
- *Evidence:* `sanctuary-stair.png`, live `s1920-high-stair.png`, `d1280-stair-150.png`, `stair-135…170.png`, `cliffwalk-1.png` / `cliffwalk-end.png`, and `m2-v3-gameplay.mp4` frames 13.5–15.5 s.
- *What is wrong:* (a) The cliff face is a huge, blurry, smeared brown/purple texture with pixelated edges occupying ~40% of the stair view — the single worst visual in the build, and a stark contrast to the crisp village beside it. (b) The stair is a steep wooden plank ramp with a wooden railing, not the stone stair the sanctuary's architecture implies. (c) The player can step off the ramp onto the cliff face: live probe from (34.25, 13.93) (r=17, village) holding `d` moved the player to (35.13, 13.05) (r=15.78), flipped the district to `sanctuary` ("Skill Sanctuary" / "Runes 0 / 6") while still on the cliff base, and the player got stuck there (no further movement). (d) The gameplay video shows the player walking on the cliff face at 13.5–15.0 s and the camera clipping into the cliff at 15.5 s (full-screen blurry cliff).
- *Root cause (source):* walkable ramp arc at r=17 with half-width 1.3 (r=15.7–18.3) overlaps the cliff ring (r=12.2–17.8); the stair mesh sits at r≈17, so the inner half of the walkable ramp is visually on the cliff. The camera-swing guard only applies when `p.y < SANCTUARY.y - 1.0`, so near the top the camera can enter the cliff.
- *Impact:* Major gameplay/visual defect on the only path between the two locations; directly caps premium feel and gameplay appearance.

**M2. Rune stones: flat purple slabs with illegible white blob glyphs.**
- *Evidence:* `s_runestone_left.png`, `s_runestones_right.png`, `s_play_chars.png`, `s1920-high-sanctuary-hero.png`, `rune_effects_sheet.jpg`.
- *What is wrong:* The six rune stones are the central objects of the new location, yet they read as flat, highly saturated purple boxes with grey panels. The glyphs (16×16 px, additive blending, 0.72 world units) blow out to white cloud-like splotches at hero/play distance; the six runes are not visually distinguishable. The purple is the most saturated element in the blue-hour palette and pulls the eye away from the altar crystal.
- *Impact:* Material and identity weakness at the heart of the sanctuary; the player relies on prompt text and effects, not the stones.

**M3. Hero composition: rune effects overlap architecture and each other.**
- *Evidence:* `hero_gravity.png` (dark pearl + purple ring poking out from behind the arch's right pillar at x≈530, y≈420), `hero_making.png` + `hero_light.png` (Making tile cluster overlapping the Light prism at x≈680–760, y≈380–470), `hero_hutroof.png` (Sound rings/crystals sitting on the hut roof at x≈1050–1130, y≈370–420), `hero_weather.png` (Weather bubble overlapping the pine tree at x≈1140–1420, y≈360–540), `s1920-high-sanctuary-hero.png`.
- *What is wrong:* In the hero shot the Gravity effect reads as a black blob stuck to the arch; the Making tiles and Light prism overlap; the Sound effect sits on the hut roof; the Weather bubble overlaps a pine. The first-glance read is "busy effects" rather than six clean, legible rune stations.
- *Impact:* Composition and stop-and-admire; the hero is the money shot and it is cluttered at the focal area.

### Minor

**m1. Making rune effect legibility.** `hero_making.png`, `rune_effects_sheet.jpg` (bottom-left). The self-assembling golem spends most of its 1.33 s cycle as a ring/cluster of 7×7 px square tiles; the assembled golem is brief and small. Reads as floating tiles/blocks, not a golem.

**m2. Spring/waterfall is a flat tilted cyan slab.** `s_spring.png`, `s1920-high-sanctuary-hero.png` (far left). Cut off at the left edge, reads as a glass pane/ice slab; no basin or rock surround visible.

**m3. Big right-hand tree: flat blob + magenta fringe + occludes keeper.** `s_right_tree.png` (pink/magenta fringe on the canopy's left edge), `s1920-high-woken.png` / `s1920-high-keeper.png` (tree at (54.5, 8.0) sits between the default camera and the keeper at (47.4, 3.6), blocking the altar/keeper; the tree is not in `V3_OCCLUDERS`).

**m4. Village bench framing crops the bridge.** `village-bench.png`, `s1920-high-village-bench.png` vs M1-V3.2 `v3-bench.png`. The M2-V3.1 bench camera pulls back/lower to show the bridge, but only the top railings are visible, cut by the bottom edge; M1-V3.2's tighter framing was cleaner.

**m5. HUD badge copy mismatch on the village.** `v_bench_hud_tl.png`, `v_hud_tl.png`, `m_vill_top.png`, `d1280-bell-toast2.png`. The badge reads "M2-V3.1 Skill Sanctuary · HD-2D Hybrid" on the Origin Village screen; on the stair the title says "Origin Village" while the badge says "Skill Sanctuary". It is a build label, but it reads as a location mismatch.

**m6. Stair district label.** `sanctuary-stair.png`, `d1280-stair-150.png`, `stair-135…170.png`. The HUD title says "Origin Village" while on the stair leading to the sanctuary (district = village at r=17), then flips to "Skill Sanctuary" when the player steps onto the cliff face (r≤16.5). The label transition is tied to the cliff radius, not the stair/terrace.

### Polish

**p1. Rune effect noise / flat cloud.** Weather's cloud is a flat cream blob inside a noisy dashed ring; Sound and Motion read as generic rings with cores at a glance (`hero_weather.png`, `hero_sound.png`, `rune_effects_sheet.jpg`).

**p2. Sanctuary clouds are repetitive/flat.** Big soft blobs compared to the village's cloud sea; the sanctuary is noticeably desaturated (mean saturation 0.348 vs village 0.483; mean luminance 0.409 vs 0.495) — intentional blue hour, but the flat purple stones and grey paving make the mid-frame feel slightly washed.

**p3. Constellation lines are thin/dark un-woken.** 1–2 px dark teal on blue sky; near-invisible in the play view, good when woken (`s_constellation.png`, `s_woken_constellation.png`).

**p4. Keeper is a recolour of the innkeeper.** Purple robe + cyan belt; a unique silhouette/hat would strengthen the sanctuary's identity.

**p5. Mobile canvas renders at 195×422 on DPR 2** (0.5 CSS px scale, 0.25× physical pixels). The pixel-art look is preserved, but fine details (rune glyphs, small props) are very low-res on phones (`m390-sanctuary-perf.png` shows "390×844 @2x · render 195×422").

**p6. Console warnings (benign).** 65× "THREE.WebGLRenderer: Texture marked for update but no image data found." and 19× "THREE.Clock: This module has been deprecated." No errors.

---

## §4 What improved vs M2-V3 and what regressed

*M2-V3 captures were not in the packet; this section compares against the M2-V3 scorecard in the brief and the M1-V3.2 village baseline, and flags what cannot be attributed with certainty.*

### Improved
- **Gameplay appearance / cohesion (8.2 → 8.4).** The full loop works end-to-end on desktop and mobile: WASD + click-to-walk, E/USE interact, bell, elder/sign/keeper/arch dialogues, six runes → constellation → woken beam, view cycle (Play/Benchmark/Sanctuary), sound toggle, Compare link. Mobile has a real 72×72 USE button, a clean portrait layout, and a real `touchscreen.tap` opens the dialogue, keeps it open, and closes via the Close button. HUD overlaps are fixed: 1280×720 toast sits 17.3 px below the badge and clear of the runes chip; mobile sanctuary toast sits 25.4 px below the runes chip; prompt sits 38 px above USE; dialogue hides prompt/USE and does not overlap toast/actions; perf overlay clears the HUD at 1920 and mobile.
- **Premium feel (8.3 → 8.4).** Cleaner HUD/mobile presentation, no overlap bugs, crisp dialogue/toast/controls UI, and a strong woken payoff (beam + bright constellation).
- **Material (8.2 → 8.3, marginal).** The sanctuary's paving (concentric ring mosaic + cobble), arch, hut, altar/dais, rim stones, lanterns, banners, grass/flowers and blue-hour sky are solid; the village remains at M1-V3.2 quality.

### Flat
- **Architecture (8.4), composition (8.4), character (8.7), atmosphere (8.7), identity (8.9), stop-and-admire (8.7).** The sanctuary's core set pieces and the village are unchanged in quality; the hero's rune-effect overlaps and the stair/cliff remain.

### Regressed / new issues
- **Village bench framing:** the camera pulls back/lower to include the bridge, but the bridge is cropped at the bottom edge (only the top railings visible) — slightly weaker than M1-V3.2's tighter `v3-bench.png` framing.
- **Badge copy:** "Skill Sanctuary · HD-2D Hybrid" now appears on the Origin Village screen and on the stair (where the title says "Origin Village").
- **Stair/cliff walk-off + camera clip:** confirmed live and in the gameplay video; cannot tell from the packet whether this existed in M2-V3 or was introduced by the stair/cliff changes in this pass, but it is present in M2-V3.1 and must be fixed.

---

## §5 Live verification summary

### HTTP, readiness, errors
- **All page loads:** HTTP **200**, `window.__pixelverse.ready === true`, **0 console errors, 0 page errors, 0 failed requests, 0 non-2xx responses** (19 primary + 6 follow-up + 3 village-play + 6 rune captures + 2 probes).
- **Console warnings only:** 65× "THREE.WebGLRenderer: Texture marked for update but no image data found." and 19× "THREE.Clock: This module has been deprecated." (benign).
- **Served build matches the checkout:** live `/v3/` HTML is byte-identical to `out/v3/index.html` (7079 bytes, diff exit 0).

### Flows exercised
- **Desktop 1280×720 high:** boot (village play), WASD walk (moved 1.48 u), click-to-walk (moved 1.66 u), bell prompt + ring (`bellRung: true`, toast "The bell rings out across the valley."), elder dialogue ("Village Elder"), sign ("Village Green"), well toast, teleport to sanctuary (district `sanctuary`, prompt "Touch the Rune of Weather"), rune-weather dialogue + toast + `runesLit: ["rune-weather"]`, all six runes lit in sequence (each dialogue title + toast correct), `sanctuaryWoken: true`, toast "The Sanctuary wakes — the constellation is complete.", keeper dialogue ("Sanctuary Keeper"), arch plaque ("The Ruined Arch"), stair arc 135°–170° + walk-up, view cycle (Play → Benchmark → Sanctuary → Play; `heroShot` null → green → sanctuary → null), sound toggle (Sound on → Sound off/muted true → Sound on/muted false), Compare link (`/v2/`, display flex), `?hud=0` (UI absent), `?res=0.4` (canvas 512×288 at 1280×720).
- **1920×1080 high/medium/low:** sanctuary hero + perf overlay, village benchmark, sanctuary play; `?shot=sanctuary|benchmark`, `?quality=low|medium|high`, `?perf=1` all work. Perf overlay text/rect correct ("M2-V3.1 perf · high tier · sanctuary", 1920×1080 @1x · render 960×540); no overlap with hint/actions.
- **1920×1080 high stateful:** play at (44, 7.8), rune-weather dialogue, all six runes, woken at keeper position, keeper dialogue, stair at (29.28, 8.5).
- **Mobile 390×844 DPR 2 touch:** layout (loc 10..210.7, actions 280.5..380, badge 10..274.5, runes 10..104.3, prompt 65.3..324.7 y 673..712, USE 302..374 y 750..822, Compare hidden, hint hidden, coarse pointer true); real `touchscreen.tap` on USE → dialogue "Rune of Weather" opens, stays open after 900 ms, `runesLit: ["rune-weather"]`, `audioUnlocked: true`; tap Close → dialogue closes; second rune via USE → toast + dialogue; mobile perf overlay (10..368.8, y 631.7..748) clears HUD; DPR 1 captures for diff.
- **Stair/cliff probe:** teleport (34.25, 13.93) r=17 village → hold `d` → player moves to (35.13, 13.05) r=15.78, district flips to `sanctuary`, player stuck (no further movement); camera stays outside (r≈25) at the bottom; video shows cliff-face walking (13.5–15.0 s) and camera clipping into the cliff (15.5 s).

### HUD overlap / occlusion results (no overlaps found)
| Viewport | Pair | Result |
|---|---|---|
| 1280×720 | toast (y 138–176) vs badge (y 87.1–120.7) | clear, 17.3 px gap |
| 1280×720 | toast (x 441.5–838.5) vs runes (x 20–111.8) | no horizontal overlap |
| 1280×720 | prompt (x 512–768, y 582–624) vs hint (x 20–328, y 633.5–702) | clear |
| 1280×720 | dialogue vs hint | hint hidden when dialogue open |
| 1280×720 | dialogue (y 505.8–698) vs toast (y 138–176) / actions (y 18–62) | clear |
| 1920×1080 | toast (y 84–122, x 761.5–1158.5) vs badge (x 20–490.7) / runes (x 20–111.8) | clear |
| 1920×1080 | perf (x 1546.8–1908, y 961.8–1068) vs hint / actions | clear |
| 390×844 | badge (bottom 109.6) vs runes (top 117.6) | 8 px gap |
| 390×844 | runes (bottom 146.6) vs toast (top 172) | 25.4 px gap |
| 390×844 | prompt (bottom 712) vs USE (top 750) | 38 px gap |
| 390×844 | toast (bottom 232) vs dialogue (top 604.2) | clear |
| 390×844 | dialogue vs USE / prompt | hidden when dialogue open |
| 390×844 | perf (bottom 748) vs USE (top 750) | 2 px gap (hero mode hides USE) |

### Live-vs-capture full-frame diffs
Per-pixel mean absolute RGB difference; MAD = mean over pixels; p95 = 95th percentile; %>16 = share of pixels with mean abs diff > 16.

| Pair | MAD | p95 | % > 16 | Reading |
|---|---:|---:|---:|---|
| village-play (1920 high) | 0.18 | 0.33 | 0.18% | Near-perfect match |
| village-bench (1920 high) | 0.79 | 1.67 | 1.30% | Near-perfect match |
| village-low (1920 low, play) | 0.70 | 1.33 | 0.89% | Near-perfect match |
| sanctuary-hero (1920 high, HUD) | 1.54 | 3.00 | 2.16% | Near-perfect match (animated effects only) |
| sanctuary-hero-nohud (1920 high) | 2.71 | 12.67 | 4.24% | Good match (animated effects/water/particles) |
| sanctuary-low (1920 low, HUD) | 0.50 | 0.67 | 0.65% | Near-perfect match |
| sanctuary-med (1280 medium, HUD) | 5.02 | 24.33 | 7.77% | Good match (animation timing) |
| village-med (1280 medium, play) | 6.28 | 31.33 | 9.82% | Good match (animation timing) |
| sanctuary-stair (1920 high) | 14.44 | 64.00 | 26.25% | Same framing; diff is animated village (smoke/water/characters/clouds) + slight camera settle |
| village-mobile (390 dpr1) | 9.57 | 50.00 | 19.53% | Same layout; small camera settle difference |
| sanctuary-mobile (390 dpr1) | 23.16 | 81.33 | 46.81% | Same scene/layout; capture's player stands in front of the stone, live teleport put player inside the stone (camera shifted ~1 u) |
| sanctuary-play (1920 high) | 30.19 | 89.67 | 61.74% | Same scene/state; capture player ≈ (44, 7.2), live (44, 7.8) → whole-frame camera shift |
| sanctuary-rune (1920 high) | 26.43 | 91.67 | 50.95% | Same dialogue/toast/state; camera shift as above |
| sanctuary-woken (1920 high) | 39.15 | 104.33 | 73.55% | Same woken state; capture player ≈ (46.5, 4.5), live at keeper (47.4, 3.6) → tree blocks center in live |
| sanctuary-keeper (1920 high) | 25.92 | 94.33 | 48.20% | Same dialogue/state; camera shift as above |

**Interpretation:** the served build matches the evidence. The hero, bench, low, medium and village-play captures diff at MAD 0.18–6.28 (≤ 2.2% > 16 for the static hero/bench/low/play pairs). The stateful sanctuary captures (play/rune/woken/keeper/mobile) reproduce the same state, dialogue, toast, runes and scene, but the capture's exact player position is not recorded, so the camera framing shifts and inflates the full-frame diff; the side-by-side comparisons confirm the content matches. Note: `village-low.png` and `village-med.png` are **play-view** captures (not benchmark), which is why the initial bench comparison was invalid; the corrected play-view diffs are 0.70 and 6.28.

### Stats vs perf.json
- **High sanctuary (1920):** calls 84, tris 139,475, tex 59, geo 53 — exact match to `perf.json` sanctuary-high.
- **Low sanctuary (1920):** calls 40, tris 74,591, tex 39, geo 39 — exact match to `perf.json` sanctuary-low.
- **High benchmark (1920):** calls 84, tris 143,959, tex 64, geo 48 vs perf.json high-1080 calls 85, tris 143,961, tex 66, geo 49 (within 1 call / 2 tris).
- **Medium benchmark (1920):** calls 84, tris 141,751, tex 64, geo 48 vs perf.json medium-720 calls 85, tris 141,753, tex 65, geo 49.
- **Mobile high:** calls 82, tris 143,889, tex 62, geo 47 vs perf.json mobile-high calls 82, tris 143,889, tex 63, geo 47.
- **Canvas resolution:** 960×540 at 1920×1080 (0.5 dpr), 640×360 at 1280×720, 195×422 at 390×844 DPR 2; `?res=0.4` gives 512×288 at 1280×720.
- **Headless timing note:** the `pv-rise` entrance animation (0.16 s) stays at opacity 0 for ~1–2 s under SwiftShader at 2–6 fps (probe: opacity 0 at 173/332 ms, 1 at 2064 ms); dialogue/toast render correctly once the animation runs. This is a headless performance artifact, not a real-hardware defect.

---

## §6 Recommendation

### **Another focused pass needed** (small, targeted scope)

The build is close: overall **8.54** meets the ≥ 8.5 bar, no category is below 8, the village is at M1-V3.2 quality, the sanctuary hero/play/woken are strong, and the HUD/mobile/flow fixes are real and verified. But **overall premium feel is 8.4 (target ≥ 8.5)**, and two of the three major defects sit in the most visible places: the stair/cliff transition (the only path between the two locations) and the six rune stones (the central objects of the new location). This is not a pipeline problem — it is a bounded asset/level fix.

### What would flip it to approve
1. **Fix the stair/cliff (M1):** replace the blurry cliff texture with crisp, hand-painted rock strata matching the pixel-art language; make the stair read as stone steps (or a clearly stone-built ramp) consistent with the sanctuary; keep the player on the stair (block stepping off the ramp onto the cliff, or widen the stair mesh to cover the walkable ramp); fix the district trigger so "Skill Sanctuary" only appears on the terrace; prevent the camera from entering the cliff near the top (extend the camera-swing guard to the full ramp height / add the cliff to the occluders).
2. **Fix the rune stones (M2):** carved stone material (not flat saturated purple), larger/clearer distinct glyphs (less additive blow-out, readable at hero/play distance), and a palette that sits in the blue-hour scene rather than jumping out of it.
3. **Clean up the hero staging (M3):** move the Gravity rune out from behind the arch (or adjust the hero camera/arch position) so it does not read as a black blob on the pillar; separate the Making tiles and Light prism; move the Sound effect off the hut roof; keep the Weather bubble clear of the pine.
4. **Minor fixes:** make the Making effect read as a golem for longer (or as a clearer assembling figure); give the spring a basin/rock surround and a readable waterfall; fix the tree's magenta fringe and add the big tree to the occluders; restore the village bench framing so the bridge is not cut by the bottom edge; fix the badge copy on the village (and the stair title/badge consistency); consider a unique keeper silhouette.

If items 1–3 land, premium feel should move to ~8.6–8.7 and the overall to ~8.65–8.75, clearing all three acceptance targets with margin. If only the minor items land and the cliff/rune stones stay as they are, the build remains at ~8.5 overall with premium at ~8.4 — a "good, not yet premium" result.
