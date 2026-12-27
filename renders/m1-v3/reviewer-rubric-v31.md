# PIXELVERSE — M1-V3.1 "Art-First HD-2D Hybrid" Independent Blind Visual Review

**Reviewer:** Independent blind art director / visual reviewer — did not build this, no stake in the approach, did not read the previous V3 review (`reviewer-rubric-v3.md`).
**Date:** 2026-12-27 (Asia/Jakarta).
**Scope:** M1-V3.1 hybrid (handcrafted 3D set + painted sky/cloud plates + painted pixel-art trees/foreground + 2D characters), scored on the same nine criteria and against the same baselines as the M1-V2 rubric: **A (hand-painted 2D) = 8.4**, **C (earlier hybrid) = 7.1**.

---

## 0. Materials inspected and method

- **M1-V2 rubric and baselines:** `renders/PIXE-2/m1-v2/reviewer-rubric.md` (nine criteria, A = 8.4 / B = 6.3 / C = 7.1), `clean-a.png`, `clean-c.png`, `final-a.png`, `final-c.png`.
- **V3.1 captures (1920×1080 unless noted):** `v3-bench.png` (benchmark framing, HUD on), `v3-play.png` (ordinary play view), `v3-prompt.png`, `v3-bell.png`, `v3-dialogue.png`, `v3-low.png` (low tier, benchmark framing), `v3-med.png` (1280×720 medium tier, benchmark framing), `v3-mobile-bench.png` / `v3-mobile.png` (390×844), `compare-a-c-v3.jpg`, `compare-a-v3-play.jpg`, `v3-crops.jpg`.
- **Detail crops at 2–4×** (PIL/LANCZOS, saved in `~/.capy/work/review-v3/crops/`): sky/islands/cloud sea left and right, windmill island, cloud-sea horizon, pavilion + bell, signpost + bench, well, inn (full + right gable/roof edge), elder's house roof, tower, left tree/house, purple rocks, foreground corners, HUD, play-view ground left/right, play-view traveler/herald, play-view top left/right, prompt/bell/dialogue traveler + elder area, mobile header/bottom, live mobile bottom, sprite sheets (`herald`, `traveler`, `elder`), v3 plates (`sky.png`, `clouds.png`, `fore.png`), textures (`flower_tuft`, `grass_tuft`).
- **Recording:** `v3-gameplay.mp4` (17.7 s, 1280×720, 25 fps, medium tier, SwiftShader) — 1 fps contact sheet + full-res frames at 2.5, 5, 8, 9, 11, 12, 14, 16, 17.5 s.
- **Performance/bundle:** `v3-perf.json`, `v3-bundle.json`.
- **Live build (headless Chromium, Playwright, SwiftShader):** `https://lid-grows-extension-sofa.trycloudflare.com/v3/` at 1280×720 and 1920×1080 (high), 390×844 (mobile, DPR 2), `?quality=low`, `?quality=medium`, `?shot=benchmark`. Verified: HTTP 200, canvas renders, console errors, WASD, click-to-walk, E at bell (prompt + toast), E at Elder (dialogue + close), orbit drag, wheel zoom, benchmark toggle, mobile layout/overflow/USE, quality tiers, and pixel-diff against the captures. Also teleported around the Elder and orbited to both yaw clamps to check visibility.
- **Source read for context only (not for scoring):** `src/game/v3/layout.ts`, `SceneV3.tsx`, `V3Game.tsx`, `V3HUD.tsx`, `V3Sprite.tsx`, `V3Foliage.tsx`, `v3.css`, `src/game/v2/input.ts`, `src/game/characters/spriteData.ts`, `public/assets/sprites/manifest.json`.

**Caveats:**
1. **No GPU on this device.** All live runs and the recording are SwiftShader software rendering. Real-GPU frame rate and image quality are unverified.
2. **Live build matches the captures.** Pixel diff at 1920×1080: `v3-bench.png` vs live benchmark mean abs diff 0.93 (1.7% pixels >24), `v3-play.png` vs live play 1.79 (3.1% >24), `v3-low.png` vs live low 0.08 (0.1% >24). Differences are animation/time-dependent (fireflies, smoke, bell, idle frames). The captures are current and faithful.
3. **Shared assets:** the HUD, prompts, dialogue box, toast, and character sprite library are shared with M1-V2; differences scored below are V3.1 pipeline/art differences.

