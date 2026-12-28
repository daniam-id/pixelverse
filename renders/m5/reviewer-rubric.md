# PIXELVERSE M5 — The Living World · Blind Art-Direction & Front-End Review

**Branch:** `m5-v3-living-world` · **PR:** #8 · **Head:** `22e8266`
**Reviewer:** independent, blind (no author reports, decisions log, notes, or previous rubrics were opened)
**Date:** 2026-12-28
**Live build reviewed:** https://lid-grows-extension-sofa.trycloudflare.com (`/v3/`, `/atlas/`, `/atlas/journal/`) — verified byte-identical to the repo's `out/` chunks (all `_next/static/chunks/*.js` SHA-256 matched).

---

## §0 Materials and method

**Captures inspected (all 24 at full frame, plus 2–4× crops):**
`golden-village`, `dusk-lantern-tide`, `dusk-village`, `night-village`, `dawn-village`, `day-village`, `night-kingdom`, `dusk-kingdom`, `night-sanctuary`, `reduced-night`, `night-stranger`, `beacon-path`, `beacon-path-panorama`, `sky-garden`, `waystone-village`, `crystals`, `journal-keepsakes`, `journal-discoveries`, `journal-threads`, `journal-travel`, `mobile-journal`, `atlas-journal`, `atlas-journal-full`, `atlas-journal-mobile`, `atlas-cover`; plus `renders/m5/perf.json` and `renders/m5/bundle.json`. Regression references: `renders/PIXE-2/m3-v31/` (village/sanctuary/kingdom hero shots) and `renders/PIXE-2/m4/` (Atlas cover, in-game Atlas overlay, opening).

**Live verification (headless Chromium 1260 via `playwright-core` 1.66.1, SwiftShader flags, 1440×900 and 390×844):**
- Day/night: boot `?quality=low&clock=golden&clockrate=0&intro=0`; `setClock('dusk'|'night'|'dawn'|'day')`; HUD chip label/phase; point-light intensities; sky-plate transforms; veil; `?clock=night`, `?clock=0.32`, `?clockrate=0` pinned, `?clockrate=1` advancing.
- Living world: night stranger prompt at night vs day; NPC night schedule (elder day spot vs night spot); Lantern Tide stepped through clock 71.5 → 77.0 s reading all point-light intensities; beacon path at the lookout at night (waiting for `__v3BeaconSweep()`), group visibility/scale, discovery/toast; chest open; crystals b→a→c; sky-garden; bell at dusk; fast travel from the Travel tab.
- Journal: `J` and HUD button, focus landing, 24-step Tab trap, Shift+Tab wrap, all four tabs/counts/items, Esc, Close button, chest → keepsake appears, Travel button moves the player, "Field journal ↗" href.
- Reduced motion: `prefers-reduced-motion: reduce` + `?reduced=1`, and prefers-only without the param; sky-plate inline/computed transforms across 1 s; two frames 1 s apart diffed; Journal keyboard in reduced mode.
- Mobile 390×844: page scrollWidth, HUD chip/Journal/Atlas boxes, Journal sheet box, tab strip scroll, Travel tab reachable, no overflow.
- Field journal: `/atlas/journal/` at 1440×900 and 390×844, and with JavaScript disabled; h1, h2 counts, item counts, links, contrast tokens, 404s, console errors; scrolled-to-bottom mobile check.
- Budgets: live network interception of every `.js` response, gzipped at level 9; `stats()` at village/sanctuary/kingdom on high and low tiers; beacon path at high.
- Audio: offline render + `analyzeSignal` of all 20 SFX recipes (`renderSfxOffline` / `analyzeSignal`); construction review of `NightLayer`, `NIGHT_INSTRUMENT_FACTOR`, ambient night mix; live `audioState().nightMix` at golden/night/day after a click gesture.
- Diffs: live screenshots vs captures (MAD, p95, % pixels > 16); state-vs-state diffs; M4 Atlas cover vs M5 Atlas cover; M3-V3.1 village/sanctuary/kingdom vs M5 live shots.
- Console/page errors and failed requests collected on every flow.

**Source read only to drive the live build and evaluate audio construction:** `dayNight.ts`, `V3Game.tsx`, `SceneV3.tsx`, `V3Living.tsx`, `journal.ts`, `V3Journal.tsx`, `v3journal.css`, `V3HUD.tsx`, `V3Foliage.tsx`, `V3Trees.tsx`, `layout.ts`, `world/kingdom/layout.ts`, `audio/{sfx,music,engine,types,index}.ts`, `content/{keepsakes,discoveries,threads}.ts`, `app/atlas/journal/page.tsx`, `app/atlas/atlas.css`. No author reports, decisions, notes, or previous rubrics were opened.

---

## §1 Scorecard

### 1.1 Game criteria — M4 (merged) vs M5

| # | Criterion | M4 | **M5** | Δ | Notes |
|---|-----------|----|--------|---|-------|
| 1 | Material craftsmanship | 8.4 | **8.3** | −0.1 | Journal/Atlas parchment craft is excellent (9+); new world props (crystals, waystones, sky-garden tree, low-tier beacon stones) are plainer than the established pixel-art world. |
| 2 | Architectural detail | 8.4 | **8.4** | 0 | No new architecture; existing districts unchanged; field-journal page structure is clean. |
| 3 | Composition | 8.5 | **8.4** | −0.1 | Day/night states preserve the strong compositions; sky-garden, crystals and waystone captures are cramped or miss their subject. |
| 4 | Character integration | 8.5 | **8.6** | +0.1 | NPC night schedules (elder/child/keeper/herald move after dark), night stranger, player/guard lanterns; characters stay readable at night. |
| 5 | Atmospheric depth | 8.9 | **8.9** | 0 | Night is genuinely atmospheric (village, sanctuary, kingdom, beacon sweep, fog/veil); day/dawn are weak states; fireflies subtle. |
| 6 | Original artistic identity | 9.0 | **9.0** | 0 | Lantern Tide, beacon path, night stranger, parchment Journal, field-journal voice, D-major musical identity all deepen it. |
| 7 | Gameplay appearance / cohesion | 8.6 | **8.7** | +0.1 | One runtime, one Journal, one clock; chests/keepsakes/discoveries/threads/waystones/crystals/garden/stranger/beacon/bell all wired and working. |
| 8 | Overall premium feel | 8.5 | **8.5** | 0 | Journal/Atlas and night states are premium; "Day" state and plain props hold it at the line. |
| 9 | Would a player stop and admire it? | 8.8 | **8.8** | 0 | Night sanctuary, kingdom beacon sweep, night village with fireflies and lit windows, the Journal. |
| | **Overall** | **8.62** | **8.62** | **0.00** | Average of the nine categories: (8.3+8.4+8.4+8.6+8.9+9.0+8.7+8.5+8.8)/9 = 8.622. |

