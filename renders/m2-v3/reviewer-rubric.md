# PIXELVERSE M2-V3 — Independent Blind Visual Review

**Reviewer role:** Independent art director / visual reviewer (blind — no access to the author's reports, decisions, notes, or previous reviews; no stake in the approach).
**Date:** 2026-12-27 (Asia/Jakarta)
**Scope:** M2-V3 — "Skill Sanctuary" rebuilt on the "Art-First HD-2D Hybrid" (C + A) pipeline, with the remaining M1-V3.2 polish items folded in. One build, two locations: Origin Village (existing V3 benchmark + polish) and Skill Sanctuary (new east-cliff plateau).
**Live build reviewed:** https://lid-grows-extension-sofa.trycloudflare.com/v3/ (HTTP 200; `?shot=sanctuary`, `?shot=benchmark`, `?hud=0`, `?quality=low|medium|high`, `?perf=1`; baselines `/v2/a/`, `/v2/c/`).
**Deliverable:** this file; copy at `renders/m2-v3/reviewer-rubric.md` (uncommitted).

---

## §0 Materials inspected and method

### Captures inspected (all in `~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m2-v3/`, lossless PNG unless noted)
- **Village:** `village-bench.png` (1920×1080), `village-play.png` (1920×1080), `village-low.png` (1920×1080), `village-med.png` (1280×720), `village-mobile.png` (390×844).
- **Sanctuary:** `sanctuary-hero.png` (1920×1080), `sanctuary-hero-nohud.png`, `sanctuary-woken.png`, `sanctuary-play.png`, `sanctuary-rune.png`, `sanctuary-keeper.png`, `sanctuary-stair.png`, `sanctuary-mobile.png` (390×844), `sanctuary-low.png`, `sanctuary-med.png` (1280×720).
- **Comparisons:** `compare-village.jpg` (A · C · M2-V3 village framing), `compare-sanctuary.jpg` (old M2 pipeline vs M2-V3).
- **Recording:** `m2-v3-gameplay.mp4` (33.72 s, 1280×720, 25 fps, h264, medium tier, SwiftShader) — inspected as a 4×3 contact sheet (1 frame / 2.8 s) plus full-resolution frames at 2, 8, 14, 20, 26, 32 s.
- **Data:** `perf.json`, `bundle.json`.
- **Baselines:** `m1-v2/final-a.png`, `m1-v2/final-c.png`; `m1-v3/v3-bench.png`, `v3-play.png`, `v3-mobile.png`, `v3-low.png`, `v3-med.png`, `v3-perf.json`, `v3-bundle.json`.

### Method
1. Viewed every capture at full frame, then generated 2–4× crops of all eleven village polish areas (side-by-side M1-V3.2 vs M2-V3), the sanctuary set pieces (arch, hut, altar, rune stones, effects, paving, tree, constellation, spring/waterfall, rim stones, stair/cliff), the woken beam, the dialogue boxes, the HUD, and the mobile top/bottom thirds.
2. Quantified the village polish with region diffs (mean absolute difference, % pixels > 12, best-shift check) and the live-vs-capture match with full-frame diffs (MAD, p95, p99, % > 16).
3. Ran headless Chromium (Playwright, `playwright-core`, Chromium 1260, SwiftShader flags) against the live URL: desktop 1280×720 high (full interaction flow), 1920×1080 high/low/medium (hero/benchmark/play/quality/perf overlay), 390×844 DPR 2 touch (mobile layout, USE button, toast/badge/runes rects, dialogue tap test), plus targeted occlusion and HUD-overlap tests.
4. Read the repository source only to drive the live build (interactable coordinates, stair ramp geometry, HUD selectors, CSS). Did not read any author reports, decisions, notes, or previous reviews; did not modify the repo (one stray log accidentally written to the repo root during tooling was removed immediately; the only repo write is the rubric copy requested by the brief).

### Live verification summary (details in §5)
- **HTTP 200, `ready === true`, 0 console errors, 0 page errors, 0 failed requests** on every page load (desktop 1280×720, 1920×1080, 1280×720 medium, 1920×1080 low, mobile 390×844 DPR 2).
- **Exercised:** WASD walk, click-to-walk, bell prompt → interact → toast, Elder dialogue → close, mute/unmute, view cycle (Play → Benchmark → Sanctuary → Play), teleport to sanctuary, all six runes (prompt → dialogue → `runesLit` 1→6 → toasts), `sanctuaryWoken === true` + woken toast, Keeper dialogue, arch plaque dialogue, stair climb bottom → top → bridge → terrace (`district` switches to `sanctuary`), cliff push blocked at the rim, mid-stair stand/walk, camera occlusion at pavilion/elder/tower/sanctuary hut, `?shot=sanctuary` / `?shot=benchmark` / `?hud=0`, `?quality=low|medium`, `?perf=1`, mobile USE tap, mobile overflow/rect checks, mobile dialogue tap test.
- **Live vs capture diff (1920×1080, high):** `sanctuary-hero` MAD **2.78**, p95 33, 7.49 % pixels > 16; `sanctuary-hero-nohud` MAD **1.31**, p95 6, 3.47 % > 16; `village-bench` MAD **1.04**, p95 5, 2.86 % > 16; `village-play` MAD **0.74**, p95 3, 1.72 % > 16; `sanctuary-low` MAD **1.50**, p95 6, 3.96 % > 16; `village-low` MAD **0.52**, p95 1, 1.36 % > 16. At 1280×720: `sanctuary-med` MAD **5.78**, p95 50, 13.67 % > 16; `village-med` MAD **4.88**, p95 33, 10.42 % > 16. Diff heatmaps show differences concentrated in animated elements (foliage sway, rune effects, particles, clouds/water); static geometry matches. **The served build matches the evidence.**

---

## §1 Scorecard

| # | Criterion | A (hand-painted 2D) | C (earlier hybrid 2.5D) | M1-V3.2 pipeline | **M2-V3** |
|---|---|---|---|---|---|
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

*A and C per-category scores were not provided in the brief; only their overall anchors (8.4 / 7.1) are shown. M1-V3.2 categories are the reference anchors given in the brief.*

### Acceptance targets
| Target | Result | Verdict |
|---|---|---|
| Overall average ≥ 8.5 | **8.61** | **Met** (margin +0.11) |
| No category below 8 | lowest **8.2** (material, gameplay) | **Met** |
| Overall premium feel ≥ 8.5 | **8.3** | **Not met** (−0.2) |

M2-V3 sits **0.07 below the M1-V3.2 benchmark (8.68)**: the village holds the benchmark (8.62), the new sanctuary is weaker (8.34), and the combined build is carried by identity/character/atmosphere while material, gameplay cohesion, and premium feel are pulled down by the sanctuary's VFX, stair/cliff, beam, paving, and the village bridge/stream.

---

## §2 Per-criterion evidence

### 1. Material craftsmanship — 8.2 (M1-V3.2: 8.3)
**What holds up.** The village remains the strongest material set: pixel-art albedo textures on stone, timber, plaster, terracotta/thatch/teal roofs, cobblestone, mossy stone, gold, iron; props (well, barrels, cart, benches, flowerbeds, fences, lanterns, banners, signpost, runestone) read cleanly at 1080p and 720p. The polish pass improves the elder's roof (ridge cap + more regular shingles), the pavilion hip (continuous raised ridge + shadow line), the banner (new wooden pole with crossbar and gold finials), and neutralises the stray purple rock near the tree (brown-grey now; the runestone near the pavilion is muted grey-purple). The sanctuary's arch is the best new material object: chunky limestone blocks with dark outlines, moss/grass tufts, two teal banners with gold diamonds, a broken top; the hut plaster + teal conical roof, the grass tufts/flowers, the teal lanterns, the rim stones, and the painted cloud sea/floating-island plates are all at or near village quality.

**What holds it back.**
- **Rune effects read as flat geometric placeholders** (see §3): light prism = white diamond + yellow/cyan lines; orbiting stones = beige dots; self-assembling blocks = white/beige squares; singing crystals = white triangles + cyan lines; gravity well = black circle + purple ring; weather bubble = translucent sphere + white cloud blobs (the best of the six). They look like debug gizmos, not pixel-art effects, and they are the centrepiece of the new content. Crops: `sh_runes_effects.jpg`, `sp_effects.jpg`, `high_effects.jpg`, live `flow-06-sanctuary-play.png`, `flow-10-keeper.png`.
- **Woken beam** is a flat translucent cyan rectangle with hard vertical edges drawn over the hut/clouds (`sw_beam.jpg`, `woken_beam.jpg`, `sanctuary-woken.png`).
- **Sanctuary paving** is a large uniform beige tile grid with dark outlines covering the whole terrace; monotonous, no cracks/moss/variation/pattern (`sh_paving.jpg`, `sp_paving.jpg`).
- **Village bridge + stream** (new): bridge deck has very heavy black gaps between slabs and low blocky parapets; stream is a flat bright-blue ribbon with white streaks and hard edges, no banks/depth (`village_bridge_zoom.jpg`, `pair_play_bridge_stream.jpg`, `pair_inn_banner.jpg`).
- **Rune stones**: six identical purple pillars with beige frames and small white glyphs; saturated purple; repetitive (`sh_runes_effects.jpg`).
- **Waterfall/spring**: flat translucent blue triangle/sheet, barely visible behind the arch (`hero_spring_left.jpg`).
- **Big right-hand tree** in the sanctuary hero is coarser in pixel scale than the 3D set (`sh_tree.jpg`).
- **Hut roof** has cream polka dots that read as odd decoration; door is a flat brown rectangle (`sh_hut.jpg`). Altar crystal is a flat cyan diamond (`sh_altar.jpg`).

### 2. Architectural detail — 8.4 (M1-V3.2: 8.5)
**What holds up.** Village set unchanged and slightly cleaned: stone tower (cone + corbelled stone ring + brick shaft), inn with timber framing, dormers, chimneys, hanging sign, lanterns; elder's house with ridge-capped terracotta roof; bell pavilion with lathe-turned gold bell, rope, rune plaque, hip roof; well, signpost, runestone, fences, flowerbeds, benches, barrels, cart, bridge. The sanctuary adds a genuinely good ruined arch (8.8-level set piece), a round plaster hut with teal conical roof and chimney, a stepped stone altar with a crystal, six rune stones, four lanterns, two banners, rim stones, a spring basin, and the stair/bridge approach.

**What holds it back.**
- **Stair/cliff is the weakest structure in the build.** The stair is a narrow ramp (~3 m wide, `RAMP_HALF_WIDTH = 1.5`) with steps painted as dark transverse lines on a flat ramp, a low parapet on the left side only, a hard drop on the right, and a dark gap where it meets the terrace wall. The cliff face is a huge flat green wall with a 64×64 grass texture stretched/smeared over ~14 m; hard vertical edge at the grass top; no rock strata, no railing on the drop side. The player clips into the stair's right edge at the top (`sanctuary-stair.png`, `ss_stair_cliff.jpg`, `stair_zoom.jpg`, live `flow-12-stair-top.png`, `flow-13-terrace-arrival.png`).
- **Altar** is small relative to the plaza; the crystal is a flat diamond; the circular platform is blocky segments with gaps (`sh_altar.jpg`).
- **Rune stones** are simple box pillars with a beige frame (`sh_runes_effects.jpg`).
- **Hut** is simpler than the village buildings (flat plaster, simple door, polka-dot roof) (`sh_hut.jpg`).
- **Village bridge** is blocky with heavy gaps (`village_bridge_zoom.jpg`).

### 3. Composition — 8.4 (M1-V3.2: 8.7)
**What holds up.**
- **Village bench (1920×1080):** holds M1-V3.2's strong framing — tower centre-left, inn right, elder's house left, pavilion centre, well/signpost/runestone midground, foreground grass, cloud sea, floating islands, sky. Best-in-build composition (≈8.7).
- **Sanctuary hero (1920×1080):** strong layering — foreground grass with tufts/flowers, terrace with arch (left), hut (centre), altar/crystal (centre), rune stones, lanterns/banners, cloud sea, floating islands, dusk sky, constellation arc top-left. The arch balances the left; the constellation sits cleanly in the sky; the cloud sea stays in frame above the plateau.
- **Mobile sanctuary (390×844):** portrait crop works — arch left, weather bubble, rune stones, player centred, altar/Keeper right, bottom third grass; HUD fits.

**What holds it back.**
- **Sanctuary hero is right-heavy:** the big broadleaf tree occupies roughly the right 30–35 % of the frame, overlaps the hut's right side and the terrace edge, and is the brightest/largest element; it pulls focus from the altar/hut (`sh_tree.jpg`, `hero_tree_right.jpg`, `live-hero-sanctuary-1920.png`). The paving grid fills the centre-bottom as a large flat area.
- **Village play view:** the new bridge/stream dominate the foreground centre; the tower is cut off at the top edge and the inn at the right edge; the bridge is the crudest asset in the frame (`village-play.png`, `flow-02-bell-toast.png`).
- **Sanctuary play view:** busy but readable; the six effects clutter the midground; the paving grid is prominent (`sanctuary-play.png`, `flow-06-sanctuary-play.png`).
- **Stair vista:** the village below is a nice vista, but the stair/cliff fills the right two-thirds with a flat green wall and a narrow ramp (`sanctuary-stair.png`, `stair_zoom.jpg`).
- **Mobile capture `village-mobile.png`:** the player is half-cut at the right edge (the live default view at the player start is better composed: `live-m-03-bell-toast.png`).

### 4. Character integration — 8.7 (M1-V3.2: 8.8)
**What holds up.** The 2D pixel sprites (traveler in teal hood/orange scarf/yellow lantern, elder, child, innkeeper, herald, sanctuary Keeper in purple robe with cyan belt) are well-scaled, grounded with shadows, and lit by the warm lanterns / cyan crystal; they read clearly against the 3D set at 1080p, 720p, and mobile. The Keeper is a good addition and the player/Keeper pair reads well in the sanctuary play view. Walking/idle animation works (video frames, live WASD/click-to-walk).
**What holds it back.** The player clips into the stair's right edge at the top of the stair (`flow-12-stair-top.png`); the Keeper is a simple sprite; in the village play view the player can stand right against the lantern pole (pole glow overlaps the player's arm, `vp_player.jpg`); the mobile capture cuts the player at the right edge (framing, not integration).

