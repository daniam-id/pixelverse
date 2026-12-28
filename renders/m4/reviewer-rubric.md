# Blind review — PIXELVERSE M4 (the Cloud Parting, onboarding, the Atlas)

Reviewer: independent art-director / front-end reviewer (blind — no author reports, decisions log, notes or prior rubrics were read).
Branch: `m4-v3-atlas`, PR #7, head `16ffd72`.
Date: 2026-12-28.
Evidence base: the 26 captures in `renders/m4/` (JPG; lossless PNG originals were scratch captures, not committed), the M3-V3.1 capture set for regression, and live Playwright runs (Chromium 1260, SwiftShader for WebGL) against `https://daniam-id.github.io/pixelverse/`. Raw audit data: `{atlas-audit.json,game-audit.json,contrast.json}` (scratch, not committed).

---

## §0 Materials and method

**Captures inspected (every one at full frame, then 1.8–2× crops):**

- Atlas: `atlas`, `atlas-full`, `atlas-profile(-full)`, `atlas-projects(-full)`, `atlas-skills(-full)`, `atlas-experience(-full)`, `atlas-contact(-full)`, `atlas-mobile`, `atlas-projects-mobile`, `atlas-skills-mobile`, `atlas-projects-nojs`.
- Crops made for this review: map region 2× (`map-2x.png`), index 2× (`index-2x.png`), cover head 2× (`cover-head-2x.png`), rune cards 1.8× (`runes-18x.png`), project card 1.8× (`projectcard-18x.png`).
- Opening: `opening-clouds`, `opening-wordmark`, `opening-done`, `opening-mobile`.
- In-game: `ingame-atlas-profile`, `ingame-atlas-projects`, `ingame-atlas-skills`, `ingame-atlas-mobile`, `ingame-help`.
- Perf: `perf.json` (cross-checked, not trusted blindly — see §5).
- Regression: `renders/m3-v31/{village-play,kingdom-hero,kingdom-low,sanctuary-hero,sanctuary-low}.jpg` plus fresh live captures of the same views at 1440×900.

