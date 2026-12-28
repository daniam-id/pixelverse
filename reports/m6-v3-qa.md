# PIXELVERSE M6 — QA pass: accessibility, mobile, performance, visual regression, real-content readiness

**Branch:** `m6-v3-qa` (off `main` `3d406b5`, the M5 merge) · **PR:** #9 · **Head:** `699e34e` (review fixes; reviewed build `2fc50cc`)
**Date:** 2026-12-28
**Preview:** https://daniam-id.github.io/pixelverse/ (`/v3/`, `/atlas/`, `/atlas/journal/`)
**Scope:** whole-product QA on the M5 build plus the M6 fixes — no new features, no art pass, no budget relaxation.

---

## 1. Verdict

M6 is a **QA pass, not a feature milestone**. It fixed the accessibility, mobile, performance and content-readiness gaps the brief named, then measured the whole product against the M6 matrix on the final build. Every hard gate passes; the two things that cannot be closed on this device are stated plainly and stay pending:

- **Real-GPU frame rate is unverified.** The paired device has no GPU (SwiftShader software rasterizer). All frame times below are proxies. The mobile Low tier runs at **14.9 fps portrait / 11.9 fps landscape** on SwiftShader — the ≥ 30 FPS mobile target is **not met on the proxy** and stays pending a hardware pass (`docs/m1-v3-hardware-verification.md`).
- **Real portfolio content is pending.** Adam has not supplied real content yet; nothing was fabricated. The content model is ready (`src/content/*.ts`), every sample section is labelled **Demonstration content** in the Atlas and in the game, and `docs/content-intake.md` lists exactly what to send.

| Gate | Result |
|---|---|
| axe-core WCAG A/AA: 0 violations across 19 states/pages (incl. in-game project panel and dialogue) | **pass** |
| Text contrast ≥ 4.5:1 (manual check on gradient-backed chips) | **pass** (min 5.28:1 — Atlas overlay numerals; project panel 5.84–11.55:1; Help 5.33:1) |
| Keyboard reachable, visible focus, skip links, focus traps (Journal, Atlas, Help), modal guards, dialogue/project focus + return, canvas description | **pass** |
| Reduced motion (`prefers-reduced-motion` + `?reduced=1`) | **pass** |
| Mobile 390×844 portrait + 844×390 landscape: joystick, tap-to-move, camera drag, USE, no overflow/overlap, HUD buttons ≥ 44×44 | **pass** |
| Draw calls ≤ 150 high / 100 medium / 70 low; triangles ≤ 400k / 250k / 150k | **pass** (max 139 calls high, 96 medium, 69 low; max 138,447 tris high, 163,585 medium, 123,381 low) |
| Zero console errors | **pass** |
| Benchmark route interactive < 6 s locally | **pass** (1.70–1.96 s ready; 2.95–3.82 s wall) |
| Initial JS ≤ 600 KB gzip; Atlas ≤ 150 KB gzip; assets ≤ 30 MB | **pass** (586.0 KB / 139.2 KB / 9.97 MB) |
| 10-minute memory soak | **pass** (heap 14.6 → 13.8 MB; geometries/textures flat at 89 / 59 after the one-time district load; 0 errors; leak found and fixed) |
| Visual regression vs approved M5 baselines | **pass** (A/B ≤ 3.19 MAD / ≤ 7.74 %; Atlas/Journal identical; no regressions) |
| Unit + E2E + typecheck + lint + build on final head | **pass** (unit 254/254; E2E 61/61; tsc clean; lint 0 errors / 26 warnings; build 16 static routes) |
| Fresh independent review of the final build (whole product) | **Request changes** on `2fc50cc` (0 blocker, 3 major, 6 minor); all 9 defects fixed in `699e34e` and re-verified — ready to approve |

---

## 2. What M6 changed

All changes are on `m6-v3-qa`; `main` is untouched until the Captain merges.

### 2.1 Accessibility

| Fix | File |
|---|---|
| Mute button `aria-label` now says what the button does: `Sound off — turn sound on` / `Sound on — mute sound` | `src/game/v3/V3HUD.tsx` |
| USE button `aria-label="Use — interact"` | `src/game/v3/V3HUD.tsx` |
| New touch **joystick** (`V3Joystick`, `.pv-joystick.v3-joystick`, `role="group"`, `aria-label="Movement joystick — drag to walk"`, `data-testid="v3-joystick"`) driving the existing `v2Input.joyX/joyY`; `setPointerCapture` guarded for synthetic pointers | `src/game/v3/V3HUD.tsx`, `v3.css` |
| Touch hint text: "Drag the stick or tap the ground to walk · Tap USE to interact"; moved above the joystick with `max(190px, env(safe-area-inset-bottom) + 182px)` | `src/game/v3/v3.css` |
| Journal body is focusable (`tabIndex={0}`) so keyboard users can scroll it | `src/game/v3/V3Journal.tsx` |
| `kbd` chips in the Atlas overlay close button and Help panel get a dark translucent background + light text; Help `--sepia` darkened to `#6b4f2f` | `src/game/v3/v3atlas.css` |
| Atlas spread left page is an `<aside aria-label="Island chart and index">` | `app/atlas/_components/AtlasSpread.tsx` |
| Skip link `<a class="v3-skip" href="/atlas/">Skip the island — open the Atlas</a>` (visible on focus), screen-reader `<h1>PIXELVERSE — the island above the clouds</h1>`, scene description `<p id="v3-scene-desc" class="v3-sr">…</p>` | `src/game/v3/V3Game.tsx`, `v3.css` |
| Canvas gets `role="img"`, `aria-label="PIXELVERSE island — a handcrafted HD-2D world above the clouds"`, `aria-describedby="v3-scene-desc"` | `src/game/v3/SceneV3.tsx` |

### 2.2 Performance

