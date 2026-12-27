# PIXELVERSE — M2-V3 Report: Skill Sanctuary on the Art-First HD-2D Hybrid pipeline

**Directive:** Adam, 2026-12-27 (via Captain) — after approving M1-V3.2 (blind review 8.68, all targets met): open a PR for the approved benchmark (`m1-v3-art-first-hybrid` → `main`), then rebuild/re-skin **M2 Skill Sanctuary** on the approved V3 pipeline — V3 plates (sky/clouds/fore), toon-shaded Blender set with 64×64 albedo textures, painted tree billboards, V3 ground, V3 characters, constrained orbit camera, V3 HUD — keeping the M2 systems (height-aware nav, six runes + living effects, constellation, Keeper, blue-hour score, rune SFX, hero shot) and folding the remaining V3.2 polish items into this milestone's art pass. Branch `m2-v3-skill-sanctuary` off `m1-v3-art-first-hybrid` so the benchmark PR stays at `e63c3b9`; stacked PR for M2 based on `m1-v3-art-first-hybrid`; keep the V3 preview live; no merging.

**Status:** built, tested, rendered, pushed; stacked PR open (base `m1-v3-art-first-hybrid`); preview updated in place at the same public URL. No fresh blind review yet (not requested for this milestone; the M1-V3.2 review at 8.68 stands for the pipeline).

---

## 1. What shipped

### 1.1 Skill Sanctuary on the V3 pipeline (new route content under `/v3/`)

- **Handcrafted Blender set (`tools/blender/make_v3_set.py` → `public/models/v3/`):** nine new GLBs, toon-shaded with the existing 64×64 albedo textures (2 m UV tiles): `sanctuary_altar` (two-step dais, pedestal with rune inlays, top slab), `sanctuary_arch` (two 4.4 m pillars with rune glyphs, nine-segment arch ring, keystone, rubble), `sanctuary_hut` (round plaster hut, teal conical roof, door, two glowing windows, chimney), `sanctuary_rune_stone` (slate slab with cap, base, edge trims, glyph frame, base rocks), `sanctuary_lantern` (timber post, iron cage, `rune_glow` lamp), `sanctuary_spring` (stone basin, rim, spout, mossy rocks), `sanctuary_rim_stone` (terrace ring stone), `sanctuary_stair` (spiral stone stair, 8 arc segments + bridge onto the terrace, rail posts and rails, stone piers down to the terrain, landing at the foot), and `bridge` (low stone arch footbridge over the village stream, 2.7 m deck, low kerbs, end posts, arch ribs, bank rocks). New `rune_glow` material/texture (cyan emissive) and a shorter, dimmer `lamp_post`.
- **Merged into the V3 set (`src/game/v3/V3Set.tsx`):** all sanctuary placements and the bridge are merged by material into the same ~20 draw-call buckets as the village (the stair uses an explicit `y` = plateau height); `rune_glow` is an emissive cyan material; `window_glow` emissive lowered 0.72 → 0.55.
- **Sanctuary dynamics (`src/game/v3/V3Sanctuary.tsx`):** six rune glyph planes merged into one mesh with a per-vertex `aLit` attribute (pulsing unlit, bright when lit); the six living rune effects (light prism + three orbiting rays, five orbiting stones, three singing crystals + two expanding rings, weather bubble + cloud + rain, eight self-assembling golem blocks, gravity well + eight infalling motes) as instanced meshes with V3 palette; low-tier LOD merges the effects into one vertex-coloured mesh; altar crystal (rotating/pulsing octahedron + inner core, grows when woken); constellation "The Sanctuary Wakes" as six instanced octahedral stars + six box-beam links (vertex-coloured, bright when both ends lit) + a light beam when woken; spring water disc, scrolling waterfall plane and foam.
- **Layout (`src/game/v3/layout.ts`):** sanctuary placements (altar, arch, hut, spring, stair, 6 rune stones, 4 lanterns, 2 teal banners, 11 rim stones), bridge placement, 8 sanctuary trees + 3 bushes as painted billboards, sanctuary colliders, Keeper NPC (`keeper-sanctuary`), six rune interactables + Keeper + arch plaque, `V3_HERO_SANCTUARY` (M2's sanctuary framing lowered to `[30.5, 20.6, 20.5] → [44.5, 16.4, -0.5]`, fov 38 so the cloud sea stays in frame), `V3_CONSTELLATION` (an arc over the northern cloud sea at y 20.8–23.6, tuned to stay in frame from the V3 cameras), `V3_OCCLUDERS` (pavilion, inn, elder's house, tower, sanctuary hut, altar).
- **Height-aware navigation kept (`src/game/v3/layout.ts`, `SceneV3.tsx`):** the V3 route now uses the M2 nav system — `buildNavGrid` over the V3 colliders, `isWalkablePoint` for movement, `walkHeight` for ground height (village bridge, overlook deck, sanctuary stair), a 0.9 m step limit, and `findPath` for click-to-walk (waypoint following). The player can walk from the village green up the spiral stair to the plateau; the cliff is blocked.
- **Camera (`SceneV3.tsx`):** play camera pitch lowered to 0.2 rad (range 0.16–0.72) so the sky/cloud sea stays in frame; occlusion pull-in in front of tall volumes (fixes the pavilion roof filling the frame and hiding the traveler); plateau avoidance — when the default orbit would put the camera inside the cliff, it swings to the outward side of the plateau (the stair climb reads as a vista over the village); portrait distance ×1.12; three hero views (play → village benchmark → sanctuary) cycled by the HUD button / `B` / `?shot=benchmark|sanctuary`.
- **District, state, audio, HUD (`V3Game.tsx`, `V3HUD.tsx`, `v2/state.ts`, `v3.css`):** `runesLit`, `sanctuaryWoken`, `district`, `heroShot` in the V3 runtime; district detection switches the music theme (`origin-village` ↔ `sanctuary` blue-hour score, 66 BPM B minor); rune interaction lights the rune once, plays the `rune` SFX, toasts "… wakes — look up at the constellation." and opens the rune dialogue; at six runes the Sanctuary wakes ("The Sanctuary wakes — the constellation is complete."); Keeper and arch plaque dialogues; HUD title/subtitle switch to **Skill Sanctuary / Where the Runes Wake**, badge **M2-V3 · Skill Sanctuary · HD-2D Hybrid**, a "Runes n / 6 · Woken" chip in the sanctuary, view-cycle button (Benchmark view → Sanctuary view → Play view), `M1-V2` link (fixes the "0ompare" glyph), `?perf=1` overlay labelled M2-V3; blue-hour mood over the same V3 plates in the sanctuary (cooler sky/cloud filter, indigo haze, deeper vignette, extended cloud plate so the cloud sea fills the horizon behind the plateau).
- **V3 ground (`V3Terrain.tsx`):** plateau top restored to grass with a cobblestone terrace (the shared masks mark everything east of x = 35 as cliff rock); ground lighting `side` term clamped so the plateau is not thrown into violet shadow at x = 44; stream water in the terrain shader (scrolling water texture along the stream, foam at the banks, calmer 4 m tile); cobblestone terrace disc at the plateau.