**Earlier anchors (overall):** M1-V3.2 8.68 · M2-V3 8.61 · M2-V3.2 8.44 · M2-V3.3 8.57 · M3-V3 8.34 · M3-V3.1 8.60 · M4 8.62 · **M5 8.62**.

### 1.2 M5 additions (0–10)

| # | Criterion | Score | Verdict |
|---|-----------|-------|---------|
| L1 | Day/night & Lantern Tide | **8.0** | One clock is real and cohesive; golden hour unchanged; dusk and night read clearly; **dawn barely differs from dusk and "day" does not read as day**; the tide is a real staggered wave but visually modest. |
| L2 | Journal & field journal | **9.0** | Excellent parchment craft, readability, tabs/counts, keyboard trap, mobile fit; static field journal works without JS, AA contrast, 10/14/4, linked from cover/nav/footer/in-game Journal. |
| L3 | Secrets & places | **8.0** | All five work end-to-end; night stranger and beacon sweep are strong; crystals, waystones, sky-garden tree are plain; beacon glow is high-tier only. |
| L4 | Audio design | **8.7** | 8 new clean SFX recipes (no clipping, distinct registers, D-major identity), warm 4-chord night layer, night instrument/ambient mix follows the clock live; can't listen; 24 s loop repeats. |
| L5 | Accessibility & mobile | **8.3** | Static sky plates, keyboard Journal with focus trap, AA contrast (5.1–14.6:1), 390×844 fits with no overflow; **reduced motion does not stop grass/pollen sway** (trees 85% reduced). |
| | **Additions average** | **8.40** | |

### 1.3 Acceptance verdicts

| Target | Result | Evidence |
|--------|--------|----------|
| Overall ≥ 8.5 | **PASS** (8.62) | §1.1 |
| No category below 8 | **PASS** (min 8.3) | §1.1 |
| Premium feel ≥ 8.5 | **PASS** (8.5, borderline) | §1.1 |
| Living world reads as cohesive addition, not a bolt-on | **PASS** | One clock (`dayState`) drives lights, fog, veil, lanterns, windows, fireflies, NPC schedules, music; one runtime feeds HUD, Journal, Atlas field journal; consistent voice. |
| No regression at golden hour (village/sanctuary/kingdom) | **PASS** | Golden-hour lights at 1.0; live golden vs capture MAD 10.6 (animation/quality edges only, mean lum 112.3 vs 111.7); M4 Atlas cover vs M5 MAD 0.62 (only new links); in-game Atlas overlay unchanged; `?intro=1` plays and skips; zero console errors. |
| Accessibility: reduced motion static sky | **PASS** | All four plates `transform: none` inline + computed, stable across 1 s; `?reduced=1` and prefers-only both set `reduced: true`. |
| Accessibility: keyboard Journal | **PASS** | `J` opens, focus lands on Close, 24 Tab presses stay inside (6 focusables), Shift+Tab wraps, Esc closes, HUD/Close buttons work; `role=dialog`, `aria-modal`, `aria-label`, tabs `role=tab`/`aria-selected`. |
| Accessibility: AA contrast | **PASS** | HUD 9.38–14.56:1; journal/atlas ink 12.73:1, ink-soft 8.6:1, sepia 6.1:1 (5.13:1 on darkest parchment). |
| Accessibility: reduced motion "no foliage sway" | **PARTIAL / FAIL** | Grass tufts and pollen shaders have no `uReduced`; trees/fireflies only 85% reduced. Two reduced frames 1 s apart: 7.65% of the bottom grass band changed > 8 (47,898 px). |
| Budgets: game JS ≤ 600 KB gz | **PASS** | 584.6 KB first visit (20 files), 582.1 KB returning (19 files) — down from M4's 595.9 KB. |
| Budgets: Atlas ≤ 150 KB gz, no 3D engine | **PASS** | 139.2 KB (8 files), no Three.js in any Atlas chunk (`/atlas/` and `/atlas/journal/`). |
| Budgets: draw calls ≤ 120 high / 70 low | **PASS** | High: 76 village / 107 sanctuary / 90 kingdom / 86 beacon. Low: 49 / 62 / 48. |
| Budgets: triangles ≤ 150 k, textures ≤ 120 | **PASS** | Max triangles 136,295 (high sanctuary); max textures 81 (high kingdom/beacon). |
| Mobile 390×844 fits without overflow | **PASS** | `scrollWidth 390 = innerWidth 390`; clock chip (10,87,146×22) and Journal button (324,8,56×34) visible; Journal sheet 370×760 at (10,42), bottom 802 ≤ 844; tabs scroll 22 px to reach Travel. |
| Headroom targets (540 / 135 KB, non-hard) | **NOT MET** | 584.6 vs 540; 139.2 vs 135 (hard budgets pass). |

---

## §2 Per-area notes

### 2.1 Day/night states

