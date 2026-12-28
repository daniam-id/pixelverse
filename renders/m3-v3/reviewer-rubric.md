# PIXELVERSE M3-V3 — "Project Kingdom" — Blind Art Director Review

**Build:** M3-V3 on the Art-First HD-2D Hybrid (C + A) pipeline — Origin Village, Skill Sanctuary, and Project Kingdom.
**Review date:** 2026-12-27
**Reviewer stance:** Independent, blind art-direction review. No author reports, decisions log, notes, previous reviews, or reviewer rubrics were read. Source was read only to drive the live build (debug API, interactable coordinates, HUD selectors, and the implementation of the set pieces under review).

---

## §0 Materials inspected and method

### Captures inspected (all at full frame, then 2–4× crops)
- **Project Kingdom:** `kingdom-hero`, `kingdom-hero-nohud`, `kingdom-play`, `kingdom-gate`, `kingdom-gust`, `kingdom-terrace`, `kingdom-bridge`, `kingdom-atlas-prompt`, `kingdom-atlas`, `kingdom-forge`, `kingdom-orrery`, `kingdom-lookout`, `kingdom-herald`, `kingdom-hall`, `kingdom-standard`, `kingdom-low`, `kingdom-med`, `kingdom-mobile`, `kingdom-mobile-pavilion`, `kingdom-hero-mobile`.
- **Refreshed Origin Village:** `village-bench`, `village-play`, `village-low`, `village-med`, `village-mobile`.
- **Refreshed Skill Sanctuary:** `sanctuary-hero`, `sanctuary-hero-nohud`, `sanctuary-play`, `sanctuary-rune`, `sanctuary-keeper`, `sanctuary-stair`, `sanctuary-low`, `sanctuary-med`, `sanctuary-mobile`.
- **Comparisons:** `compare-village.jpg`, `compare-sanctuary.jpg`, `compare-kingdom.jpg`.
- **Video:** `m3-v3-gameplay.mp4` (1280×720, 25 fps, 58.16 s, H.264; contact sheet plus frames at 0 s, 20 s, 40 s).
- **Telemetry:** `perf.json`, `bundle.json`.
- **Baselines:** `m1-v2/final-a.png`, `m1-v2/final-c.png`, `m1-v3/v3-bench.png`, `v3-play.png`, `v3-mobile.png`, `v3-low.png`, `v3-med.png`.

### Live build verification
- **URL:** `https://lid-grows-extension-sofa.trycloudflare.com/v3/` (HTTP 200).
- **Browser:** headless Chromium 1260 at `~/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`, driven with `playwright-core` from the repo's `node_modules`, SwiftShader flags `--enable-unsafe-swiftshader --use-gl=angle --use-angle=swiftshader --ignore-gpu-blocklist --enable-webgl --disable-dev-shm-usage --no-sandbox`.
- **Desktop flow:** 1280×720, high tier — boot, movement, view cycle (Play → Benchmark → Sanctuary → Kingdom → Play), village bell/toast and Elder dialogue, sanctuary Rune of Weather plus all six runes and Keeper, cliff stair, gorge bridge, gate gust, gate doors, three pavilions, lookout, herald, great-hall and standard plaques, terrace, courtyard play, occlusion raycasts, final view cycle.
- **Resolution/quality matrix:** 1920×1080 high, low, and medium (hero, benchmark, play, quality, perf overlay); 1280×720 medium; 1280×720 high perf overlay.
- **Mobile:** 390×844, DPR 2, `isMobile`, `hasTouch` — hero, play with toast, pavilion, sanctuary, village; HUD/toast/badge/runes rects; overflow; real `touchscreen.tap` on USE; dialogue persistence; close/reopen.
- **Diff method:** full-frame RGB comparison against the supplied captures: mean absolute difference (MAD), 95th percentile absolute channel difference (p95), and percentage of pixels with any channel difference > 16.
- **Occlusion method:** in-page ray/triangle test from the live camera against visible opaque meshes, targeting the mosaic center, character chest, gate arch, and standard base.
- **Caveat:** all live frame-rate numbers are SwiftShader software-rendering numbers, not real-GPU performance.

---

## §1 Scorecard

### Criteria × anchors × M3-V3

| # | Criterion | A (2D) | C (hybrid) | M1-V3.2 | M2-V3 | M2-V3.1 | M2-V3.2 | M2-V3.3 | **M3-V3** | Δ vs M2-V3.3 |
|---|-----------|:------:|:----------:|:-------:|:-----:|:-------:|:-------:|:-------:|:---------:|:------------:|
| 1 | Material craftsmanship | — | — | 8.3 | 8.2 | 8.3 | 8.2 | 8.2 | **8.2** | 0.0 |
| 2 | Architectural detail | — | — | 8.5 | 8.4 | 8.4 | 8.3 | 8.4 | **8.2** | −0.2 |
| 3 | Composition | — | — | 8.7 | 8.4 | 8.4 | 8.1 | 8.3 | **8.1** | −0.2 |
| 4 | Character integration | — | — | 8.8 | 8.7 | 8.7 | 8.6 | 8.7 | **8.4** | −0.3 |
| 5 | Atmospheric depth | — | — | 8.8 | 8.7 | 8.7 | 8.7 | 8.8 | **8.7** | −0.1 |
| 6 | Original artistic identity | — | — | 9.0 | 8.9 | 8.9 | 8.9 | 9.0 | **8.8** | −0.2 |
| 7 | Gameplay appearance / cohesion | — | — | 8.5 | 8.2 | 8.4 | 8.2 | 8.5 | **8.2** | −0.3 |
| 8 | Overall premium feel | — | — | 8.6 | 8.3 | 8.4 | 8.4 | 8.5 | **8.1** | −0.4 |
| 9 | Would a player stop and admire it? | — | — | 8.9 | 8.7 | 8.7 | 8.6 | 8.7 | **8.4** | −0.3 |
| | **Overall** | **8.4** | **7.1** | **8.68** | **8.61** | **8.54** | **8.44** | **8.57** | **8.34** | **−0.23** |

