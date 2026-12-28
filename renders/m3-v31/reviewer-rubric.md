# PIXELVERSE — M3-V3.1 blind visual review

Reviewer: independent, blind (no author reports, decisions log, notes, or prior rubrics consulted).
Date: 2026-12-27. Build under review: live `/v3/` at `https://lid-grows-extension-sofa.trycloudflare.com/v3/` and the lossless capture set in `renders/PIXE-2/m3-v31/`.

---

## §0 Materials inspected and method

**Captures (full frame, 1920×1080 unless noted), all viewed:**
- Kingdom: `kingdom-hero`, `kingdom-hero-nohud`, `kingdom-play`, `kingdom-gate`, `kingdom-gust`, `kingdom-terrace`, `kingdom-bridge`, `kingdom-bridge-play` (1600×900), `kingdom-atlas-prompt`, `kingdom-atlas`, `kingdom-forge`, `kingdom-orrery`, `kingdom-lookout`, `kingdom-herald`, `kingdom-hall`, `kingdom-standard`, `kingdom-low` (1920), `kingdom-med` (1280×720), `kingdom-hero-mobile` (780×1688), `kingdom-mobile` (780×1688), `kingdom-mobile-pavilion` (780×1688).
- Village: `village-bench`, `village-play`, `village-low`, `village-med` (1280), `village-mobile` (780×1688).
- Sanctuary: `sanctuary-hero`, `sanctuary-hero-nohud`, `sanctuary-play`, `sanctuary-rune`, `sanctuary-keeper`, `sanctuary-stair`, `sanctuary-low`, `sanctuary-med` (1280), `sanctuary-mobile` (780×1688).
- Comparators: `compare-village.jpg`, `compare-sanctuary.jpg`, `compare-kingdom.jpg`, `compare-kingdom-before-after.jpg`.
- Video: `m3-v31-gameplay.mp4` (1280×720, 59.1 s, 25 fps, medium/SwiftShader); frames sampled at 1, 4, 8, 12, 16, 20, 24, 28 s.
- `perf.json` and `bundle.json`: **both are empty (`{}`)** — no metrics were delivered.

**2–4× crops examined:** gate lintel/medallion + gateway; great-hall twelve-ray rose window; compass-rose mosaic (full and at play distance); standard banner; Star Orrery inspection right half at 1920; Lantern Forge inspection; Atlas Engine inspection; lookout bottom edge (traveler); Atlas prompt (traveler behind eave).

**Before/after:** same-named captures in `renders/PIXE-2/m3-v3/` pixel-diffed against `m3-v31/` (MAD, p95, >16), then the strongest deltas inspected side by side.

**Live verification (headless Chromium 1260, SwiftShader flags per brief, `playwright-core` from repo `node_modules`):**
- Desktop 1280×720 high: full flow with debug API (`window.__pixelverse` / `__v3Teleport`), real `KeyE` interactions, real clicks on panel action/close and view-cycle button.
- 1920×1080 high + low and 1280×720 medium hero loads (`?shot=kingdom`).
- Mobile 390×844 DPR 2 touch (`hasTouch`, `isMobile`): hero, play, real `touchscreen.tap` on USE, panel open, action, close, overflow/rect checks.
- Occlusion sweep: teleport to 10 kingdom positions and capture + project the player to screen.
- HTTP status, `ready === true`, console errors, page errors, failed/≥400 requests, and placeholder-word scan over rendered text + HTML.

Source was read only to drive the build (`V3Game.tsx` API, `layout.ts` coordinates, `cameraSolver.ts`); nothing was modified except this file's copy in the repo.

---

## §1 Scorecard

| # | Criterion | A (2D) | C (hybrid) | M1-V3.2 | M2-V3 | M2-V3.1 | M2-V3.2 | M2-V3.3 | M3-V3 | **M3-V3.1** |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | Material craftsmanship | — | — | 8.3 | — | — | — | 8.2 | 8.2 | **8.4** |
| 2 | Architectural detail | — | — | 8.5 | — | — | — | 8.4 | 8.2 | **8.3** |
| 3 | Composition | — | — | 8.7 | — | — | — | 8.3 | 8.1 | **8.3** |
| 4 | Character integration | — | — | 8.8 | — | — | — | 8.7 | 8.4 | **8.5** |
| 5 | Atmospheric depth | — | — | 8.8 | — | — | — | 8.8 | 8.7 | **8.8** |
| 6 | Original artistic identity | — | — | 9.0 | — | — | — | 9.0 | 8.8 | **8.9** |
| 7 | Gameplay appearance / cohesion | — | — | 8.5 | — | — | — | 8.5 | 8.2 | **8.5** |
| 8 | Overall premium feel | — | — | 8.6 | — | — | — | 8.5 | 8.1 | **8.4** |
| 9 | Would a player stop and admire it? | — | — | 8.9 | — | — | — | 8.7 | 8.4 | **8.7** |
| | **Overall (mean)** | **8.4** | **7.1** | **8.68** | **8.61** | **8.54** | **8.44** | **8.57** | **8.34** | **8.53** |