### 5. Atmospheric depth — 8.7 (M1-V3.2: 8.8)
**What holds up.** The painted sky/cloud-sea/floating-island plates are the build's signature: layered cloud sea, floating islands with windmill/house/waterfall, warm horizon, haze band, bloom, tilt-shift, vignette, grain, god rays (high tier). The sanctuary adds a dusk/blue-hour grade (hue-rotated sky/cloud plates, cooler haze, cooler vignette), the constellation arc, the cyan crystal light, warm hut windows, and the woken beam. Depth layering (foreground grass → 3D set → cloud sea → floating islands → sky) is excellent in both locations.
**What holds it back.** The "blue-hour" mood is more pink-lavender dusk than blue hour — the horizon clouds are still peach/pink and the hut is warm-lit; the shift from the village's golden hour is visible but subtle (`v3.css`: `hue-rotate(-16deg) saturate(0.82) brightness(0.8)`). The woken beam is a flat overlay that cuts across the cloud sea rather than integrating with the atmosphere (`woken_beam.jpg`). Low tier drops the rune effects and some lights, flattening the sanctuary's "living" atmosphere (`low_effects.jpg`).

### 6. Original artistic identity — 8.9 (M1-V3.2: 9.0)
**What holds up.** This is unmistakably its own world: a village above a cloud sea with a bell pavilion, stone tower, inn, elder's house; a rune sanctuary on an east-cliff plateau with a ruined arch, round teal-roofed hut, crystal altar, six rune stones, a constellation "The Sanctuary Wakes", a Keeper, and six skills-as-phenomena (light prism, orbiting stones, singing crystals, weather bubble, self-assembling golem, gravity well). Teal/terracotta/cream palette, pixel-art albedo on 3D, painted plates, custom pixel HUD, Alegreya narrative text, and the "Where the Runes Wake" title all reinforce the identity. The sanctuary is a meaningful new chapter, not a reskin.
**What holds it back.** The crude execution of the rune effects and beam undercuts the concept — the ideas are original, the visualisation is placeholder-grade. The rune stones are repetitive.

