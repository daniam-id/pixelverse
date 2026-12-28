# PIXELVERSE — M6 QA blind review

**Reviewed:** 2026-12-28 · branch `m6-v3-qa` · head `2fc50cc` · build served at `http://127.0.0.1:4399` (same build as the public preview).

## §0 Materials and method

- **Blind constraints honoured.** I did not open `reports/`, `docs/decisions.md`, `docs/backlog.md`, `docs/quality-gates.md`, `docs/m1-v3-hardware-verification.md`, `renders/m5/reviewer-rubric.md`, `renders/m6/reviewer-rubric.md` (written fresh here), or anything under the Captain's artifacts. The worktree already had modifications to `docs/decisions.md` and `reports/m6-v3-qa.md`; I left them untouched and unread.
- **Materials inspected.** `renders/m6/renders/*.jpg` (26 rendered captures; note the directory contains JPGs, not PNGs), `renders/m6/mobile-*.png`, `perf.json`, `memory-soak.json`, `visual-regression.json`, `bundle.json`, `diffs/`; approved M5 baselines `renders/m5/*.jpg` and lossless originals `m5/*.png` (scratch, not committed); lossless M6 captures and A/B/recheck images under `m6/` (scratch, not committed); source under `src/`, `app/`, `tests/`, `scripts/`, `docs/content-intake.md`.
- **Live verification.** Headless Chromium 1260 (`~/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`) with SwiftShader flags, via `playwright-core`; `axe-core` 4.14.1. Viewports: 1440×900 desktop; 390×844 portrait and 844×390 landscape mobile (`isMobile: true, hasTouch: true`, DPR 2). Boot query: `/v3/?quality=low&intro=0&clockrate=0` unless noted. Scratch scripts and raw reports are under `review-m6/` (scratch, not committed) (`desktop-report.json`, `mobile-report.json`, `perf-live.json`, etc.).
- **Checks run.** Live axe on play, Journal, Help, Atlas overlay (all five rooms), every static Atlas page, and the in-game project panel; keyboard/skip-link/focus-trap pass; canvas role/label/description; reduced motion (`prefers-reduced-motion: reduce`, `?reduced=1`, `?reduced=0`); manual contrast computation for gradient-backed text; mobile layout/controls; live draw calls/triangles at village/sanctuary/kingdom on high/medium/low; `?shot=benchmark` sequential timing; `?perf=1` overlay; independent bundle gzip measurement; unit tests (`npx vitest run`); visual A/B recomputation; content-readiness source audit.
- **Caveat.** SwiftShader frame rates are software-rasterizer proxies, not real-GPU FPS. Draw calls/triangles and load timings are meaningful; FPS numbers are not.

## §1 Scorecard

### 1.1 Whole-product criteria (0–10, one decimal)

| Criterion | M5 blind | M6 | Δ | Evidence / note |
|---|---:|---:|---:|---|
| Material craftsmanship | 8.3 | 8.3 | 0.0 | Consistent handcrafted textures, models, parchment UI, pixel type. Low-tier simplification (merged waystone runes, skipped pedestals/rune hearts/waterfall lip) is a deliberate trade-off; high tier retains detail. |
| Architectural detail | 8.4 | 8.4 | 0.0 | Village, Sanctuary, Kingdom, Journey Tower, gatehouse, pavilions and cliff stair remain distinct and readable; no M6 regression. |
| Composition | 8.4 | 8.4 | 0.0 | Hero shots and layered sky/cloud plates are strong. The `sky-garden` capture has a cliff wall dominating the left half, but A/B shows this is capture camera framing, not a build regression. |
| Character integration | 8.6 | 8.6 | 0.0 | Sprites, NPC day/night schedule, traveler lantern and animations sit convincingly in the 3D set. |
| Atmospheric depth | 8.9 | 8.9 | 0.0 | Day/night cycle, fog, cloud sea, lantern tide, beacon sweep, post-processing and audio remain the strongest layer. |
| Original artistic identity | 9.0 | 9.0 | 0.0 | HD-2D pixel diorama + parchment Atlas + pixel typography is distinctive and coherent across game and Atlas. |
| Gameplay appearance / cohesion | 8.7 | 8.6 | -0.1 | HUD, Journal, Help and Atlas overlay are cohesive. Project panel headings are low-contrast and the panel cuts off at Media at 1440×900, slightly weakening the case-study presentation. |
| Overall premium feel | 8.5 | 8.4 | -0.1 | Visually premium; accessibility/QA gaps (project-panel axe violations, Atlas numeral contrast, Help focus escape, 34px mobile HUD targets) slightly undercut the finish. |
| Would a player stop and admire it? | 8.8 | 8.8 | 0.0 | Yes — village golden hour, Sanctuary blue hour, Kingdom sunset, night lanterns and beacon are genuinely memorable. |
| **Overall average** | **8.62** | **8.6** | **-0.02** | Whole-product visual quality is effectively unchanged from M5; M6 is a QA pass, not a visual overhaul. |