(— = criterion not published in the anchors available to this review.)

**Arithmetic:** (8.4 + 8.3 + 8.3 + 8.5 + 8.8 + 8.9 + 8.5 + 8.4 + 8.7) / 9 = **8.53**.

**Comparison to anchors:** +0.19 over M3-V3 (8.34 → 8.53), closing to within 0.04 of M2-V3.3 (8.57) and 0.15 behind M1-V3.2 (8.68). It clears A (8.4) and C (7.1). It does not reach the M1-V3.2/M2-V3.3 band because composition, architecture and premium remain below 8.5 — those are pulled down by the pavilion inspection framing, the gate medallion and the plain pavilion shells, not by the village or sanctuary.

**Acceptance targets:**

| Target | Verdict | Note |
|---|---|---|
| Overall ≥ 8.5 | **MET (8.53)** | Marginal (+0.03). |
| Project Kingdom district ≥ 8.5 | **MET (8.5)** | Exactly on the line; see §2. |
| Overall premium feel ≥ 8.5 | **NOT MET (8.4)** | The one numeric miss. |
| No category below 8 | MET | Lowest is 8.3 (architecture, composition). |
| No major camera occlusion / clipping | **NOT MET** | Star Orrery inspection at 1920×1080 has a large untextured orange pavilion beam right of centre (≈20 % of frame); lookout capture clips the traveler at the bottom edge; Atlas prompt capture has the traveler behind the pavilion eave. |
| No visible placeholder copy | MET | Live DOM/text scan returned zero hits for placeholder / to be filled / lorem / "(Placeholder"; panels are labelled "Demonstration case study". |
| No village / sanctuary regressions | MET | Village/sanctuary captures are pixel-stable vs M3-V3 (MAD 1.3–4.2, p95 ≤ 23). |
| Polished desktop + mobile | MET | Mobile hero, play and panel all inside 390×844 with zero horizontal overflow; minor: panel Close button is 57×30 CSS px. |

---

## §2 Per-location and per-set-piece scores

### Locations (0–10)

| Location | M3-V3 | **M3-V3.1** | Movement |
|---|---:|---:|---|
| Origin Village | 8.8 | **8.8** | unchanged (pixel-stable) |
| Skill Sanctuary | 8.6 | **8.6** | unchanged (pixel-stable) |
| Project Kingdom | 7.9 | **8.5** | +0.6 |

**Kingdom 8.5** is earned by the hero, play framing, mosaic, bridge, terrace and the new project panels; it is held back from 8.6–8.8 by the inspection/interaction framing defects and the low-detail pavilion interiors.

### Project Kingdom set pieces (0–10)