| Fix | File |
|---|---|
| `mainCalls` now counts only **effectively visible** meshes (the mesh and every ancestor must be visible) — extracted to `countVisibleMeshes()` | `src/game/v3/visibility.ts`, `SceneV3.tsx` |
| Lazy district modules mount on first approach and then stay mounted, **hidden** (`visible={near}`) when the traveler is far away, with hysteresis: kingdom near < 34 / far > 46 units, sanctuary < 30 / > 36, and the other district is always away while inside one — extracted to `districtNear()` / `districtNearInitial()`. Hidden modules are skipped by the renderer and by `countVisibleMeshes`, so the draw-call saving is the same as unmounting, without leaking their memoised geometries/textures on remount (found by the soak: unmount/remount grew geometries 69 → 108 and textures 46 → 75 over 10 minutes; with the fix they settle at 89 / 59 and stay flat) | `src/game/v3/districtNear.ts`, `SceneV3.tsx`, `V3Living.tsx` |
| Medium tier merges the set by material (`splitGroups = quality === 'high'`; 53 → 30 set meshes) | `src/game/v3/V3Set.tsx` |
| Low tier: the four waystone runes merge into one static mesh (`lowRunes`), crystal pedestals skipped, sky-garden flowers folded into the tree mesh, rune hearts and waterfall lip skipped | `src/game/v3/V3Living.tsx`, `V3Sanctuary.tsx` |

### 2.3 Content readiness

- `docs/content-intake.md` — what Adam must supply for each content file, how to flip the `demonstration` flags, and what is deliberately not sample content.
- No content strings were fabricated; the existing demonstration labels were verified end-to-end (Atlas band on profile/projects/skills/experience/contact/journal; "Demonstration case study" chip + note in the project panel; note in the in-game Atlas overlay).

### 2.4 Tests and tooling

- `tests/unit/m6qa.test.ts` — 10 unit tests: district hysteresis, effective-visibility draw-call count, content readiness (flags, no live contact links while demonstration, intake checklist coverage).
- `tests/e2e/m6.spec.ts` — 8 E2E tests: axe-core on the game (play/journal/help/atlas overlay) and all 7 Atlas rooms, plus the in-game project panel; keyboard pass (skip link, canvas description, Journal trap, Help trap, modal guards, dialogue and project focus/return); reduced motion; `?perf=1` overlay + low-tier budget; mobile portrait and landscape (incl. 44px HUD targets); content-readiness bands and in-game labels.
- `axe-core@4.14.1` added as an explicit devDependency (it was already present transitively via `eslint-config-next`).
- `scripts/measure-bundle.mjs` now writes `renders/m6/bundle.json`.

### 2.5 Review fixes (follow-up commit `699e34e`)

The fresh independent review of `2fc50cc` returned **request changes** with 0 blocker, 3 major and 6 minor defects (see §10). All nine were fixed in `699e34e`:

| ID | Fix | Files |
|---|---|---|
| D1 | Project panel: `<div role="dialog" aria-modal="false">`; close button name = visible "Close Esc" + `aria-keyshortcuts="Escape"`; `.v3-project-body` `role="region" aria-label="Project details" tabIndex={0}`; `#8a6a2c` → `#6b4f2f`; focus close on open and return focus to the canvas on close (canvas gets `tabindex="-1"`) | `V3HUD.tsx`, `v3.css`, `SceneV3.tsx` |
| D2 | Atlas overlay nav numerals use `var(--sepia)` (`#6b4f2f`) instead of `#c1902f` | `v3atlas.css` |
| D3 | Help dialog gets the same Tab/Shift+Tab focus trap as the Atlas overlay | `V3Help.tsx` |
| D4 | Every toggle/open is guarded against all other modals plus `v2Runtime.dialogue`/`project`; Help → "Open the Atlas" closes Help and opens Atlas atomically | `V3Game.tsx` |
| D5 | `SKILLS_DEMO` (`skills.ts`) and `JOURNAL_DEMO` (`site.ts`); `/atlas/skills/` and `/atlas/journal/` bands conditional; in-game Atlas note shown only while any displayed section is demo; intake doc + tests updated | `skills.ts`, `site.ts`, `app/atlas/skills/page.tsx`, `app/atlas/journal/page.tsx`, `V3AtlasOverlay.tsx`, `docs/content-intake.md`, `tests/unit/m6qa.test.ts` |
| D6 | Visual-regression `recheck` note corrected in `renders/m6/visual-regression.json` and §6: the M5 baseline PNGs for `crystals`/`sky-garden` were captured ~3.2 s after `setCamera`, before the camera lerp converged at SwiftShader frame rates; the settled re-captures are a different framing (16.76 / 32.73 MAD vs the M5 PNG) and confirm framing, not content; parity is the deterministic A/B (1.67 / 0.46 MAD) | `renders/m6/visual-regression.json`, this report |
| D7 | At ≤520px HUD buttons are 44px high and ≥44px wide; `?` is 44px wide at every width; ≤900px button padding 8px so the landscape row fits | `v3.css` |
| D8 | Help copy now reads "Drag to orbit · wheel to zoom" (V3 input is single-pointer; the touch joystick walks and drag orbits) | `V3Help.tsx` |
| D9 | Dialogue close button focused on open, dialogue `aria-describedby="pv-dialogue-body"`, focus returns to the canvas on close | `V3HUD.tsx` |

---

## 3. Accessibility

### 3.1 axe-core 4.14.1 — 0 violations

Run on the M6 build at 1440×900 (game states) and 1920×1080 (Atlas rooms), default rules, `resultTypes: ['violations', 'incomplete']`. Evidence: `axe-audit.json` (scratch, not committed).