*Overall = unweighted average of the nine criteria (75.1 / 9 = 8.344). A and C per-category anchors were not supplied; only their overall anchors are shown.*

### Acceptance targets

| Target | Result | Verdict |
|--------|--------|---------|
| Overall ≥ 8.5 | **8.34** | **NOT MET** (−0.16) |
| No category below 8 | Lowest category **8.1** (Composition, Premium) | **MET** |
| Overall premium feel ≥ 8.5 | **8.1** | **NOT MET** (−0.4) |

### Comparison to anchors
- **Below M2-V3.3 (8.57) by 0.23** and below the 8.5 acceptance bar. This is the first V3 pass below 8.5 and the lowest V3-pipeline score except C (7.1).
- Also below M2-V3.2 (8.44) by 0.10, M2-V3.1 (8.54), M2-V3 (8.61), M1-V3.2 (8.68), and A (8.4) by 0.06. It remains well above C (7.1).
- The village and sanctuary still operate at roughly the M2-V3.3 level; the drop is concentrated in the new Project Kingdom: placeholder copy, crude dioramas, a broken gorge bridge, a flower-not-compass mosaic, an occluded default play camera, and a cut-off mobile hero. Those defects hit premium feel, composition, character integration, and gameplay cohesion hardest.

---

## §2 Per-location and per-set-piece scores

### Per-location

| Location | Score | Strengths | Weaknesses |
|----------|:-----:|-----------|------------|
| **Origin Village** | **8.8** | Rich, warm golden-hour benchmark; coherent bridge/stream/guard-torch refresh; strong hero, play, and mobile framing; character readable; HUD clean. | Stream is a flat bright-blue ribbon with a hard edge; bridge dominates the foreground in play and partially hides the character; mobile tower is cropped by the HUD. |
| **Skill Sanctuary** | **8.6** | Strong blue-hour mood; arch fully in frame in hero; crystal, pines, constellation, Sound swirl, Gravity pearl, runes, and Keeper all present; rune flow and mobile HUD work. | Paving inlay is not visible (plain square tiles); cliff face is flat and striated; stair is a steep railing-less ramp; Sound swirl/Gravity pearl read as floating UI icons; spring/waterfall is not showcased in the main hero/play views. |
| **Project Kingdom** | **7.9** | Distinct rose-gold sunset palette; strong walled-plateau silhouette; gatehouse and terrace read clearly; doors animate; banner wind and dioramas trigger; north courtyard view (near the terrace) is genuinely attractive. | Placeholder copy throughout; crude primitive dioramas and clipped pavilion close-ups; broken gorge bridge; flower-not-compass mosaic; flat great hall/rose window; occluded default play camera; mobile hero cuts off the castle; repetitive banners and flame-less torch bowls. |

*Equal-weight location average: (8.8 + 8.6 + 7.9) / 3 = **8.43**. The scorecard overall is 8.34 because the kingdom's defects also pull down cross-cutting criteria such as composition, character integration, gameplay cohesion, and premium feel.*

### Per-set-piece

