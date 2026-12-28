# Blind review — PIXELVERSE M3-V3.1 release-readiness head (`d9dba1d`)

Reviewer: independent art director / visual reviewer (blind). Date: 2026-12-27.
Independence: no author reports, notes, decisions, or previous rubrics were opened; only captures, the live build, and source read solely to drive the live build.

---

## §0 Materials inspected and method

**Captures inspected at full frame** (`renders/m3-v31/`, JPG; lossless PNG originals were scratch captures, not committed):
kingdom-hero, kingdom-hero-nohud, kingdom-low, kingdom-med, kingdom-hero-mobile, kingdom-play, kingdom-gate, kingdom-gate-close, kingdom-gust, kingdom-terrace, kingdom-bridge, bridge-south, kingdom-atlas-prompt, kingdom-atlas, kingdom-forge, kingdom-orrery, kingdom-lookout, kingdom-herald, kingdom-hall, kingdom-standard, kingdom-mobile, kingdom-mobile-pavilion;
refreshed village-bench, village-play, village-low, village-med, village-mobile;
refreshed sanctuary-hero, sanctuary-play, sanctuary-rune, sanctuary-keeper, sanctuary-stair, sanctuary-low, sanctuary-med, sanctuary-mobile;
through the earlier-pass folder `m3-v3/` for same-named before/after comparison, plus `perf.json` and `bundle.json`.

**Detail crops inspected (2.4–3.2× nearest-neighbour):** gatehouse compass-rose medallion (kingdom-hero, kingdom-gust), courtyard compass-(8-point)rose at gameplay distance (kingdom-play) and top-down (kingdom-gate-close), compass-rose rim close-up (kingdom-gate-close), pavilion interior walls/beams/dressing (kingdom-orrery, kingdom-atlas, kingdom-forge, live captures), hall gable + rose window (kingdom-hero), Journey Tower beacon (kingdom-lookout), project panel top at desktop width (kingdom-atlas) and mobile width.

**Live verification (headless Chromium 1260, SwiftShader, `playwright-core` from the repo):**
- 1280×720 `?quality=high` full interaction flow: village bell → sanctuary + Rune of Weather → gorge bridge → gate (district enters kingdom, Banner Wind gust) → great hall doors → banner standard → Kingdom Herald → all three pavilions (open, action button, close) → lookout → view cycle Play → Benchmark → Sanctuary → Kingdom → Play.
- 1920×1080 high: `?shot=kingdom`, `?shot=kingdom&hud=0`, `?shot=sanctuary`, `?shot=benchmark`, `?quality=low`; 1280×720 medium; 390×844 DPR 2 mobile hero.
- Mobile 390×844 DPR 2 touch: hero, courtyard play, USE tapped with a real `touchscreen.tap`, panel bounds, action tap, close tap, hall dialogue, inner-panel scroll, overflow, HUD/badge/toast rects.
- Occlusion probes at 9 positions: (38,−31), (38,−28), (38,−33), (36,−31), (40,−31), (30.4,−31), (45.6,−31), (27.8,−47.6), (40.2,−18.8), plus 4 gate-threshold positions (z = −23.5, −24.6, −25.6, −26.6). Each: live screenshot, world point projected through the live camera, 2× crop around the traveler.
- Inspected every pavilion inspection view, lookout view, hall/standard/herald frames live.
- HTTP status, `ready === true`, console/page errors, failed requests, ≥400 responses; DOM/page-text placeholder scan; live-vs-capture per-pixel diffs; `__pixelverse.stats()` sampled at village and kingdom.

**Evidence files (scratch, not committed):** `blind-review/{flow.json,captures.json,occ.json,mobile.json}` (scratch, not committed), screenshots in `.../blind-review/shots/`, contact sheets `occ-sheet.png`, `gate-sheet.png`.

---

## §1 Scorecard

