# PIXELVERSE — M5 Report: the living world

Branch `m5-v3-living-world` off `main` (`90b7469`), PR #8. M4 is merged. This report covers what shipped, how it was verified, the measured budgets, the known limitations and the independent blind review.

## 1. What shipped

### 1.1 One clock (`src/game/v3/dayNight.ts`)

A ten-minute island day (`DAY_SECONDS = 600`) that starts at the approved golden hour. `dayState(clock)` interpolates a key table (golden → dusk → night → dawn → day → golden) into: phase, night factor, daylight factor (0..1, bright cool day), dawn factor (0..1, pink-lavender morning distinct from the amber dusk), glow, sun scale/tint, ambient scale, sky veil colour + opacity, fireflies, and the sun/moon direction. At clock 0 every value reproduces the M4 golden-hour look (night 0, daylight 0, dawn 0, veil 0, sun scale 1, ambient 1, sun tint white).

- Day (f 0.68–0.86): `night 0, daylight 1, glow 0.02–0.03, sunScale 1.16–1.18, ambientScale 1.14–1.16, sunTint #fffcf4, veil 0, fireflies 0`, sun high (elevation 0.74–0.78).
- Dawn (f 0.63): `night 0.26, daylight 0.15, dawn 1, glow 0.75, sunScale 0.82, ambientScale 0.9, sunTint #ffded4, veil #4e4274 at 0.14, fireflies 0.45` — pink and lighter than dusk (`night 0.42, sunTint #ffbe96, veil #3a2a5c at 0.22`).
- `lanternLevel(clock, x, z)` — 1 at golden hour, a wave from the windmill (`TIDE_ORIGIN`) to the shore across `TIDE_SPAN = 4.6 s` at dusk, 1.45 through the night, 0.55 at the dawn boundary, 0.15 through the day.
- `windowGlow(clock)` — 0.71 at golden hour, 2.2 at night (boosted so lit windows read through the night veil), 0.14 in daylight.
- `tideActive(clock)` (wave sweeping), `tideComplete(clock)` (true for 4 s once the wave reaches the farthest lamp), `phaseOf(frac)`, `PHASE_LABEL`, `parseClock(raw)` (`golden|dusk|night|dawn|day`, fraction, or seconds), `normalizeClock`.
- `?clock=` and `?clockrate=` boot params; `window.__pixelverse.setClock()`.

### 1.2 The world follows the clock (`SceneV3.tsx`, `V3Foliage.tsx`, `V3Set.tsx`)

- `V3Lights` now modulates the sun (position from `sunDir`, colour/intensity from the mood × night, then pulled toward a cool white sun by `daylight` and a pink sun by `dawn`), fill, hemisphere, ambient, fog colour (toward a pale blue day fog / pink dawn fog) and every point light (`lanternLevel`), plus the window emissive (`v3GlowState.window`) and `sharedUniforms.uNight`.
- Day and dawn sky: `PlateDriver` sets `--dn-night`, `--dn-day` and `--dn-dawn` on the stage; two `.v3-skywash` layers (a blue day wash and a pink-lavender dawn wash, z-index 1, above the plates and below the canvas) tint the sky and the gap above the terrain, and `.v3-plate` gets a `--dn-day`/`--dn-dawn`-driven filter (day: brighter, −22 % saturation, −12° hue; dawn: −24° hue, −8 % saturation) so the golden plates read as a cool blue day or a pink morning.
- Fireflies (`V3Foliage`) read `uNight`: they rise and brighten after dark.
- A `.v3-veil` overlay tints the sky plates and scene with the night veil colour/opacity.
- NPC night schedules: the Elder, Child, Innkeeper and Herald walk to their night spots as the light fades; the Night Stranger appears only after dark (`nightOnly`). Prompts follow the NPCs (`v3NpcPos`).
- Clock advance in the frame loop (`rt.clock = (rt.clock + dt * rt.clockRate) % DAY_SECONDS`), frozen when `?t=` pins time.

### 1.3 The Lantern Tide and the Beacon path