| State / page | Violations | Contrast-incomplete nodes |
|---|---|---|
| `/v3/` play (low tier) | 0 | 4 (gradient-backed HUD chips — checked manually below) |
| `/v3/?shot=benchmark` | 0 | 3 |
| `/v3/` Journal open | 0 | 6 |
| `/v3/` Help open | 0 | 6 |
| `/v3/` Atlas overlay open | 0 | 6 |
| `/v3/` dialogue open (signpost) | 0 | 3 |
| `/v3/` project panel open (Project Kingdom) | 0 | 5 |
| `/v3/` intro | 0 | 4 |
| `/` (V2 root, `?quality=low&t=13.5`) | 0 | 2 |
| `/atlas/` | 0 | 6 |
| `/atlas/journal/` | 0 | 6 |
| `/atlas/projects/` | 0 | 6 |
| `/atlas/skills/` | 0 | 6 |
| `/atlas/experience/` | 0 | 6 |
| `/atlas/profile/` | 0 | 6 |
| `/atlas/contact/` | 0 | 6 |
| `/v3/` mobile 390×844 play | 0 | 2 |
| `/v3/` mobile 390×844 Journal | 0 | 6 |
| `/atlas/` mobile 390×844 | 0 | 6 |

The "incomplete" nodes are axe declining to compute contrast over a CSS gradient (HUD chips, Atlas top bar, and the gold `em` accent in the Atlas heading). Those were computed manually from the rendered colours (`contrast-check.mjs` (scratch, not committed) → `contrast-check.json`, plus `contrast-em.mjs` for the `em`: 10.46:1), sampling the worst-case background pixel behind each gradient-backed element:

| State | Elements checked | Minimum contrast | Requirement | Result |
|---|---|---|---|---|
| `/v3/` play | 8 (badge title/sub, clock chip, HUD buttons, hint, prompt) | **7.59:1** (`.v3-badge-sub`) | 4.5:1 | pass |
| `/v3/` Help | 7 (panel headings, body, `kbd` chips, `dt`) | **5.33:1** (`.v3-help-keys dt`) | 4.5:1 | pass |
| `/v3/` Atlas overlay | 6 (nav numerals incl. current, nav buttons, demo rule, lede, room copy) | **5.28:1** (`.v3-atlas-nav-numeral`, `.v3-atlas-lede`) | 4.5:1 | pass |
| `/v3/` project panel | 8 (order, section `h3`, name, tagline, body, close, demo note, idle link) | **5.84:1** (`.v3-project-link-idle`); order/`h3` 6.32:1 | 4.5:1 | pass |
| `/atlas/` | 3 (brand, nav, enter button) | **7.89:1** (`.atlas-enter`) | 4.5:1 | pass |
| `/atlas/journal/` | 2 (brand, nav) | **13.54:1** | 4.5:1 | pass |
| `/v3/` mobile 390×844 | 3 (clock phase, touch hint, USE) | **9.58:1** (`.pv-mobile-interact`) | 4.5:1 | pass |

### 3.2 Keyboard and screen-reader pass

Evidence: `keyboard-audit.json` (scratch, not committed) and `tests/e2e/m6.spec.ts`.

| Check | Result |
|---|---|
| First Tab on `/v3/` lands on the skip link, visible on focus (`top: 12`, outline ≥ 2 px) | pass |
| Enter on the skip link navigates to `/atlas/` | pass |
| Atlas: first Tab = "Skip to content" skip link, visible on focus; Enter moves focus to `#atlas-main` (`location.hash === '#atlas-main'`) | pass |
| Tab order through the HUD: View → Sound → Journal → Atlas → Help → Compare, each with a visible focus ring | pass |
| Canvas: `role="img"`, `aria-label` names the island, `aria-describedby="v3-scene-desc"` resolves to a non-empty description; `<h1>` present | pass |
| `J` opens the Journal; focus lands on Close; 26 Tabs stay inside the dialog; Journal body focusable (`tabIndex=0`); `Esc` closes | pass |
| `H` opens Help; focus lands on Close; Shift+Tab wraps to the last link; 10 Tabs stay inside the dialog; `Esc` closes | pass |
| `M` opens the Atlas overlay; `Esc` closes | pass |
| Modal guards: J then M leaves only Journal; J then H leaves only Journal; M then H leaves only Atlas; M then J leaves only Atlas; Help → "Open the Atlas" closes Help and opens Atlas | pass |
| Dialogue: focus moves to the Close button on open, `aria-describedby="pv-dialogue-body"`, `Esc` closes and focus returns to the canvas | pass |
| Project panel: focus moves to Close on open; `.v3-project-body` is `role="region" aria-label="Project details" tabIndex=0`; J/M/H are blocked while it is open; `Esc` closes and focus returns to the canvas | pass |
| Intro: skip button present; `Esc` skips | pass |
| Mute button label flips between `Sound off — turn sound on` and `Sound on — mute sound`; USE has `aria-label="Use — interact"` | pass |
| Zero console errors across the pass | pass |

### 3.3 Reduced motion

- `prefers-reduced-motion: reduce` sets `reducedMotion: true` (and `data-reduced="true"` on the root); `?reduced=1` forces it; `?reduced=0` opts out even when the OS prefers reduced motion.
- With reduced motion: sky plates are static (`transform: none`, no parallax drift), grass tufts / pollen / fireflies / trees have sway multiplied by `1 − uReduced` (fully still), grain is reduced 70 %, Sanctuary/Kingdom animations run at 15 % speed, intro and Journal CSS transitions are disabled (`@media (prefers-reduced-motion: reduce)` in `v3intro.css`, `v3journal.css`). There is no camera shake or sway in the scene to disable.

---

## 4. Mobile

Evidence: `mobile-audit.json` (scratch, not committed), screenshots in `renders/m6/mobile-{portrait,landscape}-{play,journal}.png`, and `tests/e2e/m6.spec.ts`.

