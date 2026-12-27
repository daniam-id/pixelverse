# PIXELVERSE — M3-V3 Report: Project Kingdom on the Art-First HD-2D Hybrid pipeline

**Directive:** Adam, 2026-12-27 (via Captain) — after M2-V3.3 was approved and PR #4 merged into `main` (`3666c3f`): build **M3 — Project Kingdom** on the approved V3 hybrid pipeline (branch `m3-v3-project-kingdom` off `main` `3666c3f`): a walled kingdom on the north plateau reached by a gorge bridge from the Skill Sanctuary rim — gatehouse with great doors, courtyard, three project pavilions (Atlas Engine, Lantern Forge, Star Orrery) whose dioramas unfold as you approach and which you can enter and inspect, the Banner Wind (entering triggers a gust that ripples every banner at once while the great doors open), a banner terrace with the central standard, and a lookout facing Journey Tower. Fold in the M2-V3.3 optional polish items (sanctuary paving/crystal/cliff/pines, village bridge/stream/guard-torch, Sound swirl, Gravity pearl, hidden spring/waterfall, idle constellation, mobile HUD height + hero cutting arch, stair HUD, texture warning). Same quality bar: fresh independent blind review, overall ≥ 8.5, no category below 8, premium feel ≥ 8.5. Run tests/renders/perf, record the scorecard, push, open PR against `main`, deploy the M3 preview at the same public URL and send Adam the URL the moment it is live, report score + head commit to Captain and Adam. Do not merge.