---

## 1. Scorecard (0–10)

| Criterion | V3.1 | A (2D baseline) | C (hybrid baseline) |
|---|---:|---:|---:|
| Material craftsmanship | **8.3** | 8.0 | 6.5 |
| Architectural detail | **8.5** | 8.5 | 7.5 |
| Composition | **8.6** | 9.0 | 7.5 |
| Character integration | **8.5** | 8.5 | 5.5 |
| Atmospheric depth | **8.7** | 8.0 | 7.5 |
| Original artistic identity | **8.7** | 8.5 | 8.0 |
| Gameplay appearance / cohesion | **8.5** | 8.0 | 6.5 |
| Overall premium feel | **8.5** | 8.5 | 7.0 |
| Would a player stop and admire the world | **8.7** | 8.5 | 7.5 |
| **Average** | **8.56** | **8.4** | **7.1** |

**One-line rationale per criterion:**

- **Material craftsmanship (8.3).** Clean, cohesive textures across the 3D set (flagstone plaza, dirt paths, grass, teal/orange roof tiles, timber, plaster, stone, lit windows, wavy banners) plus A-quality painted pixel-art trees, foreground grass/flowers/lamp, and a much richer cloud sea; held back by flat saturated purple rocks, soft dark-green moss/shadow blotches on the play-view ground, a flat/blocky big left tree canopy, and repetitive scalloped cloud ovals.
- **Architectural detail (8.5).** Rich 3D set that now holds up from other angles: inn (dormers, timber, lit windows, balcony, flower boxes, chimney, stone base, barrels/crates, flowerbed, textured right gable), bell pavilion (hipped teal roof, finials, posts, flared golden bell with dark rim/clapper, banners, lanterns, steps, chest), elder's house (shingle roof, dormer, shuttered lit window, flower box, chimney), tower (conical roof, corbels, railing, clean bricks), hipped-roof well, arrow-board signpost, backrest bench, rune stone, lamps, fences, cart; tower still squat/plain, elder's roof a large flat orange area, well simpler than A's.
- **Composition (8.6).** Benchmark framing is a balanced, deep 3/4 diorama postcard — sky/clouds/islands top third, village middle, plaza/foreground bottom; bell pavilion center, inn right, elder's house + tower left, well left, trees framing; play view is well framed (player center, village framed, sky visible). Below A's 9.0 because the Elder is hidden behind the pavilion in the hero shot, the inn is cut at the right edge, the herald dominates the bottom center of the play view, and the traveler is occluded by the signpost at the bell spot.
- **Character integration (8.5).** C's washed-out traveler halo is fixed: the traveler is crisp, saturated, warm-rimmed, with a contact shadow and 4-direction walk animations (verified in the recording); NPCs (child, keeper, herald, elder) are crisp and pick up warm lantern light; y-sorting/occlusion works. Held back by the Elder being hidden behind the pavilion in the hero shot and from the default camera/dialogue angle, the herald's odd/dominant red-cape + white-axe + banner design in the play-view foreground, and the traveler being hidden behind the signpost at the bell spot.
- **Atmospheric depth (8.7).** Big step up from both baselines: smooth purple-to-orange dusk sky with soft bokeh dots, rich cream/peach cloud sea with a hazy mountain ridge and no hard seam, painted floating islands (windmill island, cottage island, right islands, jagged undersides, waterfalls), painted tree billboards, foreground grass/lamp plate, fog/haze, warm lantern pools, bloom, fireflies/pollen, chimney smoke. Minor: repetitive cloud scallops and thin rope-like waterfalls.
- **Original artistic identity (8.7).** "A village above the clouds" is fully expressed in a unified HD-2D image — dusk sky, windmill island, cloud sea, teal roofs, warm windows, rune banners, golden bell, painted trees/foreground, 3D handcrafted set — and the identity now holds in the play view and from other camera angles, not only the hero shot.
- **Gameplay appearance / cohesion (8.5).** Ordinary gameplay (17.7 s recording + live) is cohesive and immersive: follow camera shows the sky/clouds, clean ground, painted trees, crisp characters, warm lighting, matching HUD/prompts/toast/dialogue; bell swing, toast, dialogue, orbit/zoom, click-to-walk, and benchmark toggle all work; mobile fills the screen with no overflow. Held back by the herald foreground at the start, traveler behind the signpost at the bell, Elder hidden when talking, ground blotches, mobile autumn-tree blob and toast/badge overlap, and low SwiftShader fps (unverified on GPU).
- **Overall premium feel (8.5).** Reads as a polished HD-2D indie game: the benchmark shot is a genuine postcard, the play view is cohesive, the HUD/prompts/dialogue are clean, the characters are crisp, and the lighting/atmosphere are warm and rich. The remaining defects are noticeable on inspection but do not break the premium impression; meets the 8.5 threshold at the line.
- **Would a player stop and admire the world (8.7).** Yes — the benchmark shot (sky, cloud sea, windmill island, village, bell pavilion, inn, tower, warm windows, painted trees, foreground grass) is a genuine postcard, and the play view is attractive in motion; the hidden Elder, purple rocks, and ground blotches are minor at first glance.