**What works.** The clock is genuinely one clock. `dayState(clock)` feeds the sun direction (azimuth rotates with the day fraction), sun/fill/hemisphere/ambient colour and intensity, fog colour, the DOM sky veil, lantern intensity, window emissive, firefly visibility, NPC schedules and the audio night mix. Live checks confirm every one of them:
- HUD chip: `Golden hour` → `Dusk` → `Night` → `Dawn` → `Day`, with `data-phase` matching and the progress bar moving.
- Point lights: golden `[6, 6, 5, 6, 5]` → dusk/night `[8.7, 8.7, 7.25, 8.7, 7.25]` (1.45×) → dawn `[6.54, …]` → day `[3.3, 3.3, 2.75, 3.3, 2.75]` (0.55×).
- Veil: golden 0 → dusk 0.189 `rgb(50,36,79)` → night 0.58 `rgb(16,22,54)` → dawn 0.23 → day 0.
- `?clock=night&clockrate=0` pins at 192 s; `?clock=0.32` → 192 s night; `?clockrate=1` advances.
- NPCs: at night the elder is gone from the green (prompt becomes "Ring the village bell") and is found at the night spot ("Talk to the Village Elder"); the child, keeper and herald also move.
- Night stranger: prompt "Talk to the stranger" at night, `null` in day.
- Audio: `nightMix` 0 at golden → 1 at night → 0 at day.

**State separation (captures, 1440×900, max-channel diff):**

| Pair | MAD | p95 | % > 16 | Mean lum |
|------|-----|-----|--------|----------|
| golden vs dusk | 28.55 | 64 | 69.0% | 111.7 → 92.9 |
| golden vs night | 83.59 | 155 | 93.7% | 111.7 → 55.6 |
| golden vs dawn | 29.69 | 65 | 73.6% | 111.7 → 93.2 |
| golden vs **day** | **7.24** | 29 | **15.6%** | 111.7 → 115.1 |
| dusk vs **dawn** | **8.63** | 25 | **17.1%** | 92.9 → 93.2 |
| dusk vs day | 32.61 | 81 | 70.1% | 92.9 → 115.1 |
| night vs reduced | 3.50 | 25 | 7.3% | 55.6 → 56.1 |

Live state diffs agree: golden vs day MAD 10.04 (17.7% > 16), dusk vs dawn 12.96 (21.6%), golden vs dusk 30.21 (70.2%), golden vs night 85.32 (93.9%).

**Findings.**
- **Golden hour is unchanged** — the approved look is preserved (lights 1.0, veil 0, same sky plates, same palette).
- **Dusk reads clearly** — warmer/pinker horizon, darker scene, lanterns at 1.45×, fireflies visible, windows glowing.
- **Night reads clearly** — deep blue village (mean lum 55.6), lit windows and lanterns, fireflies, night sanctuary with glowing runes/constellation icons, kingdom night with beacon sweep. The night sanctuary and night kingdom are the strongest new frames.
- **Dawn does not read as its own state.** It is a slightly darker dusk: same purple-top/orange-horizon plates, same veil family, no reversed/east glow, no cooler morning cast. Dusk vs dawn is only 8.6 MAD (17% > 16) in the captures and 13.0 (21.6%) live. The chip and bar are the main difference.
- **Day does not read as day.** The sky plates are the same golden-hour plates (sky-region MAD 6.59 vs golden); the only changes are +6% sun, +4% ambient, lanterns at 0.55× and windows at 0.60 vs 0.71 emissive — so the lanterns and windows are still visibly lit and the horizon is still orange. The "Day" chip labels a slightly brighter golden hour. This is the single clearest miss against "dusk/night/dawn/day read clearly".
- **Night sky is a darkened golden-hour plate.** The village keeps a warm brown-orange band at the horizon; the kingdom night is mauve/pink (rose-gold plate + blue veil) rather than deep blue; there are no stars (the dots are fireflies). It is cohesive and pretty, but night reads differently per district and never fully loses the sunset.
- **Windows don't pop at night as much as they could** because the DOM veil sits over the canvas and dims the emissive windows along with the scene (night windows read muted amber rather than blazing).

### 2.2 The Lantern Tide