**Status:** M3-V3 built, tested, rendered, pushed (PR #5 open, base `main`, head `3d2ffec` — code `6561b73`, blind-review rubric/report `3fda382`, report note `3d2ffec`); preview updated in place at https://lid-grows-extension-sofa.trycloudflare.com/v3/ and verified live (badge M3-V3, zero errors). **Fresh blind review (Subagent 29): 8.34 overall — overall ≥ 8.5 NOT met (−0.16), no category below 8 met (lowest 8.1), premium feel 8.1 (target ≥ 8.5) NOT met; recommendation: another focused pass needed.** The village (8.8) and sanctuary (8.6) remain strong; the drop is concentrated in the new Project Kingdom (7.9): placeholder copy, crude dioramas + clipped close-up camera, occluded default play camera, flower-not-compass mosaic, broken gorge bridge, flat hall/rose window, cut-off mobile hero, lookout view. See §3. PR #5 stays open and unmerged for Adam's decision.

---

## 1. What shipped

### 1.1 Project Kingdom on the V3 pipeline (new route content under `/v3/`)

- **World layout (`src/game/world/kingdom/layout.ts`, new):** the kingdom plateau at (38, −40), y 21, radius 17.5 (flat 15.7); gatehouse at (38, −25); great hall at (38, −47.5); banner terrace (x 30..46, z −43.25..−37.5, top y 21.42, three steps down to z −36.6); courtyard (29.5..46.5, −37.5..−25.8); lookout dais at (27.8, −49.8, y 21.30); Journey Tower on its floating spire at (42, −74); gorge bridge from the sanctuary north rim (42.5, −12.5, y 14.5) to the gate (38, −25, y 21) with a smooth arch profile (`kingdomBridgePoint/Profile/Height`); `kingdomTerraceHeight`, `kingdomLookoutHeight`, `kingdomPropY`, `kingdomStructureHeight`, `inKingdom`, `onKingdomBridge`, `kingdomGroundY`. Three project pavilions: Atlas Engine (28.4, −31, facing east), Lantern Forge (47.6, −31, facing west), Star Orrery (27.8, −37.8, facing east). Fourteen banners (`KINGDOM_BANNERS`: two at the gate, six on the terrace, two on the hall, three at the pavilions, one at the lookout) and the tall central standard at (38, −38). Kingdom Herald NPC at (41.6, −34.2). Interactables: three pavilions (`kind: 'pavilion'`, "Inspect Atlas Engine / Lantern Forge / Star Orrery"), the great hall doors plaque, the banner standard plaque, the lookout plaque ("Look toward Journey Tower"), the herald.
- **Terrain (`src/game/world/terrain.ts`):** kingdom plateau with angular noise and a wide slope (`kr = KINGDOM_RADIUS + 1.6 + sin(ka·3+0.7)·0.7 + sin(ka·5−1.1)·0.35`), a bridge notch carved through the rim where the gorge bridge crosses, a north edge fade, `TERRAIN_BOUNDS.minZ` −62; the `to-overlook` path rerouted clear of the new plateau; `NAV_BOUNDS.minZ` −60.
- **Handcrafted Blender set (`tools/blender/make_v3_set.py` → `public/models/v3/`):** `kingdom_gate` (tall open archway: two roofed towers with arrow slits and torches, arch beam + cap, star medallion with glowing core, raised portcullis, threshold), `kingdom_door` (5.1 m leaf: planks, iron bands, gold studs, ring plate, hinges), `kingdom_wall` (lowered curtain wall 2.65 m, merlons to 2.9), `kingdom_tower` (corner tower), `kingdom_parapet`, `kingdom_hall` (14.6 × 8.0 m great hall: stone plinth, half-timbered plaster, steep teal roof, front bay with rose window and great doors, corner towers with teal conical roofs), `kingdom_pavilion` (open pop-up diorama pavilion: stone base, four posts, teal hip roof, vertical gold-star plaque on the right front post, pedestal), `kingdom_lookout` (octagonal dais, parapet, brazier, brass telescope, bench), `kingdom_banner_pole`, `kingdom_standard` (tall central standard with plinth and wide crossbar), `kingdom_torch`, `journey_tower` (rock spire + lighthouse tower with lantern room, teal dome, gold finial), `kingdom_terrace` (16.4 × 6.0 m platform, three weathered-stone steps, corner posts with lanterns), `kingdom_bridge` (stone arch bridge: stepped deck slabs, parapets, end posts, piers). The village bridge got round sphere finials and keystones.
- **Merged into the V3 set (`src/game/v3/V3Set.tsx`):** `kingdom_door` added to the model list; `mossy_stone` material; `CASTER_MATERIALS` (plaster, roof_teal, roof_terracotta, roof_thatch, timber, wood_planks, limestone, weathered_stone, mossy_stone, cliff_rock); placements split into three groups (sanctuary / kingdom / village) and merged per group:material on high/medium, per material on low; `useFrame` toggles `castShadow` only for the active group's caster materials (keeps the shadow pass small); the gate's two door leaves are rendered as separate meshes via `doorRefs` at (38 ± 1.5, 21.0, −25) so they can swing; asset query strings `?v=35`.
- **Kingdom dynamics (`src/game/v3/V3Kingdom.tsx`, new):**
  - **Banners** — 14 poles + the central standard in one mesh with a code-drawn cloth atlas (two cells: crimson eight-point star, teal chevron), wind wave in the vertex shader, and the **Banner Wind** gust lift driven by `v2Runtime.bannerGustAt` (every banner answers at once, with a per-banner delay).
  - **Flames** — 8 torch posts, 2 gate bowls and the lookout brazier as additive billboards in one mesh.
  - **Beacon** — the Journey Tower lantern (icosahedron), halo plane and a merged two-beam cylinder rotating at 0.34 rad/s.
  - **Dioramas** — procedural toon vertex-coloured tower (Atlas), forge arch (Lantern Forge) and brass orrery (Star Orrery); each unfolds with an ease-out-back pop when the traveler is within 6.4 m, when its pavilion is focused, or in the Kingdom hero shot; a soft glow billboard sits behind each.
  - **Great doors** — open when the traveler is within 8.6 m of the gate or in the kingdom district (`left.rotation.y = a`, `right.rotation.y = π − a`).
- **Scene (`src/game/v3/SceneV3.tsx`):** `KINGDOM_LIGHTS` (gate torches, courtyard standard, hall doors, lookout brazier, atlas pavilion) → 16 point lights total; three lighting moods (village warm / sanctuary cool / **kingdom rose-gold**: sun `#FFD6B0` 2.05, fill `#E08AA8`, hemi `#FFE0C8`/`#9A6A8E`, fog `#E9A98E`); shadow target follows the mood; low tier keeps 5 village / 2 sanctuary / 2 kingdom lights; hall chimney smoke; pavilion interaction sets a focus camera (`v2SetFocus` at the diorama, yaw `focusYaw − 0.42`, dist 4.9, pitch 0.14, fov 38) and opens the project dialogue; the lookout plaque sets a focus camera on Journey Tower (target (42, 40, −74), yaw −0.635, pitch 0.169, dist 47.7); dialogue close uses `v2CloseDialogue` (clears dialogue + focus); movement input closes the focus view; district via `v3District`; music theme switches to the new **kingdom** score in the kingdom and on the bridge; first entry into the kingdom triggers `v2TriggerBannerGust`, the `gust` SFX and the toast "The Banner Wind sweeps the courtyard — every banner answers."; hero shot `kingdom` (`V3_HERO_KINGDOM`: [20, 29, 2] → [38, 25, −43], fov 42); **kingdom play camera** — a high three-quarter diorama follow (yaw −0.12, pitch 0.62, dist 19, target lerped 55% toward the traveler from (38, 23.4, −34.5), x clamped 33.5..42.5, yaw −0.42..0.18, pitch 0.5..0.74, dist 16..23, portrait ×1.22, fov 40/50) that frames the whole courtyard; the plate driver toggles `v3-play` / `v3-sanctuary` / `v3-kingdom` stage classes and the kingdom horizon.
- **HUD (`src/game/v3/V3HUD.tsx`, `v3.css`):** `PLACES` map for village, sanctuary, stair, bridge and kingdom ("Project Kingdom / Where Projects Take Shape"); badge code **M3-V3**; view button cycles **View: Play → Benchmark → Sanctuary → Kingdom**; `data-district` attribute; perf overlay titled M3-V3; `.v3-stage.v3-kingdom` rose-gold mood; mobile ≤ 520 px HUD compaction (badge sub-line hidden, smaller location/buttons), mobile toast tops 108/136 px, bottom mask fades on the sky and cloud plates.
- **State, audio, game (`src/game/v2/state.ts`, `src/game/audio/*`, `V3Game.tsx`):** `V2HeroShot` adds `'kingdom'`; `V2District` adds `'stair' | 'bridge' | 'kingdom'`; `V2Focus`; runtime `bannerGustAt` (−100), `bannerGustCount` (0), `kingdomEntered` (false), `focus` (null); `v2TriggerBannerGust`, `v2SetFocus`, `v2CloseDialogue`. New **kingdom** music theme (76 BPM, 8 bars, progression, melody, `buildKingdomScore`) and **gust** SFX recipe; `?shot=kingdom` boot; `onToggleHero` cycles null → green → sanctuary → kingdom → null; `stats()` adds `district`; `getState()` adds `bannerGustCount`, `kingdomEntered`, `focus`; Escape clears focus.
- **V3 ground (`src/game/v3/V3Terrain.tsx`):** `MAX_GROUND_LIGHTS` 16; new `courtyard` texture and material with a **compass-rose mosaic** at (38, −31.65) r 4.5; courtyard and terrace overlays; cliff weights for the kingdom plateau (`kCliff`) and a per-vertex `aCliffC` (centre x, z, height) so the cliff shader's cylindrical rock UVs and strata work on both plateaus; inward cliff displacement per plateau; mask restoration for the kingdom top; stream shader with streaks and glints; sanctuary terrace gold inlay rings (r 3.05 / 6.35) and 8 spokes; cache keys bumped (`pv-v3-terrain-2`, `pv-v3-ground-${key}-2`, `pv-v3-ground-courtyard`).
- **V3 foliage and trees (`V3Foliage.tsx`, `V3Trees.tsx`):** grass/flowers scatter region for the kingdom (inside the walls, excluding the courtyard and terrace); tree fog colour follows `V3_FOG.color` and the tint lerps to rose `#FFE4CC` in the kingdom/bridge; mood includes `stair`.
- **V3 layout (`src/game/v3/layout.ts`):** `V3_HERO_KINGDOM`; constellation moved to an arc over the sanctuary north rim (x 32.5..43, y 22..26, z −8..−19.5) and faded out in the kingdom/bridge; occluders for the hall (r 7.6), gate towers (r 1.15 at ±2.5), pavilions (r 2.5) and corner towers (r 1.9); kingdom placements (gate, hall, terrace, bridge with `rotY = atan2(bx−ax, bz−az)`, lookout, Journey Tower, 3 pavilions, 14 banner poles, standard, torches, 6 kingdom trees, 2 bushes); colliders (gate towers, curtain wall, corner towers, hall body + bay + corner towers tightened to the hall footprint, pavilions, lookout props, banners, standard, terrace posts); NPC `kingdom-herald`; interactables; `v3District(x, z)` → kingdom / bridge / sanctuary / stair / village.

### 1.2 M2-V3.3 optional polish items folded into M3

| M2-V3.3 item (Subagent 28) | What changed |
|---|---|
| Sanctuary paving flat/repetitive (7.5) | Terrace shader adds gold inlay rings at r 3.05 and 6.35 plus 8 spokes; the kingdom courtyard gets its own flagstone texture and compass-rose mosaic. |
| Altar crystal flat pale (7.3) | Faceted crystal `ShaderMaterial` (derivative normals, rim, pulse, `uWoken`) on an octahedron scaled (1, 1.75, 1) at y + 2.42 with a sparkle billboard. |
| Cliff walls blurry/banded (7.2) | Cliff shader now driven by per-plateau `aCliffC` with cylindrical rock UVs, strata, cracks and mossy ledges; `CliffRocks` skip the bridge gap (deg 220..251); the kingdom rim gets the same treatment. |
| Coarse sanctuary pines (7.8) | `drawPine` repainted with sawtooth bough tips, crisp dark underside, rim + highlight on the lit left edge (`public/art/trees.png` regenerated). |
| Village bridge chunky (7.6) | Round sphere finials instead of pyramid caps, keystones on the arch ribs. |
| Stream flat ribbon (7.4) | Stream shader adds scrolling streaks and glints. |
| Guard torch occludes the guard (7.5) | `lamp-bridge` moved to (11.6, 5.6) (placement + collider + light). |
| Rune of Sound swirl unreadable | `drawSound` redrawn as three singing crystals with dotted arcs and gold notes. |
| Gravity pearl nearly black | `drawGravity` redrawn as a dark pearl with a bright rim, orbit ring (back/front halves) and motes. |
| Spring/waterfall hidden + texture warning | `SpringAndWaterfall` loads the waterfall/water textures via `loadAsync` (fixes the "Texture marked for update but no image data found" warning), merged pools and merged lip geometry. |
| Idle constellation thin dark wire | Brighter dormant stars, star geometry 0.17, dormant scale 0.92, lit 1.55, extra stars moved to x 29.5..45 / y 22.4..28 / z −6.5..−22, fades out in the kingdom/bridge. |
| Mobile HUD height + hero cutting arch | Mobile ≤ 520 px compaction (badge sub-line hidden, smaller location/buttons), mobile toast tops 108/136 px, bottom mask fades on the sky/cloud plates; portrait hero framing k: sanctuary 1.62 (target biased toward the arch), kingdom 1.42, green 1.5. |
| Stair HUD says Origin Village | `PLACES.stair` = "The Cliff Stair / The Way to the Sanctuary". |
| Texture warning on desktop load | Gone (see spring/waterfall row); verified zero console errors and no texture warning in the probe. |

### 1.3 Tests

- **Unit (`tests/unit/kingdom.test.ts`, new, 12 tests):** placements (gate, hall, terrace, bridge, lookout, Journey Tower, three pavilions, 14 banner poles, torches, bridge rotation, terrace y/z), interactables (three pavilions, three plaques, herald, all inside the walls), 14 banners + standard, hero framing, terrain (plateau flat at 21, gorge under the bridge, north edge), bridge profile/height/width, terrace steps, lookout dais, `kingdomPropY`, `kingdomStructureHeight`, `kingdomGroundY`, district classification (kingdom, bridge, sanctuary, stair, village), walkability (courtyard, terrace, lookout, bridge walkable; hall and pavilions blocked; north edge blocked), walk heights, A* path from the sanctuary across the gorge bridge into the courtyard, nearest interaction, colliders clear of the courtyard, banner gust counter, focus + dialogue close. `tests/unit/v3sanctuary.test.ts` constellation upper bound updated to `SANCTUARY.y + 12.5` for the moved constellation. `tests/unit/audio.test.ts` SFX list adds `gust`.
- **E2E (`tests/e2e/v3.spec.ts`, `helpers.ts`):** view cycle now four states (Play → Benchmark → Sanctuary → Kingdom → Play) with location titles; new **kingdom flow** test (bridge district + title, gate entry → `kingdomEntered`, `bannerGustCount ≥ 1`, toast, three pavilions → prompt, dialogue, `focus` true/false, lookout focus, herald, hall plaque, standard plaque, hero cycle + screenshot); new **mobile 390×844 kingdom** test (no overflow, badge height ≤ 64, toast below badge, actions inside the viewport, real `touchscreen.tap` on USE opens the Atlas Engine dialogue); `PixelverseState` type extended (`district`, `bannerGustCount`, `kingdomEntered`, `focus`).

---

## 2. Independent blind review

See §3.

---

## 3. Independent blind review of M3-V3 (Subagent 29, fresh, blind)

A fresh independent blind reviewer (Subagent 29, on-device, $0.00, 77 turns) scored the M3-V3 build (`6561b73`) and its captures without access to this report, the decisions log or any previous review. Full rubric: `renders/m3-v3/reviewer-rubric.md` (copy in `~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m3-v3/reviewer-rubric.md`).

| # | Criterion | A (2D) | C (hybrid) | M1-V3.2 | M2-V3 | M2-V3.1 | M2-V3.2 | M2-V3.3 | **M3-V3** | Δ vs M2-V3.3 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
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

**Acceptance targets:** overall ≥ 8.5 **NOT met** (8.34, −0.16); no category below 8 **met** (lowest 8.1 Composition and Premium); overall premium feel ≥ 8.5 **NOT met** (8.1, −0.4). The reviewer's verdict: **another focused pass needed** — "the village and sanctuary remain strong (8.8 / 8.6), and interactions/HUD/mobile plumbing work, but the new kingdom's headline set pieces are not finished to the same bar."

**Location scores:** Origin Village **8.8** (benchmark 8.9, play 8.6, bridge 8.2, stream 7.5, guard + torch 8.0, mobile 8.5); Skill Sanctuary **8.6** (hero 8.7, play 8.6, crystal 8.3, pines 8.6, arch 8.5, constellation 8.2, rune stones/Keeper 8.2/8.3, mobile 8.5; paving inlay 7.5, cliff 7.5, Sound/Gravity 7.8, spring/waterfall 7.0, stair 7.5); Project Kingdom **7.9** (rose-gold sky 8.5, north courtyard view 8.2, hero 8.1, gatehouse + doors 8.0, terrace 8.0, herald 8.0, walls/towers 7.8, banners 7.8, Journey Tower 7.5, lookout 7.2, mobile hero 7.2, mobile play 7.5, mobile pavilion 7.0, torches 7.0, hall + rose window 7.3, dioramas 6.8 — Atlas 6.5 / Forge 6.5 / Orrery 7.2, compass-rose mosaic 6.8, gorge bridge 6.3).

**Ranked defects (M3-V3):**
1. **Major — placeholder copy ships in the Project Kingdom:** all three pavilions say "Placeholder project… real case-study notes will replace this text"; the hall, standard and lookout end with "(Placeholder content.)". "The single most damaging defect."
2. **Major — pavilion dioramas are crude primitive toys and the close-up camera clips inside the pavilion:** white cylinder + green cone (Atlas), yellow cube on a white box (Forge), simple rings (Orrery); giant teal roof beams, flat brown interior, character head huge and cropped at bottom right, diorama small and flat-lit.
3. **Major — default kingdom play camera is occluded by the gatehouse wall and pavilion roofs:** live raycast at (38, −31): mosaic centre hit at t = 0.547, character chest at t = 0.586 (limestone); character visible only from the chest up, mosaic mostly hidden; clears at (38, −34).
4. **Major — the compass-rose mosaic is a pale blue 8-petal flower decal, not a compass rose:** no cardinal points, no inlaid tile pattern, low contrast against the paving.
5. **Major — the gorge bridge is a chaotic pile of misaligned beams/rubble:** diagonal beams jut out, gaps between segments, no continuous deck or railing, poor cliff connections.
6. **Major — the great hall facade is flat and the "rose window" is a flat gold sun disc:** no glass, tracery, depth or glow; banners cover much of the facade; doors closed in the captures.
7. **Major — mobile hero framing cuts off the castle and leaves the bottom third as empty cliff:** castle pushed to the right edge and cropped; badge wraps to two lines (37.2 px vs 25.2 px in play).
8. **Major — the lookout interaction omits the brazier and telescope and blows out the sky:** tower-only view, overexposed yellow band behind the tower, beacon beam not visible in the capture, placeholder copy.
9. **Minor:** banners repetitive (two designs; gust reads as blue petals in stills); torches are orange bowls with no visible flame/glow; kingdom stonework and cliff faces repetitive and flat; sanctuary paving inlay not visible in the main views; Sound swirl/Gravity pearl read as floating UI icons and the spring/waterfall is not showcased; sanctuary stair is a steep railing-less ramp; village stream flat and bridge blocks the play foreground; kingdom hero composition less balanced (castle small, cliff ~40%, lighthouse competes, bridge rubble at lower right).
10. **Polish:** mobile hero badge wraps to two lines; `THREE.Clock` deprecation warning only (texture warning fixed); constellation subtle on desktop; stair HUD is the standard location card; mobile play framing heavily cropped.

**What the reviewer confirmed improved / fixed:** a third location with a distinct rose-gold mood and a legible journey (village → sanctuary → stair → gorge bridge → kingdom); village bridge/stream/guard-torch refresh (benchmark 8.9, the strongest frame); sanctuary polish (crystal, pines, constellation, Sound swirl, Gravity pearl, arch fully in frame in the hero, blue-hour mood); mobile HUD height and touch behaviour (top HUD 65.9 px in play, no overflow, toast below badge, real `touchscreen.tap` on USE opens the dialogue and it stays open after 1.4 s); the texture warning is gone (only `THREE.Clock` deprecation); hero cutting arch fixed; stair HUD present; all interactions and state work (bell, Elder, six runes + woken, Keeper, bridge, gate gust, doors, three pavilions, lookout, herald, hall, standard, terrace, view cycle); zero console/page errors, no failed requests, no 4xx/5xx; bundle 587.6 KB gzip, draw calls 80–96, triangles ~100–123k; live-vs-capture diffs match (kingdom hero MAD 0.368, no-HUD 0.307, low 0.425, mobile hero 0.457; p95 1.00, < 1.1% pixels > 16).

**What regressed:** premium feel and composition (the new kingdom's headline set pieces are undercrafted); material and architectural detail in the new location; character integration in the kingdom (tiny/occluded in default play, huge and cropped in pavilion close-ups, absent from the mobile hero); sanctuary polish gaps (paving inlay still not visible, spring/waterfall not showcased, cliff/stair crude, floating icons); village polish gaps (stream flat, bridge foreground blocks play); gameplay appearance/cohesion (default play camera, pavilion focus camera and lookout focus camera frame the set pieces poorly).

**Reviewer's recommendation:** **another focused pass needed.** To flip it: replace all placeholder copy; rebuild the three dioramas and pavilion close-up framing; fix the default play camera occlusion; rebuild the gorge bridge; redesign the mosaic as a real compass rose; give the hall a real rose window; fix mobile hero framing/badge wrap; present the lookout with brazier/telescope and tame the sky; then polish banners, torches, stonework/cliff, sanctuary paving inlay/waterfall, stair, and village stream/bridge foreground.

**Outcome:** the blind review missed the quality bar (8.34 overall, premium 8.1). Per the established protocol the pass is not looped automatically: the scorecard and remaining defects are reported plainly for Adam's decision (another focused pass M3-V3.1 / approve as-is / hold). PR #5 stays open and unmerged.

---

## 4. Verification

| Check | Result | Evidence |
|---|---|---|
| TypeScript | clean | `npx tsc --noEmit` |
| Lint | 0 errors, 20 pre-existing warnings | `npm run lint` |
| Build | static export, 8 routes | `npm run build` |
| Unit tests | **197/197** across 12 files (new `tests/unit/kingdom.test.ts`, 12 tests) | `npx vitest run` |
| E2E tests | **35/35** (v3 spec 6/6: village + view cycle, kingdom flow, sanctuary runes, sanctuary camera, mobile sanctuary, mobile kingdom) | `npx playwright test` |
| Console errors | none in any capture, test or perf run; the "Texture marked for update but no image data found" warning is gone | scripts + E2E |
| Public preview | updated in place, HTTP 200, headless Chromium `ready=true`, badge M3-V3, zero errors, teleport to the courtyard → district `kingdom`, gust 1, title "Project Kingdom" | `pubcheck.mjs` + live probe |
| Blind review | see §3 | `renders/m3-v3/reviewer-rubric.md` |

---

## 5. Performance (SwiftShader software rasterizer — proxies only; real-GPU FPS unverified)

Measured on the shared device under external CPU load (load average ~5.6 on 4 cores); frame times are proxies only. `readyMs` includes page load, asset load and the first three rendered frames (at 1.6 fps on SwiftShader that alone is ~1.9 s).

| Case | Viewport | Ready | Asset load | Avg ms | p50 | p95 | Calls (main) | Tris | Tex | Geo |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| high-1080 (village play) | 1920×1080 | 4758 | 2408 | 636.6 | 583.1 | 1311.8 | 80 (100) | 123,485 | 68 | 54 |
| medium-720 (`res=0.4`) | 1280×720 | 2002 | 1422 | 231.4 | 208.4 | 558.1 | 80 (100) | 121,277 | 68 | 54 |
| low-1080 | 1920×1080 | 3257 | 1971 | 396.1 | 461.0 | 860.5 | 50 (72) | 105,121 | 48 | 50 |
| low-720 (`res=0.4`) | 1280×720 | 2085 | 1530 | 171.3 | 161.0 | 387.8 | 50 (72) | 105,121 | 48 | 50 |
| mobile-low | 390×844 | 1899 | 1330 | 102.3 | 90.5 | 196.2 | 47 (72) | 105,049 | 46 | 48 |
| mobile-high | 390×844 | 2696 | 1546 | 158.2 | 143.4 | 312.4 | 77 (100) | 123,413 | 67 | 51 |
| sanctuary-high | 1920×1080 | 3253 | 2132 | 399.7 | 368.5 | 1056.1 | 115 (100) | 105,375 | 68 | 78 |
| sanctuary-low | 1920×1080 | 2496 | 1793 | 250.5 | 242.4 | 505.6 | 57 (72) | 103,405 | 49 | 53 |
| kingdom-high (hero) | 1920×1080 | 3142 | 2000 | 317.7 | 294.1 | 735.4 | 96 (99) | 108,709 | 59 | 61 |
| kingdom-low (hero) | 1920×1080 | 2523 | 2010 | 193.7 | 172.7 | 391.3 | 50 (71) | 103,879 | 42 | 49 |
| kingdom-play-high | 1920×1080 | 2145 | 1638 | 447.7 | 457.9 | 871.8 | 83 (98) | 96,429 | 74 | 76 |
| kingdom-play-low | 1920×1080 | 2187 | 1507 | 297.9 | 286.7 | 568.0 | 44 (70) | 101,459 | 54 | 60 |
| mobile-kingdom | 390×844 | 1562 | 1166 | 64.7 | 57.6 | 123.0 | 44 (70) | 101,459 | 52 | 58 |

- **Bundle (`v3-bundle.json`):** `/v3/` initial JS **587.6 KB gzip** (16 files; raw 1966.2 KB) — under the 600 KB budget; baselines A 260.5 KB, C 571.3 KB.
- **Structural budgets met:** high-tier calls ≤ 120 (report budget; official gate 150): 80 village, 115 sanctuary, 96 kingdom hero, 83 kingdom play; low-tier calls ≤ 70: 50 / 57 / 50 / 44 / 47 / 44; high-tier triangles ≤ 150k: max 123,485; textures ≤ 120: max 74; JS gzip ≤ 600 KB: 587.6 KB.
- **Frame times:** SwiftShader proxies under load average ~5.6; the kingdom hero (317.7 ms high / 193.7 ms low) is lighter than the village play view (636.6 ms high) because the village group is the active set there; mobile-kingdom low averages 64.7 ms (p50 57.6, p95 123.0).
- **Ready time:** `loadMs` 1.2–2.4 s; `readyMs` 4.76 s for high-1080 under SwiftShader (2.4 s load + three rendered frames at 1.6 fps ≈ 1.9 s) — over the 3 s target on the software rasterizer only; real-GPU ready time unverified.
- Zero console errors in every perf case.

---

## 6. Renders (`renders/m3-v3/`; lossless PNGs in `~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m3-v3/`)

- **Kingdom:** `kingdom-hero` (1920×1080 high, HUD), `kingdom-hero-nohud`, `kingdom-low`, `kingdom-med` (1280×720 medium `res=0.4`), `kingdom-hero-mobile` (390×844 DPR 2), `kingdom-play` (courtyard), `kingdom-gate` (inside the gateway, doors open), `kingdom-gust` (Banner Wind toast + banners lifting + doors opening), `kingdom-terrace` (standard + 14 banners + hall doors), `kingdom-bridge` (gorge bridge), `kingdom-atlas-prompt`, `kingdom-atlas` (Atlas Engine diorama focus + dialogue), `kingdom-forge` (Lantern Forge diorama focus), `kingdom-orrery` (Star Orrery diorama focus), `kingdom-lookout` (Journey Tower focus), `kingdom-herald`, `kingdom-hall`, `kingdom-standard`, `kingdom-mobile` (390×844 low, toast below badge), `kingdom-mobile-pavilion` (mobile Atlas focus).
- **Refreshed village / sanctuary (M2-V3.3 polish folded in):** `village-bench`, `village-play`, `village-low`, `village-med`, `village-mobile`; `sanctuary-hero`, `sanctuary-hero-nohud`, `sanctuary-play`, `sanctuary-rune`, `sanctuary-keeper`, `sanctuary-stair`, `sanctuary-low`, `sanctuary-med`, `sanctuary-mobile`.
- **Comparisons:** `compare-village.jpg` (A / C / M3 village benchmark), `compare-sanctuary.jpg` (M2 old pipeline / M3 sanctuary), `compare-kingdom.jpg` (A / C / M3 kingdom hero).
- **Gameplay video:** `m3-v3-gameplay.mp4` (1280×720, medium tier `res=0.5`, SwiftShader, 58 s): village walk/bell/Elder → stair vista → sanctuary rune/Keeper → gorge bridge → gate gust → courtyard → terrace → three pavilion focus views → lookout → herald → Kingdom hero → Sanctuary hero.
- **Data:** `perf.json`, `bundle.json`, `reviewer-rubric.md` (blind review).

---

## 7. Known limitations and open items

- Real-GPU FPS unverified; all frame times are SwiftShader proxies.
- Project copy is placeholder ("Project I — Atlas Engine", "Project II — Lantern Forge", "Project III — Star Orrery", hall/standard/lookout/herald lines) — real case-study notes will replace it.
- The kingdom play camera is a high diorama follow: near the gate the gate towers frame the foreground; the hall's rose window sits above the play frame and is seen in the hero and focus views.
- The gorge bridge parapets are stepped tilted segments (pixel-art style) rather than a smooth curve.
- The Journey Tower is a backdrop landmark (not walkable); the road "continues…" as placeholder.
- Audio (kingdom theme, gust SFX) is tested for state/recipes but not auditioned by ear.
- The M2-V3.3 polish items were folded in as listed in §1.2; the sanctuary base materials (paving, crystal, cliff, pines) and the village bridge/stream/guard-torch were reworked, not rebuilt from scratch.

---

## 8. Next steps

- Adam to review the PR and the blind-review scorecard; merge is the Captain's call after approval.
- Replace the placeholder project copy with real case-study notes when available.
- Optional follow-ups: walkable Journey Tower road, per-project diorama variants, real-GPU perf measurement.