---

## 2. Acceptance targets

| Target | Requirement | V3.1 | Status |
|---|---|---|---|
| Overall average | ≥ 8.5 | **8.56** | **Met (narrowly, +0.06)** |
| No individual category below 8 | all nine ≥ 8.0 | lowest **8.3** (Material craftsmanship) | **Met** |
| Overall premium feel | ≥ 8.5 | **8.5** | **Met (at threshold)** |

The target is met, but only narrowly: Material craftsmanship (8.3) and Overall premium feel (8.5) are the binding scores. The defects in §4 (especially the hidden Elder, the herald foreground, the purple rocks/ground blotches, and the mobile autumn-tree blob/toast overlap) are the ones that would pull the average back below 8.5 if not fixed.

---

## 3. Verdict answers

**(a) Does V3.1 match or exceed A's artistic quality while retaining meaningful spatial depth and interactive exploration?**
**Yes, broadly.** V3.1 matches A's artistic quality (8.56 vs 8.4) and exceeds it in atmospheric depth (8.7 vs 8.0), cloud sea/sky, character animation/lighting (4-direction walk, warm pickup, no halo), and gameplay cohesion (8.5 vs 8.0), while retaining real 3D depth, orbit drag (yaw 0.425–1.145 rad, pitch 0.22–0.72), wheel zoom (distance 13–24), WASD, click-to-walk, y-sorted occlusion, and interactive bell/well/sign/NPC prompts. It is slightly behind A in dense hand-painted building ornament and has placement/composition issues (Elder hidden, herald foreground, purple rocks, ground blotches), but the overall artistic level matches A.

**(b) Is it cohesive during ordinary gameplay, not only staged screenshots?**
**Yes.** The 17.7 s gameplay recording and live play show a cohesive follow-camera view: sky/clouds/islands visible at the top, clean flagstone/dirt/grass ground, painted trees, crisp characters, warm lantern pools, and matching HUD/prompts/toast/dialogue. The bell swings and toasts, the Elder dialogue opens/closes, the benchmark toggle works, and the camera orbit/zoom holds the plates together. The gameplay cohesion issues are localized: the herald stands large at the bottom center at the start, the traveler is hidden behind the signpost at the bell spot, the Elder is occluded by the pavilion when talking from the south, the ground has soft dark-green blotches, and on mobile the autumn tree clips into the bottom-left and the toast overlaps the badge.