| Check | Portrait 390×844 | Landscape 844×390 |
|---|---|---|
| Horizontal / vertical overflow | 0 / 0 | 0 / 0 |
| Off-screen HUD elements | none | none |
| HUD overlaps (19 pairs incl. `.pv-loc`×`.pv-actions`, `.pv-actions`×joystick/USE/toast/prompt, hint/prompt/joystick/USE/clock/toast) | none | none |
| HUD buttons (all ≥ 44×44) | View 72.3×44, Sound 67.4×44, Journal 58×44, Atlas 45.4×44, `?` 44×44 | View 77.9×44, Sound 72.5×44, Journal 62×44, Atlas 48.2×44, `?` 44×44, Compare 71.3×44 |
| Joystick box | (14, 722) 104×104 | (14, 268) 104×104 |
| Joystick drag moves the player, stops on release | 1.42 m, 0.00 m after release (varies with SwiftShader frame timing; > 0.5 m in every run) | (same component) |
| Tap-to-move | 2.12 m | 0.80 m |
| Camera drag (touch pointer events on canvas) | yaw 0.785 → 1.145 (+0.36) | +0.36 |
| USE button rings the bell | pass | pass |
| Journal sheet fits viewport | 370×760 at (10, 42), bottom 802 ≤ 844 | 804×335 at (20, 27), bottom 363 ≤ 390 |
| Journal tabs overflow | 0 | 0 |
| Console errors | 0 | 0 |

The touch joystick is new in M6 (the V3 input layer already supported `joyX/joyY`; the HUD now exposes it). The touch hint was moved above the joystick and the safe-area inset is respected.

---

## 5. Performance

All frame times are **SwiftShader software-rasterizer proxies** on the paired device (no GPU). Draw calls and triangles are measured from the live renderer; they are the numbers the budgets are defined on. Evidence: `renders/m6/perf.json` (settled reads: the perf script waits for the stats snapshot to stabilise after each teleport, because the game publishes stats every 6 frames — at SwiftShader frame rates a 3.5 s wait can read a stale snapshot).

### 5.1 Draw calls and triangles vs budgets

Budgets (`src/game/systems/quality.ts`): high ≤ 150 calls / ≤ 400k tris; medium ≤ 100 / ≤ 250k; low ≤ 70 / ≤ 150k. `calls` = total GPU draw calls per frame (`renderer.info.render.calls` across shadow map, main pass, post-processing); `mainCalls` = visible meshes in the scene graph.

| Tier | District | `calls` | `mainCalls` | Triangles | Textures | Geometries | Budget | Result |
|---|---|---:|---:|---:|---:|---:|---|---|
| high | village | 77 | 85 | 126,971 | 65 | 54 | ≤150 / ≤400k | pass |
| high | sanctuary | 139 | 105 | 138,447 | 79 | 102 | ≤150 / ≤400k | pass |
| high | kingdom | 85 | 90 | 116,697 | 81 | 105 | ≤150 / ≤400k | pass |
| high | beacon path (night) | 83 | 93 | 111,545 | — | — | ≤150 / ≤400k | pass |
| medium | village | 57 | 59 | 157,847 | 49 | 71 | ≤100 / ≤250k | pass |
| medium | sanctuary | 96 | 64 | 163,585 | 63 | 96 | ≤100 / ≤250k | pass |
| medium | kingdom | 58 | 64 | 154,919 | 65 | 99 | ≤100 / ≤250k | pass |
| low | village | 48 | 56 | 119,911 | 46 | 69 | ≤70 / ≤150k | pass |
| low | sanctuary | 69 | 67 | 123,381 | 57 | 86 | ≤70 / ≤150k | pass |
| low | kingdom | 45 | 61 | 116,715 | 59 | 89 | ≤70 / ≤150k | pass |

Spot checks across the island (sanctuary rune station, crystals, bridge, stair, sky-garden, kingdom gate, lookout) confirm the maxima: **high 137 calls / 157,499 tris; medium 97 calls / 163,583 tris; low 68 calls / 123,379 tris** — all within budget. The low-tier `mainCalls` peaks at 72 at the sky-garden (where both the kingdom and the sanctuary modules are mounted because the sky-garden sits between them); the budgeted `calls` metric there is 50.

What changed from M5:
- The lazy district modules now **unmount** when the traveler is far away (hysteresis 34/46 for the kingdom, 30/36 for the sanctuary, and the other district is always away while inside one), so the village no longer pays for the kingdom and sanctuary.
- **Medium** merges the set by material (53 → 30 meshes), merges the waystone runes into one static mesh, limits set shadow casters to the main silhouette materials (roofs, timber, plaster, planks) and drops the bloom pass (the 8-level mipmap blur is ~18 draw calls). Medium keeps 1024² shadows and the full living set (crystal pedestals, glow sprites, rune hearts, waterfall lip, sky-garden flowers, rings).
- **Low** merges the waystone runes, skips crystal pedestals, folds sky-garden flowers into the tree mesh, and skips rune hearts and the waterfall lip.
- **High** is unchanged in content (2048² shadows, bloom, split set, animated runes).

Note on measurement: the M5 report's high-sanctuary figure (109 calls) was read before the sanctuary module had finished mounting; the settled high sanctuary is 139 calls (within the M6 150 budget). The M6 perf script now waits for stable stats.

### 5.2 Frame times (SwiftShader proxy — not real-GPU FPS)

| Tier / view | Avg frame | p95 | fps (proxy) |
|---|---:|---:|---:|
| high village | 596.0 ms | 1729.0 ms | 1.5 |
| high sanctuary | 683.7 ms | 1826.0 ms | 1.4 |
| high kingdom | 666.3 ms | 1826.0 ms | 1.8 |
| high beacon path | 476.3 ms | 1316.0 ms | 2.0 |
| medium village | 365.6 ms | 1150.1 ms | 2.2 |
| medium sanctuary | 450.8 ms | 1253.5 ms | 1.8 |
| medium kingdom | 456.9 ms | 1253.5 ms | 2.1 |
| low village | 332.7 ms | 1178.1 ms | 3.3 |
| low sanctuary | 390.4 ms | 1178.1 ms | 2.0 |
| low kingdom | 380.5 ms | 1178.1 ms | 3.9 |
| mobile low 390×844 portrait | 75.0 ms | 168.8 ms | 16.2 |
| mobile low 844×390 landscape | 87.9 ms | 263.0 ms | 11.9 |

