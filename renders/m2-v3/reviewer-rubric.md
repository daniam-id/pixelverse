# PIXELVERSE M2-V3.2 — Blind Art Review Rubric

**Build reviewed:** PIXELVERSE **M2-V3.2** — "Skill Sanctuary" on the Art-First HD-2D Hybrid (C + A) pipeline  
**Live build:** https://lid-grows-extension-sofa.trycloudflare.com/v3/  
**Repo checkout:** `/home/ubuntu/.capy/worktrees/jam_01MAQ1X9E1A0TMKVB3ZZRF1YTG/pixelverse` (branch `m2-v3-skill-sanctuary`)  
**Review date:** 2026-12-27  
**Reviewer stance:** independent, blind art director / visual reviewer. No stake in the approach. I did not open `reports/`, `docs/decisions.md`, any `reviewer-rubric.md`, or any author notes/decisions log. I read source only to drive the live build (debug API, interactable coordinates, HUD selectors, camera logic) and judged only what I could see and run.

---

## §0 Materials inspected and method

### Captures inspected (all at full frame, then 2–4× crops)

**M2-V3.2 evidence set** (`~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m2-v3/`):

- Village: `village-bench.png`, `village-play.png`, `village-low.png`, `village-med.png`, `village-mobile.png`
- Sanctuary: `sanctuary-hero.png`, `sanctuary-hero-nohud.png`, `sanctuary-woken.png`, `sanctuary-play.png`, `sanctuary-rune.png`, `sanctuary-keeper.png`, `sanctuary-stair.png`, `sanctuary-mobile.png`, `sanctuary-low.png`, `sanctuary-med.png`
- Comparisons: `compare-village.jpg`, `compare-sanctuary.jpg`
- Motion: `m2-v3-gameplay.mp4` (1280×720, 25 fps, 39.36 s, medium tier, SwiftShader). Extracted a 10-frame contact sheet and scanned 25–36 s at 5 fps; the full-screen tree clip is at **33.0–33.8 s**.
- Telemetry: `perf.json`, `bundle.json`

**Baselines inspected** (`~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/`):

- `m1-v2/final-a.png` (A, hand-painted 2D), `m1-v2/final-c.png` (C, earlier hybrid 2.5D)
- `m1-v3/v3-bench.png`, `v3-play.png`, `v3-mobile.png`, `v3-low.png`, `v3-med.png` (M1-V3.2 benchmark)

**Crops made and inspected** (2–4×, LANCZOS; nearest-pixel checks where useful):

- Sanctuary: arch (including the cyan `rune_glow` panels), hut (roof, door, both windows), altar crystal + dais + pedestal, rune stones (left and right groups, glyph plaques, keeper), all six rune effects individually (Light, Motion, Sound, Weather, Making, Gravity), paving/terrace, right-hand tree cluster, constellation (dormant and woken), spring/waterfall, rim stones and lanterns, stair/cliff, woken beam.
- Village: bridge, stream, bell pavilion, houses/inn/elder's house/tower, foreground grass, HUD.
- UI: top-left title card + badge + runes chip, top-right actions, rune dialogue, keeper dialogue, elder dialogue, mobile top third and bottom third (sanctuary and village).

### Live verification method

- Headless Chromium via Playwright `playwright-core` 1.66.1, Chromium at `~/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`, SwiftShader flags: `--enable-unsafe-swiftshader --use-gl=angle --use-angle=swiftshader --ignore-gpu-blocklist --enable-webgl --disable-dev-shm-usage --no-sandbox`.
- Desktop **1280×720 high**: full interaction flow (boot, movement, bell, elder dialogue, view cycle, weather rune, keeper, all six runes → woken, arch plaque, stair, sound toggle, `?hud=0`, `?perf=1`).
- Desktop **1920×1080 high / low / medium**: hero (`?shot=sanctuary`), benchmark, play, quality tiers, perf overlay.
- Desktop **1280×720 medium**: hero and benchmark.
- Mobile **390×844 DPR 2 touch** (low and high): layout, overflow, USE button, badge/runes/prompt/USE rects, real `touchscreen.tap` on USE, dialogue persistence, close via tap, toast vs badge/runes, tap-to-walk.
- Targeted tests: 1280×720 toast vs badge/loc/actions; mobile toast vs runes chip; keeper dialogue framing; orbit at Rune of Making/Light/Motion/Sound; hover/active button computed style; elder dialogue recheck; spring view; canvas render resolution.
- All runs checked HTTP status, `window.__pixelverse.ready === true`, console errors, page errors, failed requests, and HTTP ≥400 responses.
- Live captures and raw JSON results are in `~/.capy/work/review-m2v32/live/` (`results-partial.json`, `results2.json`, `results3.json`).

### Live-vs-capture diff method

- Decoded both images to RGB, computed per-pixel absolute difference, and reported **MAD**, **p95**, **% pixels > 16**, and **% pixels > 32**.
- Fixed-camera pairs (hero, benchmark, low, medium, mobile, woken) are the meaningful build-match check. Play/stair captures use different camera/player states, so their full-frame diffs are reported but not treated as build mismatches; visual inspection confirms the same set pieces and state.