### 1.2 V3.2 polish items folded into this art pass

| Reviewer item (Subagent 24) | What changed |
|---|---|
| Camera occlusion behind the pavilion + foreground clipping | Occluder pull-in for the pavilion, inn, elder's house, tower, sanctuary hut and altar; play pitch lowered to 0.2 so the herald is fully in frame; plateau avoidance on the stair. |
| Grass texture soft/blotchy + dense repetitive tufts | Grass repainted with crisp blade clusters and subtle dithered patches; tufts reduced 900 → 760 (high) / 420 / 180 and varied 0.55–1.6× scale; tuft tint calmed. |
| Elder's house roof flat orange slab | New terracotta shingle texture: 4 rows × 4 tiles per 2 m, per-tile tone variation, highlight top edge, deep shadow row, scalloped bottom. |
| Stream/bridge has no water | Water ribbon in the terrain shader (flowing, foam edges) + low stone arch footbridge model at the bridge crossing. |
| Tower brick soft + conical roof seam | Limestone repainted with crisp mortar, per-brick tone, highlight/shadow edges; cylindrical/lathe UVs now use integer tiles around the circumference so cone/shaft seams are continuous. |
| Pavilion roof hip seam + blue banner over the inn window | Seamless lathe/cyl UVs; `banner-inn` moved from (8.8, −1.8) to (10.6, −0.4) — clear of the inn's ground-floor window. |
| Herald's lantern pole bright/tall | Lamp post shortened (2.28 m), lantern scaled 0.82, `window_glow` emissive 0.72 → 0.55, bridge lamp light 7 → 5. |
| Play-view sky thin strip | Play pitch 0.27 → 0.2 rad; plate shift clamp keeps the sky/cloud sea in frame. |
| Mobile bottom third empty ground | Portrait camera kept at ×1.12 with the bridge and path in the foreground; the sanctuary mobile view shows the terrace, rune ring and cloud sea. |
| "Compare" glyph reads "0ompare" | Link label is now `M1-V2` (title "Compare with the M1-V2 experiments"). |
| Rock purple patches | `cliff_rock` tones warmed/desaturated; `rune_stone` repainted as slate grey-violet with cyan veins. |