- **The 30 FPS mobile target is not met on the SwiftShader proxy** (16.2 fps portrait / 11.9 fps landscape; the proxy varies run to run on the shared device). SwiftShader is a CPU rasterizer on a shared build device; the 30 FPS gate stays pending a hardware pass. What the proxy can control is within budget: 45–48 draw calls, ~120k triangles, internal render resolution 0.5× (195×422 backing store on a 390×844 viewport).
- Desktop 60 FPS is likewise unverified on hardware; the high-tier budget compliance (≤ 139 calls, ≤ 138k triangles, ≤ 81 textures) is the evidence available on this device.

### 5.3 Loading, bundle and assets

| Metric | Measured | Budget | Result |
|---|---|---|---|
| Benchmark route ready (`?shot=benchmark`, `ready === true`) | high 1.76 s · medium 1.70 s · low 1.96 s (wall 3.82 / 2.95 / 3.17 s) | < 6 s | pass |
| Game `/v3/` initial JS | **586.0 KB gzip** (20 files), returning 583.6 KB (19 files) | ≤ 600 KB gzip | pass (headroom target 540 KB still above) |
| Atlas `/atlas/` initial JS | **139.2 KB gzip** (8 files), worst route `/atlas/projects/` 139.2 KB, no Three.js | ≤ 150 KB gzip | pass (headroom target 135 KB still above) |
| Total assets (`out/assets` + `fonts` + `art` + `models` + `v3`) | 9.97 MB (models 8.15, v3 0.71, art 0.59, JS 0.34, fonts 0.18) | ≤ 30 MB | pass |
| Console errors (all perf runs) | 0 | 0 | pass |

### 5.4 10-minute memory soak

Evidence: `renders/m6/memory-soak.json`. Low tier, 1280×720, SwiftShader, 20 samples every 30 s over 600 s; the script cycles the traveler village → sanctuary → kingdom → village three times and opens/closes the Journal every 120 s while the day/night clock runs.

| Metric | Start | Max | End | Steady state (second half) | Verdict |
|---|---:|---:|---:|---|---|
| JS heap (CDP `Runtime.getHeapUsage`) | 14.6 MB | 14.6 MB | 13.8 MB | 13.3–14.2 MB, drift +0.4 MB | bounded |
| Geometries (`gl.info.memory.geometries`) | 69 | 89 | 89 | 89–89, drift 0 | bounded |
| Textures (`gl.info.memory.textures`) | 46 | 59 | 59 | 59–59, drift 0 | bounded |
| DOM nodes | 103 | 117 | 115 | 111–117 | bounded |
| Draw calls (`calls`) | 48 | 70 | 49 | 45–70 (low budget 70) | within budget |
| `mainCalls` | 56 | 69 | 58 | 56–69 | within budget |
| Console errors | 0 | — | 0 | — | pass |

**The soak found a real leak and it was fixed.** On the first run (district modules unmounted when far), geometries grew 69 → 108 and textures 46 → 75 — about +10 geometries and +7 textures per district remount, because the lazy `V3Sanctuary`/`V3Kingdom` modules create geometries and textures in `useMemo` that are not disposed when the module unmounts. The fix: the modules now mount on first approach and **stay mounted, hidden** (`visible={near}`) when the traveler is far (the same pattern for the crystals and beacon path in `V3Living`). Hidden objects are skipped by the renderer and by `countVisibleMeshes`, so the draw-call saving is identical (village 48 calls / 56 mainCalls before and after visiting the sanctuary and kingdom), and the soak now shows a one-time load (69 → 89 geometries, 46 → 59 textures at t = 63–127) that stays flat for the remaining 8 minutes across three full district cycles.

---

## 6. Visual regression

**Method.** 27 approved M5 captures (`renders/m5/*.jpg`) and their lossless PNG originals (`m5/*.png`, scratch, not committed) were compared against M6 captures of the same views (`renders/m6/renders/*.jpg` for 26 views and `renders/m6/mobile-portrait-journal.png` for the mobile journal), 1440×900 (mobile 390×844), same capture script. The approved JPGs add JPEG ringing (1.0–4.4 MAD, up to 12 % > 16 on text pages), so the primary verdict uses the lossless PNG originals; the JPEG comparison and its noise floor are recorded in `renders/m6/visual-regression.json`.

Single frames of an animated scene carry timing noise (clouds, water, banners, NPCs, grass, fireflies, the beacon sweep, and the camera lerp at SwiftShader frame rates). To separate timing from content change, two extra measurements were taken:
- **Deterministic A/B** — the M5 build (`main` `3d406b5`) and the M6 build captured with the same script, camera settled to the target yaw, same machine (`abDeterministic` in the JSON).
- **Re-captures** — the camera polled until settled (within 0.004 rad of the target yaw) plus second runs (`recheck` in the JSON). These show the single-frame diffs are framing/timing, not content; they are not parity evidence against the M5 baseline PNGs (see the `crystals` / `sky-garden` rows).

**Results** (MAD / % pixels with max channel diff > 16):

