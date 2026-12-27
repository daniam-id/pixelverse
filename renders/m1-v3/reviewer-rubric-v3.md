# PIXELVERSE — M1-V3 Independent Blind Visual Review ("Art-First HD-2D Hybrid")

**Reviewer:** Independent blind art director / visual reviewer — did not build V3, no stake in the approach.
**Date:** 2026-12-27 (Asia/Jakarta).
**Scope:** M1-V3 (3D playable set re-textured with crisp pixel art + painted sky/cloud plates + pixel-art characters + A-style foreground), scored on the same nine 0–10 criteria as the M1-V2 review, against **A** (hand-painted 2D layered, 8.4) and **C** (earlier hybrid, 7.1).

---

## 0. Materials inspected and method

- **M1-V2 baseline rubric:** `renders/PIXE-2/m1-v2/reviewer-rubric.md` (read first; same nine criteria, same A/C scores, same named defect list).
- **V3 captures (lossless PNG unless noted):** `v3-bench.png` (1920×1080 benchmark framing), `v3-play.png` (1920×1080 ordinary play view, follow camera), `v3-prompt.png`, `v3-bell.png`, `v3-dialogue.png`, `v3-mobile-bench.png` / `v3-mobile.png` (390×844), `v3-low.png` (1920×1080 low tier), `v3-med.png` (1280×720 medium tier), `compare-a-c-v3.jpg`, `compare-a-v3-play.jpg`, `v3-crops.jpg`, `v3-gameplay.mp4` (1280×720, 18.9 s, medium tier, SwiftShader), `v3-perf.json`, `v3-bundle.json`.
- **A/C baselines:** `m1-v2/clean-a.png`, `m1-v2/clean-c.png`, `compare-a-c-v3.jpg`, `compare-a-v3-play.jpg`.
- **Detail crops (1.5–3×):** sky/islands/cloud sea, tower + elder's house, inn, pavilion + bell, well + left side, ground, foreground corners, signpost + bench, play-view ground/inn/well, mobile bottom, clean (HUD-hidden) 1920×1080 benchmark.
- **Live URL verification (headless Chromium, Playwright, SwiftShader, 1600×900 / 1920×1080 / 1280×720 / 390×844):**
  - `https://lid-grows-extension-sofa.trycloudflare.com/v3/` and `?shot=benchmark` both booted (HTTP 200; canvas rendered; load ~1.0–1.5 s, ready ~3 s on SwiftShader). **Zero console errors** on play, benchmark, low, medium, and mobile runs (only the `THREE.Clock` deprecation warning).
  - **WASD** moved the traveler and the follow camera followed; **click-to-walk** worked; **E interact** worked live: walking to the bell showed the `E — Ring the village bell` prompt and pressing E showed the toast `The bell rings out across the valley.` (bell swing visible).
  - **Orbit drag** and **wheel zoom** worked in play view; the 3D set held up from the rotated/zoomed angle.
  - **Benchmark view ↔ Play view toggle** worked (button label swaps; framing changes).
  - **Mobile 390×844:** no horizontal overflow (`scrollWidth 390 = clientWidth 390`); `Compare` is hidden on mobile and the remaining buttons fit; `USE` button present. Subtitle row is truncated to `M1-V3 | Art-First HD-2D Hybrid` (the "Handcrafted 3D set…" part is clipped).
  - **Quality tiers:** `?quality=low` and `?quality=medium` rendered correctly (both keep the painted sky and pixel-art textures; low drops some lighting/shadow cost).
  - The live build matches the captured screenshots (same composition, HUD, assets, and defects).
- **Caveats:** This device has no GPU; all live runs and the recording are SwiftShader software rendering (choppy; frame times in `v3-perf.json` are not real-GPU numbers). Real-GPU frame rate is unverified. The recording is medium tier at 1280×720 and visibly blurrier/choppier than the lossless PNGs.

---

## 1. Scorecard (0–10)

| Criterion | A — 2D layered (M1-V2) | C — hybrid (M1-V2) | **V3 — Art-First HD-2D Hybrid** |
|---|---:|---:|---:|
| Material craftsmanship | 8.0 | 6.5 | **8.0** |
| Architectural detail | 8.5 | 7.5 | **8.5** |
| Composition | 9.0 | 7.5 | **8.5** |
| Character integration | 8.5 | 5.5 | **8.5** |
| Atmospheric depth | 8.0 | 7.5 | **8.5** |
| Original artistic identity | 8.5 | 8.0 | **8.5** |
| Gameplay appearance / cohesion | 8.0 | 6.5 | **8.0** |
| Overall premium feel | 8.5 | 7.0 | **8.5** |
| Would a player stop and admire the world | 8.5 | 7.5 | **8.5** |
| **Average** | **8.4** | **7.1** | **8.4** |