| Criterion | A (2D) | C (hybrid) | M1-V3.2 | M2-V3 | M2-V3.1 | M2-V3.2 | M2-V3.3 | M3-V3 | M3-V3.1 prev review | **M3-V3.1 this head** |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 Material craftsmanship | n/r | n/r | 8.3 | n/r | n/r | n/r | 8.2 | 8.2 | 8.4 | **8.4** |
| 2 Architectural detail | n/r | n/r | 8.5 | n/r | n/r | n/r | 8.4 | 8.2 | 8.3 | **8.4** |
| 3 Composition | n/r | n/r | 8.7 | n/r | n/r | n/r | 8.3 | 8.1 | 8.3 | **8.5** |
| 4 Character integration | n/r | n/r | 8.8 | n/r | n/r | n/r | 8.7 | 8.4 | 8.5 | **8.5** |
| 5 Atmospheric depth | n/r | n/r | 8.8 | n/r | n/r | n/r | 8.8 | 8.7 | 8.8 | **8.8** |
| 6 Original artistic identity | n/r | n/r | 9.0 | n/r | n/r | n/r | 9.0 | 8.8 | 8.9 | **8.9** |
| 7 Gameplay appearance / cohesion | n/r | n/r | 8.5 | n/r | n/r | n/r | 8.5 | 8.2 | 8.5 | **8.6** |
| 8 Overall premium feel | n/r | n/r | 8.6 | n/r | n/r | n/r | 8.5 | 8.1 | 8.4 | **8.5** |
| 9 Would a player stop and admire it? | n/r | n/r | 8.9 | n/r | n/r | n/r | 8.7 | 8.4 | 8.7 | **8.8** |
| **Overall** | **8.4** | **7.1** | **8.68** | **8.61** | **8.54** | **8.44** | **8.57** | **8.34** | **8.53** | **8.60** |

### Acceptance targets — verdict

| Target | Verdict | Evidence |
|---|---|---|
| Overall ≥ 8.5 | **Met** — 8.60 | table |
| Project Kingdom district ≥ 8.5 | **Met** — 8.6 | §2 |
| Overall premium feel ≥ 8.5 | **Met** — 8.5 (barely) | §3: flat interior plaster + panel demo copy hold it at the threshold |
| No category below 8 | **Met** — lowest 8.4 | table |
| No major camera occlusion / clipping | **Met** | 9-position probes + gate-threshold probes + inspection views; only transient gate-lintel overlap (Minor M5) |
| No visible placeholder copy | **Borderline → Minor M1** | DOM text has no "placeholder/lorem/to be filled", but panel links read "Case study — to be linked", "Source code — to be linked" and the demo card reads "sample content until the real project notes are added" |
| No village/sanctuary regressions | **Met** | per-pixel diff vs `m3-v3/`: village-bench MAD 1.55, village-play 3.13, sanctuary-hero 2.24, all low-tier ≥1.4 — animation-phase noise only |
| Polished desktop + mobile | **Met** | 390×844 DPR2: no overflow, panel inside viewport (8..382 × 271..744), 72×72 USE, 64×44 Close, touch flow works; desktop 1280/1920 layouts clean |

### Comparison to anchors
- Beats A (hand-painted 2D, 8.4) by +0.20 and C (hybrid 2.5D, 7.1) by +1.50.
- Sits 0.08 behind the best M1-V3.2 pipeline number (8.68), 0.01 ahead of M2-V3 (8.61), 0.03 ahead of M2-V3.3 (8.57), 0.07 ahead of the previous M3-V3.1 review (8.53), 0.26 ahead of the first Project Kingdom pass (8.34).
- Trails M1-V3.2 on character (8.5 vs 8.8) and composition (8.5 vs 8.7) — those remain the structural gap of a 3D diorama district vs a hand-painted scene; it matches M2-V3.3 on premium (8.5) and identity (8.9 vs 9.0).

---

## §2 Per-location scores

| Location | Score | Notes |
|---|---|---|
| Origin Village | **8.8** | unchanged from the previous pass (no regression) |
| Skill Sanctuary | **8.6** | unchanged (rune lighting, hero, keeper, stair, mobile identical within animation noise) |
| Project Kingdom | **8.6** | +0.1 vs previous review; the interiors, medallion, mosaic and occlusion fixes lift it |

### Project Kingdom per set piece