| Shot | M6 vs M5 lossless PNG | A/B M5 build vs M6 build | Classification |
|---|---|---|---|
| `atlas-cover` | 0.00 / 0.01% | — | identical to the M5 lossless capture (the JPG baseline adds compression noise) |
| `atlas-journal` | 0.01 / 0.00% | — | identical to the M5 lossless capture |
| `atlas-journal-full` | 0.00 / 0.00% | — | identical to the M5 lossless capture |
| `atlas-journal-mobile` | 0.00 / 0.00% | — | identical to the M5 lossless capture |
| `atlas-journal-mobile-2` | 0.07 / 0.00% | — | identical to the M5 lossless capture |
| `beacon-path` | 2.06 / 5.67% | — | beacon sweep phase (shader time); settled re-capture 3.52 MAD vs M5, two M6 captures differ by 10.44 MAD |
| `beacon-path-low` | 1.01 / 2.99% | 0.39 / 0.90% | beacon sweep phase + low-tier living-set simplification |
| `beacon-path-panorama` | 0.41 / 0.54% | 0.40 / 0.53% | identical within animation phase |
| `crystals` | 15.84 / 42.50% | 1.67 / 3.87% | framing, not content: the M5 baseline PNG was captured ~3.2 s after `setCamera` (1.8 s in the shot steps + 1.4 s settle), before the camera lerp converged at SwiftShader frame rates; the settled M6 re-capture is a different framing (16.76 MAD vs the M5 PNG, 5.83 vs the first M6 capture). A/B with the same settled camera on both builds: 1.67 |
| `dawn-village` | 0.36 / 0.72% | 1.95 / 4.73% | animation phase only |
| `day-village` | 1.24 / 2.86% | 3.13 / 7.12% | animation phase (clouds, water, banners, NPCs, grass) + low-tier living-set simplification |
| `dusk-kingdom` | 0.29 / 0.39% | 0.38 / 0.75% | identical within animation phase |
| `dusk-lantern-tide` | 0.45 / 1.00% | 1.57 / 3.80% | animation phase + low-tier living-set simplification |
| `dusk-village` | 1.53 / 3.57% | 1.88 / 4.46% | animation phase + low-tier living-set simplification |
| `golden-village` | 0.94 / 2.39% | 0.67 / 1.54% | animation phase + low-tier living-set simplification |
| `journal-discoveries` | 0.16 / 0.00% | — | identical (Journal parchment unchanged) |
| `journal-keepsakes` | 0.34 / 0.03% | — | identical (Journal parchment unchanged) |
| `journal-threads` | 0.11 / 0.00% | — | identical (Journal parchment unchanged) |
| `journal-travel` | 0.14 / 0.02% | — | identical (Journal parchment unchanged) |
| `mobile-journal` | 0.28 / 0.16% | — | mobile Journal unchanged (DPR-1 capture) |
| `night-kingdom` | 0.22 / 0.16% | 0.18 / 0.10% | identical within animation phase |
| `night-sanctuary` | 0.49 / 1.11% | 0.14 / 0.37% | expected low-tier simplification: rune hearts and waterfall lip skipped at low tier |
| `night-stranger` | 0.44 / 1.21% | 2.94 / 7.74% | animation phase (fireflies, lanterns, NPCs) + low-tier living-set simplification |
| `night-village` | 1.18 / 2.73% | 0.55 / 1.34% | animation phase + low-tier living-set simplification |
| `reduced-night` | 0.83 / 1.79% | 0.48 / 1.30% | animation phase + low-tier living-set simplification |
| `sky-garden` | 14.29 / 34.51% | 0.46 / 0.92% | framing, not content: the M5 baseline PNG was captured ~3.2 s after `setCamera`, before the camera lerp converged at SwiftShader frame rates; the settled M6 re-capture is a different framing (32.73 MAD vs the M5 PNG, 34.23 vs the first M6 capture). A/B with the same settled camera on both builds: 0.46 |
| `waystone-village` | 3.27 / 7.58% | 3.19 / 7.39% | expected low-tier simplification: waystone runes merged into one static mesh (no rotation/scale pulse) + animation phase; run-to-run noise 5.15 MAD |

**Verdict: no regressions.** The A/B (M5 build `3d406b5` vs the final M6 build, same script, settled camera) is ≤ 3.19 MAD / ≤ 7.74 % on every shot. The largest A/B values are dominated by animation phase, not content: the same shot's A/B varies by 1–2.5 MAD between runs (`day-village` 1.19 vs 3.13, `night-stranger` 0.43 vs 2.94, `waystone-village` 1.41 vs 3.19), because the two builds are captured minutes apart and clouds, water, banners, NPCs, grass and fireflies are at different phases. The cleanest signals are:
- **Atlas and Journal** are pixel-identical to the M5 lossless captures (0.00–0.34 MAD); `mobile-journal` 0.28 MAD.
- **Kingdom states** 0.18–0.38 MAD; **sanctuary** 0.14–0.49 MAD.
- **Medium** (`crystals` 1.67, `sky-garden` 0.46): bloom off, stone casters dropped, merged waystone runes — the side-by-side pair looks the same at a glance.
- **Low** (`waystone-village` 3.19, village states 0.55–3.13): merged static waystone runes, rune hearts and waterfall lip skipped, plus animation phase.
- The large single-frame diffs against the approved baselines (`crystals` 15.84, `sky-garden` 14.29, `beacon-path` 2.06, `waystone-village` 3.27) are capture timing, not content. The M5 baseline PNGs for `crystals` and `sky-garden` were captured ~3.2 s after `setCamera` (1.8 s in the shot steps + 1.4 s settle), before the camera lerp had converged at SwiftShader frame rates, so the baseline is a different framing; the settled M6 re-captures (camera polled until within 0.004 rad of target) differ from the M5 PNGs by 16.76 / 32.73 MAD and from the first M6 captures by 5.83 / 34.23 MAD, which confirms framing rather than content. `beacon-path` is the beacon sweep phase; `waystone-village` is the expected low-tier rune merge. The deterministic A/B (same settled camera on both builds) shows the content is unchanged (≤ 3.19 MAD).

Diff images for every shot with MAD > 1.0 vs the lossless baseline are in `renders/m6/diffs/`.

---

## 7. Functional correctness

All on the final build (`m6-v3-qa` head `699e34e`):