**(c) Is desktop composition excellent?**
**Yes.** The benchmark framing is excellent: a balanced 3/4 diorama with a clear focal hierarchy (bell pavilion center, inn right, elder's house + tower left, well left, trees framing, windmill island and cloud sea above, foreground grass/lamp below) and real depth. The play view is very good (player centered, village framed, sky visible, clean ground) with minor foreground issues (herald at bottom center, signpost occlusion at the bell, ground blotches).

**(d) Is mobile composition excellent?**
**Good but not excellent.** The portrait layout fills the screen, has no horizontal overflow (scrollWidth 390 = innerWidth), wraps the badge/subtitle cleanly without truncation, fits "Benchmark view" + "Sound on" in the header (Compare hidden intentionally at ≤720 px), shows a 72×72 USE button, and the mobile benchmark framing is strong. But the mobile play view has the foreground autumn tree clipping into the bottom-left as a large yellow blob (portrait camera distance 1.32× puts the camera next to the autumn tree at (13.8, 13.4)), the herald dominates the bottom center, the toast overlaps the badge, and the traveler is occluded by the signpost at the bell.

**(e) Is the C + A hybrid direction viable, or should the project fall back to fixed-camera 2D?**
**Viable — continue the C + A hybrid; do not fall back to fixed-camera 2D.** V3.1 demonstrates that A's painted art (sky, clouds, islands, trees, foreground, characters) integrates with the 3D set and camera freedom: the halo is fixed, the bell/signpost/well/inn gable are fixed, the ground is calmed, the cloud sea is rich, the trees/foreground are A-quality, and draw calls dropped from C's 403 to 79 (124.7k triangles, 62 textures, 554 KB gzip JS+assets). It matches A's artistic quality while retaining spatial depth and interactive exploration. Fix the remaining defects in §4 and verify real-GPU performance before full production; fall back to fixed-camera 2D only if the product explicitly wants a fixed-camera 2D adventure.

---

## 4. Remaining defects ranked by visual impact

1. **Village Elder is hidden behind the bell pavilion (highest impact).** In `v3-bench.png` the Elder is not visible at all (area left of the pavilion, x≈620–800, y≈520–760: only rune stone, bench, pavilion post); in `v3-dialogue.png` (x≈780–1120, y≈380–720) only a sliver of blue robe shows behind the pavilion post; in the recording (t≈11–14 s) and live (`desktop-elder-dialogue.png`, `t_14.png`) the "Talk to the Village Elder" prompt triggers while the Elder is occluded. The Elder is only visible from the west/north-west (live `elder-west.png`, `elder-yawmin.png`). The Elder is at (-3.4, -2.2), inside the pavilion's footprint (pavilion at (-2.2, -0.9), collider r=2.35), and the default camera is always south-east. Impact: a main NPC is missing from the hero shot and from the dialogue moment.
2. **Mobile play view: foreground autumn tree clips into the camera as a large yellow blob.** `v3-mobile.png` and live `mobile-play.png` bottom-left (x≈0–180, y≈770–844 CSS): a huge yellow/cream pixelated shape with white edges. Caused by the portrait camera distance (17 × 1.32 = 22.4) placing the camera at ≈(16.7, 15.9), right next to the autumn foreground tree at (13.8, 13.4). Impact: mobile play composition.
3. **Herald (red-caped NPC with white axe + red banner) dominates the bottom center of the play view.** `v3-play.png` (x≈820–1100, y≈760–1080), live `desktop-play-1920.png`, `mobile-play.png` (x≈160–230, y≈520–660 CSS), recording 2–6 s. The herald at (7.4, 6.6) stands between the camera and the player start (1.4, 0.6), cut off at the legs, with a large white axe blade and red banner; it competes with the player character and is the most prominent thing in the lower half of the play view. Impact: play-view composition/cohesion.
4. **Traveler occluded by the signpost at the bell interaction spot.** `v3-prompt.png`, `v3-bell.png`, `v3-dialogue.png` (traveler at x≈880–1000, y≈480–660 mostly hidden behind the signpost), live `desktop-bell-toast.png`, `mobile-bell-prompt.png`. The bell interactable center (-2.2, 0.4) is right behind the signpost (-0.6, 3.6) from the default camera. Impact: the prompt/bell/dialogue evidence captures and the bell interaction moment.
5. **Dark green moss/shadow blotches on the ground in the play view.** `v3-play.png` bottom-left (x≈0–500, y≈850–1080) and bottom-right (x≈1450–1920, y≈850–1080), live `desktop-play-1920.png`, recording frames. Soft, muddy dark-green patches on the dirt/grass that read as stains next to the crisp tufts. Impact: material/cohesion in ordinary gameplay.
6. **Purple rocks are flat, saturated purple blobs.** `v3-bench.png` (x≈180–460, y≈620–820, left of the well), `v3-play.png` bottom-left (x≈0–160, y≈780–880), live `desktop-play-1920.png`. Inconsistent with the warm stone palette; read as flat placeholder blobs. Impact: material craftsmanship.
7. **Mobile toast overlaps the badge.** Live `mobile-bell-toast.png`: the toast "The bell rings out across the valley." sits at top center (x≈100–290, y≈65–110 CSS) and covers the badge text "Art-First HD-2D Hybrid / Handcrafted 3D · painted plates · pixel art". Impact: mobile HUD.
8. **Big left tree canopy is flat/blocky.** `v3-bench.png` (x≈0–350, y≈380–760), `v3-play.png` top-left. Large flat green areas with dark blue-green shadow shapes; less detailed than A's canopy. Impact: material craftsmanship.
9. **Cloud sea is repetitive scalloped ovals; waterfalls are thin rope-like lines.** `v3-bench.png` sky (y≈180–360), `sky_horizon_L.png`, `windmill_isle.png`. Minor atmospheric polish.
10. **Inn right roof backside is a flat dark-blue triangle.** `v3-bench.png` far right edge (x≈1840–1920, y≈330–460), `inn_right_edge.png`. Mostly cut off; minor.
11. **Tower still squat/plain; elder's house roof is a large flat orange shingle area.** `v3-bench.png` (tower x≈600–900, y≈40–420; elder's roof x≈380–860, y≈380–680), `tower_zoom.png`, `elders_roof.png`. Minor architectural polish.
12. **HUD badge says "M1-V3" rather than "M1-V3.1".** `v3-bench.png` top-left badge, live. Minor labeling inconsistency.
13. **Performance on SwiftShader (not a visual defect, but a risk).** 2.6 fps at 1920×1080 high (79 calls, 124.7k triangles, 62 textures, 43 geometries, 2.4 s ready); 4.4–6.2 fps low/medium at 720p–1080p; 10 fps mobile high; 21.3 fps mobile low. Draw calls are far lower than C's 403, but real-GPU frame rate is unverified.