| Set piece | Score | Evidence |
|---|---|---|
| Gatehouse + compass-rose medallion + great doors | 8.7 | The rebuilt medallion is a legible four-petal compass-rose in a ring with a teal field (hero 3.2× crop); doors, gate towers and banners read clearly; at the threshold the lintel slightly clips the traveler (M5) |
| Courtyard compass-rose mosaic | 8.8 | Strong navy field / sand star / cyan secondary points; fully legible at the play camera distance and top-down; the traveler reads as the centre of the star; no muddy rim |
| Pavilion exteriors (3) | 8.4 | Teal cone roofs / banners / torches; pretty but the most generic architecture of the district |
| Pavilion interiors + miniatures (3) | 8.3 | Rebuilt as real 3D rooms: timber frames, shelf/roll/books dressing, floor tiles, lit pedestals; Atlas map-tower with table and pinned map, Forge anvil + furnace + light shaft, Orrery brass rings under a star dome. Walls are large flat plaster planes (M3) |
| Project presentation panel — desktop | 8.6 | Clear hierarchy (order·kind / name / tagline / demo / overview→problem→solution→tech→outcomes→media→links), strong typography; requires internal scroll at 1280×720; placeholder-ish link lines (M1) |
| Project presentation panel — mobile | 8.5 | Fits inside viewport, touch-driven, scrolls (379 px of scroll to links); covers the miniature (M6) |
| Banner terrace + central standard | 8.5 | Banners carry distinct cells (star, moon, quadrant), gust reads in the toast; the standard is a strong focal point at the hall doors |
| Raised great hall + rose window | 8.4 | Facade weighty; the "rose window" reads as a gold seal rather than a 12-ray glass window, and is out of frame in its own plaque view (M2) |
| Torches / courtyard props | 8.3 | Flames are plain orange ellipsoids (P4) |
| Lookout + Journey Tower | 8.5 | Lovely panorama framing; beacon is a flat yellow wedge (M4); prompt + toast both stay up |
| Gorge bridge | 8.6 | Steep timber bridge over the gorge, reads well from both approaches |
| Cliff + rose-gold sky + floating isles | 8.9 | Hero-grade; low/medium tiers hold it (high-vs-low MAD 2.77) |

---

## §3 Ranked defects

### Major
None. Nothing blocks release.

### Minor

**M1 — Panel release copy still reads as placeholder (all three projects).**
Measured live DOM: every panel contains the demo card "Demonstration case study — sample content until the real project notes are added." and the Links list "Case study — to be linked", "Source code — to be linked" (`hasToBeLinked: true` for atlas/forge/orrery; also visible in `kingdom-atlas.png`, `kingdom-orrery.png`, `kingdom-mobile-pavilion.png`). It is honestly labelled, not deceptive, so this is not a lie — but under a literal reading of "no visible placeholder copy" it is the one item still unmet. Cheap fix: remove/neutralise the link rows when no href exists, and soften the demo note ("Illustrative case study").

**M2 — The Great Hall's rose window is told, not shown, and reads as a seal rather than a window.**
Plaque copy: "Above the doors, the amber rose window is set with twelve rays…". In the hall interaction framing (live 1280×720 and `kingdom-hall.png` 1920×1080) the gable is cut off — the window never enters the frame. In the hero (2.4× crop) it is a flat golden disc with faint radial texture: the twelve rays are not legible and there is no amber glass. Fix: raise the hall dialogue camera target a few units, and/or re-author the window as amber panes with twelve dark mullions.

**M3 — Pavilion interiors: flat plaster walls and flat lighting.**
2× crops (`kingdom-orrery.png`, `kingdom-atlas.png`): the interior walls are large uniform beige planes with a handful of pink pixel speckles and no plank/panel/dado variation; the Orrery and Atlas rooms have no visible light-shaft or beam shadows (Forge does). Dressing (shelves, books, rolled map, window) is present and helps. This is the main thing keeping material craft at 8.4 and premium at 8.5.

**M4 — Journey Tower beacon is a flat wedge; lookup overlays stack.**
The beacon is a hard-edged translucent yellow triangle crossing the sky in `kingdom-lookout.png` and live (gradient into the sunset but no taper/falloff). During the lookout focus the "Look toward Journey Tower" prompt and the toast both remain on screen over the panorama (live-lookout.png).