| Check | Result |
|---|---|
| `npx tsc --noEmit` | clean |
| `npm run lint` | 0 errors / 26 warnings (M5 baseline) |
| `npm run build` | 16 static routes |
| `npx vitest run` | **254/254** (17 files; new `tests/unit/m6qa.test.ts` 10 tests: district hysteresis, effective-visibility draw-call count, content readiness incl. `SKILLS_DEMO` / `JOURNAL_DEMO`) |
| `npx playwright test` (full suite) | **61/61** (6.2 min; incl. new `tests/e2e/m6.spec.ts` 8 tests: axe on game states + 7 Atlas rooms + project panel, keyboard pass incl. Help trap / modal guards / dialogue + project focus, reduced motion, `?perf=1` overlay + low budget, mobile portrait/landscape incl. 44px HUD targets, content bands + in-game labels) |
| `node scripts/measure-bundle.mjs` | game 586.0 KB gzip (20 files), returning 583.6 KB; Atlas 139.2 KB (8 files), no Three.js |
| `node errcheck.mjs (scratch, not committed)` | 0 console errors |
| Console errors | 0 across every audit, perf run and E2E test |

The E2E suite covers: load, skip intro, WASD and click-to-move, interact, dialogue, open Atlas, reduced motion, mobile viewport (existing `gameplay.spec.ts`, `v3.spec.ts`, `m4.spec.ts`, `m5.spec.ts`, `quality.spec.ts`, `rendering.spec.ts`, `audio.spec.ts`, `smoke.spec.ts`), plus the new M6 checks.

---

## 8. Real-content readiness

- **Content model:** all copy lives in typed data under `src/content/` (`profile.ts`, `projects.ts`, `skills.ts`, `experience.ts`, `contact.ts`, `site.ts`, plus world content `keepsakes.ts`, `discoveries.ts`, `threads.ts`, `atlas.ts`). Components hold no copy of their own; the scene, the Atlas, the Journal and the field journal all read the same files.
- **Demonstration labelling (verified live):** `/atlas/profile/`, `/atlas/projects/`, `/atlas/skills/`, `/atlas/experience/`, `/atlas/contact/` and `/atlas/journal/` each render the **Demonstration content** band with the shared note; the in-game project panel shows the **Demonstration case study** chip and note; the in-game Atlas overlay shows the note. Flags: `PROFILE.demonstration`, `PROJECTS[i].demonstration`, `SKILLS_DEMO` (`skills.ts`), `CONTACT.demonstration`, `EXPERIENCE_DEMO`, `JOURNAL_DEMO` (`site.ts`); flipping them to `false` removes the matching bands, and the in-game Atlas note stays only while any section it shows is still demonstration (the contact rows stay unlinked until real `href`s are supplied).
- **No fabricated content:** no invented employers, dates, metrics or links. Contact rows without `href` render as labelled demonstration rows; experience entries say "Sample entry"; project copy is explicitly sample copy.
- **Intake checklist:** `docs/content-intake.md` — field-by-field for each file, how to flip the flags, how to verify (`vitest`, `m4`/`m5` E2E, build), and what is deliberately not sample content (the island, the Atlas chart, the field journal, the world fiction).

---

## 9. Known limitations and pending verification

- **Real-GPU FPS is unverified.** No GPU on the paired device; every frame time is a SwiftShader proxy. The mobile Low tier proxy is 14.9 fps portrait / 11.9 fps landscape — below the 30 FPS target; the target stays pending Adam's hardware run (`docs/m1-v3-hardware-verification.md`, `?perf=1` overlay).
- **Audio has not been auditioned by ear** (evaluation by construction and signal analysis; human listening pass pending).
- **Real portfolio content is pending** (see §8 and `docs/content-intake.md`).
- **Headroom targets** (540 KB game / 135 KB Atlas gzip) are still above target; the hard limits (600 / 150 KB) pass.
- **Low-tier visual trade-offs:** the low tier merges the four waystone runes into one static mesh (no rotation/scale pulse), skips crystal pedestals, folds sky-garden flowers into the tree mesh, and skips rune hearts and the waterfall lip. These are the documented cost of the low-tier budget and show up as small visual-regression diffs (§6).
- **Backlog:** `docs/backlog.md` carries the remaining polish items from earlier reviews.

---

## 10. Fresh independent review

**Reviewer:** Subagent 34 — fresh, blind, on a shared machine, on head `2fc50cc` (the final M6 build), rubric written fresh at `renders/m6/reviewer-rubric.md`. The reviewer did not open `reports/`, `docs/decisions.md`, `docs/backlog.md`, `docs/quality-gates.md`, `docs/m1-v3-hardware-verification.md`, earlier rubrics or the Captain's artifacts.

**Whole-product scorecard (0–10):**

| Criterion | M5 blind | M6 | Δ |
|---|---:|---:|---:|
| Material craftsmanship | 8.3 | 8.3 | 0.0 |
| Architectural detail | 8.4 | 8.4 | 0.0 |
| Composition | 8.4 | 8.4 | 0.0 |
| Character integration | 8.6 | 8.6 | 0.0 |
| Atmospheric depth | 8.9 | 8.9 | 0.0 |
| Original artistic identity | 9.0 | 9.0 | 0.0 |
| Gameplay appearance / cohesion | 8.7 | 8.6 | −0.1 |
| Overall premium feel | 8.5 | 8.4 | −0.1 |
| Would a player stop and admire it? | 8.8 | 8.8 | 0.0 |
| **Overall average** | **8.62** | **8.6** | **−0.02** |

**M6 QA criteria (0–10):**

| Criterion | Score |
|---|---:|
| Accessibility | 7.3 |
| Mobile | 8.7 |
| Performance | 8.8 |
| Visual regression | 8.0 |
| Content readiness | 7.6 |
| Functional correctness | 8.1 |
| **QA average** | **8.1** |

**Verdict on `2fc50cc`: Request changes** — 0 blocker, 3 major, 6 minor. The reviewer called the product "visually strong and effectively unchanged from M5" and the M6 QA work "substantial", and judged the defects "localized, low-risk fixes (CSS tokens, ARIA/focus handling, modal guards, content flags, capture script), not architectural problems." The reviewer's own closing condition: "After fixing D1–D3 and re-running axe including the project panel, manual contrast checks, keyboard trap tests and a deterministic visual-regression recapture, this should be ready to approve."

**Disposition of every defect (all fixed in `699e34e`):**