| Set piece | Location | Score | Notes / evidence |
|-----------|----------|:-----:|------------------|
| Village benchmark / hero | Village | **8.9** | `village-bench.png`; balanced, rich, warm; strongest single frame in the build. |
| Village play | Village | **8.6** | `village-play.png`; bridge/stream/guard add depth, but bridge foreground blocks lower center. |
| Village bridge | Village | **8.2** | `v-bench-bridge` crop; coherent stone arch and railings; blocky deck/cracks. |
| Village stream | Village | **7.5** | `v-bench-stream` crop; bright flat ribbon, hard bank edge. |
| Village guard + torch | Village | **8.0** | `v-bench-guard` crop; guard reads well; torch is a separate post, not held. |
| Village mobile | Village | **8.5** | `village-mobile.png`; HUD fits, USE works; tower cropped by HUD. |
| Sanctuary hero | Sanctuary | **8.7** | `sanctuary-hero.png`; arch fully in frame, crystal/pines/constellation strong. |
| Sanctuary play | Sanctuary | **8.6** | `sanctuary-play.png`; readable, but floating icons crowd the sky. |
| Sanctuary paving inlay | Sanctuary | **7.5** | `s-hero-paving` crop; plain beige square tiles, no visible inlay pattern. |
| Sanctuary crystal | Sanctuary | **8.3** | `s-hero-crystal` crop; nice glow, flat facets, blocky pedestal. |
| Sanctuary cliff | Sanctuary | **7.5** | `s-hero-cliff` crop; flat striated wall with vertical seam. |
| Sanctuary pines | Sanctuary | **8.6** | `s-hero-pines` crop; layered, snow-dusted, good silhouette. |
| Sound swirl | Sanctuary | **7.8** | `s-hero-swirl-pearl` crop; cyan diamond with notes; reads as a floating icon, not a swirl. |
| Gravity pearl | Sanctuary | **7.8** | `s-hero-swirl-pearl` crop; black orb with ring; floating-icon feel. |
| Spring / waterfall | Sanctuary | **7.0** | Not visible in hero/play captures; live view at (39, −8) shows the altar/crystal, not the waterfall. |
| Constellation | Sanctuary | **8.2** | Clear teal dashed line and stars on mobile (`sanctuary-mobile.png`); subtle on desktop. |
| Ruined arch | Sanctuary | **8.5** | `sanctuary-hero.png`; good stonework, rune plaques, fully in frame. |
| Rune stones + Keeper | Sanctuary | **8.2 / 8.3** | `sanctuary-rune.png`, `sanctuary-keeper.png`; readable glyphs and dialogue; busy sky. |
| Cliff stair | Sanctuary | **7.5** | `sanctuary-stair.png`; long steep ramp, no railings; flat cliff; village below is nice. |
| Sanctuary mobile | Sanctuary | **8.5** | `sanctuary-mobile.png`; HUD + Runes badge fit; prompt/USE clear; bottom third is cliff. |
| Kingdom hero | Kingdom | **8.1** | `kingdom-hero.png`; pretty rose-gold palette, but castle is small, cliff dominates, bridge is rubble, lighthouse competes. |
| Gatehouse + great doors (closed/open) | Kingdom | **8.0** | `k-gate-closed`, `k-gate-open` crops; doors animate open (live rotY 1.603/1.539); uniform brick, flat planks, simple arch. |
| Curtain walls + corner towers | Kingdom | **7.8** | `k-walls-left/right` crops; good silhouette; repetitive brick, no windows/weathering. |
| Great hall + rose window | Kingdom | **7.3** | `k-hall-facade` crop; flat cream wall, simple orange windows; "rose window" is a flat gold sun wheel with no glass/tracery; placeholder copy. |
| Banner terrace + steps | Kingdom | **8.0** | `k-terrace-steps` crop; readable terrace and standard; steps read as a wooden retaining wall. |
| 14 banners + central standard | Kingdom | **7.8** | `k-banners` crop; only two designs (red sun, teal chevron); standard is a larger copy; gust reads as blue petals in stills. |
| Compass-rose mosaic | Kingdom | **6.8** | `k-mosaic-video` crop, `kingdom-herald.png`, live north-courtyard view; pale blue 8-petal flower decal, no cardinal points or inlaid tile pattern. |
| Pavilion dioramas (overall) | Kingdom | **6.8** | `kingdom-atlas/forge/orrery.png`, `kingdom-mobile-pavilion.png`; giant teal roofs, flat brown interior, clipped character head, placeholder copy. |
| — Atlas Engine | Kingdom | **6.5** | White cylinder + green cone + yellow squares; map table; placeholder text. |
| — Lantern Forge | Kingdom | **6.5** | Yellow cube on white box; orange frame; placeholder text. |
| — Star Orrery | Kingdom | **7.2** | Gold rings/spheres; best of the three; still simple; placeholder text. |
| Kingdom Herald | Kingdom | **8.0** | `kingdom-herald.png`; good sprite and clean dialogue; mosaic behind is a flower. |
| Torches | Kingdom | **7.0** | `k-torches` crop; orange bowls on posts, no visible flame/glow. |
| Lookout + brazier + telescope | Kingdom | **7.2** | `kingdom-lookout.png`, live `1920-kingdom-lookout-play.png`; interaction shows tower only; brazier/telescope not in frame; placeholder copy. |
| Journey Tower + beacon | Kingdom | **7.5** | `k-lookout-tower` crop; lighthouse silhouette reads; flat brick, blown-out yellow sky, no visible beam in capture. |
| Gorge bridge | Kingdom | **6.3** | `kingdom-bridge.png`, live `1920-kingdom-bridge.png`; chaotic pile of misaligned beams, gaps, no continuous deck/railings. |
| Cliff rim + pines | Kingdom | **7.8** | `k-hero-cliff` crop; pines good; cliff flat and striated; bridge rubble overlaps. |
| Rose-gold sky | Kingdom | **8.5** | `kingdom-hero.png`; beautiful gradient and sun glow; clouds are flat blobs. |
| North courtyard view | Kingdom | **8.2** | Live `1920-kingdom-courtyard-north.png` and video frame 40; mosaic, terrace, banners, herald and character read well from here — the kingdom's best angle. |
| Kingdom mobile hero | Kingdom | **7.2** | `kingdom-hero-mobile.png`, live `mobile-kingdom-hero.png`; castle cut off at right, bottom third empty cliff, badge wraps to two lines. |
| Kingdom mobile play | Kingdom | **7.5** | `kingdom-mobile.png`, live `mobile-kingdom-play.png`; HUD/toast/USE fit; scene occluded by gatehouse and roofs, character tiny. |
| Kingdom mobile pavilion | Kingdom | **7.0** | `kingdom-mobile-pavilion.png`, live `mobile-kingdom-pavilion.png`; dialogue readable, USE tap works; crude diorama and placeholder text. |

---

## §3 Ranked defects

### Major