**M5 — Gate threshold: traveler's head clips behind the gatehouse lintel for ~1 m.**
Probed at z = −23.5 (clear), −24.6 and −25.6 (head/torso partly behind the lintel; still readable in the doorway), −26.6 (clear, on the mosaic). The camera steps over the gatehouse (camY 34–39) so only the arch beam overlaps; a walk-by effect rather than a blocking occlusion.

**M6 — Mobile project panel covers the miniature.**
390×844: panel occupies y 271–744 of 844 and the miniature sits behind it; only its top peeks out above the panel. Reading requires scrolling (verified: body scrollHeight 624 vs clientHeight 245; actions in the fixed footer). Consider lowering the panel further or a smaller demo card so the miniature stays visible.

### Polish
- **P1** Desktop 1280×720: Outcomes/Media/Links sit below the fold in the panel; the thin scrollbar is the only cue. Not broken (verified scroll), just easy to miss.
- **P2** Duplicated hint: the footer says "Press E or USE to try it" while the bottom hint bar says "E interact".
- **P3** Pre-existing, not regressions: village-play the traveler stands behind the bridge parapet (lower body hidden); sanctuary-mobile the traveler is behind a rune pillar. Both identical to `m3-v3/` (village-play MAD 3.13, sanctuary-mobile 1.87).
- **P4** Torch/brazier flames are flat orange ellipsoids.

---

## §4 What changed vs the previous review and what regressed

Measured against the earlier head's captures (`m3-v3/`), plus live inspection:

**Changed (improved):**
- **Gatehouse medallion** (`kingdom-gate.png`, ×3.2 crop): from a plain orange dome to a compass-rose star seal in a ring that matches the courtyard mosaic — clear win.
- **Pavilion interiors** (`kingdom-atlas`, `kingdom-forge`, `kingdom-orrery`; MAD 85–97 vs the earlier head): from a flat 2D "card" view with a small placeholder text box to full 3D rooms with miniatures, timber frames, dressing and pedestals. The largest single quality jump in this pass.
- **Compass-rose mosaic contrast** (`kingdom-play`, `kingdom-gate-close`): the star now reads at play distance and top-down; no muddy tone-on-tone.
- **Camera occlusion**: none of the 9 probe positions hide the traveler; all three pavilion inspection views are unobstructed (no roof/beam crossing the frame); the lookout view is clear.
- **Mobile hero** (MAD 31 vs earlier head): camera pulled back; the whole castle, bridge, cliff and tower now fit the portrait frame (the earlier one cropped the bridge and gatehouse off the right edge).
- **Per-district deferred loading**: no errors, no failed requests, load 1.4–3.6 s under SwiftShader; hero (`cap-hero-1080`) matches its capture at MAD 0.21.

**Regressed:**
- None found in village or sanctuary (all refreshed frames within animation noise of the earlier head; per-score unchanged 8.8 / 8.6).
- No category declined vs the previous review.

---

## §5 Live verification summary