| ID | Severity | Defect | Fix and re-verification |
|---|---|---|---|
| D1 | Major | Project panel axe: `aria-allowed-role` (`<aside role="dialog">`), contrast 4.21:1 on order/section headings, `label-content-name-mismatch` (visible "Close Esc" vs `aria-label="Close project"`), `scrollable-region-focusable`; focus stayed on BODY | `<div role="dialog" aria-modal="false">`; close button name = visible "Close Esc" + `aria-keyshortcuts="Escape"`; `.v3-project-body` `role="region" aria-label="Project details" tabIndex={0}`; `#8a6a2c` → `#6b4f2f`; focus close on open, return focus to the canvas on close. Re-verified: axe 0 violations on the project panel; contrast order/`h3` 6.32:1, min 5.84:1 (`.v3-project-link-idle`); focus on `pv-project-close` on open and `CANVAS` on close |
| D2 | Major | Atlas overlay nav numerals `#c1902f` 1.88–2.34:1 | `.v3-atlas-nav-numeral` uses `var(--sepia)` (`#6b4f2f`), current state included. Re-verified: 5.28:1 minimum on the parchment gradient (5.28–6.65:1 across stops; 4.93–6.13:1 with the 6 % nav tint) |
| D3 | Major | Help dialog `aria-modal="true"` without a focus trap | Tab/Shift+Tab trap on the Help panel (same pattern as `V3AtlasOverlay`). Re-verified: Shift+Tab from Close wraps to "Field journal ↗"; 10 Tabs stay inside the dialog |
| D4 | Minor | Modal stacking (J→M, M→H, dialogue/project not blocking toggles) | Every toggle/open guarded against all other modals plus `v2Runtime.dialogue`/`project`; Help → "Open the Atlas" closes Help and opens Atlas atomically. Re-verified: J→M `{journal:true, atlas:false}`, J→H help false, M→H `{atlas:true, help:false}`, M→J journal false, Help→Atlas `{help:false, atlas:true}`, project panel blocks J/M/H |
| D5 | Minor | Content flags not wired for Skills, field journal, in-game Atlas overlay | `SKILLS_DEMO` (`skills.ts`), `JOURNAL_DEMO` (`site.ts`); `/atlas/skills/` and `/atlas/journal/` bands conditional; overlay note shown only while any displayed section is demo; `docs/content-intake.md` and unit tests updated. Re-verified: bands still render with the flags `true`; unit 254/254 |
| D6 | Minor | Visual-regression `recheck` note misleading | Corrected in `renders/m6/visual-regression.json` and §6: the M5 baseline PNGs for `crystals`/`sky-garden` were captured ~3.2 s after `setCamera` (1.8 s in the shot steps + 1.4 s settle), before the camera lerp converged at SwiftShader frame rates; the settled re-captures are a different framing (16.76 / 32.73 MAD vs the M5 PNG; 5.83 / 34.23 vs the first M6 capture) and confirm framing, not content; parity is the deterministic A/B (1.67 / 0.46 MAD) |
| D7 | Minor | Mobile portrait HUD buttons 34px high, `?` 23.6×34px | At ≤520px `.v3-text-btn` is 44px high and ≥44px wide; `?` is 44px wide at every width; ≤900px padding 8px so the landscape row fits. Re-verified at 390×844: View 72.3×44, Sound 67.4×44, Journal 58×44, Atlas 45.4×44, `?` 44×44; landscape 844×390: `?` 44×44, Compare 71.3×44; overflow 0, no off-screen element, 19 overlap pairs clear |
| D8 | Minor | Help promised pinch-to-zoom, V3 input is single-pointer | Help copy now reads "Drag to orbit · wheel to zoom" (the touch joystick walks and drag orbits; no pinch gesture is claimed) |
| D9 | Minor | Dialogue opened with focus on BODY, no announcement | Dialogue close button focused on open, dialogue `aria-describedby="pv-dialogue-body"`, focus returns to the canvas on close. Re-verified: focus on `pv-dialogue-close`, `aria-describedby` resolves, `Esc` returns focus to `CANVAS` |

**Re-verification on `699e34e`:** axe-core 4.14.1 **0 violations** on 19 states/pages (the 17 from `2fc50cc` plus the in-game project panel and dialogue); manual contrast **≥ 5.28:1** across every checked element (min `.v3-atlas-nav-numeral` / `.v3-atlas-lede` 5.28; Help `dt` 5.33; project panel 5.84–11.55); keyboard: Help trap, modal guards, dialogue focus/return, project panel focus/return all pass; mobile 390×844 + 844×390: HUD buttons ≥ 44×44, overflow 0, no overlap; unit **254/254**; E2E **61/61**; tsc clean; lint 0 errors / 26 warnings; build 16 routes; 0 console errors.

**No second review was run.** The standing rule is one fresh review per milestone; the reviewer's verdict named the fixes as localized and gave the exact re-verification conditions, which are all met on `699e34e` (recorded above). The scorecard above is the reviewer's on `2fc50cc`; the fixes are accessibility/ARIA/CSS/copy/flag changes with no visual redesign, so the whole-product scores are not expected to move.

---

## 11. Evidence index

| Artifact | Path |
|---|---|
| QA report (this file) | `reports/m6-v3-qa.md` |
| Reviewer rubric | `renders/m6/reviewer-rubric.md` |
| Performance | `renders/m6/perf.json` |
| Memory soak | `renders/m6/memory-soak.json` |
| Visual regression | `renders/m6/visual-regression.json`, `renders/m6/diffs/*.png` |
| Bundle | `renders/m6/bundle.json` |
| Captures | `renders/m6/renders/*.jpg`, `renders/m6/mobile-*.png` |
| Audits | `{axe-audit,contrast-check,keyboard-audit,mobile-audit}.json` (scratch, not committed) |
| Content intake | `docs/content-intake.md` |
| Hardware protocol | `docs/m1-v3-hardware-verification.md` |
| Tests | `tests/unit/m6qa.test.ts`, `tests/e2e/m6.spec.ts` |