**What works.** The wave is real and physically ordered. `lanternLevel(clock, x, z)` starts at clock 72.0 s (f = 0.12) and gives each lamp a delay of `distance from windmill (−15.6, 9.0) / 13 m/s` with a 0.9 s ramp. Live stepped readings (village lights at (−0.2,−1.6), (5.1,−4.2), (11.6,5.6), (1.6,12), (−2.2,2.2)):
- 71.5: `[6, 6, 5, 6, 5]`, not seen, no discovery.
- 72.2: discovery fires (`lantern-tide`), toast "Discovery — Watched the Lantern Tide", Journal badge 1; lamps still at base.
- 73.8: `[7.09, 6, 5, 7.37, 6.61]` — the two lamps nearest the windmill are up, the mid lamp is starting, the far shore lamp (11.6, 5.6) is still at 5.
- 74.6: `[8.7, 8.13, 6.23, 8.7, 7.25]` — mid lamp rising, shore lamp still rising.
- 75.4: `[8.7, 8.7, 7.25, 8.7, 7.25]` — all up. Wave span ≈ 3.4 s.
- The `lantern-tide` SFX (2.55 s warm D4/A4/F#5 swell + bandpass noise) plays with the discovery.

**Findings.**
- The wave reads as a wave in motion (ordered lamp brightening + swell + toast), but it happens while the scene is still mostly golden: at clock 72–76.6 the clock fraction is 0.12–0.128, i.e. `night` 0.06–0.17 and veil 0.03–0.09. The lamps go 1.0 → 1.45× (+45%) against a bright scene, so the contrast is modest; the full dusk darkening only arrives around f = 0.17–0.25 (clock 102–150). In a still frame the tide is subtle.
- The discovery fires at the **start** of the wave (72.2), before the wave reaches the shore; "Watched the Lantern Tide" can appear while the far lamps are still dark. Firing at wave completion (clock ≥ 75.5) or on the last lamp would match the copy.
- `dusk-lantern-tide.png` is a fair single-frame representation (lanterns visibly brighter, Journal badge 1), but it cannot show the wave; the live stepped frames are the real evidence.

### 2.3 The Beacon path

**What works.** At the kingdom lookout (27.8, −49.8) at night (`night > 0.55`), when the beacon sweep passes (`performance.now()/1000 % 12 < 4`), `beaconPathFound` flips, the discovery `beacon-path` fires, the toast "The beacon sweeps past — a path of glowing stones appears below the lookout." shows, and the `v3-beacon-path` group becomes visible and scales in (~1 s). Live: swept = true, found = true, group visible, scale 0.98, discoveries include `beacon-path`. The path is 12 discs from (27.3, −49.3) to (24.9, −40.3) plus 6 additive glow sprites at high quality.
- **High tier** (`live-beacon-high.png`): the stones have warm halos and read as glowing stones.
- **Low tier** (`live-beacon.png`, and the `beacon-path.png` capture): the glow sprites are skipped, so the path reads as pale grey-white stepping discs, not glowing stones. The capture underrepresents the feature.
- The `beacon-path-panorama.png` capture (Journey Tower with the broad pale beam sweeping right across the mauve night sky) is strong and reads immediately.
- The path is partly occluded by the lookout roof/terrain in the capture framing; only ~5–6 of 12 discs are visible.

### 2.4 The Journal (J)

**What works.**
- **Parchment craft:** warm parchment gradient, inset shadow, ink/sepia/gold/wax tokens, pixel glyphs in tinted tiles, dashed "Not yet found" cards, solid held cards, gold inset on the active tab, focus-visible outlines, `kbd` chips. This is the best-crafted new UI surface in the milestone.
- **Structure:** header (kicker with current phase, "The Journal", "Field journal ↗", "Close Esc"), four tabs with counts, scrollable body, footer counts. Keepsakes 10, Discoveries 14, Threads 4 (13 list items = 4 threads + 9 steps), Travel 4.
- **Keyboard:** `J` opens; focus lands on Close; 24 Tab presses stay inside the dialog (6 focusables: 4 tabs, Field journal link, Close); Shift+Tab wraps; Esc closes; HUD Journal button opens; Close button closes. `role="dialog"`, `aria-modal="true"`, `aria-label="The Journal"`, tabs `role="tab"` + `aria-selected` + `aria-controls`.
- **State wiring:** opening the overlook chest adds `bell-clapper`, toast "Keepsake — Village Bell Clapper", and the Journal's first card flips to held "Village Bell Clapper" (verified live). Fast travel: after visiting the sanctuary waystone, Travel shows 2 enabled / 2 disabled buttons; clicking Travel moves the player to (1.8, 3.2), closes the Journal, toasts "The waystone carries you to Origin Village.", and records `wayfarer`.
- **Mobile 390×844:** sheet 370×760 at (10, 42), bottom 802 ≤ 844; no page overflow; readable 15 px names / 13.5 px body; footer counts visible.

**Findings.**
- Mobile tab strip overflows by 22 px (`scrollWidth 392` vs `clientWidth 370`): the Travel tab is clipped at the right edge in `mobile-journal.jpg` until the strip is scrolled; it is reachable (live scrollLeft 22, inView true) but there is no scroll affordance.
- Mobile kicker truncates to "CARRIED WITH YOU · GOL…" (ellipsis, acceptable but slightly untidy).
- The HUD Journal badge is a running total of keepsakes + discoveries (1, 2, 3 … up to 24), not an unread indicator; it never clears. It reads like a notification count that never goes away.
- "Not yet found" repeats as the title of every unfound card (10 in Keepsakes, 14 in Discoveries); clear, but monotonous.
- The `journal-keepsakes.png` capture shows 1/10 at golden hour (the capture script opened the chest first); a fresh boot is 0/10.

### 2.5 The Atlas field journal (`/atlas/journal/`)

**What works.**
- Static page, h1 "What the island keeps.", h2s "Keepsakes 10", "Discoveries 14", "Threads 4"; 10 / 14 / 4 items; 17 links; "Field journal" in the nav, "Open the field journal →" on the cover, "field journal" in the footer, and "Field journal ↗" in the in-game Journal (`href="/atlas/journal/"`).
- Works with JavaScript disabled: h1, counts and all items are in the server HTML (the only failed request is the JS chunk blocked by CSP, as expected).
- No horizontal overflow at 1440×900 or 390×844; no 404s; zero console errors.
- Contrast: ink #2b2118 on parchment #f3e6c9 = 12.73:1 (13.88:1 on #f9f0da, 10.72:1 on #e7d3a9); ink-soft #4a3c2c = 8.6:1 (7.24:1 on #e7d3a9); sepia #6b4f2f = 6.1:1 (5.13:1 on #e7d3a9) — AA pass throughout. Gold #c1902f (2.33:1) is used only for decorative accents, not text.
- Copy is in the island's voice and ties each entry to a real action ("Open the chest above the cloud sea", "Stand at the lookout as the beacon sweeps past at night").
- The `atlas-journal-mobile.png` capture has a stitching artifact (segments of the keepsake list repeat near the bottom). This is a **capture-tool artifact, not a page bug**: live DOM layout is keepsakes 1024–3167, discoveries 3197–5230, threads 5260–6214, footer 6370–6564, and a scrolled-to-bottom live screenshot shows the Threads cards and footer correctly.

**Findings.**
- The "DEMONSTRATION CONTENT" band is carried over from the Atlas (consistent with M4, not a regression).
- The mobile page is long (6,564 CSS px) — expected for 28 entries; the sticky index strip and section headings help.

### 2.6 Secrets & places

- **Waystones (4):** village (1.8, 3.2), sanctuary (38.6, 2.6), bridge (42.5, −13.0), kingdom (38.0, −28.5). Visible as a grey 6-sided stone with a floating cyan octahedron; unlocked by visiting the district; touching opens the Travel tab; fast travel works. The `waystone-village.png` capture shows the prompt but the stone is out of frame — the waystone is visible in `golden-village.png` (centre, grey obelisk + cyan diamond) and in the live night frame. Craft is plain (no carved runes, small diamond).
- **Keeper's Song crystals (3):** behind the Keeper's hut at (55.5, −7.0), (56.0, −5.5), (55.5, −3.5); order b → a → c. Live: b → a → c solves, crystals turn gold (`#FFE9A8`), discoveries `sanctuary-song` + `music-box`, toast "The Keeper's Song rings out — the music box winds itself." Wrong order resets with "The crystals fall silent. Try another order." Craft is the plainest new prop: flat purple octahedra floating at 1.3 m, no pedestal, no beam, ground rings only above low tier; `crystals.png` shows 2 of 3 and the player clipping the hut wall. No in-world hint of the order (the thread says "the Keeper will not say which" — 6 permutations by trial and error); the "find-crystals" thread step only completes on solve, not on finding.
- **Sky-garden:** behind the waterfall at (33.6, −15.4), radius 3.0; discovery `sky-garden` + toast "Discovery — Found the sky-garden"; chest at the same spot grants `cloud-feather`. Reads as a hidden garden (pink blossom tree, flowers, chest, waterfall, pines), but the tree is four smooth icosahedron blobs that clash with the pixel-art pines, and the capture is cramped between cliff and tree.
- **Night stranger:** at (−4.0, 13.5) after dark (`night > 0.45`); prompt "Talk to the stranger"; dialogue, discovery `night-stranger`, keepsake `travelers-journal`. Reads clearly in `night-stranger.png` and live; the purple-hood silhouette is close to the Innkeeper's, but the lantern and overlook placement distinguish it.
- **Bell at dusk:** ringing the bell during the dusk phase sets `bellAtDusk` and records `bell-at-dusk` (verified live).
- **Chests (5):** overlook → bell-clapper (verified live), sanctuary → keeper-lens, bridge → gorge-stone, kingdom → kingdom-banner, garden → cloud-feather; all five → `all-chests`.

### 2.7 Audio (construction & signal analysis — not listened to)

**SFX recipes (20 total; 8 new in M5: `keepsake`, `discovery`, `waystone`, `crystal-a`, `crystal-b`, `crystal-c`, `music-box`, `lantern-tide`).** Offline render at 48 kHz + `analyzeSignal`:

| Recipe | Dur (s) | Peak dBFS | RMS dBFS | Crest dB | Centroid Hz | Layers | Notes |
|--------|---------|-----------|----------|----------|-------------|--------|-------|
| keepsake | 1.55 | −18.7 | −31.0 | 12.4 | 1741 | partials + 2 tones | E6 partials + B6/E7 chimes, slight pan (corr 0.99) |
| discovery | 1.34 | −18.6 | −32.5 | 13.9 | 2089 | 3 tones + noise | D5–F#5–A5 rising arpeggio + highpass shimmer |
| waystone | 1.80 | −16.2 | −28.2 | 12.0 | 749 | tone + partials + noise | 110→164.8 Hz glide + E4 partials + bandpass sweep |
| crystal-a | 1.90 | −17.3 | −31.2 | 13.9 | 1613 | partials + tone | D6 + D5 |
| crystal-b | 1.90 | −17.3 | −31.2 | 13.9 | 2022 | partials + tone | F#6 + F#5 |
| crystal-c | 1.90 | −17.3 | −31.2 | 13.9 | 2407 | partials + tone | A6 + A5 |
| music-box | 2.50 | −18.8 | −32.4 | 13.6 | 1877 | 6 partials + tone | D6–A5–F#6–E6–D6–A6 + D5 |
| lantern-tide | 2.55 | −21.8 | −35.2 | 13.4 | 1537 | 3 tones + noise | D4/A4/F#5 swells + bandpass noise |

All 20 recipes render with **zero clipped samples**, peaks −11.3 to −22.5 dBFS, RMS −24.0 to −39.7 dBFS, crest 10.2–17.2 dB. The new cues are distinct in register and duration (waystone low and weighty; crystals a rising D-major triad; keepsake/discovery bright chimes; music-box a 6-note melody; lantern-tide a quiet warm swell). The crystal triad and music-box melody match the island's D-major identity.

**Night layer (`NightLayer`).** Four-chord progression Dmaj9 · Bm7 · Gmaj7 · A6 (the village score's progression, an octave lower), 6 s per chord (24 s cycle), detuned ±5 cent triangle pads through an 820 Hz lowpass, 1.6 s attack / 2.4 s release, a soft sine bell at the top note + 2 octaves 0.6 s into each chord, level 0.42, reverb send 0.4. Well-constructed warm pad; the main risk is repetition over a 5-minute night (~12 cycles).

**Night mix (`NIGHT_INSTRUMENT_FACTOR`).** Flute 0.42, shaker 0.32, frame drum 0.55 (lead/rhythm pulled back); harpHigh 1.22, pad 1.38, sparkle 1.35 (shimmer/pad lifted); harp 0.9, bass 1.0. Ambient: birds 0.07 × (1 − 0.8·nightMix) → 20% at night; evening insects 0.02 × (0.35 + 0.85·nightMix) → 2.4× at night. Buses ramp over 1.4 s. `V3Game` calls `setNightMix(dayState(clock).night)` every 400 ms; live `audioState()` confirmed `nightMix` 0 → 1 → 0 across golden → night → day with the engine unlocked and theme `origin-village`.

**Discrepancy:** the brief says "nine new SFX recipes"; the diff adds **eight** new recipes (`SFX_IDS` 12 → 20). Worth confirming whether a ninth was intended or the night layer is being counted.

### 2.8 Accessibility & mobile

- **Reduced motion:** `?reduced=1` and `prefers-reduced-motion: reduce` both set `reduced: true`; all four sky plates are `transform: none` (inline and computed) and stable across 1 s; trees and fireflies sway at 15% (`1 − uReduced·0.85`); the Journal still opens with focus on Close. **Gap:** the grass-tuft shader (`TUFT_VERT`) and pollen shader have no `uReduced` uniform, so grass and pollen keep animating at full amplitude; two reduced frames 1 s apart differ by 47,898 pixels (> 8), 7.65% of the bottom grass band. Water and character idle animation also continue (reasonable). "No foliage sway" is therefore not met.
- **Keyboard:** Journal focus trap and Esc verified (see §2.4). `J`, `M`, `H`, `E` bindings work; the HUD buttons are real `<button>`s with `aria-label`s and `aria-pressed` where relevant.
- **Contrast:** HUD clock phase 13.48:1, location title 14.56:1, location sub 9.58:1, M5-V3 badge 9.38:1, badge sub 13.48:1, Journal button 14.56:1; Journal/Atlas tokens 5.13–13.88:1. All AA.
- **Mobile 390×844:** no horizontal overflow (`scrollWidth 390`); clock chip and Journal button visible; Journal sheet fits; tabs scroll 22 px to reach Travel; the "Compare" button is hidden on mobile (fine). The mobile HUD keeps the top-left location card, M5-V3 badge and clock chip, and the top-right View/Sound/Journal + Atlas/? buttons.

---

## §3 Ranked defects

### Major

**M1. "Day" does not read as day; "Dawn" barely differs from dusk.**
- Evidence: `day-village.png` vs `golden-village.png` MAD 7.24, 15.6% > 16 (sky region MAD 6.59); live `live-day.png` vs `live-golden.png` MAD 10.04, 17.7% > 16; `dawn-village.png` vs `dusk-village.png` MAD 8.63, 17.1% > 16; live dusk vs dawn MAD 12.96, 21.6% > 16. Source `dayNight.ts` KEYS f = 0.72–0.86: `night 0, glow 0.05, sunScale 1.06, ambientScale 1.04, veil 0` — the sky plates are the golden-hour plates; `windowGlow` 0.60 vs 0.71 at golden; `lanternLevel` 0.55. The chip says "Day" over a slightly brighter golden hour with lit windows and lanterns; "Dawn" is a slightly darker dusk with the same plates.
- Impact: directly misses the L1 criterion "dusk/night/dawn/day read clearly"; a player who lets the 10-minute day run sees golden → dusk → night → dusk-again → golden-brighter → golden.
- Fix: add a day sky plate (blue sky, high sun, no orange horizon) and a distinct dawn plate (pink/east glow) or at minimum a strong tint/veil difference; drop day windows to ~0.3 and lanterns to ~0.15 so they are off in daylight.

### Minor

**m1. Reduced motion does not stop grass/pollen sway (and trees still sway 15%).**
- Evidence: `V3Foliage.tsx` `TUFT_VERT` and pollen shader have no `uReduced`; `V3Trees.tsx` and firefly shader use `1 − uReduced·0.85`. Live reduced frames 1 s apart: MAD 1.81, 2.38% > 16, 47,898 px > 8; grass band 7.65% > 8; diff heatmap shows grass tufts and water moving while sky is static.
- Fix: pass `uReduced` into the tuft and pollen materials and multiply sway by `(1 − uReduced)`; set tree/firefly sway to 0 when reduced.

**m2. New world props are plainer than the established pixel-art world.**
- Evidence: `crystals.png` (2 of 3 flat purple octahedra floating at hip height, player clipping the hut wall, no pedestal/beam; ground rings only above low tier); `golden-village.png` waystone (plain 6-sided cylinder + small floating octahedron); `sky-garden.png` (smooth icosahedron blossom blobs against pixel-art pines); `live-beacon.png` low tier (pale discs, no glow sprites; `live-beacon-high.png` shows the intended halos).
- Fix: pixel-textured or pixel-art props (pedestal + carved runes for waystones/crystals, pixel blossom tree), always-on subtle glow for beacon stones at low tier.

**m3. Mobile Journal tab strip overflows by 22 px; Travel clipped until scrolled; kicker truncated.**
- Evidence: live `tabsScrollW 392` vs `tabsClientW 370`; `mobile-journal.jpg` shows "Travel 1/4" cut at the right edge; kicker "CARRIED WITH YOU · GOL…". Travel is reachable (scrollLeft 22, inView true) but there is no affordance.
- Fix: tighten tab padding/font or use a 2×2 grid at ≤ 400 px; shorten the kicker on mobile.

**m4. Crystal puzzle has no in-world hint; "find-crystals" thread step only completes on solve.**
- Evidence: `threads.ts` intro "the Keeper will not say which"; `threadProgress` maps both `find-crystals` and `solve-song` to `crystalSolved`; live b → a → c solves, wrong order resets with a toast. Six permutations by trial and error is workable but unguided.
- Fix: a hint in the Keeper's dialogue or a carved order at the hut/altar; mark `find-crystals` when the player touches/approaches any crystal.

**m5. Lantern Tide discovery fires at the start of the wave; the wave plays while the scene is still mostly golden.**
- Evidence: live at 72.2 s `lanternTideSeen = true`, discovery + toast, while lamps are still `[6, 6, 5, 6, 5]`; wave completes at ~75.4 s; at 72–76.6 s `night` is 0.06–0.17 and veil 0.03–0.09, so lamps brighten +45% against a bright scene. The full dusk darkening arrives at f = 0.17–0.25 (clock 102–150).
- Fix: fire the discovery when the last lamp lights (clock ≥ 75.5) or when the wave completes; consider starting the tide at f ≈ 0.14–0.15 so the lanterns pop against a darker scene.

**m6. Set-piece captures underrepresent the features.**
- Evidence: `waystone-village.png` shows the prompt but the waystone is out of frame; `beacon-path.png` shows pale discs without the high-tier glow and only ~5–6 of 12 stones; `crystals.png` shows 2 of 3 crystals and the player clipping the hut wall; `sky-garden.png` is cramped between cliff and tree; `atlas-journal-mobile.png` has a full-page stitching artifact (duplicated segments) that the live page does not have.
- Fix: reframe the capture script so each set piece is the subject (and capture the beacon path at high tier); use a viewport-stitched or scrolled capture for the tall mobile Atlas page.

### Polish

**p1. Night sky is a darkened golden-hour plate.** Warm horizon band in the village; mauve/pink kingdom night vs deep-blue village night; no stars (only fireflies). Consider a night sky plate or star layer for consistency.

**p2. HUD Journal badge is a running total (keepsakes + discoveries), never clears.** Reads like an unread counter; consider "new since last opened" or clearing on open.

**p3. Headroom targets not met (non-hard).** Game 584.6 KB vs 540 target (improved from M4's 595.9); Atlas 139.2 KB vs 135 target. Hard budgets pass.

**p4. Brief says nine new SFX recipes; diff adds eight** (`keepsake`, `discovery`, `waystone`, `crystal-a/b/c`, `music-box`, `lantern-tide`; `SFX_IDS` 12 → 20). Confirm whether a ninth was intended.

**p5. NightLayer is a 24 s four-chord loop** — ~12 cycles over a 5-minute night; consider a longer progression or variation.

**p6. Fireflies are subtle** — 3–4 px specks, 8 at low tier; the "fireflies rise" moment at dusk is modest. Consider slightly larger/brighter sprites or a few more at low tier.

**p7. Windows are dimmed by the DOM veil at night** — emissive rises 2.26× but the 0.58 veil sits over the canvas, so night windows read muted amber rather than blazing. Consider excluding the window glow from the veil or lifting emissive further.

---

## §4 What improved / what regressed vs M4

**Improved**
- **One clock, many systems:** sun orbit, light colour/intensity, fog, sky veil, lanterns, windows, fireflies, NPC night schedules, and audio night mix all follow `dayState(clock)`; verified live (lights 1.0 → 1.45 → 0.55, `nightMix` 0 → 1 → 0, NPC prompts move, chip labels change).
- **Dusk and night are strong new looks:** night village MAD 83.6 vs golden (93.7% > 16); night sanctuary (glowing runes, constellation icons, lit hut) and night kingdom (beacon sweep, lit hall) are the best new frames.
- **The Lantern Tide is a real staggered wave** (windmill → shore, ~3.4 s, ordered lamp intensities) with discovery, toast, badge and a purpose-built SFX.
- **The Beacon path reveal works** at the lookout at night (discovery, toast, path visible; warm halos at high tier) and the beacon panorama is strong.
- **Secrets and places all work end-to-end:** night stranger (night-only), sky-garden, crystals (b → a → c), waystones + fast travel, chests → keepsakes, bell at dusk.
- **The Journal** (parchment craft, tabs, counts, hints, focus trap, Esc, HUD button, chest → keepsake, Travel → teleport) and **the Atlas field journal** (static, no-JS, AA contrast, 10/14/4, linked from cover/nav/footer/in-game Journal) are excellent additions.
- **Audio:** 8 new clean SFX recipes (zero clipping, distinct registers, D-major identity), a warm 4-chord night layer, and a night instrument/ambient mix that follows the clock live.
- **Accessibility:** static sky plates in reduced motion, keyboard Journal with focus trap, AA contrast (5.1–14.6:1), mobile 390×844 fits with no overflow.
- **Budgets:** game JS 584.6 KB (down from M4's 595.9 KB despite the new systems), Atlas 139.2 KB with no Three.js; draw calls 76/107/90 high and 49/62/48 low; triangles ≤ 136,295; textures ≤ 81.
- **No console errors or failed requests** on any flow; no golden-hour regression (Atlas cover MAD 0.62; in-game Atlas overlay unchanged; intro plays and skips).

**Regressed / weakened**
- **Material craft of new world props** (crystals, waystones, sky-garden tree, low-tier beacon stones) sits below the established pixel-art bar.
- **Reduced motion is incomplete** for the new foliage (grass tufts and pollen still animate fully; trees/fireflies only 85% reduced).
- **Mobile Journal tabs** overflow by 22 px (Travel clipped until scrolled).
- **Headroom targets** (540/135 KB) still not met, though the game route improved by ~11 KB vs M4.
- Nothing else regressed: golden hour, Atlas, in-game Atlas, opening, and budgets are unchanged or better.

---

## §5 Live verification summary

**Flows exercised (all with zero console errors, zero page errors, zero failed requests unless noted):**
- Boot `/v3/?quality=low&clock=golden&clockrate=0&intro=0` → ready in 4.3 s (SwiftShader); golden screenshot matches capture.
- `setClock('dusk'|'night'|'dawn'|'day')` → chip labels, phases, night values (0 / 0.36 / 1.0 / 0.41 / 0), light intensities, veil, plate transforms all update.
- `?clock=night&clockrate=0` → clock 192 pinned; `?clock=0.32` → 192 night; `?clockrate=1` → clock advances (1.1 s over 2 s wall under SwiftShader's 0.1 s dt clamp).
- Night stranger: prompt "Talk to the stranger" at night, `null` in day.
- NPC schedule: elder at day spot at night → "Ring the village bell"; at night spot → "Talk to the Village Elder".
- Lantern Tide: 71.5 → 77.0 stepped; discovery at 72.2; wave completes ~75.4; lights ordered by distance from windmill.
- Beacon path: lookout at night, sweep waited, `beaconPathFound` true, group visible, toast, discovery; high-tier capture shows glow halos.
- Journal: `J` open, focus Close, 24-Tab trap inside, Shift+Tab wrap, 4 tabs (10/14/13/4 items), Esc close, HUD button open, Close button close.
- Chest: overlook chest → `bell-clapper`, toast, Journal card held.
- Fast travel: sanctuary waystone unlocked → Travel tab 2 enabled / 2 disabled → Travel moves player to (1.8, 3.2), closes Journal, toast, `wayfarer`.
- Crystals b → a → c → solved, `sanctuary-song` + `music-box`, toast; sky-garden → `sky-garden`; bell at dusk → `bell-at-dusk`.
- Reduced motion: `?reduced=1` and prefers-only → `reduced: true`, all plates `transform: none` stable across 1 s, Journal opens with focus on Close; two frames 1 s apart diffed (grass/pollen still moving).
- Mobile 390×844: no overflow; HUD boxes visible; Journal sheet fits; tabs scroll 22 px; Travel tab reachable and panel renders.
- Atlas journal: 1440×900, 390×844, JS disabled → h1 "What the island keeps.", counts 10/14/4, items 10/14/4, 17 links, no overflow, no 404s, no console errors; no-JS only failed request is the CSP-blocked JS chunk (expected).
- Atlas cover: 3 links to `/atlas/journal/`; no errors.
- In-game Atlas overlay (`M`) opens; intro `?intro=1` plays and Esc skips to ready; `?shot=kingdom|sanctuary|benchmark` render with no errors.
- Audio: click unlock → `unlocked: true`, theme `origin-village`; `nightMix` 0 → 1 → 0 at golden/night/day.

**Bundle sizes (live network, gzip level 9):**
- `/v3/?quality=low&intro=0`: **582.1 KB** gz, 19 files, 1,929.8 KB raw (first visit 584.6 KB / 20 files per `bundle.json`; hard budget 600 KB).
- `/atlas/`: **139.2 KB** gz, 8 files, 461.4 KB raw; no Three.js (hard budget 150 KB).
- `/atlas/journal/`: **139.2 KB** gz, 8 files; no Three.js.

**Render stats (`window.__pixelverse.stats()`):**

| Tier | View | Draw calls | Triangles | Textures | Budget check |
|------|------|-----------|-----------|----------|--------------|
| High | village | 76 | 126,779 | 65 | ✓ |
| High | sanctuary | 107 | 136,295 | 68 | ✓ |
| High | kingdom | 90 | 126,649 | 81 | ✓ |
| High | beacon path | 86 | 111,785 | 81 | ✓ |
| Low | village | 49 | 119,769 | 50 | ✓ |
| Low | sanctuary | 62 | 122,603 | 53 | ✓ |
| Low | kingdom | 48 | 116,815 | 60 | ✓ |

Budgets: draw calls ≤ 120 high / 70 low, triangles ≤ 150 k, textures ≤ 120 — all pass. (`perf.json` matches within a few units; `mainCalls` is a scene-graph mesh count, not WebGL draw calls.)

**Live vs capture diffs (1440×900, max-channel):**

| State | MAD | p95 | % > 16 | Mean lum live / capture |
|-------|-----|-----|--------|--------------------------|
| golden | 10.57 | 55 | 17.2% | 112.3 / 111.7 |
| dusk | 8.74 | 46 | 14.7% | 93.2 / 92.9 |
| night | 4.85 | 25 | 7.9% | 55.3 / 55.6 |
| dawn | 12.54 | 59 | 19.3% | 91.4 / 93.2 |
| day | 13.00 | 67 | 19.2% | 114.2 / 115.1 |
| kingdom night | 5.20 | 36 | 6.3% | 65.9 / 66.3 |
| sanctuary night | 6.31 | 26 | 7.9% | 58.5 / 58.4 |
| dusk kingdom | 8.82 | 66 | 11.4% | 104.8 / 106.9 |

Diffs are consistent with animation timing (NPCs, fireflies, water, foliage) and quality tier (live low vs captures with shadows); mean luminance matches within 2 units. The served build matches the evidence.

**Regression diffs:** M4 Atlas cover vs M5 Atlas cover MAD 0.62, 0.26% > 16 (diff bbox = the new "Field journal" nav link and cover link only). M3-V3.1 village/sanctuary/kingdom hero shots vs M5 live shots: same composition, palette, characters, props (framing differs 16:9 vs 16:10); no regression observed.

**A11y checks:** keyboard Journal (focus, trap, wrap, Esc), `role=dialog`/`aria-modal`/`aria-label`, tab ARIA, reduced-motion static plates, contrast ratios (HUD 9.38–14.56:1; journal/atlas 5.13–13.88:1), mobile overflow (none), touch targets (Journal button 56×34, Atlas 43×34, clock chip 146×22).

---

## §6 Recommendation

**Approve with minor fixes.**

The milestone meets every hard acceptance target: overall **8.62** (≥ 8.5), no category below **8.3**, premium feel **8.5**, budgets pass (game 584.6 ≤ 600 KB, Atlas 139.2 ≤ 150 KB with no Three.js, draw calls 76/107/90 high and 49/62/48 low, triangles ≤ 136 k, textures ≤ 81), mobile 390×844 fits without overflow, keyboard Journal and AA contrast pass, and there is **no golden-hour regression** (Atlas cover MAD 0.62; in-game Atlas unchanged; intro works; zero console errors). The living world reads as a cohesive addition to the same product — one clock, one runtime, one Journal, one voice — not a bolt-on.

**What I would fix before calling it done (small, focused):**
1. **Day and dawn sky plates / colour ramps** (M1): give "Day" a real daytime sky and dim windows/lanterns to off; give "Dawn" a distinct pink/east glow so it is not a darker dusk. This is the one place the build misses its own brief ("dusk/night/dawn/day read clearly").
2. **Reduced motion for grass and pollen** (m1): wire `uReduced` into the tuft and pollen shaders and zero the tree/firefly sway — a few lines, and it closes the "no foliage sway" gap.
3. **Mobile Journal tabs** (m3): 22 px overflow clips Travel at 390 px; tighten padding or wrap to 2×2.
4. **Crystal/waystone/sky-garden craft** (m2): at least a pedestal/glow ring at low tier and a pixel-art blossom tree; and a hint for the crystal order (m4).
5. **Lantern Tide timing** (m5): fire the discovery when the wave completes and consider starting it slightly later so the lamps pop against a darker dusk.
6. **Capture framing** (m6): reframe waystone, crystals, sky-garden and beacon path (high tier) so the evidence shows the features; fix the tall mobile Atlas capture stitching.

**What would flip this to "another focused pass needed":** if "dusk/night/dawn/day read clearly" is treated as a hard gate, the day/dawn states fail it (day vs golden MAD 7.2 capture / 10.0 live; dawn vs dusk MAD 8.6 capture / 13.0 live) — that is a focused pass on the sky plates and colour ramps. **What would flip it to a clean "approve":** the day/dawn plates + day window/lantern dimming, the `uReduced` grass/pollen fix, and the mobile tab fit; everything else is polish.

**Bottom line:** a strong, cohesive living-world milestone with an excellent Journal/field journal and genuinely atmospheric night states; the clock architecture is real and verified end-to-end. The two things holding it back from a higher score are the weak day/dawn states and the incomplete reduced-motion foliage handling — both small, targeted fixes.