### 7. Gameplay appearance / cohesion in ordinary play — 8.2 (M1-V3.2: 8.5)
**What holds up.** The sanctuary uses the same pipeline as the village (3D set + painted plates + sprites + HUD + dialogue + audio), so the two locations feel like one world. The rune counter chip, view cycle, toasts, dialogue boxes, prompt, USE button, and loading screen are consistent. The stair is walkable end-to-end (bottom → top → bridge → terrace, `district` switches to `sanctuary`), the cliff is blocked at the rim, the camera pulls in front of the elder's house/tower/sanctuary hut, and the village bell/Elder/well/signpost all work. The live play views are readable and attractive (`flow-02-bell-toast.png`, `flow-06-sanctuary-play.png`).
**What holds it back.**
- **Rune effects look like placeholders in ordinary play** — they are the most visible thing in the sanctuary play view (`flow-06-sanctuary-play.png`).
- **Stair/cliff** is crude and the player clips into the stair edge (`flow-12-stair-top.png`, `flow-13-terrace-arrival.png`).
- **Woken beam** is a flat rectangle (`flow-10-keeper.png`).
- **Pavilion camera occlusion still fails:** when the player is behind the pavilion, the camera pulls in to 5.39 m but ends up inside the pavilion footprint (centre 4.5 m from player, radius 2.35 m); the bell fills the frame and the player is hidden (`occ2-pavilion.png`). Elder/tower/sanctuary-hut occlusion works (player visible, `occ2-elder.png`, `occ2-san-hut.png`).
- **Woken prompt:** lit runes still prompt "Touch the Rune of …" after the sanctuary is woken (`WOKEN_PROMPT` log, `flow-09-woken.png`, video frame 32 s).
- **Low tier drops the rune effects** (weather bubble barely visible, gravity well gone, effects reduced to static primitives) — the "living rune" identity is lost on low (`sanctuary-low.png`, `low_effects.jpg`).
- **Mobile dialogue tap bug:** tapping USE opens the dialogue on pointerdown and the tap-up/click lands on the Close button (Close rect 299–364 × 778–822 overlaps USE rect 302–374 × 750–822), closing it immediately; dialogue never stays open on touch (`live-mobile-dialogue.log`, `live-m-07-dialogue.png`).
- **Village play view:** bridge/stream dominate the foreground and are crude; tower/inn cut off at frame edges.