### Blindness note

I did not read any author report, decisions log, notes, previous review, or prior rubric. I did not inspect M2-V3.1 directly; §4 compares the current evidence to the M2-V3.1 anchor profile and the M1-V3.2/M2-V3 anchors, and says so explicitly.

---

## §1 Scorecard

### Criteria × anchors

| # | Criterion | A (hand-painted 2D) | C (earlier hybrid 2.5D) | M1-V3.2 | M2-V3 | M2-V3.1 | **M2-V3.2** |
|---|---|---:|---:|---:|---:|---:|---:|
| 1 | Material craftsmanship | — | — | 8.3 | 8.2 | 8.3 | **8.2** |
| 2 | Architectural detail | — | — | 8.5 | 8.4 | 8.4 | **8.3** |
| 3 | Composition | — | — | 8.7 | 8.4 | 8.4 | **8.1** |
| 4 | Character integration | — | — | 8.8 | 8.7 | 8.7 | **8.6** |
| 5 | Atmospheric depth | — | — | 8.8 | 8.7 | 8.7 | **8.7** |
| 6 | Original artistic identity | — | — | 9.0 | 8.9 | 8.9 | **8.9** |
| 7 | Gameplay appearance / cohesion | — | — | 8.5 | 8.2 | 8.4 | **8.2** |
| 8 | Overall premium feel | — | — | 8.6 | 8.3 | 8.4 | **8.4** |
| 9 | Would a player stop and admire it? | — | — | 8.9 | 8.7 | 8.7 | **8.6** |
| | **Overall (average)** | **8.4** | **7.1** | **8.68** | **8.61** | **8.54** | **8.44** |

*A and C category cells are "—" because the brief supplied only their overall anchors; I did not invent category splits for them.*

### Acceptance targets verdict

| Target | Result | Verdict |
|---|---|---|
| Overall ≥ 8.5 | **8.44** | **Not met** (short by 0.06) |
| No category below 8 | Lowest: Composition **8.1** | **Met** |
| Overall premium feel ≥ 8.5 | **8.4** | **Not met** (short by 0.1) |

**Verdict:** two of three acceptance targets are narrowly missed; the floor target (no category below 8) is met. This is not a quality collapse — the village, UI, atmosphere, and identity are strong — but the sanctuary's camera/tree occlusion and focal material rough edges keep the combined score below the bar.

### Comparison to anchors

- **vs A (8.4):** M2-V3.2 is essentially tied overall (8.44 vs 8.4), but the comparison is not apples-to-apples. A is a flat hand-painted 2D baseline with strong art direction; M2-V3.2 has more depth, lighting, atmosphere, and a second location, but its sanctuary material/camera issues keep it from clearly surpassing A. The **village portion alone (8.71)** is above A; the **sanctuary portion (8.27)** drags the combined score down.
- **vs C (7.1):** M2-V3.2 is clearly ahead (+1.34 overall). The V3 pipeline's lighting, sprites, UI, and set pieces are much stronger than C's blurry/painterly hybrid; `compare-village.jpg` shows the leap.
- **vs M1-V3.2 (8.68):** M2-V3.2 is below (−0.24). The village matches the M1-V3.2 benchmark's quality, but the sanctuary is materially simpler and the combined build is pulled down by composition/gameplay camera defects and material rough edges. M2-V3.2 is lower in every category except identity (8.9 vs 9.0) and atmosphere (8.7 vs 8.8), where it is close.
- **vs M2-V3 (8.61):** M2-V3.2 is below (−0.17). Premium improved slightly (+0.1: 8.4 vs 8.3), material/atmosphere/identity/gameplay tie, but architecture (−0.1), composition (−0.3), character (−0.1), and stop-and-admire (−0.1) are lower. The composition drop is driven by the tree occlusion and keeper framing.
- **vs M2-V3.1 (8.54):** M2-V3.2 is below (−0.10). Material (−0.1), architecture (−0.1), composition (−0.3), character (−0.1), gameplay (−0.2), stop-and-admire (−0.1) are lower; atmosphere/identity/premium tie. The drop is not a functional regression — the loop works — but the current evidence exposes camera/tree occlusion and focal material issues that the anchor profile did not penalize as heavily. If those are fixed, the build should return to ~8.55–8.6.

---

## §2 Per-location and per-set-piece scores

### Per-location

| Location | Material | Architecture | Composition | Character | Atmosphere | Identity | Gameplay | Premium | Stop & admire | **Overall** |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Origin Village** | 8.6 | 8.6 | 8.6 | 8.8 | 8.8 | 8.9 | 8.7 | 8.7 | 8.7 | **8.71** |
| **Skill Sanctuary** | 7.9 | 8.0 | 8.0 | 8.4 | 8.7 | 8.9 | 7.9 | 8.2 | 8.4 | **8.27** |

