# PIXELVERSE — M1-V3.2 Independent Blind Visual Review ("Art-First HD-2D Hybrid")

**Reviewer:** Independent blind art director / visual reviewer — did not build this, no stake in the approach, no access to the previous V3 / V3.1 reviews.
**Date:** 2026-12-27 (Asia/Jakarta).
**Scope:** M1-V3.2 hybrid build of the Origin Village (`/v3/`), scored on the same nine criteria as the M1-V2 rubric against **A** (hand-painted 2D layered, baseline 8.4) and **C** (earlier hybrid 2.5D, baseline 7.1). Live URL: https://lid-grows-extension-sofa.trycloudflare.com/v3/

---

## 0. Materials inspected and method

- **Rubric / baselines:** M1-V2 `reviewer-rubric.md` (nine criteria, A = 8.4, C = 7.1), `clean-a.png`, `clean-c.png`, `final-a.png`, `final-c.png`.
- **V3.2 captures (1920×1080 unless noted):** `v3-bench.png` (benchmark framing, HUD on), `v3-play.png` (ordinary play view), `v3-prompt.png`, `v3-bell.png`, `v3-dialogue.png`, `v3-low.png` (low tier), `v3-med.png` (1280×720 medium tier), `v3-perf-overlay.png`; mobile 390×844: `v3-mobile.png`, `v3-mobile-bench.png`, `v3-mobile-toast.png`, `v3-mobile-perf-overlay.png`; comparisons `compare-a-c-v3.jpg`, `compare-a-v3-play.jpg`, `v3-crops.jpg`.
- **Recording:** `v3-gameplay.mp4` (17.8 s, 1280×720, 25 fps, medium tier, SwiftShader) — inspected as a 1 fps contact sheet plus full-resolution frames at 0, 2.4, 4.8, 7.2, 9.6, 12.0, 14.4, 16.8 s.
- **Performance / bundle:** `v3-perf.json`, `v3-bundle.json`.
- **Detail crops (1.5–4×, PIL):** sky/islands/cloud sea (left/right), tower, elder's house, pavilion + bell, well, bench/signpost, inn, red/blue banners, rocks, foreground corners, HUD (top-left/top-right), NPCs (elder/child/purple villager/traveler), play-view quadrants, traveler at the bell, herald foreground, mobile header/mid/bottom/toast, low/medium pavilion, "Compare" button, bottom-edge artifact check.
- **Sprite sheets:** `public/assets/sprites/traveler.png` + `manifest.json` (4-direction idle/walk/interact frames), `herald.png`, `keeper.png`, `elder.png`, `child.png`.
- **Live verification (headless Chromium, Playwright 1.66.1, Chromium 1260, SwiftShader args):** desktop 1600×900 and 1920×1080; 1280×720 for quality/perf/exploration; mobile 390×844 (DPR 2, touch). Checks: HTTP 200, canvas render, console/page errors, WASD, click-to-walk, E at bell (prompt + toast), E at Elder (dialogue), orbit drag, wheel zoom, benchmark toggle, `?quality=low`, `?quality=medium`, `?perf=1`, mobile overflow/USE/badge/toast overlap, plus teleports to 14 world spots (bridge, stream, south/west/north/east edges, well, inn front, behind the pavilion) and a 1920×1080 benchmark capture diffed against `v3-bench.png`.
- **Caveat:** this device has no GPU; all live runs, the recording and the perf JSON are SwiftShader software rendering. Real-GPU frame rate is **unverified**.

---

## 1. Scorecard (0–10)

| Criterion | A — 2D layered | C — hybrid 2.5D | **V3.2 — HD-2D hybrid** |
|---|---:|---:|---:|
| Material craftsmanship | 8.0 | 6.5 | **8.3** |
| Architectural detail | 8.5 | 7.5 | **8.5** |
| Composition | 9.0 | 7.5 | **8.7** |
| Character integration | 8.5 | 5.5 | **8.8** |
| Atmospheric depth | 8.0 | 7.5 | **8.8** |
| Original artistic identity | 8.5 | 8.0 | **9.0** |
| Gameplay appearance / cohesion | 8.0 | 6.5 | **8.5** |
| Overall premium feel | 8.5 | 7.0 | **8.6** |
| Would a player stop and admire the world | 8.5 | 7.5 | **8.9** |
| **Average** | **8.4** | **7.1** | **8.68** |