- At dusk in the village the first time, once the wave has reached the farthest lamp (`tideComplete`, clock ≥ 76.6 s): `lantern-tide` discovery, the `lantern-tide` chime; the lamps themselves light in a wave from the windmill across `TIDE_SPAN = 4.6 s`.
- At night, within 6.5 m of the lookout while the Journey Tower beacon sweeps past (`beaconPassing()`, 4 s window every 12 s): `beacon-path` discovery and `BeaconPath` (12 glowing stones) fades in, descending from the lookout dais across the west courtyard — visible in the kingdom play camera and the hero shot.

### 1.4 Keepsakes, discoveries, threads, chests, fast travel, secrets

- `src/content/keepsakes.ts` — 10 keepsakes (bell-clapper, rune-light, keeper-lens, kingdom-banner, gorge-stone, cloud-feather, project-blueprint, travelers-journal, star-chart, lantern-wick), each with where/how/body/glyph.
- `src/content/discoveries.ts` — 14 discoveries tied to places and actions.
- `src/content/threads.ts` — 4 threads (Find the Keeper, Wake the Sanctuary, The Keeper's Song, See what the Kingdom has built) with `threadProgress` read from world facts; they never gate or fail.
- `src/game/v3/journal.ts` — the runtime layer: `WAYSTONES` (4, one per district, unlocked on first visit via `v2VisitDistrict`), `CHESTS` (5, one keepsake each, `all-chests` discovery), `CRYSTALS` + `CRYSTAL_ORDER` (Keeper's Song → `crystalSolved`, `musicBox`, `sanctuary-song` + `music-box` discoveries), `SKY_GARDEN`, `NIGHT_STRANGER`, `grantKeepsake`, `discover`, `openChest`, `touchCrystal`, `travelToWaystone`, `journalState` (includes `crystalFound` once any crystal is touched, so the `find-crystals` thread step ticks before the song is solved), `allThreadProgress`, `JOURNAL_TOTALS`. The Sanctuary Keeper's dialogue now hints at the three song-crystals behind the hut and the constellation order.
- `src/game/v3/V3Living.tsx` — procedural set pieces merged into a handful of meshes: waystones (plinth + pillar + cap, a teal carved band, 4 rune octahedrons, merged ground rings), sky-garden (merged blossom tree with vertex colours and flat face normals + merged flowers), crystals (stone pedestal + 3 octahedrons + glow sprites + merged ground rings), beacon path (merged discs + glow sprites at medium/high; low tier keeps a merged additive halo layer). Low tier skips the additive rings/sprites except the beacon halos.
- `src/game/v3/layout.ts` — chest, waystone, crystal and stranger interactables; `nightOnly`; live NPC positions; five chest placements in `V3_PLACEMENTS` (grouped by district prefix so the sanctuary/kingdom sets cull correctly).
- `src/game/v2/state.ts` — runtime fields and setters for the clock, keepsakes, discoveries, chests, waystones, visited districts, meetings, crystals, music box, pavilions, lantern colour.

### 1.5 The Journal and the HUD (`V3Journal.tsx`, `v3journal.css`, `V3HUD.tsx`, `V3Game.tsx`, `input.ts`)

- The Journal opens on `J`, the HUD Journal button, or touching a waystone (opens the Travel tab). Tabs: Keepsakes (held entries with glyph/where/body; unheld with a hint), Discoveries (found with note; unfound with where), Threads (steps ticked from world facts), Travel (waystones with Travel buttons; locked ones disabled). Dialog semantics, focus on Close, Tab trap, Esc, `Field journal ↗` link.
- HUD: clock chip (phase dot, phase label, day bar), Journal button with a badge counting keepsakes + discoveries found since the Journal was last opened (clears on open), `M5-V3` badge, hint line mentions `J`, help panel lists Journal and links the field journal.
- `V3Game`: `?clock=`, `?clockrate=`, `?reduced=`, `setClock`, `setCamera` (debug hook for capture framing), `openJournal`, `closeJournal`, `getState()` additions (clock, clockRate, phase, night, keepsakes, discoveries, chestsOpened, waystones, visited, crystalSeq, crystalSolved, skyGardenFound, beaconPathFound, lanternTideSeen, bellAtDusk, metElder, metKeeper, metHerald, metStranger, musicBox, pavilionsInspected, journalOpen, reduced), `audioState().nightMix`.
- `V3Game` polls the clock every 400 ms and calls `audio.setNightMix(dayState(clock).night)`.

### 1.6 The Atlas field journal (`app/atlas/journal/page.tsx`)

A static page (no JS needed) with the kicker "Field journal", h1 "What the island keeps.", the demonstration-content band, and all 10 keepsakes, 14 discoveries and 4 threads from the same typed content. Linked from the Atlas cover ("Open the field journal →"), the top nav, the footer and the in-game Journal. `AtlasSpread`/`AtlasMap` accept `journal` (lights the road spot).

### 1.7 Audio (`src/game/audio/*`)

- Eight new SFX recipes: `keepsake`, `discovery`, `waystone`, `crystal-a`, `crystal-b`, `crystal-c`, `music-box`, `lantern-tide` (`SFX_IDS` 12 → 20; the existing `chest-open` is reused for chests). The brief said "nine"; the diff adds eight new recipes plus the reused chest cue.
- `NightLayer` — a slow warm pad progression (Dmaj9 · Bm7 · Gmaj7 · A6) with soft lantern bells that fades in with the night mix.
- `MusicPlayer.setNightMix` — slides each instrument bus toward its night level (`NIGHT_INSTRUMENT_FACTOR`: flute 0.42, shaker 0.32, frame drum 0.55, pad 1.38, harpHigh 1.22, sparkle 1.35).
- `AmbientPlayer.setNightMix` — birds quiet down, evening insects come forward.
- `AudioEngine.setNightMix` / `getNightMix`, `getState().nightMix`; `SfxId` deduplicated in `GameSystems.tsx`.

### 1.8 Accessibility

- `prefers-reduced-motion` or `?reduced=1` → `sharedUniforms.uReduced = 1`: grass tufts, pollen drift, fireflies and tree sway all multiply by `(1 − uReduced)` (fully still), slowed sanctuary/kingdom motion, reduced grain, static sky plates (no parallax transform), reduced particles; the Journal scrim drops its blur.
- Keyboard: `J` toggles the Journal, focus lands on Close, Tab stays inside, Esc closes; visible focus rings.
- AA contrast on the parchment sheet (ink `#2b2118` on parchment `#f3e6c9`/`#f9f0da`, sepia `#6b4f2f`, wax `#93302a`).
- Mobile 390×844: clock chip and Journal button fit the portrait HUD, the journal sheet fits the viewport, the four tabs fit one row with no horizontal overflow (the phase suffix of the kicker is hidden on mobile), asserted in the E2E test.

### 1.9 Budget work

- Audio engine is a lazy chunk (dynamic `import('@/game/audio')` on the first gesture).
- `V3Kingdom` and `V3Sanctuary` are `React.lazy` chunks mounted by `useDistrictNear` (district, hero shot, or within 34 m / 30 m).
- The Journal is a `next/dynamic` chunk.
- Living-world meshes are merged; low tier skips additive glow rings/sprites.

## 2. Verification

| Check | Result |
|---|---|
| `npx tsc --noEmit` | clean |
| `npm run lint` | 0 errors / 26 warnings (same as the M4 baseline) |
| `npm run build` | 16 static routes (adds `/atlas/journal`) |
| `npx vitest run` | **244/244** (16 files; new `tests/unit/m5living.test.ts`, 24 tests) |
| `npx playwright test` | **53/53** (44 existing + 9 new `tests/e2e/m5.spec.ts`) |
| `node scripts/measure-bundle.mjs` | game `/v3/` **585.2 KB gzip** (20 files, hard 600), returning 582.7 KB (19 files); Atlas `/atlas/` **137.2 KB gzip** (7 files), worst Atlas route `/atlas/projects/` 139.2 KB (8 files), no Three.js, hard 150 |
| Console errors | 0 on every capture, probe and E2E flow |
| Preview | https://lid-grows-extension-sofa.trycloudflare.com — `/v3/`, `/atlas/`, `/atlas/journal/`, `/atlas/og-card.png` all 200 |

Unit tests (`tests/unit/m5living.test.ts`): golden-hour values, phase walk, deep night, day brightness/coolness and dawn-vs-dusk separation, continuity across the day and wrap, sun orbit, `parseClock`; Lantern Tide wave order and levels, `tideComplete` window; content counts and shapes (8–12 keepsakes, 10–15 discoveries, 3–4 threads, 4–5 chests); journal runtime (keepsake/discovery once, chest + all-chests, crystal order reset/solve/music box, `find-crystals` ticking on first touch, waystone unlock + fast travel, thread progress); world placement (interactable kinds, walkable + nearest at every chest/waystone/crystal, night-only stranger, NPC night spots, chest set groups); audio (night instrument factors, `setNightMix` clamp).

E2E (`tests/e2e/m5.spec.ts`): day/night clock chip + night stranger + bell at dusk + Lantern Tide (discovery fires at wave completion, clock 77.2 s); chest keepsake + `J` Journal + tabs + waystone fast travel; Keeper's Song crystals + sanctuary chest + Keeper thread (dialogue hints at the song-crystals) + sky-garden; night kingdom + beacon path + courtyard chest + pavilion thread; reduced motion static sky + keyboard Journal; audio night mix follows the clock; mobile 390×844 clock chip + Journal (tabs fit with no horizontal overflow); Atlas field journal page; Atlas cover link.

## 3. Performance and bundle (measured)

| Item | Budget | Measured | Verdict |
|---|---|---|---|
| Game route JS, all chunks on a first visit | ≤ 600 KB gzip | **585.2 KB** (20 files) | within (14.8 KB headroom) |
| Game route without the opening chunk | — | 582.7 KB (19 files) | — |
| Atlas route JS | ≤ 150 KB gzip, no Three.js | **137.2 KB** cover (7 files) · 139.2 KB worst route `/atlas/projects/` (8 files), no `WebGLRenderer` | within |
| Headroom target (gradual −10 %) | 540 KB / 135 KB | 585.2 / 137.2–139.2 | above target; hard limits unchanged |
| Draw calls `calls` (high) | ≤ 120 | village 77 · sanctuary 109 · kingdom 91 · beacon path 87 | within |
| Draw calls `calls` (low) | ≤ 70 | village 48 · sanctuary 63 · kingdom 48 | within |
| Triangles | ≤ 150 000 | max 136 401 (high sanctuary) | within |
| Textures | ≤ 120 | max 79 (high kingdom) | within |
| Mobile-low frame time (SwiftShader) | ≤ 100 ms | 77.4 ms avg / 183.2 p95 | within (proxy) |

`renders/m5/perf.json`, `renders/m5/bundle.json`. All frame times are SwiftShader proxies on a shared device; real-GPU frame rate remains unverified.

## 4. Known limitations

- Real-GPU FPS is unverified (SwiftShader only); audio has not been auditioned by ear (evaluation by construction and signal analysis).
- The night sky is the golden-hour sky plate under a dark veil rather than a separate moonlit plate; the night reads as a deep blue evening with lit windows and lanterns.
- The sky-garden tree is a low-poly blossom tree (merged faceted icosahedrons) next to the pixel-art pines; the crystals and waystones are procedural shapes with plinths, bands and glow sprites rather than pixel-textured props.
- The night sky is the golden-hour plate under a dark veil (no stars); the NightLayer pad is a 24 s four-chord loop; fireflies are subtle (3–4 px specks, 8 at low tier).
- The beacon path stones are visual only (not walkable) and are framed in the kingdom play camera at the lookout, not in the lookout panorama.
- The Journal is session state (no persistence across reloads), like the rest of the V3 runtime.
- The field journal page is demonstration content, labelled as such.

## 5. Independent blind review and the follow-up fixes

**Reviewer:** Subagent 33 — fresh, blind (no access to the build notes or this report), 105 turns, on-device. Rubric: `renders/m5/reviewer-rubric.md` (also `~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m5/reviewer-rubric.md`). Reviewed head `22e8266`.

### 5.1 Scorecard

| Criterion | M4 | **M5** | Δ |
|---|---|---|---|
| Material craftsmanship | 8.4 | **8.3** | −0.1 |
| Architectural detail | 8.4 | **8.4** | 0 |
| Composition | 8.5 | **8.4** | −0.1 |
| Character integration | 8.5 | **8.6** | +0.1 |
| Atmospheric depth | 8.9 | **8.9** | 0 |
| Original artistic identity | 9.0 | **9.0** | 0 |
| Gameplay appearance / cohesion | 8.6 | **8.7** | +0.1 |
| Overall premium feel | 8.5 | **8.5** | 0 |
| Would a player stop and admire it? | 8.8 | **8.8** | 0 |
| **Overall** | **8.62** | **8.62** | 0.00 |

M5 additions: L1 Day/night & Lantern Tide **8.0** · L2 Journal & field journal **9.0** · L3 Secrets & places **8.0** · L4 Audio design **8.7** · L5 Accessibility & mobile **8.3** (average 8.40).

**Verdict: approve with minor fixes.** Targets met: overall ≥ 8.5 (8.62), no category < 8 (min 8.3), premium ≥ 8.5 (8.5), living world reads as one cohesive addition, no golden-hour regression (Atlas cover MAD 0.62; golden-hour lights at 1.0), static sky in reduced motion, keyboard Journal with focus trap, AA contrast (HUD 9.4–14.6:1, journal/atlas 5.1–13.9:1), mobile 390×844 fits, budgets (game 584.6 ≤ 600 KB, Atlas 139.2 ≤ 150 KB with no Three.js, draw calls 76/107/90 high and 49/62/48 low, triangles ≤ 136 k, textures ≤ 81), zero console errors. Not met: "no foliage sway" in reduced motion (grass/pollen had no `uReduced`; trees/fireflies only 85 % reduced); headroom targets (540 / 135 KB, non-hard); the brief's "nine new SFX recipes" vs eight in the diff.

### 5.2 Defects raised and what was done

| # | Severity | Finding | Fix in this branch |
|---|---|---|---|
| M1 | Major | "Day" does not read as day; "Dawn" barely differs from dusk (day vs golden MAD 7.2 capture / 10.0 live; dawn vs dusk MAD 8.6 / 13.0) | `dayNight.ts`: new `daylight` and `dawn` factors in the key table; day keys `sunScale 1.16–1.18, ambientScale 1.14–1.16, sunTint #fffcf4, glow 0.02–0.03, elevation 0.74–0.78`; dawn key `night 0.26, glow 0.75, sunScale 0.82, ambientScale 0.9, sunTint #ffded4, veil #4e4274 @ 0.14, elevation 0.16` (lighter and pinker than dusk's `night 0.42, #ffbe96, #3a2a5c @ 0.22`); `lanternLevel` 0.15 in daylight; `windowGlow` 0.14 in daylight and 2.2 at night. `SceneV3.tsx`: sun/fog pulled toward cool day and pink dawn colours; `PlateDriver` sets `--dn-day`/`--dn-dawn`; two `.v3-skywash` layers (blue day, pink-lavender dawn) above the plates and below the canvas; `.v3-plate` filter driven by both variables. |
| m1 | Minor | Reduced motion does not stop grass/pollen sway; trees/fireflies 85 % | `V3Foliage.tsx`: `uReduced` wired into `TUFT_VERT`, the pollen shader and the firefly sway; `V3Trees.tsx`: `(1 − uReduced)` — all fully still when reduced. |
| m2 | Minor | New props plainer than the world | `V3Living.tsx`: waystones get a plinth + carved teal band; crystals get a stone pedestal + glow sprites; the sky-garden tree gets flat face normals (faceted low-poly canopy); the beacon path keeps a merged additive halo layer at low tier. |
| m3 | Minor | Mobile Journal tabs overflow 22 px; kicker truncated | `v3journal.css`: tighter mobile tabs (10 px, 0 5 px padding, 3 px gap, 8.5 px count), kicker phase suffix hidden on mobile; E2E asserts `scrollWidth − clientWidth ≤ 1`. |
| m4 | Minor | No in-world hint for the crystal puzzle; `find-crystals` only ticked on solve | Sanctuary Keeper dialogue now names the three song-crystals behind the hut and the constellation order; `JournalState.crystalFound` ticks `find-crystals` once any crystal is touched (`solve-song` still needs the full order). |
| m5 | Minor | Lantern Tide discovery fired at wave start while lamps were still at base | `tideComplete(clock)` (true for 4 s once the wave reaches the farthest lamp); the discovery + chime fire on completion; E2E sets clock 77.2 s. |
| m6 | Minor | Set-piece captures underrepresent the features | Capture script reframed: waystone from (2.9, 4.5), crystals from (57.0, −3.0), sky-garden with the camera swung to π/4 + 0.36, beacon path with the camera at π/4 − 0.36 (low tier, showing the new halos); mobile Atlas captured as viewport shots (top + threads) instead of a stitched full page. `setCamera` debug hook added for framing. |
| p1 | Polish | Night sky is a darkened golden plate; no stars | Not changed (documented limitation; the reviewer scored night atmosphere 8.9). |
| p2 | Polish | HUD Journal badge was a running total | Badge now counts keepsakes + discoveries found since the Journal was last opened and clears on open (`V3Game` `journalSeen`, `V3HUD` `journalNew`). |
| p3 | Polish | Headroom targets not met | Tracked in `docs/backlog.md`; hard limits unchanged. |
| p4 | Polish | Brief said nine new SFX recipes, diff adds eight | Corrected in this report, `docs/decisions.md`, `docs/quality-gates.md` and the PR: eight new recipes (`SFX_IDS` 12 → 20) plus the reused `chest-open`. |
| p5 | Polish | NightLayer is a 24 s four-chord loop | Not changed (documented). |
| p6 | Polish | Fireflies subtle | Not changed (documented). |
| p7 | Polish | Night windows dimmed by the DOM veil | `windowGlow` night raised 1.6 → 2.2 so lit windows read through the 0.58 veil. |

### 5.3 Re-verification after the fixes

All checks were re-run on the fixed tree (see §2 and §3 for the final numbers): `npx tsc --noEmit` clean; `npm run lint` 0 errors / 26 warnings; `npm run build` 16 static routes; `npx vitest run` **244/244** (24 in `m5living.test.ts`, including new day/dawn separation and `tideComplete` tests); `npx playwright test` **53/53**; bundle game **585.2 KB** / returning 582.7 KB, Atlas **139.2 KB**; perf re-measured (draw calls, triangles, textures, mobile-low frame time — §3); renders recaptured in `renders/m5/`; preview re-synced in place; zero console errors.

Day/dawn separation after the fix (reviewer's own metric, MAD on 1440×900 captures, % of pixels differing by > 16):

| Pair | Before | After |
|---|---|---|
| Day vs golden hour | MAD 7.24 · 15.6 % > 16 | **MAD 14.25 · 41.4 % > 16** |
| Dawn vs dusk | MAD 8.63 · 17.1 % > 16 | **MAD 16.24 · 41.2 % > 16** |
| Day vs dusk | — | MAD 32.63 · 81.3 % > 16 |
| Dawn vs golden hour | — | MAD 14.85 · 46.3 % > 16 |

Day now reads as a bright blue-sky day (blue sky wash, cool white sun, pale blue fog, windows and lanterns nearly out); dawn reads as a pink-lavender morning (pink wash, pink sun and fog, lighter than dusk, windows dimmer than at dusk); dusk stays amber and darker; golden hour is unchanged (`dayState(0)` values identical, `renders/m5/golden-village.jpg` recaptured).

Recaptured evidence in `renders/m5/`: `golden-village`, `dusk-lantern-tide`, `dusk-village`, `night-village`, `dawn-village`, `day-village`, `night-kingdom`, `dusk-kingdom`, `night-sanctuary`, `reduced-night`, `night-stranger`, `beacon-path` (high tier, camera swung to the path), `beacon-path-low` (low tier halos), `beacon-path-panorama`, `sky-garden` (medium tier, camera swung to the garden), `waystone-village` (stone beside the player), `crystals` (medium tier, all three crystals + pedestals), `journal-*`, `atlas-*`, `atlas-journal-mobile` + `atlas-journal-mobile-2` (viewport shots, no stitching), `mobile-journal` (from the E2E run).