### 1.2 M6 QA criteria (0–10)

| Criterion | Score | Summary |
|---|---:|---|
| Accessibility | 7.3 | Strong baseline: axe 0 on play/Journal/Help/Atlas overlay/all Atlas rooms; skip links, canvas description, Journal/Atlas focus traps, reduced motion all work. Fails on project-panel axe (4 violations), Atlas overlay numeral contrast, and Help focus trap. |
| Mobile | 8.7 | 390×844 and 844×390 pass overflow/overlap checks; joystick, tap-to-move, camera drag, USE, Journal/Help/Atlas fit all work. Minor: 34px HUD targets and pinch-to-zoom is promised but not implemented. |
| Performance | 8.8 | All draw-call/triangle budgets pass live and in `perf.json`; benchmark 2.8–3.2 s sequential; bundle within hard limits; 600 s memory soak bounded. Headroom is tight (game 586/600 KB, high Sanctuary 139/150 calls, low Sanctuary 69/70). |
| Visual regression | 8.0 | No product regression: A/B deterministic M5 vs M6 matches closely and diffs are animation phase/low-tier simplification. The primary capture set has 4 fails/8 reviews because the capture camera target differs from the approved M5 baseline; the recheck section is misleading. |
| Content readiness | 7.6 | Every sample section is labelled Demonstration content; no fabricated personal claims or links; `docs/content-intake.md` covers the fields Adam must supply. Flags are not wired for Skills, field journal or the in-game Atlas overlay, so labels cannot disappear as documented. |
| Functional correctness | 8.1 | Boot, WASD, click-to-move, interact, dialogue, Journal tabs, Help, Atlas overlay rooms, project panel/action, travel and Esc all work; 254 unit tests pass; zero console errors. Modal stacking, focus management and pinch are the main gaps. |
| **QA average** | **8.1** | |

### 1.3 Acceptance verdicts against the M6 brief