**M1. Placeholder copy ships in the Project Kingdom.**
- **Evidence:** `kingdom-atlas.png`, `kingdom-forge.png`, `kingdom-orrery.png`, `kingdom-hall.png`, `kingdom-standard.png`, `kingdom-lookout.png`, `kingdom-mobile-pavilion.png`; live flow dialogues. The pavilions say "Placeholder project… real case-study notes will replace this text." The hall, standard, and lookout end with "(Placeholder content.)". Source confirms `placeholder: true` on these interactables.
- **Impact:** Breaks immersion at the exact moments the player inspects the new location; directly damages premium feel, identity, and stop-and-admire. This is the single most damaging defect.

**M2. Pavilion dioramas are crude primitive toys, and the close-up camera clips inside the pavilion.**
- **Evidence:** `kingdom-atlas.png` (white cylinder, green cone, yellow squares, flat map table), `kingdom-forge.png` (yellow cube on a white box), `kingdom-orrery.png` (gold rings/spheres; best of the three but still simple); `kingdom-mobile-pavilion.png`. In all three, the camera sits under giant teal roof beams, the interior is flat brown/beige, the character's head is huge and cropped at bottom right, and the diorama is small and flat-lit.
- **Impact:** The three pavilions are a headline feature; they read as placeholder primitives rather than handcrafted miniatures. Hits material, architecture, composition, and character integration.

**M3. Default Project Kingdom play camera is occluded by the gatehouse wall and pavilion roofs.**
- **Evidence:** `kingdom-play.png`, `kingdom-mobile.png`, video frame 40. Live raycast at player (38, −31): mosaic center nearest hit at t = 0.547 (limestone), character chest at t = 0.586 (limestone); at (38, −28) mosaic still blocked at t = 0.548 (gold). Moving to (38, −34) clears both. In the default view the character is visible only from the chest up and the mosaic is mostly hidden behind the gatehouse wall.
- **Impact:** The player cannot see their character or the courtyard's centerpiece from the default play camera. Hits composition, gameplay appearance, and character integration.

**M4. The compass-rose mosaic is a pale blue flower decal, not a compass rose.**
- **Evidence:** `kingdom-herald.png`, `kingdom-play.png`, video frame 40, live `1920-kingdom-courtyard-north.png`; crop `k-mosaic-video`. It is an 8-petal translucent blue flower with a beige ring and blue center, painted flat on the paving. There are no cardinal points, no compass-rose geometry, no inlaid stone/tile pattern, and no readable contrast against the beige paving.
- **Impact:** A named set piece is misread as a flower. Hits architecture, material, and identity.

**M5. The gorge bridge is a chaotic pile of misaligned beams, not a coherent bridge.**
- **Evidence:** `kingdom-bridge.png`, `kingdom-hero.png`, live `1920-kingdom-bridge.png`; crop `k-bridge`. Diagonal beams jut out, gaps open between segments, there is no continuous deck or railing, and the character stands on rubble. The bridge does not connect cleanly to either cliff.
- **Impact:** The main traversal set piece between sanctuary and kingdom looks broken. Hits architecture, material, composition, and gameplay.

**M6. The great hall facade is flat, and the "rose window" is a flat gold sun disc.**
- **Evidence:** `kingdom-hall.png`, `kingdom-hero.png`; crop `k-hall-facade`. The hall is a cream wall with simple orange windows; the gold disc is an 8-spoke wheel with no glass, tracery, depth, or glow. Banners cover much of the facade, and the hall doors remain closed in the captures.
- **Impact:** The great hall reads as a backdrop rather than a crafted building. Hits architecture, material, and premium feel.

**M7. Mobile hero framing cuts off the castle and leaves the bottom third as empty cliff.**
- **Evidence:** `kingdom-hero-mobile.png`, live `mobile-kingdom-hero.png`. The castle is pushed to the right edge and cropped; the top crop shows only lighthouse/floating island; the bottom crop is a large striated cliff face. The badge wraps to two lines ("M3-V3" / "Project Kingdom · HD-2D Hybrid"), height 37.2 px vs 25.2 px in play, pushing the HUD to 77.9 px.
- **Impact:** The first mobile impression of the new location does not show the new location's hero subject. Hits composition and mobile premium.

**M8. The lookout interaction omits the brazier and telescope and blows out the sky.**
- **Evidence:** `kingdom-lookout.png`, live `1920-kingdom-lookout.png`, live `1920-kingdom-lookout-play.png`; crop `k-lookout-tower`. The interaction jumps to a tower-only view; the brazier and telescope are not in frame. The sky behind the tower is a huge overexposed yellow band; the beacon beam is not visible in the capture; the dialogue carries "(Placeholder content.)".
- **Impact:** A named set piece is reduced to a flat lighthouse against a blown-out sky. Hits architecture, composition, and atmosphere.

### Minor

**m1. Banners are repetitive and the Banner Wind reads as blue petals.**
- **Evidence:** `kingdom-terrace.png`, `kingdom-standard.png`, `kingdom-gust.png`; crop `k-banners`. The 14 banners plus the central standard use only two designs (red sun, teal chevron); the central standard is a larger copy of the red banner. In stills the gust effect is translucent blue petals around the character rather than visible wind or banner motion.
- **Impact:** Weakens heraldic identity and the "14 banners + central standard" promise.