**Not a defect:** the "Compare" link is intentionally hidden on ≤720 px (`display: none` in `v3.css`), which declutters the mobile header; the badge/subtitle wrap cleanly and are not truncated.

---

## 5. Live verification notes

- **Load:** `GET /v3/` → HTTP 200; `?shot=benchmark` → HTTP 200. Canvas renders (640×360 internal at 1280×720, DPR 0.5; 195×422 internal at 390×844). **Zero console errors**, zero page errors, zero failed requests; one benign `THREE.Clock` deprecation warning.
- **WASD:** holding D for 1.6 s moved the traveler from (1.4, 0.6) to (3.54, -1.54) — +2.14 x, -2.14 z (camera-relative right at yaw 45°); holding W for 1.2 s moved to (2.68, -2.41) — -0.86 x, -0.86 z (camera-relative forward). Works.
- **Click-to-walk:** clicking the ground at (520, 430) moved the traveler 2.31 units toward the clicked point. Works.
- **Bell (E):** teleported to (-2.2, 1.7) → prompt "Ring the village bell" (`E` on desktop, `Tap USE` on mobile); pressing E → toast "The bell rings out across the valley.", `bellRung: true`, bell swings. Works.
- **Elder (E):** teleported to (-5.2, -2.2) → prompt "Talk to the Village Elder"; pressing E → dialogue "Village Elder" with body "The bell remembers every hand that rings it. Ring it once for the village, and once for whoever is still walking home."; pressing E again closes. Works (but the Elder is occluded from this angle — see defect 1).
- **Orbit drag:** drag +200 px → yaw 0.785 → 1.145 (clamped at +0.36), pitch 0.27 → 0.22 (clamped at min). **Wheel zoom:** wheel -400 → distance 17 → 15.03 (clamped 13–24). Works.
- **Benchmark toggle:** clicking "Benchmark view" → `heroShot: 'green'`; clicking "Play view" → `heroShot: null`. Works.
- **Mobile 390×844:** `scrollWidth` 390 = `innerWidth` (no horizontal overflow); loc card 10–211 px; badge 10–247 px, subtitle 213 px wide (not truncated, wraps to two lines); actions 253–380 px ("Benchmark view" 73 px + "Sound on" 48 px, 44 px tall; Compare `display: none`); USE button 302–374 px (72×72); hint hidden; tapping USE at the bell → toast. Works.
- **Quality tiers:** `?quality=low` renders (42 calls, 68,361 triangles, 43 textures, 6.2 fps at 1280×720 SwiftShader); `?quality=medium` renders (79 calls, 120,331 triangles, 62 textures, 4.5 fps at 1280×720 SwiftShader); zero errors. `v3-low.png` matches live low at 1920×1080 (mean abs diff 0.08).
- **Live vs captures:** matches (see §0 caveat 2).

---

## 6. Evidence list

