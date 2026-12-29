# PIXELVERSE

**Every adventure tells a story.**

PIXELVERSE is a handcrafted HD-2D interactive portfolio world: a small archipelago above a sea of clouds, built as a playable indie RPG. It is Adam Dani's portfolio — but nothing about it reads like a résumé. You walk the island, ring the bell, wake the runes, and the projects are pavilions you can step into.

**Live:** https://daniam-id.github.io/pixelverse/ · **Version:** v1.0.1 · **Release notes:** [`docs/release-notes.md`](docs/release-notes.md)

![Origin Village at golden hour](renders/m6/renders/golden-village.jpg)

| Skill Sanctuary at night | Project Kingdom at dusk |
|---|---|
| ![Skill Sanctuary at night](renders/m6/renders/night-sanctuary.jpg) | ![Project Kingdom at dusk](renders/m6/renders/dusk-kingdom.jpg) |
| **The Atlas (Quick Access Mode)** | **The Journal** |
| ![The Atlas cover](renders/m6/renders/atlas-cover.jpg) | ![The Journal — keepsakes](renders/m6/renders/journal-keepsakes.jpg) |

## Two doors

| Door | Where | What it is |
|---|---|---|
| **Adventure Mode** | `/v3/` | The playable island: Origin Village, the Skill Sanctuary, the cliff stair, the gorge bridge and Project Kingdom, with a ten-minute day/night clock, the Lantern Tide, the beacon path, keepsakes, discoveries, threads, the Journal and live-synthesised audio. WebGL, keyboard and touch. |
| **Atlas Quick Access Mode** | `/atlas/` | The quiet door: a parchment map room with Profile, Projects, Skills, Experience, Contact and the Field journal. Static HTML, readable in seconds, no WebGL, works with JavaScript off. |

The two doors link to each other everywhere: the game's skip link, HUD, Help panel, Atlas overlay and Journal open the Atlas; every Atlas room has an "Enter the world" link back to the island.

## What is on the island

- **Origin Village** — the bell pavilion, the inn, the Elder's house, the windmill, the well, the signpost, the villagers, the stream and the overlook.
- **The Skill Sanctuary** — a raised stone terrace on the east cliff: six rune stones (Light, Motion, Sound, Weather, Making, Gravity), the Keeper's hut, the ruined arch, the spring and waterfall, the sky-garden behind the waterfall, and the constellation that wakes when all six runes are lit.
- **Project Kingdom** — the gorge bridge, the gatehouse, the great hall, the banner terrace, three project pavilions with live miniatures and inspection panels, the herald, the lookout and the Journey Tower.
- **The living world** — one ten-minute clock drives the sun, fog, sky veil, lanterns, windows, fireflies, NPC schedules and the music night mix. At dusk the Lantern Tide lights the village lamps in a wave; at night the beacon path reveals itself from the lookout.
- **Keepsakes, discoveries and threads** — 10 keepsakes, 14 discoveries and 4 light threads; 5 chests, 4 waystones with fast travel from the Journal, the Keeper's Song crystal puzzle, the sky-garden and the night stranger. Nothing can be failed.
- **The Journal (J)** — Keepsakes / Discoveries / Threads / Travel tabs, a "new since last opened" badge, keyboard operable with a focus trap.
- **Audio** — live Web Audio synthesis, no audio files: 20 SFX, three location themes, a night layer, mute and volume.
- **The Atlas** — `/atlas/` cover, Profile, Projects, Skills, Experience, Contact and the Field journal; static parchment pages with the island chart; the same typed content as the in-game Atlas overlay (M) and project panels.
- **The V2 experiments** — `/v2/` keeps the three M1-V2 pipeline experiments (A 2D, B 3D, C hybrid) as a compare page linked from the HUD.

## Quick start

Requires Node 24 (or ≥ 20.9) and npm.

```bash
npm ci                 # install dependencies
npm run dev            # dev server at http://localhost:3000
npm run build          # static export → out/
npm run serve          # serve out/ at http://127.0.0.1:4399
npm test               # vitest unit suite (257 tests)
npm run e2e            # Playwright E2E suite (61 tests; needs the cached Chromium or PLAYWRIGHT_CHROMIUM_EXECUTABLE)
npm run typecheck      # tsc --noEmit
npm run lint           # eslint
node scripts/measure-bundle.mjs   # gzip bundle measurement → renders/m7/bundle.json
```

**Subpath build (the GitHub Pages target):**

```bash
npm run build:pages    # NEXT_PUBLIC_BASE_PATH=/pixelverse NEXT_PUBLIC_SITE_URL=https://daniam-id.github.io/pixelverse next build
npm run verify:subpath # serves out/ under /pixelverse/ and checks every route, asset, link, OG/canonical URL and 404
```

Build-time environment variables:

| Variable | Root build (local dev) | GitHub Pages build |
|---|---|---|
| `NEXT_PUBLIC_BASE_PATH` | unset | `/pixelverse` |
| `NEXT_PUBLIC_SITE_URL` | the local origin, e.g. `http://localhost:3000` | `https://daniam-id.github.io/pixelverse` |

Useful URL parameters on `/v3/`: `?quality=high|medium|low`, `?clock=golden|dusk|night|dawn|day` (or seconds), `?clockrate=0` to freeze the clock, `?reduced=1` / `?reduced=0` to force or opt out of reduced motion, `?perf=1` for the read-only performance overlay, `?shot=benchmark|sanctuary|kingdom` for the hero framings, `?intro=0` to skip the opening.

## Project structure

```
app/                 Next.js App Router: / (legacy M1-R root), /v3/ (Adventure Mode), /atlas/ (cover + five rooms + journal),
                     /v2/ (pipeline experiments), 404, robots.txt, sitemap.xml, icon
src/
  content/           Typed content: profile, projects, skills, experience, contact, site, keepsakes,
                     discoveries, threads, atlas, glyphs, paths (basePath helper)
  game/
    v3/              Adventure Mode: SceneV3, V3Game, V3HUD, V3Journal, V3Help, V3AtlasOverlay, V3Living,
                     V3Sanctuary, V3Kingdom, V3Set, V3PostFX, dayNight, districtNear, visibility, layout
    v2/              The M1-V2 pipeline experiments and the shared input/state stores
    audio/           Live Web Audio synthesis: engine, music (three themes + night layer), sfx, dsp, theory
    world/           Village, sanctuary and kingdom layouts, terrain, colliders, nav
    characters/      Sprite atlases and animation data
    art/             Painted plate library (trees, isles, signs, sail, clouds, ridges, sky, buildings)
    ui/, theme/      HUD primitives, fonts, palette
public/              Static assets: art plates, textures, sprites, models, fonts (+ OFL licenses), v2/v3 plates, og-card
tools/               Reproducible asset generators: pixel-art plates, textures, sprites, Blender scripts, fonts, wordmark
scripts/             serve-out.mjs (static server), measure-bundle.mjs, verify-subpath.mjs, perf.ts
tests/               unit/ (vitest) and e2e/ (Playwright)
docs/                release notes, deploy, content intake, hardware verification, provenance, quality gates,
                     decisions, backlog
reports/             Milestone reports (M1 → M6; M7 ships as the release notes)
renders/             Approved captures, diffs, perf/soak/bundle/visual-regression evidence per milestone
.github/workflows/   pages.yml — GitHub Pages deploy on push to main / workflow_dispatch
```

## Quality and verification

- **PR quality gate:** [`.github/workflows/quality.yml`](.github/workflows/quality.yml) runs on every pull request as one job, `quality`: typecheck, lint (0 errors / 0 warnings), 257 unit tests, PQF core tests, root build, bundle budget gate (`npm run pqf:bundle`: game ≤ 600 KiB, Atlas ≤ 150 KiB, no three.js in the Atlas), 61 root E2E tests, the `/pixelverse/` subpath build + `verify:subpath`, and 24 subpath E2E tests (`PW_BASE_PATH=/pixelverse`). What it enforces and what stays manual is in [`docs/pqf-operations.md`](docs/pqf-operations.md).
- **Accessibility:** axe-core 4.14.1 — 0 violations on 19 states/pages; manual contrast ≥ 5.28:1; skip links; Journal, Atlas and Help focus traps; modal guards; canvas role/label/description; `prefers-reduced-motion` and `?reduced=1`.
- **Mobile:** 390×844 portrait and 844×390 landscape — touch joystick, tap-to-move, camera drag, USE, 44×44 HUD targets, no overflow or overlap, Journal fits.
- **Performance budgets:** draw calls high 139 / medium 96 / low 69 (budgets 150 / 100 / 70); triangles high 138,447 / medium 163,585 / low 123,381 (budgets 400k / 250k / 150k); benchmark ready 1.70–1.96 s; game 586.5 KB gzip (hard 600 KB); Atlas 139.2 KB gzip (hard 150 KB, no Three.js); assets 9.97 MB (the `renders/m6/perf.json` subset: assets + fonts + art + models + v3; `public/` total is 10.92 MB); 10-minute memory soak pass; zero console errors.
- **Visual regression:** 27 captures vs the approved M5 baselines plus a deterministic A/B (M5 build vs M6 build, settled camera): A/B ≤ 3.19 MAD / ≤ 7.74 %; Atlas and Journal identical; no regressions.
- **Tests:** 257 unit tests (18 files), 61 E2E tests (9 files), 10 PQF core tests, typecheck clean, lint 0 errors / 0 warnings.
- **Blind reviews:** every milestone was reviewed by a fresh, blind reviewer; the scores and the M6 QA review are in [`docs/release-notes.md`](docs/release-notes.md) and [`docs/quality-gates.md`](docs/quality-gates.md).