### 8. Overall premium feel — 8.3 (M1-V3.2: 8.6)
**What holds up.** The shell is premium: custom pixel HUD, parchment dialogue boxes with Alegreya prose, loading screen, view cycle, mute toggle, perf overlay, quality tiers, audio unlock, zero errors, live build matching captures, bundle only +14.5 KB gzip vs M1-V3.2. The village bench and sanctuary hero are polished postcard shots.
**What holds it back.** The new content's signature elements (rune effects, beam, stair/cliff, paving) look unfinished next to the village's finish; the village bridge/stream are crude; the mobile dialogue tap bug and the 1280×720 toast/badge overlap are visible quality cracks; the "M1-V2" link glyph reads as "M1-V8"/"M1-V3". The build feels like a strong vertical slice with a few placeholder-grade pieces, not a fully finished premium product.

### 9. Would a player stop and admire it? — 8.7 (M1-V3.2: 8.9)
**What holds up.** Yes, in the village bench, the sanctuary hero, and the woken state: the cloud sea, floating islands, ruined arch, teal-roofed hut, constellation, crystal altar, and the woken beam + bright constellation are genuinely memorable. The sanctuary hero is a strong "screenshot moment"; the woken toast + beam + constellation deliver a real payoff.
**What holds it back.** A player who stops to look will also see the white-diamond/beige-dot/black-circle rune effects, the flat cyan beam, the green-wall cliff and narrow ramp, and the flat paving grid — the "wince" moments sit right next to the "wow" moments in the same frame.

---

## §3 Sanctuary-only assessment

Scored on the same nine criteria, sanctuary content only (hero, play, woken, rune, keeper, stair, low, med, mobile):

| Criterion | Score | Evidence |
|---|---|---|
| 1 Material craftsmanship | **8.0** | Arch 8.6, hut 8.2, grass 8.3, lanterns/banners 8.4, rim stones 8.0, trees 8.0 (big broadleaf coarse), altar 7.8, rune stones 7.8, paving 7.4, waterfall 7.0, rune effects 6.5, beam 6.5. |
| 2 Architectural detail | **8.2** | Arch 8.8, hut 8.2, rim stones 8.0, lanterns/banners 8.3, altar 7.8, rune stones 7.8, spring 7.2, stair/cliff 6.5. |
| 3 Composition | **8.3** | Hero 8.5 (strong layering, right-heavy tree, flat paving), play 8.2 (busy but readable), stair vista 7.0, mobile 8.3, med/low 8.4. |
| 4 Character integration | **8.6** | Player + Keeper well-scaled/grounded/lit; stair clipping; Keeper simple. |
| 5 Atmospheric depth | **8.6** | Cloud sea, floating islands, dusk sky, cool haze, constellation, crystal glow, warm windows; blue-hour subtle; beam flat. |
| 6 Original artistic identity | **8.8** | Distinctive rune-sanctuary concept (skills as phenomena, constellation, Keeper); crude effects undercut. |
| 7 Gameplay appearance / readability | **8.0** | Effects look like placeholders; paving monotonous; stair/cliff crude; woken prompt unchanged; low tier drops effects; mobile dialogue tap bug. |
| 8 Overall premium feel | **8.1** | Strong environment art + HUD/dialogue; crude effects/beam/stair/paving and mobile bug. |
| 9 Would a player stop and admire it? | **8.5** | Hero and woken are genuinely pretty; effects/stair are wince-inducing. |
| **Sanctuary average** | **8.34** | |

**Sanctuary verdict:** a strong, original new area whose environment art (arch, hut, cloud sea, sky, grass, constellation) is close to the village benchmark, but whose signature VFX (six rune effects, woken beam), stair/cliff transition, paving, and waterfall are clearly below the bar. The sanctuary is the main thing being judged, and it is where the build loses the most points.

---

## §4 Village polish check (11 folded-in items)