| Acceptance criterion | Target | Evidence | Verdict |
|---|---|---|---|
| Axe 0 violations | 0 on game (play, Journal, Help, Atlas overlay) and every Atlas room | 0 violations on all 16 checked surfaces (play, Journal, Help, Atlas overlay ×5 rooms, static Atlas ×7 pages). **4 violations on the in-game project panel**: `aria-allowed-role` (minor), `color-contrast` (serious), `label-content-name-mismatch` (serious), `scrollable-region-focusable` (serious). | **Fail** (project panel) |
| Contrast ≥4.5:1 | HUD/Atlas text | HUD, Journal, Help and static Atlas pass manual checks. **Fail:** project panel `.v3-project-order` and section `h3` are 4.21:1 (`#8a6a2c` on `#f6ead0`); in-game Atlas nav numerals are 1.88–2.34:1 (`#c1902f` on parchment gradient; axe marks incomplete due gradient). | **Fail** |
| Keyboard reachable with visible focus | Skip links, focus traps, Esc | v3 skip link visible at top 12px → `/atlas/`; Atlas skip link visible at top 12px → `#atlas-main`; Journal and Atlas overlay trap focus; Esc closes. **Gaps:** Help (`aria-modal="true"`) has no focus trap and Tab escapes to BODY; project panel leaves focus on BODY and its scrollable body is not focusable; modals can stack. | **Partial** |
| Reduced motion respected | `prefers-reduced-motion` and `?reduced=1` | `state.reduced`/`data-reduced` true; plate transforms `none`; prompt/toast/dialogue `animation-name: none`; `?reduced=0` overrides OS reduce to false; `?reduced=1` forces true. | **Pass** |
| Mobile 390×844 + landscape with joystick/tap/camera/USE, no overlap | Both viewports | No horizontal overflow, off-screen elements or HUD overlaps. Joystick moved 6.74/1.24 units; tap-to-move 2.35/0.75; camera drag 0.36 rad; USE rang bell; Journal/Help/Atlas fit; zero console errors. | **Pass** (minor 34px targets) |
| Draw calls/triangles within budgets | high ≤150 / ≤400k; medium ≤100 / ≤250k; low ≤70 / ≤150k | Live: high 77/115/86 calls, 117–137k tris; medium 57/72/59 calls, 155–162k; low 48/67/46 calls, 117–123k. `perf.json`: high Sanctuary 139 calls, medium Sanctuary 96, low Sanctuary 69; all within. | **Pass** |
| Zero console errors | All routes | Zero console/page errors across desktop, mobile, perf, benchmark, functional and modal runs. Only aborted RSC prefetch/navigation requests during rapid route changes. | **Pass** |
| Benchmark <6 s | `?shot=benchmark` | Sequential wall 2.76 s low / 3.22 s medium / 3.19 s high; `loadMs` 2.27/1.83/1.66 s; `perf.json` 2.95–3.82 s. A 3-way parallel SwiftShader run inflated to 12.5–14.7 s due CPU contention, not representative. | **Pass** |
| JS ≤600 KB gzip, Atlas ≤150 KB, assets ≤30 MB | Bundle/asset limits | Independent measurement: game 586.1 KB first visit / 583.7 KB returning; Atlas 137.2 KB cover / 139.2 KB projects; no three.js on Atlas; assets 9.97 MB per `perf.json` (11.4 MB including RSC `.txt`). Headroom is tight: 14 KB game, 10.8 KB Atlas. | **Pass** |
| Visual regression no regressions in Origin Village, Skill Sanctuary, Project Kingdom, M4, M5 | A/B + captures | A/B deterministic M5 vs M6: crystals 1.67 MAD, sky-garden 0.46, waystone 3.19, day-village 3.13, night-stranger 2.94; diffs show animation phase/low-tier simplification, no product regression. Primary capture set: 15 pass / 8 review / 4 fail, caused by capture camera target mismatch (crystals/sky-garden) and expected low-tier/animation differences. | **Pass with caveat** |
| Real content model ready and labelled | Typed content, labels, docs | All sample sections labelled in static Atlas and in-game; no fabricated claims/links; `docs/content-intake.md` covers profile, projects, skills, experience, contact, site and optional world content. **Gap:** Skills page, field journal page and in-game Atlas overlay render Demonstration content unconditionally; flags cannot remove them as docs promise. | **Partial** |
| No fabricated content | No invented personal claims | Profile/projects/experience/contact are clearly sample copy ("Sample entry", "Not published yet", "demonstration link"); no external URLs or invented metrics/employers/dates. | **Pass** |

## §2 Per-area notes

### Accessibility

- **Axe:** 0 violations on play, Journal, Help, Atlas overlay (profile/projects/skills/experience/contact) and all seven static Atlas pages. The project panel was not covered by the author's axe test and yields 4 violations (see D1).
- **Contrast:** HUD chips, Journal, Help and static Atlas text pass manual checks (e.g. sepia `#6b4f2f` on parchment 5.1–6.7:1; white on wax 7.8:1; HUD parchment on indigo >7:1). Failures are project-panel `#8a6a2c` on `#f6ead0` (4.21:1) and in-game Atlas nav numerals `#c1902f` on parchment gradient (1.88–2.34:1). Axe marks both incomplete because of gradients/overlaps, so manual computation was required.
- **Keyboard:** First Tab shows the v3 skip link at top 12px; Enter navigates to `/atlas/`; Atlas skip link shows at top 12px and moves focus to `#atlas-main`. Journal and Atlas overlay trap focus and close on Esc. Help focuses Close but does not trap focus; Tab escapes to BODY. Project panel opens with focus on BODY; its scrollable body is not keyboard-focusable. Dialogue opens with focus on BODY (E/Esc still close it).
- **Canvas semantics:** `<canvas role="img" aria-label="PIXELVERSE island — a handcrafted HD-2D world above the clouds" aria-describedby="v3-scene-desc">`; `h1` and scene description present. Good.
- **Reduced motion:** Fully honoured in shaders/foliage/trees/plates/CSS; verified with OS emulation and query overrides.
- **Modal state:** `onToggleAtlas`/`onToggleHelp`/`onToggleJournal` only guard the intro; J then M opens both, M then H opens both, and dialogue/project do not block toggles. This can stack focus traps and overlays.