## Deploy and rollback

The site deploys to **GitHub Pages** at https://daniam-id.github.io/pixelverse/ via [`.github/workflows/pages.yml`](.github/workflows/pages.yml) on every push to `main` (and `workflow_dispatch`). The current production version is v1.0.1 (`main` `d3a36d8`); the rollback target is the last verified deployment — the v1.0.0 deploy on `main` `2ed92ae`, run `52256882671` (re-run verified success on 2026-12-28). One-step commands for GitHub Pages, Vercel and Cloudflare Pages, cache/header notes, the secret scan and the rollback procedure are in [`docs/deploy.md`](docs/deploy.md).

## Content status

The portfolio copy is **demonstration content** until Adam supplies the real details: every sample section is labelled **Demonstration content** in the Atlas and in the game, and the labels disappear when the matching flags are flipped. [`docs/content-intake.md`](docs/content-intake.md) lists exactly what to send and how to land it.

## Known limitations

- **Real-GPU frame rate is unverified.** The build device has no GPU; every frame time is a SwiftShader software-rasterizer proxy. The mobile Low tier proxy is 16.2 fps portrait / 11.9 fps landscape — the ≥ 30 FPS mobile target is not met on the proxy and stays pending a hardware run ([`docs/m1-v3-hardware-verification.md`](docs/m1-v3-hardware-verification.md)).
- **Audio has not been auditioned by ear** (evaluated by construction, signal analysis and live Chromium capture).
- **Real portfolio content is pending** ([`docs/content-intake.md`](docs/content-intake.md)).
- **Bundle headroom targets** (540 KB game / 135 KB Atlas gzip) are still above target; the hard limits pass. Levers are in [`docs/backlog.md`](docs/backlog.md).
- **Low/medium tier trade-offs:** the low tier merges the waystone runes into one static mesh, skips crystal pedestals, folds sky-garden flowers into the tree mesh and skips rune hearts and the waterfall lip; the medium tier drops bloom and limits set shadow casters. High tier keeps everything.

## Provenance and credits

- **Original work.** Every shipped asset is original and reproducible from this repository: pixel-art textures, sprites and plates are code-drawn by generators in `tools/`; the 3D sets are procedural Blender scripts (`tools/blender/`); audio is live Web Audio synthesis (no audio files); the runtime is original TypeScript/React/Three.js. No AI-generated art ships; no external asset packs are used. Full table: [`docs/asset-provenance.md`](docs/asset-provenance.md).
- **Fonts.** Pixelify Sans, Alegreya (roman + italic), Inter and JetBrains Mono are self-hosted under the **SIL Open Font License 1.1**; license files are in `public/fonts/licenses/`.
- **Open-source stack.** Next.js 16, React 19, Three.js, @react-three/fiber, @react-three/postprocessing, postprocessing, zustand; development: TypeScript, Vitest, Playwright, axe-core, ESLint, tsx.
- **Author.** Adam Dani ([daniam-id](https://github.com/daniam-id)). Built with the Capy crew as a milestone-driven project; the decision log is in [`docs/decisions.md`](docs/decisions.md).
- **Licence.** The source code is licensed under the **MIT License** ([`LICENSE`](LICENSE)); the original art, renders and written content are licensed under **CC BY-NC-SA 4.0** ([`LICENSE-CONTENT`](LICENSE-CONTENT)). Third-party components keep their own licences — see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

## Documentation

| Document | What it covers |
|---|---|
| [`docs/release-notes.md`](docs/release-notes.md) | v1.0.1 changes since v1.0.0, plus what PIXELVERSE is, milestone history and blind scores, features, limitations, provenance, credits |
| [`docs/deploy.md`](docs/deploy.md) | Deploy target, workflow, one-step commands per host, rollback, cache notes, secret scan |
| [`docs/content-intake.md`](docs/content-intake.md) | What real content to send and how to land it |
| [`docs/m1-v3-hardware-verification.md`](docs/m1-v3-hardware-verification.md) | The `?perf=1` overlay and the 5-minute hardware FPS protocol |
| [`docs/asset-provenance.md`](docs/asset-provenance.md) | Every asset group, its method and license |
| [`docs/quality-gates.md`](docs/quality-gates.md) | Gate results for every milestone |
| [`docs/decisions.md`](docs/decisions.md) | Decision log D-001 → D-030 |
| [`docs/backlog.md`](docs/backlog.md) | Remaining polish items and bundle headroom levers |
| [`reports/m6-v3-qa.md`](reports/m6-v3-qa.md) | The M6 QA report (accessibility, mobile, performance, visual regression, content readiness, review) |
| [`reports/post-release-audit-v1.0.0.md`](reports/post-release-audit-v1.0.0.md) | The v1.0.0 post-release audit (security, production, performance, PQF, debt, audio) and [`docs/stabilization-plan.md`](docs/stabilization-plan.md) |