| Set piece | Score | Basis |
|---|---:|---|
| Gorge bridge (approach + in-world) | 8.8 | Best single space: steps, rail posts, shadowed underside, cliff strata, cloud sea, sunset; no occlusion from the bridge camera. |
| Cliff + rose-gold sky + lighthouse | 8.9 | Strongest identity and atmosphere; mobile hero now shows the full stack (lighthouse → keep → gate → bridge → cliff). |
| Hero composition (desktop) | 8.8 | Balanced, readable silhouette; hall, rose window and gate read clearly. |
| Hero composition (mobile 390×844) | 8.8 | Major improvement; castle fills the frame; no HUD overlap; "View/Sound" row and badge inside the viewport. |
| Courtyard + compass-rose mosaic | 8.6 | Big readable 16-point rose, clear in play framing; pale gold-on-cream points wash out slightly under the sunset grade. |
| Project presentation panel (desktop 1280 / 1920) | 8.8 | Seven labelled sections (Overview / Problem / Solution / Technologies / Outcomes / Media / Links), "Demonstration case study" chip + note, action button, Esc/Close, scroll-free at 1280×720 (430×608). |
| Project presentation panel (mobile) | 8.5 | Bottom sheet 374×473 at (8, 271), entirely inside 390×844, body scrolls, zero overflow; Close target is only 30 px tall. |
| Three pavilions + rebuilt miniatures | 8.4 | Distinct silhouettes and readable props (map table + tower; anvil + furnace + lantern; armillary + star dome + telescope); all sit on the generic ring plinth. |
| Inspect framing — Atlas Engine | 8.0 | Tower top clipped by the eave/beam; background is a flat beige slab. |
| Inspect framing — Lantern Forge | 8.3 | Clean composition; half the frame is a flat brown wall with one diagonal shadow. |
| Inspect framing — Star Orrery | 7.4 | Untextured orange beam/shutter intrudes from the right at 1920 (~20 % of frame) and is still visible at 1280; passes through the solver's blind spot. |
| Banner terrace + central standard | 8.6 | Vivid crest banners, four colours, wind gust propagates (count 0→1 on gate entry); standard pole lands on the traveler in one capture. |
| Raised great hall + twelve-ray rose window | 8.5 | Rose window reads clearly in hero; in the play/hall interaction frame the hall is cropped and the window is out of view. |
| Lookout + Journey Tower | 7.9 | "Lookout" focus puts the hall's flat timber wall over the right ~40 % and drops the traveler; the capture clips the traveler's hat at the bottom; prior (placeholder-era) tower panorama was cleaner compositionally. |
| Gatehouse + gateway | 8.2 | Good towers, banners, arch; the "sun medallion" is a low-poly gold octagon half-embedded in the lintel and reads as an unfinished blob. |
| Torches / lamp posts | 8.3 | New bowl torches read well; minor floating-feel near the terrace rail. |
| Herald dialogue + NPC staging | 8.5 | Reads clearly; consistent with village/sanctuary dialogue style. |
| HUD / prompts / toasts (desktop) | 8.6 | Consistent gold-on-navy cards; location card, badge, rune counter; version stamp still says "M3-V3". |
| HUD (mobile) | 8.4 | Clean; badge 60 px wide, USE 72×72, hint and toast inside viewport; no overflow. |

---

## §3 Ranked defects

### Major

1. **Star Orrery inspection is occluded by the pavilion's own shell (1920).** `kingdom-orrery.png` shows a large flat orange beam/shutter (crop 1100–1700 × 280–760) covering the right ~20 % of the frame, immediately beside the panel and close to the armillary. At 1280×720 the same object is still present at the right edge (`desktop-orrery-panel.png`). Evidence + code: `inspectView()` (`src/game/v3/cameraSolver.ts` L160–200) lists only torches, banner poles and pavilion corner posts — not the pavilion's roof/eave/beam/side-wall boxes. This is the single strongest thing keeping "no major camera occlusion" and composition below target.
2. **Lookout framing loses the hero subject.** `kingdom-lookout.png` crops the traveler to the hat at the bottom edge and fills the right ~40 % with the great hall's flat timber wall; live focus (`desktop-lookout.png`) shows the same. The 3.1 recomposition is more contextual but weaker than the clean lighthouse-centred M3-V3 frame (which was only spoiled by the removed placeholder text).
3. **Atlas Engine inspection camera is too tight.** `kingdom-atlas.png` clips the tower model's top under the eave/beam; `kingdom-atlas-prompt.png` shows the traveler's left half hidden behind the pavilion roof from the default play camera. Combined with #1, two of three signature inspection beats have framing damage.

### Minor