---

## 2. Verification

| Check | Result | Evidence |
|---|---|---|
| TypeScript | clean | `npx tsc --noEmit` |
| Lint | 0 errors, 19 pre-existing warnings | `npm run lint` |
| Build | static export, 8 routes (`/`, `/v2`, `/v2/a`, `/v2/b`, `/v2/c`, `/v3`, …) | `npm run build` |
| Unit tests | **183/183** across 11 files (175 existing + 8 new in `tests/unit/v3sanctuary.test.ts`) | `npx vitest run` |
| E2E tests | **32/32** (29 existing + 3 new in `tests/e2e/v3.spec.ts`: village boot/walk/bell/Elder/view cycle; sanctuary runes → woken constellation + Keeper; mobile 390×844 USE/no overflow/toast below badge) | `npx playwright test` |
| Console errors | none in any capture, test or perf run | scripts + E2E |
| Public preview | updated in place, verified 200 + headless Chromium `ready=true`, zero errors | `pubcheck.mjs` |

---

## 3. Performance (SwiftShader software rasterizer — proxies only; real-GPU FPS unverified)

Measured on the shared device under moderate external CPU load (load average ≈ 6); treat frame times as ±20%.

| Case | Viewport | Ready | Asset load | Avg ms | p50 | p95 | Calls (main) | Tris | Tex | Geo |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| high-1080 (village play) | 1920×1080 | 3001 | 1656 | 492.4 | 483.9 | 978.7 | 81 (64) | 142,489 | 63 | 45 |
| medium-720 (`res=0.4`) | 1280×720 | 1578 | 1048 | 161.2 | 155.6 | 272.5 | 81 (64) | 140,281 | 63 | 45 |
| low-1080 | 1920×1080 | 1769 | 1137 | 246.4 | 240.7 | 518.7 | 44 (48) | 78,705 | 44 | 44 |
| low-720 (`res=0.4`) | 1280×720 | 1644 | 715 | 97.3 | 89.6 | 194.6 | 44 (48) | 78,705 | 44 | 44 |
| mobile-low | 390×844 | 1221 | 812 | 53.2 | 48.1 | 98.3 | 41 (48) | 78,633 | 41 | 41 |
| mobile-high | 390×844 | 1602 | 705 | 115.2 | 97.8 | 199.2 | 78 (64) | 142,417 | 60 | 43 |
| sanctuary-high | 1920×1080 | 2469 | 1942 | 355.3 | 331.6 | 714.5 | 90 (64) | 139,329 | 54 | 61 |
| sanctuary-low | 1920×1080 | 2213 | 1399 | 204.3 | 191.0 | 371.4 | 38 (48) | 74,353 | 35 | 37 |

| Budget | Target | M1-V3.2 | **M2-V3** | Met |
|---|---|---:|---:|---|
| High-tier draw calls | ≤ 120 | 79 | **81** (sanctuary 90) | Yes |
| Low-tier draw calls | ≤ 70 | 42 | **44** (sanctuary low 38) | Yes |
| Triangles | ≤ 150k | 124.7k | **142.5k** (low 78.7k) | Yes |
| Textures | ≤ 120 | 62 | **63** (low 44) | Yes |
| Initial JS gzip | ≤ 600 KB | 554.5 KB | **569.0 KB** (16 files; A 259.9 KB, C 569.1 KB) | Yes |
| Load to ready (high) | ≤ 3 s | 2.56 s | **3.00 s** (asset load 1.66 s; measured under shared-machine load) | At the limit |
| Mobile 390×844 low frame avg | ≤ 100 ms | 46.0 ms | **53.2 ms** (p50 48.1, p95 98.3) | Yes |

Village high-tier frame time rose from 370 ms (V3.2) to 492 ms: +3 point lights (11 vs 8, sanctuary altar/hut/spring), the bridge and sanctuary geometry in the merged buckets, and the shared-machine load. The sanctuary hero shot itself is 355 ms at high (90 calls, 139k tris) and 204 ms at low (38 calls).

---