**Provided captures (`~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m1-v3/`):**
`v3-bench.png`, `v3-play.png`, `v3-prompt.png`, `v3-bell.png`, `v3-dialogue.png`, `v3-low.png`, `v3-med.png`, `v3-mobile-bench.png`, `v3-mobile.png`, `compare-a-c-v3.jpg`, `compare-a-v3-play.jpg`, `v3-crops.jpg`, `v3-gameplay.mp4`, `v3-perf.json`, `v3-bundle.json`.

**Baselines (`~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m1-v2/`):**
`reviewer-rubric.md`, `clean-a.png`, `clean-c.png`, `final-a.png`, `final-c.png`.

**Reviewer-generated crops and live captures (`~/.capy/work/review-v3/`):**
- `crops/`: `v3-bench_sky_L/R.png`, `v3-bench_pavilion.png`, `v3-bench_well.png`, `v3-bench_inn.png`, `v3-bench_elders.png`, `v3-bench_tower.png`, `v3-bench_fg_L/R.png`, `v3-bench_hud.png`, `v3-bench_signpost.png`, `v3-bench_left_house.png`, `v3-bench_center_low.png`, `v3-play_traveler.png`, `v3-play_ground_L/R.png`, `v3-play_top_L/R.png`, `v3-prompt_br_blob.png`, `v3-prompt_traveler_sign.png`, `v3-bell_bell.png`, `v3-dialogue_traveler_dlg.png`, `v3-mobile_header.png`, `v3-mobile_bottom.png`, `v3-mobile-bench_header.png`, `v3-mobile-bench_bottom.png`, `v3-mobile-bench_br_npc.png`, `v3-mobile_lower.png`, `v3-mobile_mid.png`, `purple_rocks_bench.png`, `purple_rocks_play.png`, `ground_bl.png`, `ground_br.png`, `sky_horizon_L/R.png`, `windmill_isle.png`, `inn_right_edge.png`, `elders_roof.png`, `tower_zoom.png`, `bench_elder_area.png`, `dialogue_elder_area.png`, `sprite_herald.png`, `sprite_traveler.png`, `sprite_elder.png`, `plate_sky.png`, `plate_clouds.png`, `plate_fore.png`, `tex_flower_tuft.png`, `tex_grass_tuft.png`, `live_mobile-play_bottom.png`, `live_mobile-bench_bottom.png`.
- `live/`: `desktop-play-1280.png`, `desktop-bell-prompt.png`, `desktop-bell-toast.png`, `desktop-elder-prompt.png`, `desktop-elder-dialogue.png`, `desktop-orbit-zoom.png`, `desktop-benchmark-1280.png`, `desktop-play-1920.png`, `desktop-bench-1920.png`, `desktop-low-bench-1920.png`, `desktop-low-1280.png`, `desktop-medium-1280.png`, `mobile-play.png`, `mobile-bench.png`, `mobile-bell-prompt.png`, `mobile-bell-toast.png`, `elder-north.png`, `elder-west.png`, `elder-on.png`, `elder-nw.png`, `elder-yawmin.png`, `elder-yawmax.png`, `results.json`.
- `vframes/`: `t_2.5.png`, `t_5.png`, `t_8.png`, `t_9.png`, `t_11.png`, `t_12.png`, `t_14.png`, `t_16.png`, `t_17.5.png`; `frames/contact.png`.
- Scripts: `verify.mjs`, `elder.mjs`.

---

## 7. Bottom line

- **V3.1 scores 8.56, meeting the acceptance targets narrowly** (average ≥ 8.5: 8.56; no category below 8: lowest 8.3; premium feel ≥ 8.5: 8.5). It is a clear step up from C (7.1) and edges past A (8.4) on the strength of atmospheric depth, identity, character animation/lighting, and gameplay cohesion, while matching A on material/architectural quality and retaining real 3D depth and camera freedom.
- **The C + A hybrid is viable and is the right direction.** Do not fall back to fixed-camera 2D. The remaining work is targeted polish, not a rethink: move the Elder out from behind the pavilion (or move the pavilion/interaction spot), move the herald out of the play-view foreground, fix the portrait camera/autumn-tree clip and the mobile toast/badge overlap, calm the ground blotches and repaint the purple rocks, and verify real-GPU performance.
- **Biggest remaining risks:** the hidden Elder (hero shot + dialogue moment), the mobile play-view autumn-tree blob, the herald foreground, the traveler-behind-signpost bell moment, and the thin 0.06 margin on the average — fixing the top four defects should move the score comfortably into 8.7–8.8 territory.
