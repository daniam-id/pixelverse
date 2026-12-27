# PIXELVERSE — M3-V3.1 Report: Project Kingdom Production Refinement

Companion to `reports/m3-v3-project-kingdom.md` (the first M3 pass). Everything here is on the same branch, `m3-v3-project-kingdom` (PR #5), on top of M3-V3's blind review (8.34, kingdom 7.9 — "another focused pass needed"). No new locations, no M4 scope, no merge.

## 1. What shipped

### 1.1 Project presentation system (`src/content/projects.ts`, `src/game/v3/V3HUD.tsx`, `src/game/v3/v3.css`)

- **Editable project data** in `src/content/projects.ts`: `PROJECTS` (id, order, name, kind, tagline, overview, problem, solution, technologies, outcomes, mediaCaption, action, links, `demonstration: true`) for `pavilion-atlas` (Atlas Engine — Project I · Map room), `pavilion-forge` (Lantern Forge — Project II · Light studio) and `pavilion-orrery` (Star Orrery — Project III · Clockwork sky); `getProject(id)`; `DEMO_NOTE` ("Demonstration case study — sample content until the real project notes are added.").
- **Reusable presentation panel** `V3ProjectPanel` (`data-testid="pv-project"`, `role="dialog"`, `aria-label="<order> — <name>"`): order · kind, name, tagline, a permanent **DEMONSTRATION CASE STUDY** chip + note, and labelled sections `overview`, `problem`, `solution`, `technologies` (chips), `outcomes` (✦ list), `media` ("Live miniature" badge + caption) and `links` (real anchors when `href` is added, otherwise "— to be linked"), footer signature-interaction button (`data-testid="pv-project-action"`) + "Press E or USE to try it", Close (`data-testid="pv-project-close"`, Esc).
- **Desktop:** parchment panel on the right (top 88 px, width `min(430px, 40vw)`, max-height `calc(100% - 112px)`, scrolls). **Mobile ≤ 720 px:** bottom sheet (`left/right 8px`, `max-height 56vh`), HUD prompt / hint / touch hint hidden, USE stays visible. Focus-visible outlines on panel controls.
- The old pavilion dialogue with the placeholder copy ("Placeholder project…", "project copy placeholder") is gone; the panel replaces it.
- State: `v2Runtime.project`, `projectPulse`, `projectPulseAt`; `v2OpenProject(id)`, `v2PulseProject(at)`; `v2CloseDialogue()` clears the project too; `getState()` adds `project`, `projectPulse`; `V3Game` exposes `__v3ProjectAction` / `__v3CloseProject`; Escape and teleport clear the inspection view.

### 1.2 Rebuilt dioramas (`src/game/v3/dioramas.tsx`, new; code removed from `V3Kingdom.tsx`)

Three hand-built toon miniatures with their own identity, motion and signature interaction. Each is batched into a single vertex-coloured mesh (+ small animated parts):

- **Atlas Engine** — plinth, map tower with teal roof, gold ribs, pennant, lit windows and a balcony ring, scroll shelf with books, armillary stand, chart table with parchment map, route dots, compass, scrolls, ink pot, quill and spyglass, mossy rocks; a translucent teal contour hologram of isles floats above the table; the armillary spins. *Interact → the hologram brightens and expands, the armillary whips round.*
- **Lantern Forge** — stone hearth with a framed mouth, stepped hood and chimney, ember geometry, anvil on a stump with horn, quench bucket, bellows, tool rack, lantern post with a hanging lantern, firewood and rocks; **signature interaction**: a hammer winds up and slams the anvil, 22 instanced octahedron sparks burst from the anvil, chimney embers keep rising; additive hearth + lantern glows.
- **Star Orrery** — navy plinth with brass dial ring and 12 ticks, turned brass column, gold sun with a bright core, navy half-disc starry arch (26 stars) with a brass rim, lectern with open book, small brass telescope on a tripod, constellation markers; four brass orbit rings (r 0.26/0.40/0.54/0.68) with five planets turning at their own speeds and tilts. *Interact → the rings flatten into one plane and the planets line up, then drift back.*
- Unfold: ease-out-back scale/rise as you approach (< 6.4 m), focus, or the kingdom hero shot; slow idle turn until focused; glow billboard under each.
- `dioramaSpot(p)` is the single source of the miniature position on the pavilion pedestal.

### 1.3 Camera occlusion + safe inspection framing (`src/game/v3/cameraSolver.ts`, new; `SceneV3.tsx`)

- **Reusable solver**: `segmentHitsBox` (slab test), `segmentBlocked`, `pointInBoxes`, `resolveOrbit(target, chest, yaw, pitch, dist, boxes, lim)` — tests the line from the traveler to the camera and from the target to the camera, rejects camera positions inside a volume, and searches pitch → yaw → distance for the lowest-penalty clear orbit inside the given limits.
- **`kingdomOccluders()`**: gate towers, gate arch beam, 10 curtain-wall segments, corner towers, the great hall (body + front bay, raised to the new podium), the three pavilions.
- **Kingdom play camera** now runs the default orbit through `resolveOrbit` (limits: yaw −0.42..0.18, pitch 0.5..1.08, dist 12..23) — the camera steps over the gate arch / pavilion roofs instead of hiding the traveler. Verified at (38, −31), (38, −28), (38, −33), (38, −27), (36, −31), (40, −31), (38, −36), (38, −40), (30.4, −31), (45.6, −31), (29.8, −37.8): the solver keeps the nominal orbit, and the player + compass rose are visible in every play capture (raycast in the M3-V3 review said the mosaic was hidden at (38, −31); it is now in the middle of the frame).
- **Inspection framing** (`inspectOccluders()`, `inspectView()`): a low three-quarter front view under the pavilion eave (pitch 0.18, dist 4.3, falling back to 4.0/4.6/4.9/5.4 and ±0.16/±0.26 yaw) that skips candidate positions near a torch, banner pole or pavilion post (< 2.0 m), rejects blocked lines, and never lifts the camera above the eave. The traveler is hidden during project inspection (`playerRt.current.visible = rt.project === null`).
- **Lookout** is a toast + panorama focus instead of a dialogue that covered the dais (the player stays visible). Focus fov support: `V2Focus.fov` (`f.fov ?? 38`).
- Torch positions moved off the orrery inspection corridor (`KINGDOM_TORCHES`: [31.6,−34.9]→[30.4,−34.4], [30.0,−41.0]→[30.4,−41.4]); the pavilion plaque moved to the side wall so it no longer sits in the front opening.

### 1.4 Environmental craftsmanship

- **Gorge bridge rebuilt** (`tools/blender/make_v3_set.py` → `kingdom_bridge.glb`, 4156 tris): continuous curved deck ribbon (limestone top, weathered-stone underside and sides), parapets with outer/inner faces and a limestone cap following the curve, five flared pilasters per side with caps and bases, end posts with gold orbs, arch spandrel walls with an intrados arch, a mossy soffit, 14 stone voussoirs per side, three buttress ribs per side, threshold slabs. The old tilted-slab bridge is gone.
- **Great hall elevated** (`kingdom_hall.glb`, 8296 tris): stepped stone podium (base course, podium, cap), a front flight of three steps with cheek walls and gold orbs; the whole hall (plinth, half-timbered walls, roof, corner towers, bay, chimney) is lifted 1.1 m onto it; a plaster gable wall now closes the bay front; **twelve-ray rose window**: stone back plate and outer ring, glowing amber glass disc, 12 gold spokes, 12 gold petal rings with glow panes, gold hub ring, boss and glowing core, stone frame, plus gable trim posts.
- **Torch model** (`kingdom_torch.glb`, 328 tris): stepped base, tapered shaft with a gold collar, flared iron basket with rim, glowing coals and four iron prongs; the flame billboards (0.78 × 1.2 + 2.2 × 2.4 halo) and the beacon halo are larger (halo 11 × 11, opacity 0.36 ± 0.1).
- **Compass-rose mosaic** (`V3Terrain.tsx` courtyard shader) redesigned as a real compass rose: mosaic band of alternating cream/teal blocks framed by gold rings and a dark curb; eight-point star with split gold and dark facets (N/E/S/W long, diagonals shorter), a minor ring of eight slender points, gold hub ring, teal inner, gold boss; per-tessera grain and joints. Radius 4.74 at (38, −31.65).
- **Banner atlas** four cells (crimson star, teal chevron, saffron compass, midnight crescent + stars); banner cells reassigned (gate 0, terrace flanks 2/3, hall doors 3, pavilions 1, lookout 2).
- **Hall + standard + lookout + herald copy** rewritten without placeholders; `KINGDOM_HERALD.placeholder` false; pavilion interactables no longer `placeholder`.
- Great hall occluders raised to the new podium.

### 1.5 Mobile portrait composition

- Kingdom **hero shot** on portrait recomposed: target `KINGDOM.x + 1.8, KINGDOM.y + 4.0, KINGDOM.z − 3.2`, k 1.72, fov 50 — the whole castle, the cliff, the bridge, the beacon and the sky sit in the narrow frame with no clipped architecture and no empty bottom third.
- Badge name hides ≤ 520 px (single-line badge), `v3-project` bottom sheet, panel bounds checked in E2E.
- Play camera on portrait: dist × 1.22, fov 50 (unchanged), with the new occlusion solver.

### 1.6 Startup readiness + performance

- Two-phase asset loading in `V3Set.tsx`: core (village + sanctuary) GLBs first → sets `v3AssetState.core` and renders; kingdom GLBs load right after → `v3AssetState.kingdom`. The ready signal fires after 3 frames once the core set is in, and only waits for the kingdom set when booting into `shot=kingdom`. Asset query bumped to `?v=36` (rebuilt GLBs).
- Result: high-1080 ready **3.98 s** (was 4.76 s), kingdom hero ready 4.45 s, mobile-low ready 1.87 s.

## 2. Verification

| Check | Result | Evidence |
|---|---|---|
| TypeScript | clean | `npx tsc --noEmit` |
| Lint | 0 errors, 22 pre-existing warnings | `npm run lint` |
| Build | static export, 8 routes | `npm run build` |
| Unit tests | **208/208** across 13 files (new `tests/unit/m3v31.test.ts`, 11 tests: segment/box tests, clear orbit, blocked orbit raises pitch, orbit clamps, kingdom occluder coverage, inspection framing for all three pavilions stays under the eave with a clear line, project data completeness/demonstration labelling/id look-up/link labels) | `npx vitest run` |
| E2E tests | **35/35** (`npx playwright test`; v3 spec updated: `pv-project` panel, sections, demonstration chip, action pulse, close, mobile panel bounds) | `npx playwright test` |
| Console errors | none in any capture, test, perf run | scripts + E2E |
| Preview | updated in place at https://lid-grows-extension-sofa.trycloudflare.com/v3/ | `pubcheck.mjs` |
| Blind review | see §3 | `renders/m3-v31/reviewer-rubric.md` |

## 3. Independent blind review of M3-V3.1 (Subagent 30, fresh, blind)

_Pending — filled in when the reviewer completes._

## 4. Performance (SwiftShader software rasterizer — proxies only; real-GPU FPS unverified)

`~/.capy/work/pvscratch/v3perf.mjs` (13 cases), no console errors anywhere:

| Case | ready ms | calls | triangles | textures | fps (proxy) |
|---|---:|---:|---:|---:|---:|
| high-1080 | 3980 | 80 | 123,485 | 69 | 2.3 |
| medium-720 | 2266 | 80 | 121,277 | 69 | 6.0 |
| low-1080 | 2264 | 50 | 113,593 | 48 | 3.6 |
| low-720 | 1811 | 50 | 113,593 | 48 | 8.6 |
| mobile-low | 1872 | 47 | 113,521 | 46 | 14.5 |
| mobile-high | 2259 | 77 | 123,413 | 67 | 8.6 |
| sanctuary-high | 3127 | 115 | 113,845 | 68 | 2.5 |
| sanctuary-low | 3267 | 56 | 111,875 | 48 | 3.7 |
| kingdom-high | 4453 | 115 | 131,359 | 60 | 2.9 |
| kingdom-low | 3424 | 67 | 118,637 | 42 | 5.1 |
| kingdom-play-high | 3296 | 83 | 109,361 | 74 | 2.1 |
| kingdom-play-low | 2853 | 43 | 108,067 | 54 | 3.2 |
| mobile-kingdom | 1550 | 45 | 110,203 | 51 | 14.3 |

Budgets: calls ≤ 120 high / ≤ 70 low (max 115 / 67), triangles ≤ 150k (max 131k), textures ≤ 120 (max 74), JS gzip ≤ 600 KB (**595.4 KB**, was 587.6), mobile-low frame 69 ms (≤ 100). SwiftShader frame times are software-rasterizer proxies; real-GPU FPS is unverified on this device.

## 5. Renders

`renders/m3-v31/` (JPEG) + lossless PNGs in `~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m3-v31/`: kingdom hero (high / no-HUD / medium / low / mobile), kingdom play (gate, gust, courtyard, terrace, hall, standard, herald, lookout, atlas, forge, orrery), the bridge, sanctuary + village refreshes, before/after compare sheets, perf + bundle JSON, gameplay recording `m3-v31-gameplay.mp4`.

## 6. Known limitations

- Real-GPU FPS unverified (SwiftShader proxies only).
- The project copy is demonstration content by design until real case studies are written into `src/content/projects.ts` (the panel says so on every pavilion).
- The great hall rose window sits above the play camera frame in the courtyard; it reads in the kingdom hero and the mobile hero.
- The lookout panorama keeps the dais low in the frame (telescope top and brazier flame visible), with Journey Tower and the cloud sea filling the view.
- Journey Tower remains a backdrop landmark; audio not auditioned by ear.