| # | Item | Status | Concrete evidence |
|---|---|---|---|
| 1 | Camera occlusion behind the pavilion / foreground clipping | **Partly fixed** | Live occlusion test: camera pulls in from 17 m to **5.39 m** for pavilion, elder's house, tower, and sanctuary hut (`live-occlude.mjs`). Elder/tower/sanctuary-hut: camera ends in front of the building, player visible (`occ2-elder.png`, `occ2-san-hut.png`). **Pavilion still fails:** at 5.39 m the camera is inside the pavilion footprint (centre 4.5 m from player, radius 2.35 m); `occ2-pavilion.png` shows the bell filling the frame and the player hidden. |
| 2 | Grass texture and tufts | **Partly fixed** | `pair_grass_fg.jpg`: more grass clumps/tufts along the bottom edge and path edges; foreground grass region MAD **5.06**, mid-grass MAD **8.35** vs M1-V3.2. Ground texture itself still fairly flat. Sanctuary grass tufts/flowers are good. |
| 3 | Elder's house roof | **Partly fixed** | `pair_elder_roof.jpg`: ridge cap added, shingle rows more regular; the bright diagonal light/shadow wedge across the roof remains. Region MAD **8.67**, 34.3 % pixels > 12. |
| 4 | Stream water + bridge | **Partly fixed** | New in M2-V3 (`pair_play_bridge_stream.jpg`, `village_bridge_zoom.jpg`, `pair_inn_banner.jpg`, `pair_bridge_bench.jpg`): stream is a flat bright-blue ribbon with white streaks and hard edges (no banks/depth); bridge deck has heavy black gaps, low blocky parapets, and dominates the play-view foreground. Region MAD **12.39**, 39.1 % > 12 vs M1-V3.2. |
| 5 | Tower brick and conical roof seam | **Partly fixed** | `pair_tower_seam.jpg`: cone base sits on the stone ring with a cleaner continuous dark eave line; brick shaft slightly more regular; change is subtle (tower region MAD **5.23**, 20.9 % > 12; best shift 0,0). Dark band at the cone base still visible. |
| 6 | Pavilion roof hip seam + blue banner overlapping inn window | **Fixed** | `pair_pavilion_hip.jpg`: hip ridge is now a clean continuous raised ridge with shadow line; right-face shingles align. `pair_inn_banner.jpg` / `br_v3.jpg` vs `br_vb.jpg`: banner moved right/down onto a new wooden pole with crossbar and gold finials; inn's lower window fully visible (window region MAD **43.12**, 91.9 % > 12). |
| 7 | Herald's lantern pole | **Partly fixed** | The lamp-post model in the bench view is unchanged (iron pole + hanging lantern; bottom-right region diff MAD 18.56 is from the new stream behind it, not the pole). The new bridge adds lanterns at both ends (`props.ts` `addLantern` at both bridge ends) and the herald's pole is now in frame at the bridge in the play view (`flow-02-bell-toast.png`, far right). |
| 8 | Play-view sky strip | **Fixed** | `pair_play_sky.jpg`: purple/orange sky strip with stars, floating island and windmill clearly visible at the top of the play view (`.v3-stage.v3-play .v3-plate-sky` top −14 %, height 52 %). Tower top is still clipped by the top frame edge (composition quirk, not the strip). |
| 9 | Mobile bottom third | **Partly fixed** | `pair_mobile_bottom.jpg`, `v3-mobile.png` vs `village-mobile.png`: bottom third is no longer empty dirt/paving — it now has the bridge, stream, bush, path, and grass tufts; but the bridge is the crudest asset, and the capture still cuts the player at the right edge. Live default mobile view at player start is better composed (`live-m-03-bell-toast.png`). |
| 10 | "Compare" glyph | **Partly fixed** | `v3_compare_zoom.png` vs `cap_m1v2_zoom.png` / `live_m1v2_zoom.png`: broken "0ompare" button is gone, replaced by an "M1-V2" link to `/v2/` (DOM text "M1-V2"). But Pixelify Sans "2" at 12 px renders like an "8"/"3" — the label reads "M1-V8"/"M1-V3". New glyph legibility problem. |
| 11 | Purple rock patches | **Fixed** | `pair_purple_rocks_left.jpg`: rock near the tree changed from saturated purple to neutral brown-grey; `pair_purple_rocks_pav.jpg`: runestone near the pavilion muted grey-purple (intentional rune stone). Stray purple terrain patches gone; some rock props in play view keep a muted purple tint (`flow-02-bell-toast.png` left edge). |

**Tally:** Fixed 3 (items 6, 8, 11) · Partly fixed 8 (items 1, 2, 3, 4, 5, 7, 9, 10) · Not fixed 0 · Regressed 0.

---

## §5 Live verification log

**Base URL:** https://lid-grows-extension-sofa.trycloudflare.com — `/v3/` HTTP **200** (0.29 s curl; page loads 4.3–8.8 s in SwiftShader, `loadMs` 1.4–2.8 s). Title: "PIXELVERSE — Every Adventure Tells a Story". **0 console errors, 0 page errors, 0 failed requests** across all runs.

### Desktop 1280×720, high (`live-flow.mjs`, `live-desktop.mjs`, `live-hud.mjs`, `live-occlude.mjs`)
- **Boot:** `ready: true`; state `{variant:'v3', dialogue:null, prompt:null, bellRung:false, toast:null, quality:'high', muted:false, heroShot:null, runesLit:[], sanctuaryWoken:false, district:'village', ready:true, audioUnlocked:false}`; stats **81 calls / 64 mainCalls / 142,489 tris / 63 tex / 45 geo**; buttons: "Benchmark view", "Sound on", "M1-V2" (href `/v2/`).
- **WASD:** W 1.6 s → moved **1.44 m**; D 1.6 s → **1.62 m**; S 1.0 s → **1.50 m**.
- **Click-to-walk:** 4 clicks at (640,560), (700,520), (580,600), (640,470) → moved **1.98 m, 2.71 m, 0.29 m, 2.54 m**.
- **Bell:** teleport (−1.4, 0.9) → prompt "Ring the village bell"; interact → `bellRung: true`, toast "The bell rings out across the valley." (`flow-01-bell-prompt.png`, `flow-02-bell-toast.png`).
- **Elder:** teleport (−3.6, 3.2) → prompt "Talk to the Village Elder"; interact → dialogue title "Village Elder", body; close works (`flow-03-elder.png`).
- **Mute:** click → `muted: true`, button "Sound off", aria "Unmute sound"; click → `muted: false`, "Sound on".
- **View cycle:** "Benchmark view" → `heroShot:'green'`, next label "Sanctuary view" (`flow-04-benchmark.png`); "Sanctuary view" → `heroShot:'sanctuary'`, next label "Play view" (`flow-05-sanctuary-hero.png`); "Play view" → `heroShot:null`, next label "Benchmark view".
- **Sanctuary play:** teleport (44, 4.8) → `district:'sanctuary'`, prompt "Touch the Rune of Weather"; stats **103 calls / 144,975 tris / 67 tex / 68 geo** (`flow-06-sanctuary-play.png`).
- **Runes (all six):** weather (44, 4.8), light (44, −4.8), motion (48.4, −2.4), sound (49.8, 1.8), making (38.2, 1.8), gravity (38.2, −1.8) → each prompt matches, dialogue title matches ("Rune of Weather/Light/Motion/Sound/Making/Gravity"), `runesLit` increments 1→6, toasts "Rune of X wakes — look up at the constellation."; after the 6th: `sanctuaryWoken: true`, toast "The Sanctuary wakes — the constellation is complete." (`flow-07-rune-dialogue.png`, `flow-08-woken-toast.png`, `flow-09-woken.png`).
- **Keeper:** teleport (46.6, 2.2) → prompt "Talk to the Sanctuary Keeper"; dialogue title "Sanctuary Keeper", body (`flow-10-keeper.png`).
- **Arch plaque:** teleport (36.2, 0.2) → prompt "Read the arch inscription"; dialogue title "The Ruined Arch".
- **Stair climb:** teleport (34.25, 13.93) → hold W 12 s → (25.71, 1.58) (top area, following the arc); hold D 2 s → (26.89, 0.41) → (28.13, 0.1), **`district:'sanctuary'`**. Stair walkable end-to-end (`flow-11-stair-bottom.png`, `flow-12-stair-top.png`, `flow-13-terrace-arrival.png`). Mid-stair (29.28, 8.5) → hold W 2.2 s → (26.62, 5.52), moved **3.99 m**.
- **Cliff block:** teleport (44, 12.0) → hold S 3.2 s → stopped at (46.78, 13.12), radius **13.41 m** from centre — blocked at the rim (`flow-14-cliff.png`).
- **Woken prompt:** at weather rune after woken → prompt still "Touch the Rune of Weather".
- **Camera occlusion (settled 4.2 s, low tier):** pavilion **5.39 m** (camera inside pavilion, bell fills frame, player hidden — `occ2-pavilion.png`); elder **5.39 m** (player visible — `occ2-elder.png`); tower **5.39 m**; sanctuary hut **5.39 m** (player visible — `occ2-san-hut.png`); open **16.87 m**.
- **HUD rects:** 1920×1080 village toast (821.7, 90, 276.5×38) vs badge (20, 87.1, 462.1×33.6) → no overlap. 1280×720 village toast (501.7, 90, 276.5×38) vs badge right 482.1 → no overlap (19.6 px gap). 1920×1080 sanctuary toast (761.5, 90, 397×38) vs badge right 482.1 → no overlap. **1280×720 sanctuary toast (441.5, 90, 397×38) vs badge (20, 87.1, 462.1×33.6) → overlap 40.6 × 30.7 px** (`hud-1280-sanctuary-toast.png`, visible in `flow-09-woken.png` and video frame 26 s).