**m2. Torches are orange bowls on posts with no visible flame/glow.**
- **Evidence:** `k-torches` crop, `kingdom-gate.png`, `kingdom-terrace.png`. The bowls read as orange mushroom caps; no flame billboard or warm pool of light is visible in the captures.
- **Impact:** The rose-gold courtyard lacks the warm punctuation the torches promise.

**m3. Kingdom stonework and cliff faces are repetitive and flat.**
- **Evidence:** `k-walls-left/right` crops, `k-hero-cliff` crop, `kingdom-bridge.png`. Towers, walls, and gatehouse share a uniform brick pattern with no weathering, moss, arrow slits, or variation; the cliff is a huge striated wall with a vertical seam.
- **Impact:** The castle reads as a clean toy model rather than a weathered place.

**m4. Sanctuary paving inlay is not visible.**
- **Evidence:** `s-hero-paving` crop, `sanctuary-hero.png`, `sanctuary-play.png`. The paving is plain beige square tiles with dark grout; only the stone dais ring around the crystal reads as special. The promised paving inlay is not delivered in the main views.
- **Impact:** The sanctuary floor remains generic; the polish item is unfulfilled.

**m5. Sanctuary Sound swirl and Gravity pearl read as floating UI icons; spring/waterfall is not showcased.**
- **Evidence:** `s-hero-swirl-pearl` crop, `sanctuary-rune.png`, `sanctuary-keeper.png`; live `1920-sanctuary-waterfall-area.png`. The swirl is a cyan diamond with notes, the pearl a black orb with a ring; both float like HUD markers among robot/eye/diamond icons. The spring/waterfall is not visible in the hero/play captures or the live view at (39, −8).
- **Impact:** Clutters the sky and weakens diegetic integration; one polish item is effectively invisible.

**m6. Sanctuary cliff stair is a steep railing-less ramp.**
- **Evidence:** `sanctuary-stair.png`, live `1920-sanctuary-stair.png`; crop `s-stair`. A long straight stone ramp with no railings, cut into a flat striated cliff; the "stair HUD" is just the standard location title card.
- **Impact:** Functional but visually crude; the climb is less dramatic than the village/sanctuary benchmarks.

**m7. Village stream is flat and the bridge blocks the play foreground.**
- **Evidence:** `v-bench-stream` crop, `v-play-bridge` crop, `village-play.png`. The stream is a bright blue ribbon with a hard bank edge; in play the bridge fills the lower center and partially hides the character.
- **Impact:** The refreshed village is still strong, but these keep it from matching the benchmark's balance.

**m8. Kingdom hero composition is less balanced than the village/sanctuary benchmarks.**
- **Evidence:** `kingdom-hero.png`, `compare-kingdom.jpg`. The castle is small in frame, the cliff occupies the bottom ~40%, the lighthouse competes directly behind the castle, and the bridge rubble sits at the lower right.
- **Impact:** The first impression is pretty but less confident than the village/sanctuary hero shots.

### Polish

**p1. Mobile hero badge wraps to two lines.**
- **Evidence:** live `mobile-kingdom-hero.png`: badge 200.8 × 37.2 px, text "M3-V3" / "Project Kingdom · HD-2D Hybrid"; in play the badge is 220.7 × 25.2 px on one line. The wider "View: Kingdom" button squeezes the top-left column. No overlap and no overflow, but the HUD height jumps from 65.9 to 77.9 px.
- **Fix:** Shorten the badge name on narrow screens or allow the badge to span the full row.

**p2. Console deprecation warning only; texture warning is fixed.**
- **Evidence:** live console shows only `THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.` No texture warning, no errors, no failed requests. The warning is harmless but should be cleaned up.

**p3. Constellation is subtle on desktop.**
- **Evidence:** `sanctuary-hero-nohud.png` vs `sanctuary-mobile.png`; the teal dashed constellation is clear on mobile and faint in the desktop hero. It works, but a little more contrast would help the "look up" moment.

**p4. Stair HUD is just the standard location card.**
- **Evidence:** `sanctuary-stair.png`; title "The Cliff Stair / The Way to the Sanctuary" with the standard badge. If a distinct stair HUD was intended, it is not visually distinct.

**p5. Mobile play framing is heavily cropped.**
- **Evidence:** `kingdom-mobile.png`, `sanctuary-mobile.png`, `village-mobile.png`. The narrow viewport crops the tower in the village, the cliff dominates the sanctuary bottom third, and the kingdom character is tiny/occluded. HUD and controls fit; the scene framing is the issue.

---

## §4 What improved vs M2-V3.3 and what regressed