### Mobile

- **Portrait 390×844:** No overflow/off-screen/overlap; HUD wraps to two rows; joystick 104px, USE 72px; touch hint and prompt clear of controls; Journal/Help/Atlas fit and scroll. Joystick drag moved 6.74 units and stopped cleanly; tap-to-move 2.35; camera drag 0.36 rad; USE rang the bell.
- **Landscape 844×390:** No overflow/off-screen/overlap; full HUD row fits; joystick/tap/camera/USE all work; Journal/Help/Atlas fit and scroll. Joystick moved 1.24 units, tap 0.75, camera drag 0.36 rad.
- **Minor gaps:** At ≤520px `.v3-text-btn` shrinks to 34px high; the `?` button measures 23.6×34px, below 44px touch guidance. Help says "wheel or pinch to zoom", but V3's `attachV2Input` handles one pointer only; a two-finger pinch rotated the camera (yaw +0.175) and left distance unchanged at 17.
- Static Atlas pages also have zero horizontal overflow at 390px.

### Performance

- **Live stats (1440×900, settled 9–10 s after teleport):**

| Tier | Village calls / tris | Sanctuary calls / tris | Kingdom calls / tris | Budget |
|---|---|---:|---:|---|
| High | 77 / 126,971 | 115 / 136,945 | 86 / 116,737 | ≤150 / ≤400k |
| Medium | 57 / 157,847 | 72 / 162,089 | 59 / 154,959 | ≤100 / ≤250k |
| Low | 48 / 119,911 | 67 / 123,311 | 46 / 116,755 | ≤70 / ≤150k |

- `perf.json` reports higher Sanctuary calls (high 139, medium 96, low 69) but all remain within budget; low Sanctuary is one call under the 70 limit. `mainCalls` (visible mesh count) is also within budget in live runs.
- **Benchmark:** sequential `?shot=benchmark` wall 2.76/3.22/3.19 s (low/medium/high), `loadMs` 2.27/1.83/1.66 s; `perf.json` 2.95–3.82 s. Pass <6 s.
- **Bundle:** independent Chromium resource measurement matches `bundle.json`: game 586.1 KB gzip first visit (20 JS files) / 583.7 KB returning; Atlas 137.2 KB cover / 139.2 KB projects; no three.js on Atlas. Assets 9.97 MB per `perf.json` (11.4 MB including RSC `.txt`), well under 30 MB.
- **Memory soak:** 600 s, heap 11.3–14.6 MB, geometries 69→89 and textures 46→59 one-time lazy loads, steady-state drift 0; pass.
- **Caveat:** SwiftShader FPS (0.4–5.7) is not real-GPU performance. Render resolution is 720×450 at 1440×900 (DPR 0.5 by design, unchanged from M5); `?perf=1` overlay reports it correctly.

### Visual regression

- **Primary capture set:** 15 pass / 8 review / 4 fail. I recomputed all 27 lossless M6-vs-M5 metrics and they match `visual-regression.json` exactly.
- **A/B deterministic (M5 build vs M6 build, same script):** 16 shots; I recomputed and matched all values. Largest differences: waystone-village 3.19 MAD, day-village 3.13, night-stranger 2.94, dawn-village 1.95, dusk-village 1.88, crystals 1.67. Diffs show animation phase, NPC/grass/water motion, and expected low-tier simplification (merged waystone runes, skipped pedestals/rune hearts/waterfall lip). No product regression in Origin Village, Skill Sanctuary, Project Kingdom, M4 or M5.
- **Capture artifact:** The primary `crystals` (15.84 MAD) and `sky-garden` (14.30 MAD) failures are camera framing differences, not build changes: A/B shows M5 and M6 matching at 1.67 and 0.46 MAD under the same script. However, the `recheck` "settled" captures still differ from M5 by 16.76 and 32.73 MAD, so the stated cause ("camera lerp timing") is not supported; the capture camera target/script differs from the approved M5 baseline. `waystone-village` (3.27) and `beacon-path` (2.07) are expected low-tier/animation differences. Recapture with the approved M5 camera parameters/frozen time before treating the primary set as a pass.