**One-line rationale per criterion (V3.2):**

- **Material craftsmanship — 8.3.** Crisp pixel-art textures now cover the whole set: varied flagstone plaza, clean dirt path, teal roof tiles, half-timbered plaster, stone base, timber, terracotta shingles, wavy fabric banners, gold bell, hipped well roof, painted tree canopies, flowers, grass tufts, rich cloud sea. Held back by the soft/blotchy grass texture in wide areas, soft tower brick, and the flat orange shingle slab on the elder's house roof.
- **Architectural detail — 8.5.** Matches A's ornament in 3D: inn (dormers, half-timbering, stone base, balcony, lit windows, flower boxes, chimney, barrels/crates), elder's house (dormer, blue shutters, flower box, timber, stone base), tower (railing, conical roof, lit window, stone bricks), bell pavilion (hip roof, posts, bell with rim/clapper/rope, lanterns, banners), well (hipped roof, stone ring, posts, water), arrow-board signpost, bench, rune stone, fence, flower beds, chest, cart, lamp posts. Elder's house roof and simpler inn gable keep it from 8.6+.
- **Composition — 8.7.** Benchmark is a balanced 3/4 postcard: tower center-left, elder's house left, pavilion center, inn right, well left, foreground grass/rocks, cloud sea + floating islands above. Play view puts the traveler at the bell steps center and the herald foreground right with the village filling the upper two-thirds. Slightly below A's 9.0 side-on panorama: elder's house is tucked behind the pavilion, inn sits near the right edge, play-view bottom third is ground, mobile bottom third is sparse.
- **Character integration — 8.8.** Crisp pixel-art sprites with 4-direction idle/walk/interact animations (a real upgrade over A's single front-facing pose), contact shadows, warm rim light, no lantern halo; traveler, elder, child, keeper and herald all read clearly and sit on the flagstone. Deductions: herald's tall bright lantern pole and frequent frame-edge clipping; NPCs are idle-only.
- **Atmospheric depth — 8.8.** Painted dusk sky with stars, layered cloud sea with light rays and soft irregular top edge, floating islands (plaster/timber cottage, windmill, crystals, trees, waterfalls), hazy hills, 3D fog/shadows, warm lantern pools, foreground grass/flowers/rocks. Deduction: in the play view the sky is only a thin strip at the top, so the "above the clouds" depth is mostly visible in benchmark framing.
- **Original artistic identity — 9.0.** "A village above the clouds" is fully expressed and now unified: the hybrid reads as a single HD-2D pixel-art diorama rather than a 3D set in front of plates. The striped placeholder box, blurry orbs, cloud seam and pasted foreground plate are gone.
- **Gameplay appearance / cohesion — 8.5.** Ordinary play is cohesive: same crisp village, painted sky/trees, crisp characters with walk animation, clean HUD/prompt/dialogue/toast, working orbit/zoom, fixed mobile layout. Deductions: soft grass and repetitive tufts in outer areas, camera occlusion behind the pavilion (traveler hidden), dry stream channel, foreground herald/banner clipping, low SwiftShader fps (real GPU unverified).
- **Overall premium feel — 8.6.** Reads as a polished, cohesive indie HD-2D adventure: postcard benchmark, cohesive gameplay, crisp characters, clean HUD, fixed mobile, 79 draw calls / 554.5 KB gzip. A is still slightly more uniformly hand-painted and far faster (122 fps vs 2.7–6.8 fps on SwiftShader).
- **Would a player stop and admire the world — 8.9.** The benchmark shot is a genuine postcard (rich cloud sea, floating islands with windmill/cottage, warm windows, golden bell, foreground grass); the play view is immersive with the traveler at the bell and the herald in the foreground. At least as impressive as A's postcard, with more depth.

---

## 2. Acceptance targets

| Target | Required | V3.2 | Result |
|---|---|---:|---|
| Overall average | ≥ 8.5 | **8.68** | **PASS** |
| No individual category below 8 | min ≥ 8.0 | **8.3** (Material craftsmanship) | **PASS** |
| Overall premium feel | ≥ 8.5 | **8.6** | **PASS** |

All three acceptance targets are met.

---

## 3. Verdict answers

**(a) Does V3.2 match or exceed A's artistic quality while retaining meaningful spatial depth and interactive exploration?**
**Yes.** V3.2 matches or exceeds A on seven of nine criteria (character integration 8.8 vs 8.5, atmospheric depth 8.8 vs 8.0, identity 9.0 vs 8.5, gameplay cohesion 8.5 vs 8.0, premium feel 8.6 vs 8.5, stop-and-admire 8.9 vs 8.5, material craftsmanship 8.3 vs 8.0; ties architectural detail 8.5), and trails slightly on composition (8.7 vs 9.0). It keeps real 3D depth and exploration: orbit drag (±20.6° yaw, pitch 0.22–0.72) and wheel zoom (13–24) verified live, real shadows/occlusion, 4-direction walk animation, WASD + click-to-walk, six interactables (bell, well, signpost, elder, keeper, child), four NPCs, bridge/stream area and cliff-edge overlook. A remains slightly more uniformly crisp in building ornament (elder's house roof, tower brick) and is far faster (122 fps vs 2.7–6.8 fps on SwiftShader; real GPU unverified).

**(b) Is it cohesive during ordinary gameplay, not only staged screenshots?**
**Yes, largely.** Live play view, 14 teleport spots and the 17.8 s recording show the same crisp pixel-art village, painted sky/trees, crisp characters, clean HUD/prompt/dialogue/toast. Remaining gameplay-only weaknesses: soft/blotchy grass and dense repetitive tufts in the outer areas (east/south/west), camera occlusion when walking behind the pavilion (traveler completely hidden), foreground herald/banner/lamp post clipped at the frame edge, dry stream channel (no water ribbon or bridge mesh), and the sky reduced to a thin strip in the play view.

**(c) Is desktop composition excellent?**
**Very good to excellent (8.7).** The benchmark framing is a balanced postcard with clear focal hierarchy and a rich sky; the play view is well composed (traveler at the bell steps, herald foreground right, village upper two-thirds). It is not quite A's 9.0 side-on panorama: the elder's house is partly hidden behind the pavilion, the inn sits close to the right edge, and the play view's bottom third is mostly ground.

**(d) Is mobile composition excellent?**
**Good, not excellent.** Portrait 390×844 fills the screen with no horizontal overflow (scrollWidth 390 = clientWidth 390), the badge/subtitle are not truncated (badge 237×47, scrollW 233 = clientW 233), the header wraps cleanly (370×99.6), "Compare" is hidden, the USE button is 72×72 at (302, 750), and the toast sits at y = 136–182 below the badge (bottom 109.6, overlap 0 px). The village occupies the upper half with the traveler at the bell and the herald foreground right, but the bottom third is sparse ground (tufts + path + cobble corner), the header takes ~13% of the height, and the traveler is small. Much better than A's broken letterbox and C's clipped HUD.

**(e) Is the C + A hybrid direction viable, or should the project fall back to fixed-camera 2D?**
**Viable — continue the hybrid.** V3.2 demonstrates that the C architecture + A's art direction can match A's visual quality (8.68 vs 8.4) while keeping 3D depth, orbit/zoom, directional character animation and a fixed mobile layout, and it cuts C's draw calls by 80% (403 → 79), textures by 42% (107 → 62) and geometries by 67% (130 → 43), with a slightly smaller bundle than C (554.5 KB vs 568.5 KB gzip). Remaining risks: real-GPU performance unverified (SwiftShader 2.7 fps high-1080, 6.8 fps medium-720, 11 fps low-720, 21.7 fps mobile-low), camera occlusion/foreground clipping, dry stream, grass texture/tufts, elder's house roof. Fall back to fixed-camera 2D only if real-GPU performance on target hardware cannot hold 60 fps or if the product does not need orbit/zoom/camera freedom.

---

## 4. Detailed review

### 4.1 What works (verified in captures and live)

- **Benchmark postcard (`v3-bench.png`, live `bench_1080.png`):** balanced 3/4 diorama; tower center-left, elder's house left, bell pavilion center, inn right, well left, foreground grass/flowers/rocks/lamp post; sky with smooth dusk gradient + stars, layered cream/peach cloud sea with light rays and soft top edge, floating islands (left plaster/timber cottage with teal roof, center windmill island with sails/trees/crystals/waterfall, right islands with trees/crystals/waterfall), hazy hills at the horizon. Live 1920×1080 capture matches `v3-bench.png` (mean abs diff 1.80, p95 7.0).
- **Buildings:** inn (teal tiled roof with dormers, half-timbered gable and right wall, stone base, lit windows, flower boxes, balcony, chimney, barrels/crates, blue banner); elder's house (terracotta shingle roof with dormer, blue shutters, flower box, timber wall, stone base); tower (stone bricks, conical teal roof, wooden railing, lit window); bell pavilion (teal hip roof with tile lines and finial, timber posts, golden bell with rim/clapper/rope and highlight, lanterns, red banners); well (hipped teal roof, stone ring, timber posts, glowing water, arrow-board signpost in front); bench, rune stone, fence, flower beds, chest, cart, lamp posts, purple rocks.
- **Characters:** traveler (blue hood, orange scarf, satchel, lantern), elder (white beard, green robe, staff), child (green hat, yellow shirt), keeper (purple robe, cyan orb), herald (red cloak, cream hood, lantern pole) — crisp, grounded with contact shadows, warm rim light, no halo; 4-direction idle/walk/interact frames in `traveler.png` and used by `V3Sprite.tsx` (`walk_${dir}`), verified moving in live play.
- **Ground:** varied flagstone plaza (irregular stone sizes, warm/cool tones), clean tan dirt path, calmer grass with 3D tufts and flower tufts, cliff-edge rock at the south/west edges.
- **Fixes vs C (all verified):** inn right gable textured; inn roof backside textured; bell reads as a bell; signpost has arrow boards; banners are wavy with gold emblems/finials; well has a hipped roof; left-island striped box replaced with a cottage; cloud sea has a soft top edge and richer clouds; top-right blurry orbs removed; foreground plate replaced with integrated grass/flowers/rocks/lamp post; traveler halo removed; trees replaced with painted pixel-art canopies; mobile HUD overflow fixed.
- **HUD:** "Origin Village / A Village Above the Clouds", "M1-V3.2 Art-First HD-2D Hybrid / Handcrafted 3D · painted plates · pixel art", "Benchmark view / Sound on / Compare", hint box, prompt, dialogue box, toast — all clean and consistent.
- **Performance architecture:** 79 calls (39 main), 124,711 triangles, 62 textures, 43 geometries at high-1080; 42 calls / 68,361 tris at low; 554.5 KB gzip (15 files) vs C 568.5 KB (17 files); load 1.4 s high-1080, 0.7 s medium-720.

### 4.2 Remaining defects ranked by visual impact

1. **Camera occlusion & foreground clipping in ordinary play.** Live teleport to (-8, -10) behind the pavilion: the pavilion roof fills the left foreground and the traveler is completely hidden (`/tmp/v3rev/live/spot_north_edge.png`). The foreground herald/banner/lamp post are cut in half at the frame edge in `v3-prompt.png` (herald x≈1670–1920, y≈790–1080), `v3-bell.png` (herald clipped at right edge), live `prompt_live.png`, `bell_live.png`, `spot_inn_front.png`, `spot_bridge.png`. No camera collision/occlusion handling.
2. **Grass texture soft/blotchy + dense repetitive tufts in outer areas.** `v3-play.png` bottom-left (x≈0–500, y≈700–1080) shows soft dark-green blotches; live `spot_east_edge.png`, `spot_south_edge.png`, `spot_west_edge.png`, `spot_stream_a.png` show a uniform carpet of dark-green tufts across wide grass areas; `public/v3/textures/grass.png` (128×128) is soft/blotchy next to the crisp flagstone/roofs.
3. **Elder's house roof is a flat orange shingle slab.** `v3-bench.png` (x≈370–760, y≈400–560), `v3-play.png` (x≈300–660, y≈300–480), live `spot_well.png`: large diagonal shadow reads as a flat gradient; least refined building surface vs A's red tile roof with chimney/porch/shutters.
4. **Stream/bridge has no water in V3.2.** Live teleports to the bridge (4.6, 4.4), stream (0.2, 8.4) and south-west stream (-4.4, 11.8) with pitched-down camera show a dry mossy bank texture, no water ribbon or bridge mesh (`V3Terrain.tsx` only blends a `bank` texture; `V3Set.tsx` has no bridge model). Out of frame in the default camera, but the "bridge south leads to the overlook and the cloud sea" is dry in exploration.
5. **Tower brick texture soft/painterly + conical roof band/seam.** `v3-bench.png` (x≈600–860, y≈30–520), `bench_tower.jpg` crop: low-frequency soft bricks vs crisp flagstone; lighter teal band at the cone base; slightly odd seam.
6. **Pavilion roof hip seam + blue banner overlapping the inn's ground-floor window.** `v3-bench.png` pavilion (x≈640–1120, y≈480–900): bright diagonal line along the right hip; blue banner (x≈1580–1700, y≈680–980) mounted directly in front of the inn's lower window (also live `spot_inn_front.png`, `spot_stream_c.png`).
7. **Herald's lantern pole very bright/tall.** `v3-play.png` (x≈1180–1370, y≈690–1000), live `play_live.png`, `spot_bridge.png`: vertical yellow pole is the brightest foreground element and competes with the village.
8. **Play view sky reduced to a thin strip.** `v3-play.png` top y≈0–110: cloud sea/windmill island mostly out of frame during gameplay (benchmark view shows them fully); the "village above the clouds" identity is less visible in ordinary play.
9. **Mobile portrait bottom third mostly empty ground.** `v3-mobile.png` (y≈560–844), live `mobile_live.png`: village in upper half, bottom third is grass tufts/path/cobble corner; header takes ~110 px (13%); traveler is small.
10. **"Compare" glyph reads like "0ompare".** `v3-bench.png` top-right (x≈1770–1860, y≈20–60), live `compare_zoom.jpg`: pixel font's C has a tiny opening; DOM measurement shows no clipping (scrollW 79 = clientW 79).
11. **SwiftShader performance / real-GPU unverified.** `v3-perf.json`: high-1080 2.7 fps (370.2 ms avg, 744.5 ms p95), medium-720 6.8 fps, low-1080 4.7 fps, low-720 11 fps, mobile-low 21.7 fps, mobile-high 10.3 fps; 79 calls (39 main), 124,711 tris, 62 textures, 43 geometries; 554.5 KB gzip; load 1.4 s high-1080 / 0.7 s medium-720.

### 4.3 Placeholder vs limitation vs choice

- **Unfinished / missing content:** dry stream channel (no water ribbon/bridge mesh); camera occlusion behind the pavilion; foreground herald/banner clipping.
- **Texture/art-pass limitations:** soft grass texture and repetitive tufts; soft tower brick; flat elder's house roof; pavilion hip seam; blue banner placement over the inn window; herald lantern pole brightness.
- **Layout limitations:** mobile bottom-third sparseness; "Compare" glyph quirk.
- **Measurement caveat (not a defect):** all fps numbers are SwiftShader software rendering on a GPU-less device; real-GPU frame rate is unverified.

---

## 5. Live verification notes

- **URL / HTTP:** `https://lid-grows-extension-sofa.trycloudflare.com/v3/` → HTTP 200; `?shot=benchmark` → HTTP 200.
- **Console / page errors:** zero on benchmark, play, low, medium, perf and mobile pages.
- **Canvas:** renders at 800×450 internal for 1600×900 CSS (res 0.5), 640×360 for 1280×720, full 390×844 on mobile.
- **WASD:** W moved 1.475 units, D moved 1.393 units; **click-to-walk** moved 0.78 units.
- **Bell:** prompt "Ring the village bell" at (-2.2, 1.5); E → `bellRung: true`, toast "The bell rings out across the valley." (toast element 276×38 at y=84, opacity 0→1 by 400 ms, gone by ~3 s).
- **Elder:** prompt "Talk to the Village Elder" at (-3.6, 2.7); E → dialogue `{title: "Village Elder", body: "The bell remembers every hand that rings it. Ring it once for the village, and once for whoever is still walking home."}`; E closes.
- **Orbit / zoom:** drag → yaw 0.785 → 1.145 rad, pitch 0.27 → 0.389; wheel → distance 17 → 15.1 (limits yaw ±0.36 rad, pitch 0.22–0.72, dist 13–24).
- **Benchmark toggle:** button "Benchmark view" → `heroShot: "green"`; screenshot matches benchmark.
- **Quality tiers:** `?quality=low` → state quality "low", 42 calls / 68,361 tris; `?quality=medium` → "medium", 79 calls / 120,331 tris; both render with zero errors.
- **Perf overlay:** `?perf=1` → `.v3-perf` panel: "M1-V3.2 perf · high tier · play / 4.5 fps · avg 222.0 ms · p95 620.0 ms / calls 79 · tris 124,711 · tex 62 · geo 43 / 1280×720 @1x · render 640×360 / Screenshot this panel and send it with your device name."
- **Mobile 390×844:** scrollWidth 390 = clientWidth 390 (no horizontal overflow); USE button 72×72 at (302, 750); badge 237×47, scrollW 233 = clientW 233 (no truncation); header 370×99.6; toast y = 136–182 vs badge bottom 109.6 → overlap 0 px; "Compare" hidden; USE tap → bell rung + toast.
- **Live vs captures:** live 1920×1080 `?shot=benchmark` matches `v3-bench.png` (mean abs diff 1.80, p95 7.0); live play view, prompt, bell, dialogue, low/medium, perf and mobile screenshots match the corresponding captures.

---

## 6. Evidence list

- Rubric/baselines: `~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m1-v2/reviewer-rubric.md`, `clean-a.png`, `clean-c.png`, `final-a.png`, `final-c.png`.
- V3.2 captures: `~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m1-v3/` — `v3-bench.png`, `v3-play.png`, `v3-prompt.png`, `v3-bell.png`, `v3-dialogue.png`, `v3-low.png`, `v3-med.png`, `v3-perf-overlay.png`, `v3-mobile.png`, `v3-mobile-bench.png`, `v3-mobile-toast.png`, `v3-mobile-perf-overlay.png`, `compare-a-c-v3.jpg`, `compare-a-v3-play.jpg`, `v3-crops.jpg`, `v3-gameplay.mp4`, `v3-perf.json`, `v3-bundle.json`.
- Live verification artifacts (scratch, this machine): `/tmp/v3rev/live/results.json`, `bench_1080.png`, `bench_live.png`, `play_live.png`, `prompt_live.png`, `bell_live.png`, `dialogue_live.png`, `orbit_live.png`, `toggled_live.png`, `quality_low_live.png`, `quality_medium_live.png`, `perf_live.png`, `mobile_live.png`, `mobile_prompt_live.png`, `mobile_toast_live.png`, `toast_400.png`, `spot_*.png`, `walk_mid.png`, `walk_end.png`; `/tmp/v3rev/livejpg/` (JPEG conversions and crops).
- Source inspected for verification: `src/game/v3/V3Sprite.tsx`, `V3HUD.tsx`, `SceneV3.tsx`, `V3Game.tsx`, `layout.ts`, `V3Terrain.tsx`, `V3Set.tsx`, `src/game/v2/state.ts`, `src/game/world/terrain.ts`, `public/assets/sprites/manifest.json`, `public/v3/textures/`.

---

## 7. Bottom line

- **V3.2 scores 8.68 average (A 8.4, C 7.1), with no category below 8.3 and premium feel 8.6 — all acceptance targets met.**
- It is the first build in this line that matches or exceeds A's artistic quality while keeping real 3D depth, orbit/zoom, directional character animation and a fixed mobile layout; the C + A hybrid direction is viable and should continue.
- Remaining work, in priority order: camera occlusion/foreground clipping, grass texture/tuft repetition, elder's house roof, dry stream/bridge, tower brick, pavilion hip seam + blue banner placement, herald lantern pole, play-view sky strip, mobile bottom-third framing, and real-GPU performance verification.