### Improved
- **A third location with a distinct mood.** Project Kingdom adds a rose-gold sunset, a walled plateau, gatehouse, terrace, great hall, pavilions, lookout, and Journey Tower. The journey village → sanctuary → cliff stair → gorge bridge → kingdom is legible and gives the world more scale.
- **Village bridge/stream/guard-torch refresh.** The village bridge is now a coherent stone arch with railings; the guard and torch add life to the foreground; the benchmark remains the strongest frame in the build.
- **Sanctuary polish.** Crystal, pines, constellation, Sound swirl, Gravity pearl, rune flow, and Keeper are all present; the arch is fully in frame in the hero; the blue-hour mood is strong.
- **Mobile HUD height and touch behavior.** Top HUD is compact (65.9 px in play, 77.9 px in hero, 91.9 px with runes); no horizontal overflow; toast sits below the badge (play toast y = 114 vs badge bottom 73.9; sanctuary toast y = 136 vs runes bottom 99.9); USE is a 72×72 target; a real `touchscreen.tap` opens the dialogue and it stays open after 1.4 s; close and reopen work.
- **Texture warning fixed.** No texture warning in the live console; only the THREE.Clock deprecation warning remains.
- **Hero cutting arch fixed.** The sanctuary arch is fully visible in the hero and low/medium captures.
- **Stair HUD present.** The Cliff Stair gets a location card and badge.
- **Interactions and state.** Bell, Elder, six runes + woken state, Keeper, bridge, gate gust, doors, three pavilions, lookout, herald, hall, standard, terrace, and view cycle all work; no console/page errors, no failed requests, no 4xx/5xx.
- **Bundle/performance shape.** v3 bundle is 587.6 KB gzip across 16 files (v2c 571.3 KB, v2a 260.5 KB); draw calls are modest (80–96) and triangles ~100–123k. SwiftShader frame rates are low but not representative of real GPUs.

### Regressed
- **Premium feel and composition.** The new kingdom's headline set pieces are undercrafted: placeholder copy, crude dioramas, broken bridge, flower-not-compass mosaic, flat hall/rose window, occluded play camera, cut-off mobile hero.
- **Material and architectural detail in the new location.** Uniform brick, flat cliff, orange-bowl torches, repetitive banners, and a flat great hall sit below the village/sanctuary bar.
- **Character integration in the kingdom.** The character is tiny/occluded in default play, huge and cropped in pavilion close-ups, and absent from the mobile hero.
- **Sanctuary polish gaps.** Paving inlay is still not visible; spring/waterfall is not showcased; cliff/stair remain crude; floating icons crowd the sky.
- **Village polish gaps.** Stream remains a flat ribbon; bridge foreground blocks the play view.
- **Gameplay appearance/cohesion.** Interactions work, but the default play camera, pavilion focus camera, and lookout focus camera frame the set pieces poorly.

**Net:** M3-V3 is a broader world with a strong village and sanctuary, but the new Project Kingdom is not yet at the same craft level. The build's overall score drops from 8.57 to 8.34 and misses the 8.5 overall and 8.5 premium targets.

---

## §5 Live verification summary

### Environment and errors
- **HTTP:** 200 on `/v3/` for every load.
- **Ready:** `window.__pixelverse.ready === true` on every load; `getState().variant === 'v3'`.
- **Console errors:** none.
- **Page errors:** none.
- **Failed requests:** none.
- **HTTP ≥ 400:** none.
- **Warnings:** only `THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.` (repeated once per page load). No texture warning.

### Desktop 1280×720 high — full flow
All steps passed:
- **Boot:** Origin Village, View: Play, Compare link visible; initial stats 80 calls, 123,485 triangles, 69 textures, 54 geometries, loadMs 1,978; SwiftShader ~4 fps.
- **Movement:** W for 1.2 s moved the player 1.76 units.
- **View cycle:** Play → Benchmark (Origin Village) → Sanctuary (Skill Sanctuary) → Kingdom (Project Kingdom) → Play; labels, `heroShot`, titles, and prompt visibility updated correctly.
- **Village:** bell prompt → ring → `bellRung: true`, toast "The bell rings out across the valley."; Elder dialogue opens and closes.
- **Sanctuary:** Rune of Weather prompt → interact → `runesLit: ['rune-weather']`, dialogue and toast; all six runes lit → `sanctuaryWoken: true`, "Runes 6 / 6 · Woken", toast "The Sanctuary wakes — the constellation is complete."; Keeper dialogue opens and closes.
- **Cliff stair:** district `stair`, title "The Cliff Stair".
- **Gorge bridge:** district `bridge`, title "The Gorge Bridge / The Road to the Project Kingdom".
- **Gate gust:** district `kingdom`, `kingdomEntered: true`, `bannerGustCount: 1`, toast "The Banner Wind sweeps the courtyard — every banner answers."; gate doors open in the live flow (rotation.y 1.603 and 1.539; closed in the hero capture).
- **Pavilions:** Atlas, Forge, Orrery each open dialogue, set `focus: true`, close cleanly, and release focus.
- **Lookout, Herald, Hall, Standard:** each opens the expected dialogue and closes cleanly.
- **Terrace and courtyard:** terrace reachable; courtyard play captured.
- **Final view cycle:** Play → Benchmark → Sanctuary → Kingdom → Play; title and prompt state correct.
- **Final stats:** 90 calls, 98,083 triangles, 81 textures, 103 geometries; no errors.

### 1920×1080 high / low / medium and perf overlay
- **High:** hero (`?shot=kingdom`), hero no-HUD, benchmark, sanctuary hero, sanctuary hero no-HUD, play, gate, gust, terrace, bridge, pavilions, lookout, herald, hall, standard, sanctuary rune/keeper/stair, village start, perf overlay. Perf overlay at 1920×1080 high: `M3-V3 perf · high tier · kingdom`, 3.0 fps, avg 330.8 ms, p95 1797.6 ms, 96 calls, 108,709 tris, 59 textures, 61 geometries, render 960×540.
- **Low:** hero, benchmark, sanctuary hero, play; quality state `low`; no errors.
- **Medium:** hero, benchmark, play, perf overlay at 1920×1080; perf overlay: `M3-V3 perf · medium tier · kingdom`, 3.0 fps, avg 337.3 ms, p95 947.3 ms, 98 calls, 106,733 tris, 59 textures, 61 geometries, render 960×540.
- **1280×720 medium:** kingdom, village, sanctuary hero captures; quality state `medium`; no errors.
- **1280×720 high perf overlay:** panel renders and reports quality/resolution; the 0.2 fps reading was taken while another 1920 context was still open under SwiftShader and is not representative.

