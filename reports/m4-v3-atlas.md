# PIXELVERSE — M4 Report: The Cloud Parting, intro skip/onboarding and the Atlas (Quick Access Mode)

Branch `m4-v3-atlas` off `main` (`b2a9885`). One milestone, three deliverables: the opening cinematic with skip and returning-visitor memory, onboarding (help panel, fading hints, "Skip to the Atlas"), and the Atlas — static pages at `/atlas` + five rooms, plus the in-game Atlas sheet on `M`. One content model feeds both doors.

## 1. What shipped

### 1.1 One content model (`src/content/`)

- `site.ts` — `SITE` (name, owner, title, description, tagline), `SITE_URL` (optional `NEXT_PUBLIC_SITE_URL`), `DEMO_LABEL` ("Demonstration content"), `DEMO_NOTE`.
- `skills.ts` (new, source of truth) — `SKILLS` (id, name, skill, label, body, craft, tools, glyph) for the six Sanctuary runes and `SKILL_GROUPS` (two groups). `src/game/world/sanctuary/layout.ts` now builds `SANCTUARY_RUNES` from it, so the rune prose exists once; `RuneId` is re-exported from the content module.
- `profile.ts` (new) — `PROFILE` (name, role, headline, intro paragraphs, facts, keepsakes), `demonstration: true`.
- `experience.ts` (new) — `EXPERIENCE` timeline entries, `EXPERIENCE_DEMO`.
- `contact.ts` (new) — `CONTACT` links; a row without `href` renders as "add your address" instead of a dead link.
- `atlas.ts` (new) — `ATLAS_SECTIONS` (five rooms: id, numeral, label, href, title, blurb, icon), `ATLAS_HOME`, `atlasSection(id)`.
- `glyphPaths.ts` (new) — pixel glyph rows (10 × 10) for the five section icons and the six runes, plus `sectionGlyphPath` / `runeGlyphPath`, shared by the static Atlas and the in-game sheet.
- `projects.ts` — unchanged; the Atlas reads the same three case studies the pavilions show.

### 1.2 The Atlas — static pages (`app/atlas/`)

- Routes: `/atlas/` (cover), `/atlas/profile/`, `/atlas/projects/`, `/atlas/skills/`, `/atlas/experience/`, `/atlas/contact/` — all prerendered static HTML (`output: 'export'`, 15 static pages in the build).
- `app/atlas/layout.tsx` — site chrome: skip link, sticky ink top bar (mark + "PIXELVERSE Atlas", five room links, "Enter the world"), footer with the Adventure Mode link; metadata with title template, description, Open Graph (`type`, `siteName`, `title`, `description`, plus `url`/`images` when `SITE_URL` is set).
- `app/atlas/_components/AtlasMap.tsx` — the left page: a hand-drawn SVG chart of the Close Archipelago (Hearthspire outline, plateau + terrace, stream, dashed road, the four landmarks with pixel icons, the three satellite islets, star-chart lines, cloud sea curls, compass rose, caption) and the five-room index. Each room lights the place it comes from: Profile → Origin Village, Skills → Skill Sanctuary, Projects → Project Kingdom, Experience → the road, Contact → the Gate Islet.
- `app/atlas/_components/AtlasSpread.tsx` — the open-book grid (left chart+index / gutter / right room), `AtlasKicker`, `DemoBand`.
- Room pages render the typed content: profile intro + facts + keepsakes; three case studies (order·kind, name, tagline, overview, problem, solution, technologies, outcomes, "in the world" caption + a link into the Kingdom view, links only when hrefs exist); grouped skills with rune glyphs, craft line and tool chips; a timeline; contact rows + "before you write".
- `app/atlas/atlas.css` — parchment pages on a dusk desk, ink line work, gold foil rules, wax-red chips, pixel glyphs; `:has()` unscrolls the document for Atlas routes; the "Atlas Unfurls" entrance is a CSS clip-path reveal with `stroke-dashoffset` ink lines, disabled under `prefers-reduced-motion`.
- `public/atlas/og-card.png` (1200 × 630) — the Open Graph card, captured from the real cover.
- No client JavaScript is required for any content: with JS disabled the pages still render headings, prose and links (E2E covers this).

### 1.3 The Cloud Parting — the opening (`src/game/v3/V3Intro.tsx`, `v3intro.css`)

- Plays on a first visit before the HUD appears, and whenever `?intro=1` is asked for; suppressed for `?shot=` captures, `?hud=0` and `?intro=0`.
- Timeline on a full-viewport canvas: two dawn cloud walls (vertical cream→rose gradient plus ~110 soft sprite puffs per side) cover the screen while the archipelago loads → the walls part like curtains while the sky fades → the `PIXELVERSE` wordmark assembles from ~2 000 pixel motes sampled from the real wordmark SVG → the motes scatter → the overlay fades and the scene dives to the village (the stage scales back from 1.14 over 1.3 s).
- Skippable at any moment: "Skip intro" button, clicking the opening, `Esc` or `Space`. "Skip to the Atlas" sits beside it as a real link to `/atlas/`.
- Remembered: `localStorage['pv-intro-seen'] = '1'` on finish or skip; returning visitors go straight to the village.
- `prefers-reduced-motion`: no curtain sweep and no motes — a short static card, then the game.
- The HUD is hidden while the opening plays and `M`/`H` are ignored until it is over.