### Content readiness

- **Labelled:** Static Atlas Profile, Projects, Skills, Experience, Contact and Field journal all show the "Demonstration content" band; in-game project panel shows "Demonstration case study"; in-game Atlas overlay shows the note in every room.
- **No fabrication:** Sample copy is explicit ("Sample entry", "Not published yet", "demonstration link"); no external links, invented employers, dates or metrics. `docs/content-intake.md` covers profile, projects, skills, experience, contact, site metadata and optional world content.
- **Gap:** `app/atlas/skills/page.tsx:21` and `app/atlas/journal/page.tsx:28` render `DemoBand` unconditionally; `src/game/v3/V3AtlasOverlay.tsx:98-101` renders the demo note unconditionally. `SKILLS` has no `demonstration` flag, and `docs/content-intake.md:11-12,85-88` promises labels disappear when flags are false. Flipping the documented flags would leave false "Demonstration content" labels on Skills, the field journal and the in-game Atlas overlay. Also, docs line 80 says world fiction can ship as-is, while the field journal page is permanently labelled demo.

### Functional

- **Passing flows:** boot to ready; WASD movement (1.18 units in 1.2 s at low SwiftShader); click-to-move (1.65 units); bell interact + toast; Elder dialogue + E/Esc close; Journal tabs (Keepsakes/Discoveries/Threads/Travel) and travel disabled/enabled states; Help open/close; Atlas overlay five rooms; project panel open/close, project action increments `projectPulse`; skip links; reduced motion; mobile controls. `npx vitest run`: 17 files, 254 tests passed.
- **Defects:** modal stacking (J→M, M→H), Help focus escape, project panel focus/scroll/axe, dialogue focus not moved, pinch mismatch. Zero console/page errors in all runs.

## §3 Defects