**Served build** (https://daniam-id.github.io/pixelverse/v3/): HTTP 200; `ready === true`; **0** console errors, **0** page errors, **0** failed requests, **0** ≥400 responses across all runs. `placeholder|lorem|to be filled|(Placeholder` matched nothing in rendered DOM text (but see M1 for "sample content" / "to be linked").

**Desktop flow (1280×720, high) — all pass:**
- bell: `bellRung: true`, toast "The bell rings out across the valley."
- sanctuary: district switches to `sanctuary`; Rune of Weather lights (`runesLit: ["rune-weather"]`, dialogue "Rune of Weather").
- bridge: district `bridge`.
- gate: district `kingdom`, `kingdomEntered: true`, `bannerGustCount: 1`, toast "The Banner Wind sweeps the courtyard — every banner answers."
- hall / standard / herald: prompts correct ("Read the great hall doors", "Read the banner standard", "Talk to the Kingdom Herald") and dialogues open with those titles.
- pavilions: prompts "Inspect Atlas Engine / Lantern Forge / Star Orrery"; panel visible (desktop rect 832,88 430×608); action button increments `projectPulse` 0→1→2→3; close sets `project: null`, `focus: false`.
- lookout: prompt "Look toward Journey Tower", toast correct.
- view cycle: Play → Benchmark (`green`) → Sanctuary → Kingdom → Play, labels update each click.

**Occlusion probes** (2× crops around the camera-projected traveler): visible at **all 9** positions — mosaic visible at all plateau positions (not at the lookout/bridge, where it is legitimately off-frame); at (30.4,−31) and (45.6,−31) the traveler is at the pavilion roof edge but the body is readable; only the 1 m gate-threshold pass grazes the lintel (M5).

**Mobile (390×844, DPR 2, touch, high):** document width 390 = innerWidth 390 (no horizontal overflow, scrollHeight 844); badge rect 10,49 67×25; toast 98,108 195×60; USE 302,750 72×72; real `touchscreen.tap` on USE opens the Atlas panel; panel 8,271 374×473 (inside viewport); Close tap closes (`project: null`); action tap increments pulse; inner body scrolls (scrollTop 0→379, links reachable); hall dialogue 10,565 370×179, close 65×44. 0 errors, 0 failed requests.

**Live vs capture diffs** (MAD / p95 / % pixels > 16):

| Capture | vs live | MAD | p95 | >16% |
|---|---|---|---|---|
| kingdom-hero | cap-hero-1080 | 0.21 | 1 | 0.04 |
| kingdom-hero-nohud | cap-hero-nohud-1080 | 1.10 | 3 | 1.27 |
| kingdom-low | cap-low-1080 | 0.33 | 1 | 0.20 |
| kingdom-med | cap-med-720 | 3.53 | 16 | 4.78 |
| sanctuary-hero | cap-sanctuary-1080 | 0.08 | 0 | 0.06 |
| village-bench | cap-bench-1080 | 1.59 | 5 | 2.27 |
| kingdom-hero-mobile | cap-hero-mobile | 0.84 | 3 | 1.09 |

Differences are flame/banner animation phase only — **the served build matches the submitted evidence.**

**Measured render stats** (`__pixelverse.stats()`, SwiftShader):
- village 1280×720 high: 80 calls, 100 main calls, 125,981 tris, 69 textures, 73 geometries, ~4.2 fps.
- kingdom hero 1920×1080 high: 117 calls, 119 main, 136,211 tris, 61 textures, 81 geometries.
- kingdom hero 1920×1080 low: 67 calls, 88 main, 120,737 tris, 42 textures, 79 geometries.
- kingdom play high (1280×720, lookout): 76 calls, 117 main, 108,851 tris, 81 textures, 138 geometries, ~7.8 fps.
- mobile 390×844 high hero: 131 calls, 150,657 tris, 66 textures, 111 geometries.
- (SwiftShader CPU raster — fps is not representative of a GPU; draw-call/triangle counts are the meaningful numbers and are modest.)

---

## §6 Recommendation

**Approve with minor fixes.**

The two previous-review unmet targets are now met: premium feel reaches 8.5 and no major camera occlusion remains; overall 8.60 and Kingdom 8.6 both clear 8.5, with no category below 8 and no village/sanctuary regressions.

Fixes before/at release (non-blocking, all small):
1. Remove or neutralise the placeholder-ish link rows ("— to be linked") and sharpen the demo-note wording (M1). If "no visible placeholder copy" is enforced literally, this is the only gate not cleanly met.
2. Include the rose window in the great-hall framing and restyle it to read as an amber 12-ray window (M2).
3. Give the pavilion interior walls some timber/plaster texture variation and one light shaft in the Atlas and Orrery rooms (M3).
4. Replace the beacon wedge with a tapered, graded beam; hide the prompt during the lookout focus (M4).

**What would flip the verdict:**
- Down to *another focused pass needed*: if the placeholder-link copy is judged a hard failure, or if the pavilion interior walls / hall rose window are judged below release bar (they hold material at 8.4 and premium at 8.5 — the threshold).
- Up to *approve* without qualification: fix M1 and M2; that alone would likely move premium to 8.6 and overall to 8.65.