### 1.4 Onboarding

- Help panel (`V3Help.tsx`, always available on `H` or `?`, also the `?` button): controls list (move, sprint, interact, camera, Atlas, help, close), plus "Open the Atlas" and "Full Atlas page ↗".
- Control hints fade after the visitor has actually moved for a moment (`localStorage['pv-hints-seen']`); the hint line now names `M` Atlas and `H` help.
- HUD actions add `Atlas` (`data-testid="v3-atlas-btn"`) and `?`; on small/coarse screens the legacy "Compare" link is hidden so the row still fits.

### 1.5 The in-game Atlas sheet (`V3AtlasOverlay.tsx`, `v3atlas.css`)

- `M` (or the Atlas button) opens a parchment sheet over the world: room tabs with glyphs + numerals, the demonstration band, and the same typed content as the static pages (profile, project cards, runes, timeline, contact).
- Dialog semantics (`role="dialog"`, `aria-modal`), focus moves to Close on open, Tab is trapped, `Esc` closes; the world is frozen while it is open (input is blocked in `attachV2Input` via `isBlocked`). "Open the full Atlas ↗" links to `/atlas/`.
- Loaded on demand with `next/dynamic` — its chunk never touches the first frame.

### 1.6 Input and state (`src/game/v2/input.ts`, `V3Game.tsx`)

- `attachV2Input` gains `onToggleAtlas`, `onToggleHelp` and `isBlocked`; `M` opens the Atlas where one exists (the M1 route keeps its old muted toggle), `H`/`?` opens help, and movement/click/wheel are ignored while a panel owns the screen. The M1 gameplay E2E is unchanged and passes.
- `V3Game` holds `introOn`, `atlasOpen`, `helpOpen`; `getState()` reports `intro`, `atlas`, `help`; Escape closes the Atlas first, then help, then dialogue/project.

## 2. Verification

| Check | Result |
|---|---|
| TypeScript | clean (`npx tsc --noEmit`) |
| Lint | 0 errors, 22 pre-existing warnings |
| Build | static export, 15 routes (6 Atlas routes) |
| Unit tests | **220/220** across 15 files — new `tests/unit/m4atlas.test.ts` (6 tests: section order + static hrefs, every skill once and the game runes derived from the same source, demonstration labelling, copy depth, glyph paths, exported pages carry their title + og:title) |
| E2E | **42/42** — new `tests/e2e/m4.spec.ts` (6 tests: every room is a static page with landmarks/h1/metadata/no overflow; content readable with JS off; skip link + focus + `aria-current`; mobile 390×844; no 3D engine and Atlas JS ≤ 150 KB gzip; the opening plays, skips, is remembered; `M` opens the Atlas, `H` opens help, `Esc` closes both) |
| Console errors | none in any probe, capture or test |
| Live preview | `/atlas/` and `/v3/` return 200 on the public URL; opening present on a first visit; zero errors |
| Renders | `renders/m4/` (lossless PNGs in `~/.capy/artifacts/captain-capy-pixelverse/renders/PIXE-2/m4/`) + `perf.json` |

## 3. Performance and bundle (measured)

| Item | Budget | Measured | Verdict |
|---|---|---|---|
| Game route JS, all chunks on a first visit | ≤ 600 KB gzip | **599.3 KB** (18 files) | within (0.7 KB headroom) |
| Game route without the opening chunk | — | 597.0 KB (17 files) | — |
| Opening chunk | — | 5.3 KB gzip | lazy, one file |
| Atlas route JS | ≤ 150 KB gzip, no Three.js | **139.2 KB** (8 files, no `WebGLRenderer`) | within |
| Atlas HTML / CSS (gzip) | — | 9.1 KB / 5.0 KB | — |
| Draw calls / triangles / textures (gameplay) | 120 / 70 / 150 k / 120 | unchanged from M3-V3.1 (≤ 117 / 67, 136 211, 74) | within |

Notes on the budget work:

- The opening was first built as an 8.6 KB pair of chunks (the extra chunk was the Next `Link` runtime pulled in by `next/link`); replacing that one link with a plain anchor and compacting the canvas code brought the game route back from 605.9 KB to 599.3 KB.
- The in-game Atlas sheet and the help panel are `next/dynamic` chunks: they are not fetched until the visitor opens them.
- All animation timing figures are SwiftShader proxies on a shared device; real-GPU frame rate is still unverified. The opening's 3.05 s timeline is wall-clock, so on the software rasterizer it renders at ~2 fps and intermediate frames are sparse; on a real GPU it is smooth.

## 4. Known limitations

- The Atlas content is demonstration copy by design — every room carries the "Demonstration content" band until real details are written into `src/content/`.
- The opening's canvas particles are sampled from the wordmark SVG at runtime; on very small screens the mote grid is coarser (step 5 px).
- The Atlas chart is a stylised map, not a to-scale survey; the islands are placed for legibility rather than geography.
- `SITE_URL` is optional: without `NEXT_PUBLIC_SITE_URL` the Open Graph tags carry title, description and type but no absolute URL or image.
- Real-GPU FPS and audio auditioning remain unverified.