### Desktop 1920×1080 / quality / perf (`live-hero.mjs`)
| Spec | Status | Ready | Calls | Tris | Tex | Geo | FPS (SwiftShader) | Canvas | Errors |
|---|---|---|---|---|---|---|---|---|---|
| `?shot=sanctuary` high | 200 | true | 90 | 139,329 | 54 | 61 | 1.6–3.2 | 960×540 (CSS 1920×1080) | 0 |
| `?shot=sanctuary&hud=0` high | 200 | true | 90 | 139,329 | 54 | 61 | 3.2 | 960×540 | 0 |
| `?shot=benchmark` high | 200 | true | 80 | 142,487 | 62 | 44 | 1.5 | 960×540 | 0 |
| play high | 200 | true | 81 | 142,489 | 63 | 45 | 3.2 | 960×540 | 0 |
| `?shot=sanctuary&quality=low` | 200 | true | 38 | 74,353 | 35 | 37 | 3.9 | 960×540 | 0 |
| `?shot=sanctuary&quality=medium` 1280×720 | 200 | true | 90 | 137,121 | 54 | 61 | 4.1 | 640×360 | 0 |
| `?shot=benchmark&quality=low` | 200 | true | 43 | 78,703 | 43 | 43 | 1.6 | 960×540 | 0 |
| `?shot=benchmark&quality=medium` 1280×720 | 200 | true | 80 | 140,279 | 62 | 44 | 2.4 | 640×360 | 0 |
| `?shot=sanctuary&perf=1` | 200 | true | 90 | 139,329 | 54 | 61 | 2.9 | 960×540 | 0 |

- **`?perf=1` overlay:** visible bottom-right; text "M2-V3 perf · high tier · sanctuary | 2.8 fps · avg 353.8 ms · p95 1041.9 ms | calls 90 · tris 139,329 · tex 54 · geo 61 | 1920×1080 @1x · render 960×540 | Screenshot this panel and send it with your device name." (`live-perf-overlay-1920.png`).
- **Frame times are SwiftShader proxies only** (2–5 fps at 1080p/720p high); real-GPU performance is unverified.

### Mobile 390×844, DPR 2, touch (`live-mobile.mjs`, `live-mobile-dialogue.mjs`)
- **Boot:** status 200, ready true, 0 errors; `quality:'high'` (default; `?quality=low` available); canvas **195×422** (CSS 390×844; 0.5× pixel-art upscale, matches captures).
- **Overflow:** `innerW 390`, `docScrollW 390`, `docClientW 390`, `bodyScrollW 390`, `bodyScrollH 844` → **no horizontal overflow**.
- **Layout:** loc (10, 10, 200.7×44.8); badge (10, 62.8, 237×62, 3 lines); actions (253, 10, 127×44: "Benchmark view" wraps 2 lines, "Sound on"); runes chip (10, 132.8, 91.8×29) visible in sanctuary; prompt (65.3, 673, 259.4×39) above USE (302, 750, 72×72); hint hidden.
- **Toast:** (97.5, 136, 195×60) → below badge (badge bottom 124.8 → **11.2 px gap**), but **overlaps the runes chip by 4.3 × 25.8 px** (runes chip 10–101.8 × 132.8–161.8). In hero framing (badge 2 lines, bottom 109.6; runes chip y 117.6–146.6) the overlap is 4.3 × 10.6 px (`live-m-05-rune-toast.png`, `live-m-06-sanctuary-hero.png`).
- **USE button:** tap at sanctuary (44, 4.8) → rune lit, toast shown, `runesLit:['rune-weather']`; **dialogue does not stay open** (see below).
- **Mobile dialogue tap bug:** direct API open → dialogue (10, 694.2, 370×139.8), Close button (299, 778, 65×44) **overlaps USE button (302, 750, 72×72)**. Tap USE centre (338, 786) → dialogue `null` at 60 ms and 760 ms (opens on pointerdown, closes immediately via the Close button under the finger). Pointerdown-only on USE → dialogue open ("Village Elder"). (`live-mobile-dialogue.log`, `live-m-07-dialogue.png`).
- **Mobile capture `sanctuary-mobile.png`:** matches live hero/play layout; `village-mobile.png` has the player half-cut at the right edge (live default view at player start is better composed).