| ID | Severity | Defect | Evidence | Concrete fix |
|---|---|---|---|---|
| D1 | **Major** | In-game project panel fails axe and contrast: `aria-allowed-role` (`<aside role="dialog">`), `color-contrast` 4.21:1 on order/section headings, `label-content-name-mismatch` (visible "Close Esc" vs aria-label "Close project"), `scrollable-region-focusable` (`.v3-project-body` scrolls but is not focusable); focus stays on BODY on open. | `src/game/v3/V3HUD.tsx:50,56,67`; `src/game/v3/v3.css:700-707,793-801`; live axe on project panel; `desktop-report.json` (`projectPanel.active: "BODY"`). | Use `<div role="dialog" aria-modal="false">` (or a region) instead of `<aside role="dialog">`; make the close accessible name include visible text (e.g. remove `aria-label`, or hide `Esc` from the name and use `aria-keyshortcuts="Escape"`); add `tabIndex={0}` and `role="region" aria-label="Project details"` to `.v3-project-body`; darken `#8a6a2c` to `#6b4f2f`/`#6f5320` (≥4.5:1); focus the close button on open and return focus on close. |
| D2 | **Major** | In-game Atlas nav numerals fail contrast: `#c1902f` on the parchment gradient is 1.88–2.34:1 (11px text). Axe marks it incomplete because of the gradient, so it is easy to miss. | `src/game/v3/v3atlas.css:175-178`; computed `rgb(193,144,47)`; manual contrast on `#f9f0da`/`#f3e6c9`/`#e9d6ae` with 6% nav tint. | Use `var(--gold-ink)` (`#7a4a10`, 4.87–6.07:1) or `var(--sepia)` (`#6b4f2f`) for `.v3-atlas-nav-numeral`; keep the current-state numeral on the same token. |
| D3 | **Major** | Help dialog declares `aria-modal="true"` but has no focus trap; Tab escapes to BODY/background HUD after cycling through its controls. | `src/game/v3/V3Help.tsx:18-30`; live keyboard pass: `help.focusTrapped=false`, escaped to BODY. | Add the same Tab/Shift+Tab focus trap used by `V3Journal`/`V3AtlasOverlay` (panel ref, first/last focusable), or mark the background `inert` while Help is open; keep Esc close. |
| D4 | **Minor** | Modal stacking: J then M opens both Journal and Atlas; M then H opens both Atlas and Help; dialogue/project panel do not block toggles. This can stack overlays and conflicting focus traps. | `src/game/v3/V3Game.tsx:209-215` (only `modal.current.intro` guarded); live `modals.mjs`: `{journal:true, atlas:true}` and `{atlas:true, help:true}`. | Guard each toggle against all other modals (`journal/atlas/help/intro` plus `v2Runtime.dialogue`/`project`), or close the existing modal before opening another; centralize modal state. |
| D5 | **Minor** | Content-readiness flags are not wired for Skills, field journal and the in-game Atlas overlay: these render "Demonstration content" unconditionally, contradicting `docs/content-intake.md` ("labels disappear on their own when the matching `demonstration` flag is set to `false`"). | `app/atlas/skills/page.tsx:21`; `app/atlas/journal/page.tsx:28`; `src/game/v3/V3AtlasOverlay.tsx:98-101`; `docs/content-intake.md:11-12,85-88`; `src/content/skills.ts` has no `demonstration` flag. | Add `demonstration` flags (or derive from content) for Skills and field journal; conditionally render `DemoBand` and the overlay note based on whether any displayed content is demo; update docs/tests to match. |
| D6 | **Minor** | Visual-regression capture artifact: primary set reports 4 fails/8 reviews, but A/B deterministic proves M5 vs M6 parity; the `recheck` "settled" captures still differ from M5 by 16.76/32.73 MAD, so the "camera lerp timing" note is not supported. | `renders/m6/visual-regression.json`; `renders/m6/diffs/*`; A/B values recomputed: crystals 1.67, sky-garden 0.46, waystone 3.19, day-village 3.13; recheck crystals-settled 16.76, sky-garden-settled 32.73. | Recapture the M6 render set with the approved M5 camera parameters and frozen time/clock; regenerate `renders/m6/renders`, diffs and JSON; correct or remove the misleading recheck note. |
| D7 | **Minor** | Mobile portrait HUD buttons shrink to 34px high; the `?` button is 23.6×34px, below 44px touch guidance. | `src/game/v3/v3.css:648-653`; live mobile report: View 70.3×34, Sound 65.4×34, Journal 56×34, Atlas 43.4×34, `?` 23.6×34. | At ≤520px keep `min-height: 44px` (and `min-width: 44px` for `?`) or increase padding; re-check 390×844 wrapping/overlap. |
| D8 | **Minor** | Help promises "wheel or pinch to zoom", but V3 input handles only one pointer; a two-finger pinch rotates the camera instead of zooming. | `src/game/v3/V3Help.tsx:53`; `src/game/v2/input.ts:70-103`; live pinch: yaw +0.175, distance 17→17. | Implement two-pointer pinch in `attachV2Input` (port the logic from `src/game/systems/input.ts:77-144`) or remove "pinch" from the Help copy. |
| D9 | **Minor** | Dialogue opens with focus left on BODY and no live-region announcement; screen-reader users may not hear the dialogue. E/Esc still close it. | `src/game/v3/V3HUD.tsx:322-341`; live dialogue: `active: "BODY"`, `visible: true`. | Focus the dialogue close button (or dialogue container) on open, add `aria-live="polite"`/`role="dialog"` focus management, and return focus on close. |

**Defect count:** 0 blocker · 3 major · 6 minor · 0 polish (9 total).

## §4 Verdict

**Request changes.**

The product itself is visually strong and effectively unchanged from M5 (whole-product 8.6 vs 8.62), and the M6 QA work is substantial: mobile controls, reduced motion, performance budgets, bundle limits, benchmark timing, memory soak and most accessibility surfaces pass. However, two explicit acceptance criteria fail — axe 0 violations (4 on the in-game project panel) and contrast ≥4.5:1 (project panel 4.21:1; in-game Atlas nav numerals 1.88–2.34:1) — and keyboard modal behaviour has a real gap (Help focus escapes; project panel focus/scroll; modal stacking). These are localized, low-risk fixes (CSS tokens, ARIA/focus handling, modal guards, content flags, capture script), not architectural problems. After fixing D1–D3 and re-running axe including the project panel, manual contrast checks, keyboard trap tests and a deterministic visual-regression recapture, this should be ready to approve.