**Combined build:** 8.44. The village is at M1-V3.2 benchmark level; the sanctuary is the weaker half. The sanctuary's atmosphere and identity are strong; its material, architecture, composition, and gameplay appearance are held back by the tree occlusion and simpler focal set pieces.

### Per-set-piece

| Set piece | Score | Notes |
|---|---:|---|
| Origin Village benchmark (bell pavilion, inn, elder's house, tower) | **8.7** | Rich, warm, detailed; strong focal hierarchy; best-in-class for this pipeline. |
| Village bridge & stream | **8.4** | Bridge adds depth and a new landmark; stonework is blocky and the stream is a flat ribbon without reflections, but it reads well at full frame. |
| Sanctuary arch | **7.8** | Good silhouette and banners; blocky stonework; two flat cyan `rune_glow` rectangles read as placeholders; the six lintel marks described in dialogue are not visible. |
| Sanctuary hut | **8.0** | Charming round hut, good blue conical roof and wooden door; left window is a flat unlit peach rectangle while the right window glows; walls are simple. |
| Altar crystal & dais | **7.8** | Crystal is a flat two-tone cyan diamond; pedestal has two flat cyan squares; dais ring is crude blocky segments with gaps. Woken beam payoff lifts the moment, but the base object is under-detailed. |
| Rune stones | **8.0** | Readable glyph plaques and solid silhouettes; plaques look like pasted UI icons; two peaked-cap stones vs four flat-cap stones is inconsistent. |
| Six rune effects | **8.2** | Distinct and readable: Light 8.5 (prism + rainbow rays), Sound 8.4 (crystals + rings + notes), Weather 8.4 (cloud bubble), Motion 8.3 (orbiting stones), Gravity 8.3 (dark pearl + ring), Making 7.4 (blocky beige golem reads as a robot/UI icon and becomes giant rectangles at close range). |
| Paving / terrace | **7.9** | Close-up shows rounded cobbles with moss and dark grout; at full frame it reads as a uniform grid, and the intended concentric ring mosaic is not visible. |
| Right-hand tree cluster | **7.5** | Stylized pines read at full frame; close-up foliage is coarse with large flat pale-green/white patches; the cluster is the direct cause of the play/dialogue occlusion. |
| Constellation | **8.0** | Strong concept and woken payoff (8.6); dormant state (7.5) is thick dark-teal pixel lines with large purple diamond nodes, reading as a wireframe/network overlay rather than a celestial constellation. |
| Spring / waterfall | **7.7** | Thin waterfall strip behind the arch; basin hidden behind rune stones; not visible in the hero framing. Under-showcased. |
| Rim stones & lanterns | **8.2** | Simple low blocks; cyan lanterns are a nice accent and read well. |
| Stair / cliff transition | **8.0** | Dramatic stair climb with village below; cliff wall is a giant banded strata face with little sculpted variation and dominates half the frame. |
| Woken beam | **8.2** | Clear, dramatic payoff; hard-edged dithered cylinder with scanline bands, opaque enough to obscure the hut roof; lacks soft falloff/glow. |
| Dialogue boxes | **8.8** | Polished parchment/gold, readable serif body, clear Close button; consistent across village and sanctuary; mobile version is clean. |
| HUD | **8.5** | Cohesive title card, badge, runes chip, actions; minor issues: bold cyan 6 reads as 8, stale perf overlay label, village badge copy mentions runes/constellation. |
| Mobile layout | **8.2** | No overflow; USE works with real touch; toast/badge/runes/prompt/USE do not overlap; tap-to-walk works. Framing crops out hut/altar; buttons wrap; no movement hint; canvas is 195×422 upscaled 4×. |

---

## §3 Ranked defects

### Major

**M1. Sanctuary play camera is occluded by the east/south tree cluster; the video shows a full-screen tree clip.**
- **Evidence:**
  - `m2-v3-gameplay.mp4` at **33.0–33.8 s**: the screen fills with giant green tree pixels for ~1 s while the prompt reads "Touch the Rune of Making" and the HUD shows Runes 5/6. This is normal play, not a contrived camera.
  - Live `orbit-rune-sound-base.png`: giant pines cover ~70% of the frame and completely hide the player and the Rune of Sound stone at the default camera.
  - Live `orbit-rune-motion-left.png`: giant pines cover ~60% of the frame, hiding the player and most of the scene.
  - Live `d1280-low-rune-rune-motion.png`, `d1280-low-rune-rune-sound.png`, `d1280-low-rune-rune-weather.png`: trees dominate the foreground; the player is hidden or reduced to a sliver.
  - Live camera positions: at Rune of Light the camera is at `(56.07, 18.73, 6.58)`, **0.42 units** from tree `san-t5` at `(56.1, 7.0)`; at Rune of Making it is at `(55.21, 19.13, 6.35)`, **1.10 units** from `san-t5`. The tree half-width is ~2.0, so the camera sits inside the billboard footprint; the video shows the billboard crossing the near plane during the approach.
  - At Rune of Sound the camera is at `(59.78, 19.13, 18.02)`; tree `san-t6` at `(52.4, 10.0)` lies on the camera→player line.
- **Root cause (from camera logic):** the camera avoidance/pull-in handles buildings, hut, and altar, but not tree billboards. The tree cluster at `(52.4–57.2, 4.8–10.0)` sits in the default camera arc for the eastern/southern runes.
- **Impact:** the core rune-lighting loop is visually broken at several stations; the player cannot see their character or the rune stone; the full-screen green clip is jarring. This is the top defect and the main reason composition/gameplay sit at 8.1/8.2.
- **Fix direction:** include tree billboards in camera avoidance/pull-in (or move/remove the east cluster), fade/shrink trees that cross the camera→player line, and add a camera test at all six rune stations plus the approach transitions.

**M2. Sanctuary Keeper dialogue hides the NPC and player behind foreground pines.**
- **Evidence:** `sanctuary-keeper.png`; live `play-1920-high-keeper-dialogue.png`; live `d1280-low-keeper-dialogue.png`. In all three, the foreground pine cluster covers the center/right of the frame; the Keeper is reduced to a sliver of purple robe behind the tree, and the player is hidden. The dialogue box is the only readable element.
- **Root cause:** same tree-occlusion issue. At the keeper position `(46.2, 3.2)`, the camera is at `(57.29, 18.92, 14.94)`; tree `san-t6` at `(52.4, 10.0)` lies directly on the camera→keeper line.
- **Impact:** a key NPC conversation is visually broken — the player is talking to a tree. This is a Major composition/character-integration defect.
- **Fix direction:** same tree occlusion fix; ensure the keeper dialogue camera has clear line-of-sight to keeper and player; add a framing test for the keeper interaction.

**M3. Flat cyan `rune_glow` panels on the arch and altar read as untextured placeholder quads; the arch's promised six lintel marks are absent.**
- **Evidence:** `arch_cyan.png`, `altar_cyan.png`, `sanctuary-hero.png`, `sanctuary-rune.png`, live `d1280-low-arch-prompt.png`. The arch has two large bright-cyan rectangles on the pillars with no glyph, bevel, frame, or texture; the altar pedestal has two similar flat cyan rectangles. The arch dialogue says "Six marks are carved into the lintel, one for each rune", but the lintel is plain stone and no six marks are visible.
- **Impact:** the sanctuary's two most important focal objects look unfinished at close range and in the hero; the narrative/visual mismatch undermines the "carved rune" story. This is the main material defect keeping material at 8.2 and premium at 8.4.
- **Fix direction:** replace the flat quads with inset glyph plates/emissive textures (six distinct marks on the lintel, smaller framed rune panels on the pedestal); reduce saturation/size; add bevel/shadow so they sit in the stone.

### Minor

**m1. Rune effects are oversized at close range; the Making golem reads as a blocky robot/UI icon.**
- **Evidence:** `spring-view-orbit.png` (the Making golem fills the foreground as giant beige/cyan rectangles), `sanctuary-rune.png` (huge cloud bubble), `sanctuary-mobile.png` (cloud bubble dominates). The six effects are distinct and readable at hero distance, but the 2.4-world-unit billboards become giant pixel blobs when the camera is close. The golem's beige halo and blocky body read more like a character icon than a magical construct.
- **Fix direction:** scale effects down with camera distance or cap screen-space size; refine the golem silhouette/halo; add depth/glow so they sit in the world rather than on top of it.

**m2. Dormant constellation reads as a wireframe/network overlay.**
- **Evidence:** `constellation_close.png`, `sanctuary-hero.png`, `sanctuary-hero-nohud.png`. Thick dark-teal pixel lines with large flat purple diamond nodes; low contrast against the blue-hour sky; the lines cross the floating islands and arch like a diagram. The woken state is much better (bright cyan/white lines, glowing nodes).
- **Fix direction:** thinner lines, smaller star-like nodes, subtle sparkles/twinkle, a more celestial palette in the dormant state; keep the strong woken transformation.

**m3. Tree billboards are coarse at close range.**
- **Evidence:** `tree_close.png`, `orbit-rune-sound-base.png`, `sanctuary-keeper.png`. Large flat pale-green/white patches and blocky silhouettes; when the trees fill the frame they look like low-res sprites rather than crafted trees.
- **Fix direction:** higher-resolution or more layered foliage with less flat highlight area; reduce the size/opacity of trees near the camera; keep the stylized pine silhouette.

**m4. Woken beam is a hard-edged dithered cylinder.**
- **Evidence:** `woken_beam_close.png`, `sanctuary-woken.png`. The beam is opaque, with visible horizontal scanline/dither bands and hard rectangular edges; it obscures the hut roof and background. It reads as a pixel-art light pillar, but lacks soft falloff/glow.
- **Fix direction:** soften the edge, increase transparency/falloff toward the top and sides, reduce hard dither bands, add motes/glow; keep the bright core.

**m5. Cliff wall is repetitive and dominates the stair shot.**
- **Evidence:** `sanctuary-stair.png`, live `play-1920-high-stair.png`, `d1280-low-stair.png`. The cliff face is a giant banded strata wall with little sculpted variation; it occupies half the frame and reads as a shader pattern rather than rock.
- **Fix direction:** break up the bands with outcrops, ledges, moss, cracks, and larger-scale variation; reduce the wall's visual dominance or add foreground interest.

**m6. Mobile sanctuary framing crops out the hut and altar crystal.**
- **Evidence:** `sanctuary-mobile.png`, live `m390-low-sanctuary-prompt.png`, `m390-high-sanctuary-prompt.png`. The arch, rune stones, player, and cloud bubble are visible, but the altar crystal and hut are off-screen right; the right-hand tree is clipped. The mobile view reads as a sanctuary, but misses its main landmarks.
- **Fix direction:** adjust the portrait hero/play camera target/FOV (or use a dedicated portrait composition) to include the altar/hut or a tighter arch+altar composition; test at 390×844.

**m7. Hut left window is flat and unlit.**
- **Evidence:** `hut_windows.png`. The left window is a flat peach rectangle with a dark frame and no panes/glow; the right window glows warm yellow with light spill. The asymmetry looks unfinished.
- **Fix direction:** add panes/frame/glow or make the left window a closed wooden shutter.

**m8. Spring/waterfall is under-showcased.**
- **Evidence:** `spring_close.png`, live `spring-view.png`. The waterfall is a thin flat strip behind the arch; the spring basin is hidden behind rune stones; neither is visible in the hero framing.
- **Fix direction:** reposition/scale the spring and waterfall so they read as a landmark; add foam/mist and a clearer sightline from the plaza.

**m9. Rune stone plaques look like pasted UI icons; stone shapes are inconsistent.**
- **Evidence:** `rune_stone_close.png`, `runes_left.png`, `runes_right.png`. The glyph plaques are flat blue squares with white pixel icons; two stones have peaked caps and four have flat caps without a clear visual rule.
- **Fix direction:** inset/carve the plaques into the stone with a bevel/shadow; make the peaked-cap stones clearly special (e.g., Light/Sound) or unify the shapes.

**m10. Mobile top-right buttons wrap awkwardly.**
- **Evidence:** `village-mobile.png`, `sanctuary-mobile.png`, live `m390-low-village.png`, `m390-high-sanctuary-prompt.png`. "View: Play" and "Sound on" wrap to two lines inside 44px-high buttons; "Sound on" splits "Sound" / "on". Readable, but cramped.
- **Fix direction:** shorten labels ("Play", "Sound"), use icons, or allow a compact stacked layout on mobile.

**m11. No mobile movement affordance.**
- **Evidence:** live mobile tap-to-walk works (six taps moved the player 0.83–5.87 units), but there is no joystick rendered and the desktop movement hint is hidden on mobile. The only visible control is USE.
- **Fix direction:** add a subtle "tap to walk" hint or a joystick; test discoverability on a real phone.

**m12. Village bridge/stream material is flatter than the houses.**
- **Evidence:** `village_bridge.png`, `village_stream.png`. Bridge stonework is blocky; the stream is a bright flat ribbon without reflections of the bridge/houses. Still good at full frame.
- **Fix direction:** add subtle reflections/foam variation and more stone variation on the bridge.

### Polish

**p1. Bold cyan "6" in the rune counter reads as "8".**
- **Evidence:** `woken_runes_capture.png`, live `woken_runes_1920.png`, `woken_runes_1280.png`. The DOM text is "Runes 6 / 6 · Woken", but the bold cyan 6 in Pixelify Sans has a closed top loop and reads as "8 / 6" at 14px. This is visible in the provided `sanctuary-woken.png` and in live.
- **Fix direction:** use normal weight for the digit, a different font/digit, or a clearer format ("6 of 6"); test at 1280×720.

**p2. Perf overlay still says "M2-V3.1 perf".**
- **Evidence:** live `d1280-low-perf.png`, `d1920-high-perf.png`, `d1920-medium-perf.png`; overlay title reads "M2-V3.1 perf · high tier · sanctuary" while the HUD badge says M2-V3.2.
- **Fix direction:** update the version string to M2-V3.2.

**p3. Village badge copy mentions "runes · constellation".**
- **Evidence:** `village-bench.png`, `village-mobile.png`, live `hover-benchmark-hover.png`. The badge subline is "Art-first hybrid · runes · constellation" on Origin Village; runes/constellation are sanctuary features.
- **Fix direction:** use a location-specific subline (e.g., "Art-first hybrid · bell · bridge" for the village).

**p4. HUD badge subline is low-contrast at small sizes.**
- **Evidence:** `hud_topleft.png`, mobile top crops. The 11px (9px mobile) gray subline on navy is readable but subtle; on mobile it is the smallest text on screen.
- **Fix direction:** raise contrast slightly or shorten the subline.

**p5. Mobile canvas renders at 195×422 and upscales 4×.**
- **Evidence:** live canvas check: 390×844 DPR 2 → canvas `195×422` (0.5 DPR), CSS 390×844; desktop 1920×1080 → canvas `960×540` (2× upscale). The mobile scene is noticeably chunkier than desktop; the DOM HUD is crisp, creating a resolution mismatch.
- **Fix direction:** consider an adaptive mobile DPR (e.g., 0.75–1.0) or a higher default `?res=` for mobile; keep the pixel-art look but reduce the 4× blockiness.

**p6. View button labels read like actions but cycle views.**
- **Evidence:** HUD buttons "View: Play", "View: Benchmark", "View: Sanctuary"; clicking the active "View: Sanctuary" goes to play, clicking "View: Play" goes to benchmark. The repo test expects this cycle, but the label can read as "go to this view" rather than "current view; click to cycle".
- **Fix direction:** add a small cycle affordance or tooltip; keep the existing behavior.

**p7. Rune stone / arch / hut architecture is simpler than the village.**
- **Evidence:** `arch.png`, `hut.png`, `runes_left.png` vs `village_bell.png`, `village_houses.png`. The sanctuary focal pieces have fewer layers of trim, ornament, and material variation than the village's bell pavilion/inn/elder's house.
- **Fix direction:** add trim, carved bands, roof shingles, window frames, and material variation to the arch/hut/altar; this is the main route to lifting material/architecture above 8.3.

---

## §4 What improved vs M2-V3.1 and what regressed

**Blindness caveat:** I did not inspect M2-V3.1 directly. This section compares the current evidence to the M2-V3.1 anchor profile (material 8.3, architecture 8.4, composition 8.4, character 8.7, atmosphere 8.7, identity 8.9, gameplay 8.4, premium 8.4, stop-and-admire 8.7; overall 8.54) and to the M1-V3.2/M2-V3 anchors. "Improved" and "regressed" below mean "visibly stronger/weaker in the current build relative to that anchor profile", not a verified diff against the prior build.

### Improved / still strong

- **A complete second location with a distinct mood.** The sanctuary is not a village reskin: blue-hour palette, cloud sea, floating islands, six rune effects, constellation, woken beam, spring/waterfall, stair/cliff, keeper/arch dialogue. It reads as a real place with its own identity.
- **Woken state is a strong payoff.** Lighting all six runes transforms the constellation, brightens the rune effects, raises the beam, and updates the HUD to "Woken". The progression is clear and satisfying; this is the best moment in the sanctuary.
- **Village remains premium.** The benchmark and play views are rich, warm, and detailed; the bridge/stream adds depth and a new landmark. The village portion (8.71) is at M1-V3.2 benchmark level.
- **Mobile interaction flow is solid.** Real `touchscreen.tap` on USE opens the rune dialogue and it stays open; close via tap works; toast/badge/runes/prompt/USE rects do not overlap; no horizontal overflow; tap-to-walk works (0.83–5.87 units per tap). Low and high quality both run without errors.
- **HUD/dialogue polish.** Parchment/gold dialogue boxes, readable serif body, clean title card/badge/runes chip, consistent actions. Toast placement is fixed at 1280×720 and 390×844; dialogue sits above USE; no overlap found.
- **Stability.** HTTP 200, `ready === true`, zero console errors, zero page errors, zero failed requests, zero HTTP ≥400 responses across all live runs. Bundle is 574.4 KB gzip (v3) vs 569.2 KB (v2c), 16 files; no errors in `perf.json`.
- **Rune effects are distinct and readable at hero distance.** Light prism, orbiting stones, singing crystals, weather bubble, golem, gravity well — each has a clear color and silhouette; the set reads as a system, not six random particles.
- **Atmosphere and identity are the strongest categories.** Blue-hour sanctuary + warm village contrast, floating islands, cloud sea, particles, and the rune/constellation concept give the build a recognizable PIXELVERSE identity.

### Regressed / still weak relative to the anchor profile

- **Composition and gameplay appearance dropped the most (−0.3 / −0.2 vs M2-V3.1).** The sanctuary play camera is occluded by the east/south tree cluster; the video shows a full-screen tree clip at 33.0–33.8 s; the keeper dialogue hides the NPC; Rune of Sound/Motion/Weather views hide the player or rune stone. Whether new in V3.2 or carried over, this is the dominant issue in the current build and the main reason the overall score is 8.44 rather than ≥8.5.
- **Material/premium did not reach the 8.5 target.** Flat cyan `rune_glow` panels on the arch/altar, simple hut/arch, coarse tree billboards, dormant constellation wireframe, hard-edged beam, and repetitive cliff keep material at 8.2 and premium at 8.4. The sanctuary material (7.9) is well below the village (8.6) and below the M2-V3.1 material anchor (8.3).
- **Mobile sanctuary framing is weaker than desktop.** The portrait crop loses the hut and altar crystal; the arch + runes + cloud bubble remain, but the composition is less balanced. The mobile canvas is 195×422 upscaled 4×, noticeably chunkier than desktop.
- **HUD polish issues remain.** Bold cyan 6 reads as 8 in the woken counter; perf overlay still says M2-V3.1; village badge copy mentions runes/constellation; mobile action buttons wrap; no movement hint.
- **Architecture/detail slightly lower than M2-V3.1.** The sanctuary's arch, hut, altar, and rune stones are simpler than the village's focal architecture; the stair/cliff is dramatic but repetitive. The arch's six lintel marks are described in dialogue but not visible.
- **No functional regression found.** The full interaction flow, six-rune loop, woken state, dialogue, view cycle, sound toggle, HUD=0, perf overlay, mobile USE tap, and tap-to-walk all work. The regression is visual/compositional, not functional.

---

## §5 Live verification summary

### Flows exercised

- **Desktop 1280×720 high:** boot (HTTP 200, `ready === true`), title/badge/buttons, WASD movement (1.72 units), bell ring + toast, elder dialogue open/close, view cycle Play → Benchmark → Sanctuary → Play, weather rune interaction + dialogue + toast, keeper dialogue, all six runes lit → `sanctuaryWoken === true`, HUD "Runes 6 / 6 · Woken" (DOM), arch plaque dialogue, stair/cliff teleport, sound toggle (`muted === true`), `?hud=0` (UI count 0), `?perf=1` overlay.
- **Desktop 1920×1080 high/low/medium:** hero (`?shot=sanctuary`), benchmark, play, quality tiers, view cycle, perf overlay. All three tiers loaded and rendered; no errors.
- **Desktop 1280×720 medium:** hero and benchmark; no errors.
- **Mobile 390×844 DPR 2 touch (low and high):** layout, overflow 0, USE visible, buttons, badge/runes/prompt/USE rects, real `touchscreen.tap` on USE → dialogue visible and stays open (`dialogueAfterTap = 1`, `dialogueAfterSecondTap = 1`), close via tap (`dialogueAfterClose = 0`), toast vs badge/runes no overlap, bell toast, tap-to-walk (six taps moved 0.83–5.87 units). No errors.
- **Targeted:** 1280×720 toast vs badge/loc/actions no overlap; keeper dialogue rect; rune/arch/stair camera; orbit at Rune of Making/Light/Motion/Sound; hover/active button computed style (gold/ink, correct); elder dialogue recheck (visible); spring view; canvas resolution check.

### Errors / failures

- **HTTP:** all page navigations returned **200**.
- **Ready:** `window.__pixelverse.ready === true` on every run.
- **Console errors:** **0**.
- **Page errors:** **0**.
- **Failed requests:** **0**.
- **HTTP ≥400 responses:** **0**.
- **Mobile overflow:** **0** (scrollWidth − clientWidth).
- **HUD overlaps:** none found. 1280×720 toast vs badge: no overlap; mobile toast vs badge/runes: no overlap; prompt vs USE: no overlap; dialogue vs USE: no overlap.
- **Touch USE:** real tap opens dialogue and it stays open; second tap after closing reopens and stays open.
- **Tap-to-walk:** works; earlier single-tap test at a non-walkable point returned 0 movement, but the dedicated six-tap test moved the player every time. Not a defect.
- **Hover/active button:** computed style is gold background / ink text when active and hovered; the dark "View: Benchmark" seen in two early screenshots was a transient capture-timing artifact, not reproducible. Not a defect.
- **Elder dialogue:** visible on recheck; the missing-dialogue screenshot in the first run was a transient capture-timing artifact, not reproducible. Not a defect.

### Live-vs-capture diffs

Fixed-camera pairs (meaningful build-match check):

| Capture | Live counterpart | MAD | p95 | % > 16 | % > 32 | Reading |
|---|---|---:|---:|---:|---:|---|
| `sanctuary-hero.png` | 1920 high hero | **1.14** | 3.0 | 1.82% | 1.11% | Excellent match; differences are animated rune effects/particles. |
| `sanctuary-low.png` | 1920 low hero | **1.55** | 4.0 | 2.75% | 1.97% | Excellent match. |
| `village-bench.png` | 1920 high benchmark | **4.41** | 18.0 | 8.98% | 5.43% | Geometry matches; differences concentrated on swaying trees, grass, particles, and the view button. |
| `sanctuary-med.png` | 1280 medium hero | **5.33** | 25.0 | 11.74% | 5.87% | Geometry matches; differences concentrated on animated rune effects, constellation stars, grass. |
| `sanctuary-mobile.png` | 390 low prompt | **9.20** | 50.0 | 21.60% | 12.64% | HUD/prompt/USE match; differences concentrated on animated rune effects/cloud bubble, grass, tree edges. |
| `village-mobile.png` | 390 low village | **1.14** | 2.0 | 2.54% | 1.70% | Excellent match. |
| `sanctuary-woken.png` | 1920 high woken hero | **4.48** | 16.0 | 7.55% | 4.64% | Scene matches; differences are beam animation, particles, constellation twinkle, prompt text. |
| `village-play.png` | 1920 high village start | **4.04** | 20.0 | 9.21% | 4.85% | Geometry matches; animation differences. |
| `village-low.png` | 1920 low village start | **8.87** | 49.0 | 19.71% | 11.78% | Low tier has fewer particles/shadows; animation differences; geometry matches. |
| `village-med.png` | 1280 medium village start | **6.03** | 28.0 | 13.01% | 6.61% | Geometry matches; animation differences. |

Non-comparable full-frame pairs (different camera/player state, not build mismatches):

- `sanctuary-play.png` vs live default play: MAD 34.14, p95 111, 70.53% > 16. The capture is zoomed/orbited differently (player off-center, arch larger, hut off-screen); live zoom-to-13 and visual inspection confirm the same scene/set pieces.
- `sanctuary-stair.png` vs live stair: MAD 30.99, p95 106, 68.48% > 16. The capture is at a different stair position (player higher, camera closer to cliff); live confirms the same stair/cliff/village set. Note: `sanctuary-stair.png` is the **Origin Village** side of the stair/cliff transition (HUD title "Origin Village"), not the sanctuary plateau.

**Conclusion:** the served build matches the evidence. Fixed-camera diffs are small and explained by animation/time/quality; no structural mismatch was found. The play/stair captures are different camera states, not a different build.

### Perf / bundle notes

- `perf.json` (SwiftShader software rendering; **not representative of real GPU**): high-1080 1.8 fps, medium-720 2.3 fps, low-1080 1.5 fps, low-720 4 fps, mobile-low 11.4 fps, mobile-high 6.9 fps, sanctuary-high 2.1 fps, sanctuary-low 1.5 fps. Calls: 85 high / 46 low; triangles: ~149k high / ~82k low; textures: 66/61 high, 45/41 low; geometries: 49/56 high, 46/42 low. No errors.
- `bundle.json`: v3 16 files, 1920.5 KB raw, 574.4 KB gzip; v2a 11 files, 901.2 KB raw, 259.9 KB gzip; v2c 18 files, 1906.5 KB raw, 569.2 KB gzip. v3 is ~5 KB gzip heavier than v2c.
- Canvas resolution: desktop 1920×1080 renders at 960×540 (0.5 DPR, 2× upscale); mobile 390×844 DPR 2 renders at 195×422 (0.5 DPR, 4× upscale). Intentional pixel-art scaling, but mobile is noticeably chunkier.
- Perf overlay title is stale: "M2-V3.1 perf" (see p2).

---

## §6 Recommendation

### **Another focused pass needed** (not a rebuild)

The build is close and the foundation is strong: the village is premium, the sanctuary has a distinct blue-hour identity, the woken payoff works, the UI/dialogue are polished, and the live build is stable with no errors. But two Major camera/occlusion defects and one Major focal-material defect keep it below the acceptance targets:

- Overall **8.44** < 8.5 (short by 0.06)
- Premium **8.4** < 8.5 (short by 0.1)
- No category below 8: **met** (lowest 8.1)

This is a focused fix list, not a redesign. The village and UI should not be touched except for the small copy/legibility polish.

### What would flip it

1. **Fix sanctuary camera/tree occlusion (M1).** Add tree billboards to camera avoidance/pull-in, or move/remove the east tree cluster, or fade/shrink trees that cross the camera→player line. Verify line-of-sight to player and rune stone at all six rune stations and during approach transitions; add a camera test for Rune of Sound/Motion/Weather/Light/Making and the keeper dialogue. This alone should lift composition/gameplay by ~0.3–0.4 and remove the full-screen tree clip.
2. **Fix keeper dialogue framing (M2).** Ensure the camera shows the Keeper and player; no foreground tree between camera and keeper. Add a framing test.
3. **Replace the flat cyan `rune_glow` panels (M3).** Use inset glyph plates/emissive textures on the arch and altar; add the six lintel marks described in the arch dialogue; reduce saturation/size. This should lift material/premium.
4. **Secondary polish (m1–m12, p1–p7):** reduce rune effect billboard size at close range and refine the Making golem; make the dormant constellation more celestial (thinner lines, stars, less wireframe); soften the woken beam; improve mobile sanctuary framing to include the hut/altar; fix the bold 6 legibility; update the perf overlay to M2-V3.2; fix the village badge copy; add a mobile movement hint; improve cliff variation and the hut's left window.
5. **Re-run live verification and fixed-camera diffs.** If M1–M3 are fixed, the build should reach ~8.55–8.6 overall and premium ≥8.5, flipping the recommendation to **approve with minor fixes** (or **approve** if the secondary polish also lands).

### What would not flip it

- Adding more content, more runes, or more locations. The issue is focused camera/occlusion and material polish, not scope.
- Removing all sanctuary trees. The right-hand tree cluster is a good composition element; keep it, but keep it out of the camera corridor and reduce its close-range blockiness.
- Hiding the problem with a lower camera distance or a fixed camera. The play camera needs to work at all six rune stations and during transitions, including orbit and approach.

**Bottom line:** M2-V3.2 is a strong, stable build with a premium village and a distinctive sanctuary, but it is not yet at the acceptance bar. Fix the tree occlusion/keeper framing and the flat cyan rune panels, then re-verify; that is the shortest path to ≥8.5 overall and ≥8.5 premium.