**Live checks run (headless Chromium via the repo's `playwright-core`):**

1. All six Atlas routes at 1440×900 and 390×844: status, `<title>`, meta description, OG/Twitter tags, `<h1>`, heading order, landmarks, skip link, `aria-current`, Tab order + computed focus ring, horizontal overflow, SVG alt text, contrast of all rendered text (composited against parchment/dark variables, alpha layers included), internal link crawl (15 unique hrefs).
2. JS-disabled context on all six routes: main text length, link count, title, status.
3. Bundle accounting: network `transferSize`/`encodedBodySize` of every script on `/atlas/` and on `/v3/?intro=0&quality=low`; raw script scan for Three.js markers.
4. First-content timing: TTFB, FCP, LCP, first-`h1` timestamp via paint/LCP PerformanceObservers at both viewports.
5. Game flows: fresh profile `/v3/?quality=low` → opening visible → Esc skip → localStorage → reload; `?intro=1` → "Skip to the Atlas" → navigation to `/atlas/`; button skip; `H` and `?` help → Esc; `M` in-game Atlas → tab switch → Esc; focus trap and Tab order inside the dialog; hint-line fade after continuous movement; reduced-motion (`prefers-reduced-motion: reduce`) for both `/atlas/` and `/v3/?intro=1`; console/page-error and HTTP ≥400 capture across all flows; `window.__pixelverse.stats()` on low quality in village and sanctuary views.
6. Live-vs-capture diff (MAD, p95, % pixels > 16) for nine Atlas captures, four opening captures, and the village/kingdom/sanctuary views.

**What I did not do:** modify the repo (except the requested rubric copy), run the test suite, or read any author-authored report/notes.

---

## §1 Scorecard

### Game criteria (0–10)

Previous full per-category values exist only for M3-V3.1 (the merged anchor); earlier milestones contribute overall scores only.

| # | Criterion | M1-V3.2 | M2-V3 | M2-V3.2 | M2-V3.3 | M3-V3 | **M3-V3.1** | **M4** |
|---|---|---|---|---|---|---|---|---|
| 1 | Material craftsmanship | — | — | — | — | — | 8.4 | **8.4** |
| 2 | Architectural detail | — | — | — | — | — | 8.4 | **8.4** |
| 3 | Composition | — | — | — | — | — | 8.5 | **8.5** |
| 4 | Character integration | — | — | — | — | — | 8.5 | **8.5** |
| 5 | Atmospheric depth | — | — | — | — | — | 8.8 | **8.9** |
| 6 | Original artistic identity | — | — | — | — | — | 8.9 | **9.0** |
| 7 | Gameplay appearance / cohesion | — | — | — | — | — | 8.6 | **8.6** |
| 8 | Overall premium feel | — | — | — | — | — | 8.5 | **8.5** |
| 9 | Would a player stop and admire it? | — | — | — | — | — | 8.8 | **8.8** |
| | **Overall** | 8.68 | 8.61 | 8.44 | 8.57 | 8.34 | **8.60** | **8.62** |

M4 arithmetic: (8.4 + 8.4 + 8.5 + 8.5 + 8.9 + 9.0 + 8.6 + 8.5 + 8.8) / 9 = **8.62**.

Why the two +0.1s: atmosphere for the dawn cloud-sea / curtain reveal (a new mood beat before the world), identity for extending the same pixel-and-parchment language off the 3D scene into a static artifact that still feels like the same product. Nothing in the 3D world changed, so material/architecture/composition/character stay at the M3-V3.1 marks (verified by fresh renders — §5).

### Atlas criteria (0–10)

| # | Criterion | Score | Key evidence |
|---|---|---|---|
| A1 | Map-room craft (parchment / ink / gold / pixel icons / star-chart / wax seal) | **8.4** | Layered parchment gradients + speckle, ink hand-drawn shoreline, three satellite islets with star-chart radial lines, compass rose, per-room pixel glyphs (6 runes, 5 room sigils), pixel PIXELVERSE wordmark with gold highlights. Deductions: **no wax seal anywhere** (brief explicitly names it; the wordmark is the closest thing), map is sparse (large empty upper-left quadrant, islets are plain ovals), and three labels collide with map geometry ("Project Kingdom" sits on the plateau dotted border, "Skill Sanctuary" crosses the green ring, "Origin Village" runs through the blue dashed path). |
| A2 | Typography & hierarchy | **8.7** | Clear three-tier system: pixel display (h1/card titles), serif book body (18 px / 1.55), small-caps tracked kickers. Roman-numeraled index, consistent left page → right page reading order, case-study h2/h3 sequencing is clean. Minor: the index `h2 "Index"` precedes the `h1` in DOM order on every page; gold ordinal numerals drop below body contrast (see A4). |
| A3 | Readability & speed (first content, no-JS, mobile) | **8.9** | Static HTML: FCP 100–404 ms (desktop 232/404 ms, mobile 100/196 ms, TTFB 31–133 ms); full content in HTML with JS off (main text 741–4 275 chars, 15–21 links per page); `/atlas/` gzip JS transfer 141.6 KB (9 chunks, no THREE/WebGLRenderer/OrbitControls strings), CSS 4.9 KB gzip, HTML 9.3 KB gzip. Zero horizontal overflow at 1440 and 390 on all six pages. Deduction: on 390 px the map + index consume the entire first ~800 px before any room heading (on `/atlas/projects/` the h1 lands around y≈830 of a 5 119 px page). |
| A4 | Accessibility (keyboard, focus, landmarks, contrast) | **8.3** | Skip link ("Skip to content" → `#atlas-main`) is first in tab order, appears on focus and moves focus to `<main>`; all focusable elements show a 3 px gold outline; landmarks `header / nav / main / footer` with `aria-label`s; SVG map is `role="img"` with a long descriptive label, all 11/12/6 SVGs labelled; `aria-current="page"` on the active index entry; rooms have `<h1>`; in-game dialog `role="dialog" aria-modal="true" aria-label`. Failures: gold numerals `I–V` are **2.02–2.33 : 1** at 12–13 px (AA needs 4.5) on all six pages; heading order `h2 → h1`; duplicated `nav[aria-label="Atlas rooms"]` on room pages (top bar + index). |
| A5 | Content completeness (profile, projects, skills, experience, contact) | **8.2** | All five rooms exist and are structurally complete: profile (bio, at-a-glance table, keepsakes), projects (3 case studies × overview/problem/solution/tech/outcomes/in-the-world/links), skills (6 runes grouped into surface/making with descriptions and tags), experience (timeline), contact (5 channels + "before you write"). But it is explicitly demonstration copy: contact rows are unlinked stubs ("Add your email address", "Add your profile link"), the contact intro tells the visitor to edit `src/content/contact.ts`, and each project's Links block renders "add a link in src/content/projects.ts" as visible text. Structure complete, final content not. |
| | **Atlas overall** | **8.50** | (8.4 + 8.7 + 8.9 + 8.3 + 8.2) / 5 |

### Per-area scores

| Area | Score | Note |
|---|---|---|
| Atlas cover (`/atlas/`) | 8.6 | Best page. Strong spread, clear CTA pair, map + index work as a single artifact. |
| Atlas profile | 8.4 | Good rhythm; At-a-glance grid + keepsakes; "DEMONSTRATION CONTENT" banner is the loudest thing on the page. |
| Atlas projects | 8.3 | Best case-study structure; placeholder link labels and 3 300 px length on desktop. |
| Atlas skills | 8.6 | Rune tiles are the strongest pixel-icon moment in the Atlas. |
| Atlas experience | 8.3 | Clean timeline; a little thin at 998 chars. |
| Atlas contact | 8.1 | Unlinked stub rows; page explains how to edit the source instead of offering a way to contact. |
| Opening (The Cloud Parting) | 8.2 | Wordmark dive is the signature beat; the cloud curtain is the weak half (see §2). |
| Onboarding (help + hints) | 8.6 | Help panel is clean, complete, on-brand; hint line fades after ~1.6 s of movement and is remembered. |
| In-game Atlas (`M`) | 8.5 | Matches the Atlas in typography and structure; focus trap and Esc work; no map on the left, demo banner carried into the game. |
| **M4 overall** | **8.62** | |

### Acceptance verdicts

| Target | Verdict | Evidence |
|---|---|---|
| Overall ≥ 8.5 | **MET** — 8.62 | §1 game table |
| Atlas ≥ 8.5 | **MET (borderline)** — 8.50 | §1 Atlas table; A4/A5 drag it to the line |
| No category below 8 | **MET** — min 8.2 (A5) | §1 |
| Opening reads as a signature moment | **MET with caveat** | Wordmark moment strong; cloud curtain reads as two blurred panes (§2) |
| Atlas route JS ≤ 150 KB gzip, no 3D engine | **MET** — 141.6 KB browser transfer, no Three.js strings | §5; headroom is ~8 KB |
| Game route ≤ 600 KB gzip | **NOT MET by 2.5 KB on my sample** — 602.5 KB transfer | §5; within measurement noise of the reported 599.3 KB |
| Content readable without JavaScript | **MET** | §5 no-JS table |
| Keyboard / screen-reader / a11y pass | **PARTIAL** | Skip link, focus ring, landmarks, labels, focus trap all pass; gold ordinal numerals fail AA contrast; `h2` before `h1`; duplicate nav labels |
| No regression in village / sanctuary / kingdom visuals | **MET** | Fresh live captures vs M3-V3.1 set; 0 console/page errors; same scene composition |

---

## §2 Per-area notes

### 2.1 The Atlas (six static pages)

**What works.** The spread genuinely reads as a two-page artifact: left parchment page with the chart, compass rose, title cartouche ("Hearthspire · the Close Archipelago") and an ink-lettered INDEX; right page with a consistent kicker → pixel display → serif body → cards rhythm. The top bar (dark desk, gold hairline, `PIXELVERSE Atlas` lockup + room links + "Enter the world") is the same HUD DNA as the game's top-right cluster, so the handoff from game to Atlas feels continuous. Room glyphs (the quill, the pavilion, the rune square, the ladder, the seal-ish ring) are crisp pixel art and the six rune tiles in `/atlas/skills/` are the best individual icons in the milestone.

**Set-piece notes.**
- *Map (left page).* Parchment, ink shore, dotted plateau, green skill ring, blue dashed path, gold road marker, compass rose, three satellite islets with thin star-chart rays. It is charming but thin: no depth cues, no seal or stamp, empty upper-left, and the three place names sit on top of the linework.
- *Index.* Roman numerals + glyph + pixel title + one-line gloss; on room pages the active room gets a wax-red tint + border, with `aria-current="page"`. This is the strongest navigation idea in the milestone.
- *Rune cards.* Dark square tile with gold pixel glyph, name + red small-caps epithet, two paragraphs, 3 tag pills. Reads as a real compendium entry.
- *Case-study cards.* Headed "Project I · Map Room / Atlas Engine", italic tagline, h3 sections (OVERVIEW / PROBLEM / SOLUTION / TECHNOLOGIES / OUTCOMES / IN THE WORLD / LINKS), tag pills, cross-links to the in-world views. The structure is the most professional content on the site. The Links section currently renders "Case study — add a link in src/content/projects.ts" / "Source code — add a link in src/content/projects.ts".
- *Contact.* Two-row grid of channel cards + "Before you write" parchment note. Every channel is a placeholder; the intro sentence instructs the reader to edit a TypeScript file.
- *Mobile.* Single column, map first, then index, then room — clean, no overflow, 390 px body is comfortable. Cost: on a room page the user sees ~2 screens of map/index before the room heading.

### 2.2 The Cloud Parting (opening in `/v3/`)

- *Clouds.* Two soft-focus panes split 50/50 with a hard vertical seam; peach / cream bokeh blobs over a dusk gradient; "Raising the archipelago…" in italic at lower left; "Skip intro [Esc]" (dark button) and "Skip to the Atlas" (gold button) at lower right. It reads as a misty curtain rather than pixel-art clouds — a style break from the crisp world behind it. The seam is visible at both 1280×720 and 390 px.
- *Reveal + wordmark.* At ~2 s the panes open onto the village; the pixel "PIXELVERSE" wordmark, gold with a red drop, assembles across the pavilion, then clears; copy moves to "The clouds are parting…". The wordmark is dramatic and on-brand, though its centre letters fight the pavilion/bell for contrast.
- *Timing.* Measured on SwiftShader: skip controls appear at ~0.9 s, opening auto-completes at ~5.9 s. Reduced-motion: static card, controls at 0.44 s, auto-dismiss at ~1.2 s, zero running animations (`getAnimations()` → 0).
- *Behaviour.* Esc ends it and writes `pv-intro-seen=1`; reload goes straight into the village; "Skip to the Atlas" navigates to `/atlas/`; `?intro=1` forces it, `?intro=0` skips.

### 2.3 Onboarding

- `H` and `?` both open "Help & Controls" (role=dialog, closes on Esc): a two-column key/action table (MOVE, SPRINT, INTERACT, CAMERA, ATLAS, HELP, CLOSE A PANEL), plus "Open the Atlas" and "Full Atlas page ↗". Typography and key caps match the HUD.
- The bottom-left control hint (`W A S D move · Shift sprint · click to walk / E interact · M Atlas · H help`) sits over the scene at 100 % opacity; it fades only after ~1.6 s of *cumulative* movement (a 0.7 s press did not dismiss it; a 3 s press did) and is persisted in `pv-hints-seen`, so it stays gone after reload. The threshold is a touch long — a new player who taps one key and stops still sees the strip.

### 2.4 In-game Atlas (`M`)

- Opens as a parchment sheet over a dimmed scene: left column of 5 room buttons with the same pixel glyphs (active button = red tint), right column with the room content, header with "Open the full Atlas ↗" and "Close [Esc]".
- Shares the content model with the static pages (same headings, same banner, same at-a-glance / project / rune cards).
- Accessibility: `role="dialog" aria-modal="true" aria-label="The Atlas"`, focus lands on Close, Tab cycles inside the dialog, all controls show a 3 px focus outline, Esc closes. Room buttons use `aria-pressed` toggles inside `nav[aria-label="Atlas rooms"]` (fine; not a tablist).
- Weak spots: the "DEMONSTRATION CONTENT — Edit the typed files in src/content/" banner is the first thing inside the game overlay; there is no map, so the "map room" framing is only text; the mobile sheet pushes the content below a 2-row tab block.

---

## §3 Ranked defects

### Major

1. **Open Graph metadata incomplete on the live build.** `/atlas/` ships `og:title`, `og:description`, `twitter:title`, `twitter:description`, `twitter:card=summary`, but **no `og:image`, `og:url`, `og:type`**. `public/atlas/og-card.png` exists in the repo (350 KB) but `out/atlas/og-card.png` was not emitted and `GET /atlas/og-card.png` returns **404**. Cause visible in source: the `og:image`/`url` fields are gated behind `SITE_URL`, which is unset in the build; and the asset is missing from the exported `out/atlas/`. Brief explicitly requires "SEO metadata and Open Graph". Fix: set `SITE_URL`, emit the card, switch `twitter:card` to `summary_large_image`.
2. **Developer placeholder copy is rendered as content.** `/atlas/projects/` Links blocks print "Case study — add a link in src/content/projects.ts" and "Source code — add a link in src/content/projects.ts"; `/atlas/contact/` prints "Add your own addresses in src/content/contact.ts" in the page intro and shows unlinked "Add your email address" rows; the in-game Atlas inherits the same banner copy. A "DEMONSTRATION CONTENT" banner is honest, but the link labels read as leaked scratch notes rather than sample content.
3. **Gold ordinal numerals fail WCAG AA contrast.** `.atlas-index-numeral` (12 px) and `.atlas-card-numeral` (13 px) render `#c1902f` on parchment: **2.33 : 1** at rest and **2.02 : 1** on the active (wax-tinted) index row — on all six pages. Every other text element I measured passes. Because the numerals are inside the link text (`I Profile …`), this is a real AA failure for an "a11y pass" milestone. Fix: darken to `#7a5c39`-class sepia or bold the numeral and use `--ink`.

### Minor

4. **Game route JS is at/over the budget line.** Measured `transferSize` on `/v3/?intro=0&quality=low`: **602.5 KB** (17 scripts, 1 994 KB decoded) vs the 600 KB target; reported 599.3 KB. It is inside noise but there is no headroom — any opening chunk or new HUD module tips it over.
5. **Stale version chip in the HUD.** The top-left pill still reads **"M3-V3.1 · Origin Village · HD-2D Hybrid"** (and "M3-V3.1 · Project Kingdom", "M3-V3.1 · Skill Sanctuary") in the M4 build — visible in every game capture including `opening-done.png` and fresh live captures.
6. **Heading order on every Atlas page.** The index block (`<h2>Index</h2>`) is first in DOM order, so `h2` precedes the page `h1`. Screen-reader heading navigation meets the section label before the page title. Fix: `<p>`/`aria-hidden` for "INDEX", or move the `<h1>` above.
7. **Duplicate `nav` label on room pages.** Two `navigation` landmarks share `aria-label="Atlas rooms"` (top bar + index). Give one "Atlas rooms" and the other "Atlas index".
8. **Atlas cover lacks `aria-current` (n/a) and the in-game Atlas tabs are not a tablist.** The `aria-pressed` toggle pattern is acceptable, but a `role="tablist"` with arrow-key switching would be more discoverable for screen-reader users; arrow keys currently do nothing between rooms.

### Polish

9. **Map label collisions and sparse chart.** "Project Kingdom" sits on the plateau dotted line, "Skill Sanctuary" crosses the green ring, "Origin Village" overlaps the blue dashed path; labels are ~10–11 px (small for 1440) and sepia on parchment. Upper-left quadrant is empty; islets are plain ovals. No wax seal or stamp — the one brief element that never appears.
10. **Opening cloud curtain.** Hard 50/50 vertical seam + soft bokeh clouds contrast with the crisp pixel world; the seam is especially visible on mobile. The wordmark also loses its middle letters against the pavilion/bell. A pixel-dithered cloud layer and a feathered seam would make this read as the signature moment the brief wants.
11. **Mobile page order.** On 390 px the entire map + index precede the room heading (~830 px down on `/atlas/projects/`). Consider collapsing the map behind a "Map" toggle or moving the index below the first card on small screens.
12. **Hint fade threshold.** The bottom-left hint needs ~1.6 s of *cumulative* movement before fading; a tap of W leaves it visible. Persisting the dismissal works.
13. **In-game Atlas has no map.** The static cover sells "The Atlas — the map room"; the in-game sheet is tabs + cards only. Even a small header vignette of the chart would carry the metaphor in.
14. **"DEMONSTRATION CONTENT" banner in the in-game sheet** is the first block of every room tab; fine for a demo build, but it dominates the overlay's first screen.

---

## §4 What improved / what regressed vs M3-V3.1 (8.60)

**Improved**
- New surface (Atlas) carries the same artistic identity into a no-WebGL artifact; identity and atmosphere scores tick up (8.9 → 9.0, 8.8 → 8.9).
- Onboarding: help panel is always available on `H`/`?`, the control hint dismisses and is remembered, and the in-game Atlas gives the world a second, crisp reading surface on one typed content model.
- The opening adds a designed mood beat (dawn cloud sea → wordmark → dive) with skip button, Esc, localStorage memory, a "Skip to the Atlas" path, and a genuine reduced-motion branch (static card, ~1.2 s vs ~5.9 s).
- Atlas performance is real: FCP ≤ 0.4 s, content intact with JS off, 141.6 KB gzip JS, no 3D engine, zero overflow at 390 px.
- Accessibility fundamentals on the new pages are stronger than typical: real skip link with focus transfer, visible 3 px focus ring on every focusable, labelled map SVG, `aria-current`, focus-trapped dialog, Esc-closable panels.

**Regressed**
- Nothing in the 3D world: fresh live captures of village / kingdom / sanctuary show the same composition and details as M3-V3.1; no console errors, no failed requests.
- The HUD version chip is now stale ("M3-V3.1" on an M4 build) — a visible text regression introduced by the new milestone.
- The game bundle is 2–3 KB heavier and now sits on the 600 KB line.

---

## §5 Live verification summary

### Atlas routes (all 200; 1440×900 and 390×844, JS on and off)

| Route | Title | H1 | Overflow desktop/mobile | No-JS main text / links | Idx aria-current | Landmarks |
|---|---|---|---|---|---|---|
| `/atlas/` | The Atlas — the quick-access map room | The whole world, on one page. | 0 / 0 | 1 075 chars / 21 | — | header, nav×2, svg[img], main#atlas-main, section, footer |
| `/atlas/profile/` | Profile · PIXELVERSE Atlas | A portfolio you can walk through. | 0 / 0 | 1 775 / 15 | ✔ | same |
| `/atlas/projects/` | Projects · PIXELVERSE Atlas | Three pavilions, three case studies. | 0 / 0 | 4 232 / 18 | ✔ | same |
| `/atlas/skills/` | Skills · PIXELVERSE Atlas | Six runes, six crafts. | 0 / 0 | 2 287 / 16 | ✔ | same |
| `/atlas/experience/` | Experience · PIXELVERSE Atlas | The road so far. | 0 / 0 | 982 / 15 | ✔ | same |
| `/atlas/contact/` | Contact · PIXELVERSE Atlas | Say hello. | 0 / 0 | 741 / 15 | ✔ | same |

- Meta descriptions: unique per page. `lang="en"`, canonical `/atlas/` present on the cover. OG/Twitter: see defect 1.
- Link crawl of every internal href found (18 targets incl. `#atlas-main` anchors, `/v3/`, `?shot=` views): **all 200, no 404s**.
- Heading counts/order: cover `h2 Index → h1 → h2 The five rooms → h2 How it is made`; projects `h2 Index → h1 → h2 card → h3 × 7 …` (h2-before-h1 issue noted).

### Timing and bundle size

| Metric | `/atlas/` (1440) | `/atlas/` (390) | `/atlas/projects/` (1440/390) |
|---|---|---|---|
| TTFB | 57–133 ms | 58 ms | 72 / 31 ms |
| FCP | 404 ms (run 1) | 196 ms | 232 / 100 ms |
| LCP | 404 ms | 208 ms | 232 / 100 ms |
| First `<h1>` in DOM | 334 ms | 153 ms | 126 / 55 ms |
| HTML transfer (gzip) | 9.3 KB | 9.4 KB | 12.0 KB |

- **JS on `/atlas/`:** 9 chunks, **141.6 KB transfer** (gzip from server; largest `1w998bag4a2ul.js` 72.1 KB, `2b078d-l19li7.js` 46.5 KB), 566 KB decoded. No chunk contains Three.js / WebGLRenderer / OrbitControls. (Recompressing the decoded bodies offline at zlib-9 gives 175.8 KB — higher than the wire size because the server's gzip is tighter; the budget is judged on what the browser pays: 141.6 KB.)
- **CSS:** 4.9 KB gzip.
- **Game `/v3/?intro=0&quality=low`:** 17 JS responses, **602.5 KB transfer**, 1 994 KB decoded; other transfer: 915 KB images, 5.1 MB fetched data, 102 KB CSS. Budget 600 KB → 2.5 KB over on this sample.
- Console/page errors: **0** across all Atlas and game flows. Failed requests: only benign Next.js prefetch `ERR_ABORTED` RSC fetches queued on navigation; no HTTP ≥ 400. (`/atlas/og-card.png` 404 was found by a direct request, not linked from the page.)

### Keyboard / focus / a11y

- Tab order on `/atlas/`: Skip to content → brand → Profile → Projects → Skills → Experience → Contact → Enter the world → 5 index entries → "Enter Adventure Mode" → …; every focused element computed `outline: 3px solid rgb(242,193,78)`.
- Skip link: first Tab focuses "Skip to content" (`href="#atlas-main"`), Enter sets `#atlas-main` and moves focus to `<main id="atlas-main">`.
- Contrast (all rendered text, composited): every body/heading/link/pill/kicker passes AA; **only** `.atlas-index-numeral` / `.atlas-card-numeral` fail — 2.33 : 1 at rest, 2.02 : 1 active (12–13 px, `#c1902f` on `#f3e6c9`).
- Reduced motion on `/atlas/`: no animations; only the skip-link 120 ms top transition remains.

### Game flows

| Flow | Result |
|---|---|
| Fresh visit `/v3/?quality=low` | Opening appears (skip controls visible); buttons `Skip intro Esc` + link `Skip to the Atlas` (`/atlas/`); no localStorage key until skip |
| Esc on opening | Intro dismissed; `pv-intro-seen=1`; HUD + canvas visible |
| Reload | No opening; canvas renders; localStorage retained |
| Button "Skip intro" on `?intro=1` | Intro dismissed, key written |
| "Skip to the Atlas" link | Navigates to `/atlas/` (title "The Atlas — the quick-access map room") |
| `H` / `?` help | Opens "Help & Controls" (`role=dialog`); Esc closes both ways |
| `M` in-game Atlas | `role=dialog aria-modal="true" aria-label="The Atlas"`; 5 room buttons `aria-pressed`; focus lands on Close; Tab cycles inside the dialog (focus trap OK); selecting Projects swaps content to "Atlas Engine"; "Open the full Atlas ↗" → `/atlas/`; Esc closes |
| Hint line | `.pv-hint` visible at 100 %; after 3 s continuous W → removed + `pv-hints-seen=1`; remains hidden after reload; 0.7 s press does not dismiss |
| Intro duration | normal: skip controls at ~0.9 s, auto-complete at ~5.9 s · reduced-motion: controls at 0.44 s, auto-dismiss at ~1.2 s, 0 animations |
| Errors/failed requests | 0 console errors, 0 pageerrors, 0 HTTP ≥ 400 in all flows |

### Live-vs-capture diffs (MAD / p95 / % > 16)

| Pair | MAD | p95 | % > 16 |
|---|---|---|---|
| atlas-full ↔ live /atlas/ | 0.50 | 2 | 0.10 |
| atlas-profile-full ↔ live | 0.51 | 2 | 0.09 |
| atlas-projects-full ↔ live | 0.51 | 2 | 0.05 |
| atlas-skills-full ↔ live | 0.49 | 2 | 0.08 |
| atlas-experience-full ↔ live | 0.51 | 2 | 0.12 |
| atlas-contact-full ↔ live | 0.55 | 2 | 0.13 |
| atlas-mobile ↔ live 390 | 0.65 | 2 | 0.19 |
| atlas-projects-mobile ↔ live 390 | 0.70 | 3 | 0.10 |
| atlas-skills-mobile ↔ live 390 | 0.64 | 2 | 0.16 |
| opening-clouds (1280×720) ↔ live start | 1.60 | 4 | 0.19 |
| opening-wordmark ↔ live same offset | 25.59 | 132 | 54.67 (frame-timing difference, not a content difference) |
| opening-done ↔ live village | 41.70 | 151 | 79.55 (camera/animation phase; identical layout & HUD) |
| opening-mobile ↔ live 390×2 | 68.59 | 193 | 87.06 (animation phase) |

The nine Atlas captures match the served build essentially pixel-for-pixel (MAD ≤ 0.7, p95 ≤ 3). The opening's first frame matches; later frames differ only by animation phase.

### Render stats (`window.__pixelverse.stats()`, SwiftShader — proxies only)

- Village, low: `calls 50, mainCalls 89, triangles 115 693, textures 48, geometries 50, frameMs 207.6 (≈5 fps software), loadMs 1 802`.
- Sanctuary hero shot, low: `calls 56, triangles 113 975, textures 48, geometries 67, frameMs 200.6, loadMs 1 612`.
- Renderer string: `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))` — no real-GPU FPS claim is possible here.

---

## §6 Recommendation

**Approve with minor fixes.**

M4 delivers what it promised: a readable-no-JS Atlas with real craft, a skippable and remembered opening with a genuine reduced-motion branch, an always-available help panel, a working in-game Atlas, real a11y infrastructure, and no visual regression in the world. The scorecard lands at **8.62 overall / 8.50 Atlas**, both meeting the ≥ 8.5 targets, with the lowest category at 8.2.

The fixes I would want landed before calling it done are all small and local:

1. Ship the Open Graph image on the deployed build (`SITE_URL` set, `og-card.png` emitted into `out/atlas/`, `og:url` / `og:type` / `summary_large_image`).
2. Replace the "add a link in src/content/projects.ts" labels and the contact "add your address in src/content/contact.ts" paragraph with neutral, visitor-facing sample copy (or remove the Links rows while they are placeholders).
3. Darken the gold ordinal numerals to pass AA (`#7a5c39`-class) — 20 lines of CSS, gets A4 over 8.5.
4. Bump or remove the stale "M3-V3.1" chip in the HUD.
5. Move the `h1` above the index heading (or demote "Index" out of the heading outline) and give the two navs distinct `aria-label`s.

**What would flip this to "another focused pass needed":** treating the Open Graph asset/metadata and the AA contrast failure as out of scope; or if the product genuinely intends to ship placeholder copy in the contact and project links, which would make the Atlas an unfinished artifact rather than a finished one. The 2.5 KB game-bundle overshoot on my sample is inside noise but should be watched — it is the only quantitative miss against the stated budgets.