### Mobile 390×844 DPR 2 touch
- **Layout:** `scrollWidth - clientWidth = 0` on hero, play, pavilion, sanctuary, and village; actions right edge 380 ≤ 390; USE 72×72 at (302, 750); touch hint 210×46 at (12, 772); no overlap.
- **HUD heights:** hero 77.9 px (badge wraps to two lines, 37.2 px); play 65.9 px (badge one line, 25.2 px); sanctuary 91.9 px including Runes 0/6 badge.
- **Toast vs badge:** play toast y = 114, badge bottom 73.9 → no overlap; sanctuary toast y = 136, badge bottom 73.9, runes bottom 99.9 → no overlap; toast vs runes overlap = false.
- **Real touch:** `touchscreen.tap` on USE at the pavilion opened "Project I — Atlas Engine"; dialogue still visible after 1.4 s; tapping Close closed it; tapping USE again reopened it. Sanctuary Rune of Weather tap opened the dialogue and it stayed open after 1.4 s.
- **Dialogue rects:** pavilion dialogue 370×178.9 at y = 565.1, bottom 744; Close 65×44; sanctuary dialogue 370×139.8 at y = 604.2, bottom 744. No bottom-control overlap.
- **Errors:** none; only THREE.Clock warnings.

### Occlusion raycasts (live, 1280×720 high)
| Player position | Target | Nearest hit t | Occluded? | Hit material |
|-----------------|--------|:-------------:|:---------:|--------------|
| (38, −31) | Mosaic center (38, 21.06, −31.65) | 0.547 | **Yes** | limestone |
| (38, −31) | Character chest (38, 21.9, −31) | 0.586 | **Yes** | limestone |
| (38, −31) | Gate arch (38, 22.2, −25) | 1.093 | No | limestone |
| (38, −31) | Standard base (38, 21.3, −38) | 0.969 | Yes | limestone |
| (38, −28) | Mosaic center | 0.548 | **Yes** | gold |
| (38, −28) | Character chest | 1.071 | No | ShaderMaterial |
| (38, −34) | Mosaic center | 1.001 | No | ShaderMaterial |
| (38, −34) | Character chest | 1.071 | No | ShaderMaterial |
| (38, −36.5) | Mosaic center | 1.001 | No | ShaderMaterial |
| (38, −36.5) | Character chest | 1.044 | No | limestone |

The default courtyard-center play view is occluded; moving north toward the terrace clears the view.

### Live-vs-capture full-frame diffs
Strong matches (same conditions) confirm the served build matches the supplied evidence:

| Live capture | Evidence capture | MAD | p95 | % pixels > 16 |
|--------------|------------------|----:|----:|--------------:|
| 1920-kingdom-hero | kingdom-hero | 0.368 | 1.00 | 0.65% |
| 1920-kingdom-hero-nohud | kingdom-hero-nohud | 0.307 | 1.00 | 0.51% |
| 1920-kingdom-low | kingdom-low | 0.425 | 1.00 | 0.86% |
| mobile-kingdom-hero | kingdom-hero-mobile | 0.457 | 1.00 | 1.01% |
| 1920-sanctuary-low | sanctuary-low | 0.807 | 1.00 | 1.46% |
| 1920-village-bench | village-bench | 1.021 | 3.00 | 2.51% |
| 1920-sanctuary-hero | sanctuary-hero | 1.087 | 2.00 | 2.10% |
| 1920-sanctuary-hero-nohud | sanctuary-hero-nohud | 1.253 | 3.00 | 2.15% |
| 1920-kingdom-lookout | kingdom-lookout | 1.363 | 10.00 | 3.83% |
| 1920-village-start-low | village-low | 1.831 | 7.00 | 4.45% |
| 1280-kingdom-med | kingdom-med | 3.330 | 16.00 | 7.15% |
| 1920-village-start | village-play | 4.576 | 23.00 | 10.59% |
| 1280-sanctuary-med | sanctuary-med | 5.478 | 25.00 | 11.96% |
| 1280-village-start-med | village-med | 6.458 | 31.00 | 14.54% |
| mobile-village-start | village-mobile | 9.872 | 58.00 | 21.33% |

Condition-dependent captures (player position, toast timing, camera settle, or dialogue timing differ; visual match confirmed):