## 4. Renders (`renders/m2-v3/`; lossless PNGs in `~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m2-v3/`)

| File | What it shows |
|---|---|
| `village-bench.png` | 1920×1080 village benchmark framing, HUD on (M2-V3 badge, Sanctuary view button) |
| `village-play.png` | 1920×1080 ordinary play view (bridge, stream water, herald in frame, sky strip) |
| `village-low.png`, `village-med.png` | Low tier 1920×1080 and medium tier 1280×720 |
| `village-mobile.png` | 390×844 village play view |
| `sanctuary-hero.png`, `sanctuary-hero-nohud.png` | 1920×1080 sanctuary hero framing (HUD on / off): arch, hut, altar crystal, rune stones, lanterns, banners, rim stones, trees, cloud sea, constellation |
| `sanctuary-woken.jpg` | Hero framing after all six runes: light beam, gold constellation, active rune effects, "Runes 6 / 6 · Woken" |
| `sanctuary-play.png` | Ordinary play view on the terrace (traveler, Keeper, rune ring, effects) |
| `sanctuary-rune.png`, `sanctuary-keeper.png` | Rune dialogue + toast; Keeper dialogue |
| `sanctuary-stair.png` | Mid-stair vista: the stone stair climbing the cliff, village below, plateau above |
| `sanctuary-mobile.jpg` | 390×844 sanctuary play view (Tap USE, USE button, runes chip) |
| `sanctuary-woken.png`, `mobile-sanctuary.png` | Low-tier captures written by the E2E suite (`tests/e2e/v3.spec.ts`) on every run |
| `sanctuary-low.png`, `sanctuary-med.png` | Sanctuary hero at low tier and medium tier |
| `compare-village.jpg` | A · C · M2-V3 village benchmark framing stacked |
| `compare-sanctuary.jpg` | M2 Skill Sanctuary on the old M1-R pipeline vs M2-V3 (before / after) |
| `m2-v3-gameplay.mp4` | 33.7 s normal gameplay recording (1280×720, medium tier, SwiftShader): village walk, bell, Elder, stair vista, rune dialogue, six runes, woken beam, sanctuary hero |
| `perf.json`, `bundle.json` | Perf table above and bundle sizes |

---

## 5. Known limitations and open items

- **No fresh blind review of M2-V3.** The M1-V3.2 blind review (Subagent 24, 8.68) covers the pipeline; the sanctuary and the polish pass have not been scored. A fresh review is the natural next step if Adam wants a score for M2-V3.
- **Real-GPU frame rate unverified** on this GPU-less device; `?perf=1` overlay and `docs/m1-v3-hardware-verification.md` remain the hardware path. High-tier ready time is at the 3 s budget under shared-machine load.
- **Sanctuary hero framing differs from M2's** (camera lowered from y 23.5 to 20.6) so the cloud sea stays in frame with the V3 plates; the M2 `SANCTUARY_HERO_SHOT` constant is untouched for the old pipeline.
- **Constellation height lowered** from y 27.5–31 to y 20.8–23.6 and moved over the northern cloud sea so it is visible from the V3 play and hero cameras (the M2 heights were above the top of the frame).
- **Stair camera:** on the stair the camera swings to the outward side of the plateau; the player can still be partly hidden by the cliff rim if they hug the inner edge of the stair.
- **Bridge in the village foreground:** the low stone bridge sits on the camera–player diagonal from the default play camera; it reads as a foreground element on desktop and fills the lower-middle on mobile portrait.
- **Rune stones are static slabs** in the merged set (the M2 pipeline bobbed them); the glyphs pulse/brighten and the six living effects float above them.
- **Blue-hour treatment is a CSS mood over the same V3 plates** (cooler sky/cloud filter, indigo haze, deeper vignette) plus cyan lights/emissives; there is no separate blue-hour sky plate.
- **Audio not auditioned by ear**; the sanctuary score and rune SFX are verified by construction and unit tests.
- **Rune, Keeper and arch copy is placeholder** (as in M2).
- **No AI-generated assets**; all plates, textures and models are code- or script-authored.

---

## 6. Next steps

1. Fresh independent blind review of M2-V3 (village polish + sanctuary) if Adam wants a score before production.
2. Hardware verification with `?perf=1` on a mid-range laptop and a phone (`docs/m1-v3-hardware-verification.md`).
3. Fold any review findings into the next art pass; keep M2's old pipeline branch (`m2-skill-sanctuary`, PR #2) untouched.