**One-line rationale per criterion (V3):**

- **Material craftsmanship — 8.0.** A massive leap from C: the 3D set is now re-textured with crisp pixel art — teal/orange roof tiles, clean stone bricks, half-timbered plaster, timber, lit windows, pixel-art tree canopies with outlines, crisp foreground grass, and crisp characters. Weak spots: the cobblestone plaza is a very regular, high-contrast rounded-diamond grid that repeats visibly and dominates the play view; dirt patches are tan with speckled dots and scattered pebbles; grass is flat green with repetitive dark tufts; the bell is still a soft golden dome; banners are flat rectangles; the bench left of the pavilion reads as broken planks. Equal to A overall (A's weak spots were the flat cloud sea, noisy hedges, striped box, and repetitive cobble; V3 fixed the first three but still has the cobble repetition and a busier ground).
- **Architectural detail — 8.5.** Rich and readable in 3D: inn (teal tiled roof, two lit dormers, chimney with red pots, half-timbered gable, lit windows, balcony/porch, stone base, barrels, crates, flower box, lanterns, blue banner), elder's house (orange tile roof, dormer, chimney, timber frame, teal shutters, lit window, flower box, stone base, door), slender tower (stone bricks, conical teal roof, gold finial, wooden balcony ring), bell pavilion (teal hip roof, gold finials, posts, red banners, steps, bell, base), well (teal roof, stone ring, water, rope/bucket), rune stone, benches, arrow signpost, lanterns, fences, flower beds. Holds up from orbit/zoom. Held back from 9 by the soft bell, the broken-looking bench, the flat well roof, and the stiff flat banners. Equal to A.
- **Composition — 8.5.** Desktop benchmark is a strong 3/4 diorama with a clear focal hierarchy (pavilion + bell center, inn right, tower center-left, elder's house left, well left, trees framing, floating islands + cloud sea above, foreground grass framing the bottom corners). Below A's 9.0 because the sky band is thin (~15% of the 1920×1080 frame vs A's ~35%), the bottom third is ground-heavy, and the top-left HUD badge covers the left island's house in benchmark mode. Mobile fills the portrait screen but crops the inn and elder's house at the edges and puts a random-looking cluster of fence/banner/purple rock/mailbox/crate in the bottom quarter.
- **Character integration — 8.5.** The washed-out traveler halo is gone: the traveler is crisp and saturated (blue hood, orange scarf, satchel, lantern, face), and the purple villager, child, and elder are crisp, grounded with contact shadows, and correctly y-sorted/occluded (traveler behind pavilion posts/banners/signpost). Shared limitation remains: single front-facing static pose (the traveler slides facing the camera). Equal to A.
- **Atmospheric depth — 8.5.** Richer than both A and C: painted dusk gradient (purple → orange/peach) with stars, hazy layered mountain ridges, four floating islands (left house island, center windmill/lighthouse island, two right islands) with purple rock undersides, stalactites, cyan crystals, waterfall threads with mist, a layered cream/peach cloud sea with soft irregular shapes, floating cloud puffs, warm floating particles, real 3D depth/shadows/warm lantern pools, and crisp foreground grass. Held back from 9 by the thin sky band in the benchmark framing and limited aerial haze on the 3D midground (the green hill and trees stay saturated against the hazy backdrop).
- **Original artistic identity — 8.5.** The "village above the clouds" idea is fully expressed again — dusk sky, floating islands with windmill/lighthouse, cloud sea, teal roofs, warm windows, rune banners, golden bell — now in a distinct HD-2D pixel-art diorama identity that holds in 3D. In ordinary play view the follow camera pitches down and the sky is out of frame, so the identity is less visible during gameplay than in the benchmark shot. Equal to A.
- **Gameplay appearance / cohesion — 8.0.** Desktop gameplay is cohesive: crisp pixel-art buildings/characters/props, warm lighting, matching HUD/prompt/dialogue/toast, smooth follow camera, working WASD/click-to-walk/E interact/orbit/zoom/benchmark toggle, zero console errors. Mobile layout works (fills screen, HUD fits, USE button). Much lighter and faster than C (78 draw calls / 121k triangles / 61 textures / 42 geometries / 553.7 KB gzip vs C's 403 draw calls / 2.75 MB models + 297 KB plates / 568.5 KB gzip; 2.5 fps high-1080, 6.2 fps medium-720, 10.5 fps low-720, 15.8 fps mobile-low on SwiftShader vs C's 2.6 fps). Held back by the ground dominating the play frame (repetitive cobble grid + speckled dirt), the sky being out of frame, the broken bench/signpost clutter, and unverified real-GPU performance. Equal to A.
- **Overall premium feel — 8.5.** Reads as a polished HD-2D pixel-art diorama — crisp, warm, cohesive, with real depth and a genuinely impressive benchmark shot. Close to A's postcard quality; the ground repetition, broken bench, soft bell, and flat banners keep it from 9. Equal to A.
- **Would a player stop and admire the world — 8.5.** The benchmark shot is a genuine "wow" moment (floating islands + windmill/lighthouse + cloud sea + detailed pixel-art village + warm windows + crisp characters); the play view is charming and detailed, though ground-heavy. Equal to A.

---

## 2. M1-V2 defect checklist (fixed / partly fixed / not fixed)

| # | M1-V2 named defect | Status in V3 | Evidence |
|---|---|---|---|
| 1 | Striped box on the left island | **Partly fixed** | Replaced with a small house with a teal hip roof, lit window, door, and trees (`clean2-left-island.png`, `v3-bench.png` x≈60–160, y≈100–145 behind the HUD). The wall is still horizontally striped beige/purple, so at a glance it still reads slightly box-like, but the placeholder read is mostly gone. |
| 2 | Cloud-sea straight seam and flat peach band | **Fixed** | Layered cream/peach cloud sea with soft irregular shapes, no straight seam; hazy mountains behind (`bench-sky-left.png`, `sky-cloudsea.png`, `clean2-left-island.png`). Still somewhat streaky in the lower left, but far richer than C. |
| 3 | Foreground plate covering the stream / hard top edge | **Fixed** | Foreground is now crisp pixel-art grass blades with flowers at the bottom corners, integrated with the 3D scene, no hard top edge, not covering the stream (`bench-fg-right.png`, `bench-fg-left.png`, `v3-play.png`). |
| 4 | Noisy cobblestone and dirt | **Partly fixed** | Cobblestone is now clean pixel art (rounded-diamond grid) instead of a blotchy blend, and dirt reads as tan paths, but the cobble grid is very regular/high-contrast and repeats visibly, and the dirt patches are speckled with scattered pebbles (`play-ground.png`, `bench-ground.png`, `live-play-1600.png`). |
| 5 | Speckled blobby foliage | **Fixed** | Trees are crisp pixel-art canopies with layered greens and dark outlines; pines are textured stacked cones; bushes/grass tufts are calmer (`bench-tower-elder.png`, `bench-well-left.png`, `clean2-full.png`). |
| 6 | Inn bare gable and flat blue roof triangle | **Fixed** | Right gable is half-timbered with a lit window; roof is teal tiles all around; no flat blue triangle (`bench-inn.png`, `play-inn.png`). |
| 7 | Elder's house wicker-like roof | **Fixed** | Proper orange pixel-art tile roof with a dormer, chimney, teal shutters, lit window, flower box (`bench-tower-elder.png`). |
| 8 | Bell reading as a golden blob | **Partly fixed** | Now a golden bell with a pale rim band and white clapper/rope — readable as a bell — but the silhouette is still soft/beehive-like and it is partly hidden behind the red banners/posts from the benchmark angle; in play view only a golden dome shows (`bell-close.png`, `v3-bell.png`, `live-play-1600.png`). |
| 9 | Signpost reading as a wooden cross | **Fixed** | Wooden post with two arrow boards (cream faces) and a yellow finial; reads as a signpost (`bench-signpost-close.png`, `play-signpost-bench.png`). The boards are thin and overlap the bench behind it. |
| 10 | Squat tower | **Fixed** | Slender tower with conical teal roof, gold finial, wooden balcony ring, clean stone bricks (`bench-tower-elder.png`, `clean2-full.png`). |
| 11 | Cluttered pavilion railing | **Fixed** | Simplified base with wooden steps and a low wooden edge; the X-brace railing is gone (`bench-pavilion.png`, `bell-close.png`). |
| 12 | Washed-out traveler lantern halo | **Fixed** | Traveler is crisp and saturated (blue hood, orange scarf, satchel, lantern, face), no halo (`bench-pavilion.png`, `play-signpost-bench.png`, `live-play-1600.png`). |
| 13 | Missing aerial haze between 3D midground and backdrop | **Partly fixed** | The backdrop is now crisp pixel art too (style mismatch much smaller) and the mountains are hazy, but the 3D midground (green hill, trees, buildings) is still saturated/crisp against the backdrop with little atmospheric fog (`clean2-full.png`, `bench-sky-left.png`). |
| — | Mobile HUD overflow ("Compare" clipped) | **Fixed** (minor subtitle truncation remains) | `Compare` is hidden on mobile; buttons fit within 390 px (`scrollWidth 390 = clientWidth 390`); subtitle row truncates to `M1-V3 | Art-First HD-2D Hybrid` (`live-mobile-play.png`, `live-mobile-bench.png`). |

**Score: 9 fixed (one with a minor truncation caveat), 4 partly fixed, 0 not fixed.**

---

## 3. Remaining defects in V3 (ranked by visual impact)

1. **Cobblestone grid repetition + speckled dirt (dominant in play view).** The rounded-diamond cobble pattern repeats uniformly with thick dark gaps and high contrast; dirt patches are tan with speckled dots and scattered pebbles; grass is flat green with repetitive dark tufts. In the follow camera the ground fills roughly half the frame, so it is the first thing a player sees and the main thing keeping V3 from a 9. Evidence: `v3-play.png` / `live-play-1600.png` (center and bottom), `play-ground.png`, `bench-ground.png`.
2. **Broken/collapsed bench left of the pavilion, overlapping the signpost.** The bench's backrest planks are diagonal and its legs are grey/white; it reads as a pile of broken planks/debris rather than a bench, and the signpost's arrow boards sit right on top of it. Evidence: `bench-signpost-close.png`, `live-bench-prop.png`, `v3-bench.png` x≈620–780, y≈760–900; `live-play-1600.png` x≈420–560, y≈340–470.
3. **Play view loses the sky / "village above the clouds" identity; ground-heavy framing.** The follow camera pitches down so the painted sky, floating islands, and cloud sea are out of frame in ordinary gameplay; the frame is dominated by cobble/dirt/grass. Evidence: `v3-play.png`, `live-play-1600.png`, `compare-a-v3-play.jpg`.
4. **Bell still soft and partly hidden.** The bell reads as a golden bell with a pale band and clapper, but its silhouette is rounded/beehive-like and it is partly hidden behind the red banners and posts from the benchmark angle; in play view only a golden dome is visible. Evidence: `bell-close.png`, `v3-bell.png`, `live-play-1600.png`.
5. **Thin sky band + HUD covering the left island in benchmark framing.** The sky/cloud sea occupies only ~15% of the 1920×1080 frame (top ~150 px), and the top-left HUD badge covers the left island's house. Evidence: `v3-bench.png` (sky y≈0–150; HUD x≈0–540, y≈0–120), `clean2-full.png`.
6. **Flat/stiff banners and flat well roof.** Red and blue banners are stiff flat rectangles with a vertical seam; the well roof is a flat tilted plane with tile lines. Evidence: `bench-pavilion.png`, `bench-well-left.png`, `play-well-pavilion.png`.
7. **Left island house still horizontally striped.** The house has a teal hip roof, lit window, and door, but the beige/purple horizontal stripes on the wall still read a bit like the old striped box at a glance. Evidence: `clean2-left-island.png`.
8. **Limited aerial haze between 3D midground and backdrop.** The green hill and crisp trees are saturated against the hazy pink/purple mountains; the style match is better (both crisp pixel art) but there is little atmospheric fog on the midground. Evidence: `clean2-full.png`, `bench-sky-left.png`.
9. **Mobile composition is decent but not excellent.** Portrait fills the screen and the HUD fits, but the inn and elder's house are cropped at the edges; the bottom quarter has a fence, banner, purple rock, mailbox, and crate that feel random/cluttered; the mailbox reads like a character with a red flag at first glance; the subtitle is truncated. Evidence: `live-mobile-play.png`, `live-mobile-bench.png`, `v3-mobile.png`, `v3-mobile-bench.png`, `mobile-bottom.png`.
10. **Minor:** grass tufts are repetitive dark-green clumps on flat green; the 3D hill behind the village is smooth/flat; the sky gradient has a visible horizontal banding line; the blue banner overlaps the foreground grass at bottom right; the tower balcony railing is a bit cage-like; the `Compare` link is hidden on mobile (fine) and the subtitle truncates. Evidence: `bench-ground.png`, `bench-tower-elder.png`, `clean2-full.png`.

---

## 4. Comparison against A (8.4) and C (7.1)

- **Does V3 match or exceed A's artistic quality while keeping meaningful spatial depth and interactive exploration?**
  **It matches A overall (8.4 vs 8.4) and exceeds A in atmospheric depth (8.5 vs 8.0) and spatial depth/interactivity, while trailing A slightly in composition (8.5 vs 9.0) and ground craft.** V3 is a decisive leap from C (7.1 → 8.4): it fixes every major C weakness except the ground repetition/speckle, and it does so while keeping the real 3D set, orbit/zoom, shadows, and depth-correct occlusion that A cannot offer. A still has the cleaner single "postcard" image (side-on panorama, larger sky band, calmer ground); V3 has the richer, more three-dimensional world with crisp pixel-art textures, better sky/cloud sea, better foliage, and a crisp traveler.
- **Is it cohesive during ordinary gameplay (not only the staged benchmark shot)?**
  **Yes, substantially.** The play view is cohesive: crisp pixel-art buildings, characters, props, and foreground grass; warm lantern lighting; matching HUD/prompt/dialogue/toast; working WASD/click-to-walk/E interact/orbit/zoom; zero console errors. The caveats are the ground dominating the frame (repetitive cobble grid + speckled dirt), the sky being out of frame, and the broken bench/signpost clutter. It is far more cohesive than C's play view (which exposed noisy ground, blobby trees, washed-out traveler, cross signpost).
- **Is desktop composition excellent?**
  **Yes, close to excellent (8.5).** The 1920×1080 benchmark is a balanced 3/4 diorama with a clear focal hierarchy and a rich sky strip; the play view is well-framed around the pavilion/inn/well. It is not quite A's 9.0 because the sky band is thin, the ground is heavy, and the HUD covers the left island in benchmark mode.
- **Is mobile composition excellent?**
  **No — decent (7.5–8.0), not excellent.** The portrait view fills the screen and the HUD fits without overflow (a real fix from V2), and the benchmark framing shows the tower, pavilion, inn edge, well, characters, sky, and cloud sea. But the inn and elder's house are cropped at the edges, the bottom quarter is a random-looking cluster of fence/banner/purple rock/mailbox/crate, and the subtitle truncates.

---

## 5. Acceptance targets

| Target | Result | Met? |
|---|---|---|
| Overall average ≥ 8.5 | **8.4** | **No — 0.1 short** |
| No category below 8 | Lowest categories: Material craftsmanship **8.0**, Gameplay appearance/cohesion **8.0** | **Yes (at the boundary)** |
| Overall premium feel ≥ 8.5 | **8.5** | **Yes (at the boundary)** |

The 8.5 overall target is missed by 0.1. The gap is small and concentrated in two fixable areas: ground craft (cobble repetition + dirt speckle) and play-view framing/sky visibility, plus the broken bench and soft bell. Fixing those should push material craftsmanship and gameplay to 8.5+ and the average past 8.5.

---

## 6. Verdict

**The C+A hybrid direction is viable for production — continue it; do not fall back to fixed-camera 2D.**

- V3 proves the hybrid thesis: a real 3D playable set (orbit/zoom, shadows, depth-correct occlusion, extensible Blender/texture pipeline) can now carry A-level pixel-art craftsmanship and cohesion, with a painted sky/cloud backdrop that restores the "village above the clouds" identity. It matches A's average (8.4) and beats C by 1.3 points, while being much lighter than C (78 draw calls / 121k triangles / 553.7 KB gzip vs 403 draw calls / 2.75 MB models + 297 KB plates / 568.5 KB gzip) and faster on SwiftShader (2.5 fps high-1080, 10.5 fps low-720, 15.8 fps mobile-low vs C's 2.6 fps).
- A fixed-camera 2D fallback would throw away the real depth, camera freedom, and extensibility that V3 now delivers without a visible quality penalty. The remaining defects are art-pass fixes, not architectural ones.
- **Priority fix list to clear 8.5:**
  1. **Ground:** break up the cobble grid repetition (larger/varied stone clusters, softer contrast, fewer uniform rows), calm the dirt speckle, and add subtle grass variation. This is the single biggest visual win in gameplay.
  2. **Bench left of the pavilion:** fix the collapsed/tilted planks and grey legs; separate it from the signpost so both read cleanly.
  3. **Play-view framing:** raise the follow-camera pitch/FOV slightly so a strip of sky/cloud sea stays visible in ordinary gameplay, preserving the village-above-clouds identity.
  4. **Bell:** sharpen the silhouette (clear rim, clapper, highlight) and move/trim the banners so the bell is not hidden from the benchmark angle.
  5. **Benchmark framing:** give the sky/cloud sea a little more height (~20–25% of frame) and move the top-left HUD badge so it does not cover the left island house.
  6. **Banners/well roof:** add a little fold/wave to the banners and a pitched/beveled read to the well roof.
  7. **Left island house:** replace the horizontal stripes with plaster/timber or stone.
  8. **Mobile:** tighten the bottom foreground cluster (fence/banner/purple rock/mailbox/crate), keep the pavilion + inn + sky in the portrait frame, and let the subtitle wrap or shorten.
  9. **Real-GPU verification:** measure high/medium/low on a mid-range laptop and a phone; SwiftShader numbers are not representative.
- **Main risk:** real-GPU performance is still unverified, and the ground/foreground art pass must actually land — without it V3 stays at 8.4 ("a very good HD-2D diorama with a repetitive floor") rather than crossing into 8.5+.

---

## 7. Evidence list

- **V3 captures:** `renders/PIXE-2/m1-v3/v3-bench.png`, `v3-play.png`, `v3-prompt.png`, `v3-bell.png`, `v3-dialogue.png`, `v3-mobile-bench.png`, `v3-mobile.png`, `v3-low.png`, `v3-med.png`, `compare-a-c-v3.jpg`, `compare-a-v3-play.jpg`, `v3-crops.jpg`, `v3-gameplay.mp4`, `v3-perf.json`, `v3-bundle.json`.
- **A/C baselines:** `renders/PIXE-2/m1-v2/clean-a.png`, `clean-c.png`, `reviewer-rubric.md`.
- **Live verification (headless Chromium / Playwright / SwiftShader):** `live-bench-1600.png`, `live-bench-1920.png`, `live-bench-clean2-1920.png`, `live-play-1600.png`, `live-play-moved.png`, `live-play-orbit.png`, `live-play-zoom.png`, `live-play-to-bench.png`, `live-interact-e2.png`, `live-mobile-play.png`, `live-mobile-bench.png`, `live-bench-low.png`, `live-bench-medium.png` (scratch copies in `~/.capy/work/review-v3/`).
- **Detail crops:** `crops/bench-sky-left.png`, `bench-sky-right.png`, `bench-tower-elder.png`, `bench-inn.png`, `bench-pavilion.png`, `bench-well-left.png`, `bench-ground.png`, `bench-fg-right.png`, `bench-fg-left.png`, `play-signpost-bench.png`, `play-ground.png`, `play-inn.png`, `play-well-pavilion.png`, `sky-left-island.png`, `sky-center-island.png`, `sky-right-islands.png`, `sky-cloudsea.png`, `bell-close.png`, `bench-signpost-close.png`, `mobile-bottom.png`, `live-bench-prop.png`, `clean2-left-island.png`, `clean2-sky.png`, `clean2-full.png`.
- **Video:** 19 frames at 1 fps + contact sheet (`frames/contact-sheet.png`): loading screen → play view walking → bell prompt/toast → elder dialogue → benchmark view; cohesive throughout, choppy due to SwiftShader.

**Live URL note:** Verified live at `https://lid-grows-extension-sofa.trycloudflare.com/v3/` and `?shot=benchmark` on 2026-12-27 with headless Chromium (Playwright, SwiftShader). Booted, rendered, and was playable: WASD, click-to-walk, E interact (bell prompt + ring toast), orbit drag, wheel zoom, benchmark toggle, mobile 390×844 layout, and low/medium tiers all worked; zero console errors (only the `THREE.Clock` deprecation warning). The live build matches the captured evidence.