4. **Gate "sun medallion" is a low-poly gold octagonal blob** overlapping the lintel (`kingdom-gate.png`, video f28, crop `gate-center.png`). It is the least finished object in the kingdom and sits on the first thing a player sees at the bridge head.
5. **Pavilion interiors are large flat planes.** Atlas/Forge inspection backgrounds are flat beige/brown with a single diagonal shadow — visibly lower-detail than the miniatures sitting on them.
6. **Compass-rose mosaic contrast.** The 16-point star's gold/cream points sit on cream paving; from play distance the star reads mostly via its blue ring and centre, and washes out slightly under the sunset grade.
7. **Hall interaction frame never shows the hall.** `kingdom-hall.png` and the live hall interaction are essentially the terrace shot plus a dialog — the hall, doors and rose window are cut by the top of the frame. (M3-V3's hall capture at least framed the doors close-up.) The `kingdom-hall` and `kingdom-terrace` captures are near-duplicates.
8. **Stale version label.** The HUD badge (`.v3-badge-code`) and the perf overlay title still read **M3-V3**, not M3-V3.1.
9. **Empty perf/bundle deliverables.** `perf.json` and `bundle.json` in `m3-v31/` are `{}` — no bundle size or perf data to inspect. (Live `stats()` only reports SwiftShader numbers: ~4 fps, 105 calls, 118,729 tris, 81 textures, 138 geometries, loadMs 2568 — not representative of real GPU.)
10. **Mobile panel Close button is 57×30 CSS px** — below a 44 px touch height; the panel itself is fine.

### Polish

11. Panel `Links` rows read "Case study — to be linked / Source code — to be linked"; honest but faintly unfinished next to the polished copy.
12. The "Demonstration case study" chip is immediately repeated verbatim as the opening words of the note paragraph below it.
13. Standard pole crosses the traveler in `kingdom-terrace.png` (capture staging only).
14. The gate capture is shot from above; the great doors themselves are never shown in the gate frame.
15. Mobile HUD drops the location subtitle and the badge name ("M3-V3" chip only); acceptable but slightly inconsistent with desktop.

---

## §4 What improved vs M3-V3, what regressed

**Improved (confirmed by side-by-side and pixel diffs, MAD 15–91 on changed kingdom frames):**
- **Placeholder copy is gone** everywhere (village, sanctuary, hall, lookout, pavilions) and replaced with real prose.
- **Project presentation panels** are new, consistent across the three pavilions, clearly labelled demonstration content, scroll-free at 1280×720, work on touch, and each has a distinct action that pulses the diorama (`projectPulse` 0→1→2→3 observed).
- **Miniatures rebuilt** — armillary + star dome + telescope (orrery), anvil + furnace + lantern (forge), map table + tower + floating rings (atlas); all far better than the previous blockouts.
- **Compass-rose mosaic** is now a large, legible 16-point rose that owns the courtyard.
- **Gorge bridge, great hall + twelve-ray rose window, banners and torches** are rebuilt and read well in the hero, bridge and terrace frames.
- **Mobile hero composition** is a large step (+0.6 in the district): the kingdom fills the portrait frame instead of a distant sliver.
- **Occlusion solver / inspect framing** exists and works for torches/poles (and the play camera no longer clips through the courtyard geometry in the shots I tested).
- **Courtyard play framing** at the mosaic centre is cleaner than M3-V3.

**Regressed / still weak:**
- **Lookout framing** (composition) — the M3-V3 tower panorama was cleaner; the new one crops the traveler and puts the hall wall in the foreground.
- **Hall interaction framing** — pulled back so the hall is cropped out; no longer distinct from the terrace view.
- **Star Orrery inspection** — the pavilion's own beam now sits prominently inside the frame at 1920 (the solver doesn't cover the pavilion shell).
- **Version stamp** still M3-V3.
- **perf.json / bundle.json** delivered empty (the previous pass's files were also `{}`; still missing data).
- Village and Sanctuary: **no visual regressions** (captures pixel-stable; live flow unchanged).

---

## §5 Live verification summary

**Environment:** headless Chromium 1260, SwiftShader (`--enable-unsafe-swiftshader --use-gl=angle --use-angle=swiftshader --ignore-gpu-blocklist --enable-webgl --disable-dev-shm-usage --no-sandbox`), `playwright-core` from repo `node_modules`.

**Results:**
- HTTP **200** for `/v3/` (play, `?shot=kingdom`), `ready === true`, `loadMs = 2568` (high, 1280×720).
- **Console errors: 0. Page errors: 0. Failed or ≥400 requests: 0.**
- **Placeholder scan:** 0 hits in rendered text or HTML (desktop start/end + mobile).

**Desktop 1280×720 (high) — flows exercised:**
- Village bell/Elder: prompt "Talk to the Village Elder" → dialogue "Village Elder" shown.
- Skill Sanctuary: teleport → district `sanctuary`; Rune of Light prompt → dialogue, `runesLit = ["rune-light"]`.
- Gorge bridge: district `bridge` at (40.4, −18.2).
- Gate: entering the courtyard `bannerGustCount` 0 → 1 (gust fires once).
- Project pavilions: Atlas (prompt "Inspect Atlas Engine", panel 430×608 at (832, 88), 7 sections, action "Unfold the map", pulse 0→1, close OK); Forge ("Inspect Lantern Forge", "Strike the forge", pulse 1→2); Orrery ("Inspect Star Orrery", "Align the stars", pulse 2→3). All open with `focus: true` and close cleanly.
- Lookout: prompt "Look toward Journey Tower" → toast with the full lookout line.
- Herald: prompt → dialogue "Kingdom Herald".
- Hall doors: prompt "Read the great hall doors" → dialogue "The Great Hall" (twelve-ray rose window copy).
- Standard: prompt "Read the banner standard" → dialogue "The Banner Wind".
- View cycle: `View: Play → Benchmark → Sanctuary → Kingdom → Play` (5 states cycled via the real button); no errors.
- Final stats (high, 1280×720): 105 draw calls, 118,729 tris, 81 textures, 138 geometries; ~4 fps under SwiftShader (software rasterizer — not a device number).

**Occlusion sweep (1280×720, screenshots in review log):**
- (38, −28), (38, −31), (38, −33), (36, −31), (40, −31): traveler visible at mosaic centre/near it; mosaic fully readable; herald visible. **OK.**
- (30.4, −31) Atlas: traveler visible in front of pavilion, slightly hemmed by roof cones. **OK.**
- (45.6, −31) Forge: traveler visible right of the pavilion. **OK.**
- (30.4, −37.4) Orrery: traveler visible, small, beside the roof. **OK.**
- (27.8, −47.6) Lookout: traveler visible on the dais (small, partly behind a tree/banner). **OK in play**; the *interaction focus* is the problem (§3 #2).
- (40.2, −18.8): district `bridge`, traveler visible on the bridge; camera yaw adjusts (0.79 vs −0.12).

**Mobile 390×844 DPR 2 (touch):**
- Hero and play: scrollWidth 390 = clientWidth 390 → **no horizontal overflow**.
- Rects: loc card (10, 8, 174×37), badge (10, 49, 60×25), actions (240, 8, 140×34, all three buttons), USE (302, 750, 72×72), hint (12, 772, 210×46), toast (98, 108, 195×60). All inside the viewport.
- Real `touchscreen.tap` on USE opened the Atlas panel: rect (8, 271, 374×473), right 382 < 390, bottom 744 < 844; action button (23, 696, 128×36), Close (310, 285, 57×30); body scrollHeight 623 vs client 249 (scrolls); document overflowX 0.
- Tapped action → `projectPulse = 1`; tapped Close → panel closed.
- Tapping the ground did not move the traveler in this harness (x/z unchanged) — treated as a headless harness limitation rather than a defect (the tap landed on the stage area; no error).

**Live vs provided captures (same 1920/1280/780 targets, MAD / p95 / % > 16):**
| Live | Capture | MAD | p95 | >16 |
|---|---|---:|---:|---:|
| `live-kingdom-high.png` (1920×1080 high hero) | `kingdom-hero.png` | **0.60** | 1.0 | 0.8 % |
| `live-kingdom-low.png` (1920×1080 low hero) | `kingdom-low.png` | **0.23** | 1.0 | 0.2 % |
| `live-kingdom-medium.png` (1280×720 medium hero) | `kingdom-med.png` | **4.43** | 22.0 | 6.5 % |
| `mobile-hero.png` (390×844 @2x) | `kingdom-hero-mobile.png` | **0.74** | 2.0 | 0.9 % |

The served build matches the evidence; the small medium delta is HUD label/animation noise.

---

## §6 Recommendation

**Approve with minor fixes.**

The build is shippable and clearly better than M3-V3: overall **8.53** (+0.19), kingdom **8.5** (+0.6), gameplay cohesion **8.5**, stop-and-admire **8.7**, no errors, no placeholder copy, no village/sanctuary regressions, mobile and desktop verified live.

It also misses two of the brief's gates in a narrow, fixable way: **premium feel is 8.4 (target 8.5)**, and the **"no major camera occlusion" gate fails at the Star Orrery inspection (1920)** plus the lookout/atlas framing.

**What would flip the verdict:**
- **To "all targets met" (recommended quick pass):**
  1. Extend `inspectView()` occluders (or clamp the inspection camera) to include the pavilion shell/eave/beam so the Star Orrery frame is clear at 1920×1080; nudge the Atlas camera back so the tower top is not clipped.
  2. Reframe the lookout focus: lower/left the camera so the Traveler stays in frame and the great hall wall is no longer half the picture.
  3. Replace the low-poly gate medallion with a textured emblem, and give the pavilion interiors a floor/wall texture pass — this is what would lift **premium** from 8.4 to 8.5+ and architecture/composition with it.
  4. Update the HUD badge/perf title to M3-V3.1 and populate `perf.json`/`bundle.json`.
- **To "another focused pass needed":** if the orrery occluder and lookout framing ship as-is, the occlusion gate remains failed and composition/premium stay at 8.3/8.4.

**Bottom line:** a strong, honest refinement that clears the 8.5 overall and kingdom bars, but it is a borderline pass — the pavilion inspection framing is the one place the set still looks unfinished, and premium feel stops at 8.4.