| Live capture | Evidence capture | MAD | p95 | % pixels > 16 |
|--------------|------------------|----:|----:|--------------:|
| 1920-kingdom-play (38, −31) | kingdom-play | 9.375 | 46.00 | 21.56% |
| 1920-kingdom-gate (no toast) | kingdom-gate | 13.456 | 70.00 | 28.72% |
| 1920-kingdom-gust | kingdom-gust | 42.225 | 129.00 | 87.36% |
| 1920-kingdom-terrace | kingdom-terrace | 18.122 | 84.00 | 37.46% |
| 1920-kingdom-bridge | kingdom-bridge | 26.566 | 93.00 | 65.31% |
| 1920-kingdom-atlas | kingdom-atlas | 7.837 | 39.00 | 19.96% |
| 1920-kingdom-forge | kingdom-forge | 11.580 | 70.00 | 26.11% |
| 1920-kingdom-orrery | kingdom-orrery | 5.623 | 33.00 | 13.07% |
| 1920-kingdom-herald | kingdom-herald | 9.427 | 51.00 | 21.79% |
| 1920-kingdom-hall | kingdom-hall | 9.582 | 56.00 | 21.42% |
| 1920-kingdom-standard | kingdom-standard | 4.049 | 21.00 | 8.63% |
| 1920-sanctuary-rune | sanctuary-rune | 11.427 | 54.00 | 28.31% |
| 1920-sanctuary-keeper | sanctuary-keeper | 17.128 | 134.00 | 22.89% |
| 1920-sanctuary-stair | sanctuary-stair | 22.356 | 78.00 | 59.67% |
| mobile-kingdom-play | kingdom-mobile | 21.809 | 83.00 | 52.04% |
| mobile-kingdom-pavilion | kingdom-mobile-pavilion | 11.338 | 54.00 | 24.72% |
| mobile-sanctuary-play | sanctuary-mobile | 9.851 | 48.00 | 25.79% |

The near-zero diffs on hero, no-HUD, low, and mobile hero are decisive: the served build matches the evidence. The larger condition-dependent diffs are explained by player position, toast lifetime, door/gust timing, and camera settle; the visual content matches.

### Perf and bundle evidence
- `perf.json`: high-1080 1.6 fps (avg 636.6 ms, p95 1311.8 ms); medium-720 4.3 fps; low-1080 2.5 fps; low-720 5.8 fps; mobile-low 9.8 fps; mobile-high 6.3 fps; sanctuary-high 2.5 fps; kingdom-high 3.1 fps; kingdom-play-high 2.2 fps; mobile-kingdom 15.5 fps. All runs report `errors: []`.
- `bundle.json`: v3 16 files, 1,966.2 KB raw / 587.6 KB gzip; v2a 260.5 KB gzip; v2c 571.3 KB gzip.
- These are SwiftShader numbers; real-GPU performance is unverified. Draw calls (80–96) and triangles (~100–123k) are modest.

---

## §6 Recommendation

### Recommendation: **Another focused pass needed**

M3-V3 is not ready to approve. The village and sanctuary remain strong, the new location has a genuinely attractive palette and silhouette, and the interaction/HUD/mobile plumbing is solid. But the new Project Kingdom ships placeholder copy, crude primitive dioramas, a broken gorge bridge, a flower-not-compass mosaic, a flat great hall/rose window, an occluded default play camera, and a mobile hero that cuts off the castle. Those are not minor polish items; they are visible in the main flow and directly cause the 8.34 overall and 8.1 premium scores, missing both 8.5 targets.

### What would flip it
1. **Remove every placeholder string.** Replace "Placeholder project… real case-study notes will replace this text." and "(Placeholder content.)" with real project case-study copy for Atlas Engine, Lantern Forge, Star Orrery, the Great Hall, the Banner Wind, and the Lookout.
2. **Rebuild the three pavilion dioramas and their close-up framing.** Make them handcrafted miniatures with real material/detail (not a white cylinder/green cone, yellow cube, or simple ring set); fix the pavilion interior and focus camera so the diorama is the hero and the character is not a giant cropped head under roof beams.
3. **Fix the default kingdom play camera.** Raise/pull back or fade the gatehouse wall and pavilion roofs so the character and compass-rose mosaic are visible from courtyard center; verify with the same raycast test (mosaic and character should be unoccluded at (38, −31)).
4. **Rebuild the gorge bridge.** Continuous deck, railings, coherent arch/truss structure, clean connections to both cliffs; no jutting beams or gaps.
5. **Redesign the compass-rose mosaic.** An actual inlaid compass rose with cardinal points, stone/tile pattern, and readable contrast; ensure it is visible in the default play view and the north courtyard view.
6. **Give the great hall a real rose window and facade depth.** Glass/tracery/depth instead of a flat gold wheel; add stone detail and either animate the hall doors or make the facade less of a backdrop.
7. **Fix the mobile hero.** Frame the castle in the mobile hero, reduce the empty cliff bottom third, and shorten/wrap the badge cleanly so the HUD height stays consistent.
8. **Present the lookout properly.** Include the brazier and telescope in the interaction frame, tame the blown-out yellow sky, and make the beacon beam visible.
9. **Polish the remaining minors.** More heraldic variety and visible wind in the banners; visible flame/glow on torches; weathering/variation in kingdom stonework and cliff; visible sanctuary paving inlay; showcase the spring/waterfall; railings/detail on the cliff stair; less flat village stream and less obstructive bridge foreground.

If items 1–8 are addressed, the build should move into the 8.6–8.7 overall range with premium ≥ 8.5 and composition/architecture ≥ 8.5, meeting the acceptance targets. If only the placeholder copy and the worst framing/bridge/diorama defects are fixed and the rest remains as-is, the build could move to "approve with minor fixes" around 8.5. As delivered, it needs another focused pass.

### Bottom line
The world is getting bigger and the village/sanctuary are still beautiful, but Project Kingdom is not yet finished to the same standard. The placeholder text and crude pavilion/bridge/mosaic work are the difference between a strong 8.5+ release and this 8.34 pass.