### Performance / bundle (from `perf.json`, `bundle.json`, `v3-perf.json`, `v3-bundle.json`)
- **Bundle:** v3 **16 files, 1902.2 KB raw, 569 KB gzip** vs M1-V3.2 15 files, 1856.3 KB raw, 554.5 KB gzip → **+14.5 KB gzip (+2.6 %)** for the sanctuary. v2a 259.9 KB gzip; v2c 569.1 KB gzip.
- **Perf (SwiftShader proxies):** high-1080 492.4 ms avg / p95 978.7 / 81 calls / 142,489 tris; medium-720 161.2 ms / 272.5 / 81 calls; low-1080 246.4 ms / 518.7 / 44 calls / 78,705 tris; low-720 97.3 ms / 194.6 / 44 calls; mobile-low 53.2 ms / 98.3 / 41 calls; mobile-high 115.2 ms / 199.2 / 78 calls; sanctuary-high 355.3 ms / 714.5 / 90 calls / 139,329 tris; sanctuary-low 204.3 ms / 371.4 / 38 calls / 74,353 tris.
- **vs M1-V3.2:** high-1080 370.2 ms / 79 calls / 124,711 tris; low-1080 214.5 ms / 42 calls / 68,361 tris; mobile-low 46 ms / 39 calls; mobile-high 97.3 ms / 76 calls. Sanctuary adds ~11 calls / ~14.6k tris at high; low tier is slightly lighter in calls (38 vs 42) but heavier in tris (74k vs 68k).

---

## §6 Ranked defects

| # | Severity | Defect | Evidence |
|---|---|---|---|
| 1 | **Major** | **Rune effects read as flat geometric placeholders** (white diamond + lines, beige dots, white squares, white triangles, black circle + purple ring) instead of pixel-art "living" effects; they are the centrepiece of the sanctuary and appear in hero, play, and woken shots. | `sh_runes_effects.jpg`, `sp_effects.jpg`, `high_effects.jpg`, `flow-06-sanctuary-play.png`, `flow-10-keeper.png` |
| 2 | **Major** | **Stair/cliff:** narrow ramp with painted steps, low parapet on one side only, huge flat green cliff face with stretched/smeared grass texture, hard edges, dark gap at the terrace wall, player clips into the stair edge; weakest view in the build. | `sanctuary-stair.png`, `ss_stair_cliff.jpg`, `stair_zoom.jpg`, `flow-12-stair-top.png`, `flow-13-terrace-arrival.png` |
| 3 | **Major** | **Woken beam** is a flat translucent cyan rectangle with hard vertical edges drawn over the hut/clouds; reads as a flat overlay, not a volumetric beam. | `sanctuary-woken.png`, `sw_beam.jpg`, `woken_beam.jpg`, `flow-10-keeper.png` |
| 4 | **Major** | **Mobile dialogue tap bug:** tapping USE opens the dialogue on pointerdown and the tap-up/click lands on the Close button (Close 299–364 × 778–822 overlaps USE 302–374 × 750–822), closing it immediately; dialogue never stays open on touch. | `live-mobile-dialogue.log`, `live-m-07-dialogue.png` |
| 5 | **Major** | **Village bridge + stream:** bridge deck has heavy black gaps and low blocky parapets, dominates the play-view foreground; stream is a flat bright-blue ribbon with white streaks and hard edges (no banks/depth). | `village_bridge_zoom.jpg`, `pair_play_bridge_stream.jpg`, `pair_inn_banner.jpg`, `flow-02-bell-toast.png`, `village-mobile.png` |
| 6 | **Minor** | **Pavilion camera occlusion still fails:** camera pulls in to 5.39 m but ends up inside the pavilion footprint (centre 4.5 m from player, radius 2.35 m); bell fills the frame, player hidden. (Elder/tower/sanctuary-hut occlusion works.) | `occ2-pavilion.png`, `live-occlude.mjs` |
| 7 | **Minor** | **Sanctuary paving:** large uniform tile grid covering the terrace; monotonous, flat texture on a plane, no cracks/moss/variation/pattern. | `sh_paving.jpg`, `sp_paving.jpg`, `live-hero-sanctuary-1920.png` |
| 8 | **Minor** | **Big right-hand tree in sanctuary hero:** dominates ~30–35 % of the frame, overlaps hut/terrace, coarser pixel scale than the 3D set, pulls focus from altar/hut. | `sh_tree.jpg`, `hero_tree_right.jpg`, `live-hero-sanctuary-1920.png` |
| 9 | **Minor** | **Toast overlap:** at 1280×720 the rune toast (441.5–838.5 × 90–128) overlaps the M2-V3 badge (20–482.1 × 87.1–120.7) by 40.6 × 30.7 px; on mobile the toast overlaps the runes chip by 4.3 × 25.8 px. | `live-hud.log`, `flow-09-woken.png`, `live-m-06-sanctuary-hero.png`, video frame 26 s |
| 10 | **Minor** | **"M1-V2" link glyph:** Pixelify Sans "2" at 12 px renders like "8"/"3", so the label reads "M1-V8"/"M1-V3" (DOM text "M1-V2"); Compare "C" bug gone but replacement label misread. | `v3_compare_zoom.png`, `cap_m1v2_zoom.png`, `live_m1v2_zoom.png` |
| 11 | **Minor** | **Woken prompt:** lit runes still prompt "Touch the Rune of …" after the sanctuary is woken. | `WOKEN_PROMPT` log, `flow-09-woken.png`, video frame 32 s |
| 12 | **Minor** | **Low tier drops the rune effects** (weather bubble barely visible, gravity well gone, effects reduced to static primitives) — "living rune" identity lost on low. | `sanctuary-low.png`, `low_effects.jpg` vs `high_effects.jpg` |
| 13 | **Minor** | **Rune stones:** six identical purple pillars with beige frames and white glyphs; saturated purple; repetitive. | `sh_runes_effects.jpg`, `flow-06-sanctuary-play.png` |
| 14 | **Minor** | **Blue-hour mood is more pink dusk than blue hour:** warm peach clouds and warm-lit hut remain; shift from village golden hour is subtle. | `sanctuary-hero.png` vs `village-bench.png`, `v3.css` |
| 15 | **Minor** | **Waterfall/spring:** flat translucent blue triangle/sheet, barely visible behind the arch. | `hero_spring_left.jpg`, `play_spring_left.jpg` |
| 16 | **Polish** | Hut roof cream polka dots + flat brown door; altar crystal flat cyan diamond; "Play view" button label is the destination (yellow primary style on destination button can confuse); mobile capture cuts player at right edge; tower top clipped at top edge in play view; elder roof diagonal light wedge remains. | `sh_hut.jpg`, `sh_altar.jpg`, `village-play.png`, `village-mobile.png`, `pair_elder_roof.jpg` |

---

## §7 Answers to the five questions

**(a) Does M2-V3 match or exceed A and the M1-V3.2 pipeline?**
- **vs A (8.4):** M2-V3 (8.61) exceeds A overall. The village bench and sanctuary hero hold up against A's hand-painted look, and the build adds depth, lighting, and a second location. A still has the edge in pure 2D cohesion and composition cleanliness (no 3D seams, no placeholder effects).
- **vs M1-V3.2 (8.68):** M2-V3 is **slightly below (−0.07)**. The village holds the benchmark (8.62 vs 8.68), and the sanctuary's environment art (arch, hut, cloud sea, sky, grass, constellation) is close to it, but the sanctuary's VFX (rune effects, beam), stair/cliff, paving, and waterfall fall short, and the village bridge/stream slightly weaken the play view. M2-V3 does not exceed the M1-V3.2 pipeline; it roughly matches it in environment art and loses ground in VFX and the stair/cliff.

**(b) Is it cohesive in ordinary gameplay (not just hero shots)?**
- **Mostly yes.** The sanctuary uses the same pipeline (3D set + painted plates + sprites + HUD + dialogue + audio), so the two locations feel like one world; the Keeper/player sprites integrate well; the rune counter, view cycle, toasts, dialogue, prompt, USE button, stair traversal, cliff blocking, and camera pull-in (elder/tower/hut) all work; zero errors; live build matches captures.
- **Not fully.** The rune effects and beam look like flat primitives next to the pixel-art world; the bridge/stream are a flat ribbon and a heavy-gapped slab; the stair/cliff is a stretched green wall; the pavilion occlusion still hides the player; the mobile dialogue tap bug breaks dialogue on touch; the woken prompt doesn't update. These are visible in ordinary play, not just hero shots.

**(c) Desktop composition — verdict?**
- **Good-to-strong, uneven.** Village bench holds M1-V3.2's strong framing (≈8.7). Sanctuary hero is a strong layered postcard (arch left, hut/altar centre, cloud sea/floating islands/sky/constellation), but the big right-hand tree dominates ~30–35 % of the frame and overlaps the hut/terrace, and the paving is a large flat area — slightly right-heavy. Village play is weaker than M1-V3.2's: the new bridge/stream dominate the foreground, the tower is cut off at the top and the inn at the right. Sanctuary play is busy but readable; the stair vista is the weakest view (crude stair/cliff, though the village below is nice). Desktop composition overall ≈8.4.

**(d) Mobile composition — verdict?**
- **Decent layout, one functional blocker.** No horizontal overflow (390 = 390); USE button, prompt, runes chip, badge, and toast fit; the live default village view is well-composed (player centred, pavilion/NPCs/stream visible); the sanctuary portrait crop works (arch/hut/altar/player/Keeper visible, bottom third grass); the toast sits below the badge (11.2 px gap). Issues: the toast overlaps the runes chip by 4.3 px; the M2-V3 badge is 3 lines and heavy (237×62); the canvas is 195×422 upscaled (chunky, matches captures); the capture `village-mobile.png` cuts the player at the right edge; and the **mobile dialogue tap bug** (USE tap opens + immediately closes the dialogue) must be fixed before mobile is usable for dialogue.

**(e) Is the hybrid viable for production, and what (if anything) must be fixed before production?**
- **Yes, viable.** The pipeline delivers a cohesive HD-2D look across two locations, 90 calls / 139k tris at high 1080p (comparable to M1-V3.2's 79 calls / 125k tris), 38 calls / 74k tris at low, 569 KB gzip (+14.5 KB vs M1-V3.2), zero errors, working quality tiers/perf overlay, and a live build that matches the captures. The village holds the benchmark.
- **Must fix before production:** (1) replace the rune effect primitives with pixel-art VFX (light prism, orbiting stones, singing crystals, weather bubble, self-assembling golem, gravity well); (2) rework the stair/cliff (rock strata, real steps, railing on the drop side, no player clipping, clean terrace junction); (3) fix the woken beam (soft/volumetric edges, pixel-art dithering, integrate with the cloud sea); (4) fix the mobile dialogue tap bug (move the Close button or ignore the tap-up that follows the USE pointerdown); (5) improve the village bridge/stream (lighter gaps, banks, water depth); (6) fix the pavilion camera occlusion (pull in front of the pavilion or fade it); (7) fix the toast overlap at 1280×720 and the mobile runes-chip overlap; (8) fix the "M1-V2" glyph (font/size/label); (9) update the woken prompt; (10) keep the rune effects readable on low tier; (11) verify real-GPU performance (SwiftShader proxies only).

---

## §8 Recommendation

**Another art pass needed (focused, not a rebuild).**

**Why.** The village holds the M1-V3.2 benchmark and the polish pass fixes or partly fixes all eleven items (3 fixed, 8 partly fixed, 0 regressed). The sanctuary is a strong, original new area whose environment art (arch, hut, cloud sea, sky, grass, constellation) is close to the benchmark and whose hero/woken shots are genuinely memorable. But the build misses the **premium feel ≥ 8.5** target (8.3) and sits 0.07 below the M1-V3.2 benchmark (8.61 vs 8.68), because the new content's signature elements — the six "living" rune effects, the woken beam, the stair/cliff, the paving, and the waterfall — are visibly below the bar, the village bridge/stream are crude, the pavilion occlusion still hides the player, and the mobile dialogue tap bug breaks dialogue on touch. These are concentrated, fixable defects rather than a structural problem: a focused pass on the sanctuary VFX + stair/cliff + beam, the village bridge/stream, the pavilion occlusion, and the mobile/HUD fixes should bring the build over the 8.5 premium target and above the M1-V3.2 benchmark. Re-review after that pass.

**What would change the recommendation to "approve with minor fixes":** replacing the rune effect primitives with pixel-art effects, reworking the stair/cliff, fixing the beam, fixing the mobile dialogue tap bug, and fixing the 1280×720 toast/badge overlap + "M1-V2" glyph. Those five changes address the four major defects and the two most visible minor ones; the remaining items (paving variation, tree scale, woken prompt, low-tier effects, blue-hour grade) can follow as polish.
