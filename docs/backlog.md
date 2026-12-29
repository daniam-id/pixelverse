# PIXELVERSE — Production backlog

Minor visual and polish items recorded from milestone reviews. None of these block a
milestone gate; they are picked up opportunistically during later work rather than in
dedicated refinement loops.

## Performance headroom (gradual target)

| Route | Hard limit | Headroom target (−10 %) | Measured at M4 merge | Measured at M5 | Measured at M6 | Measured at M7 | Measured at v1.0.1 | Gap to target |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Game `/v3/` (first visit, all JS) | 600 KB gzip | **540 KB gzip** | 595.9 KB | 585.2 KB | 586.0 KB | 586.5 KB | **581.9 KB** | 41.9 KB |
| Atlas `/atlas/` | 150 KB gzip | **135 KB gzip** | 139.2 KB | 137.2 KB (worst route 139.2 KB) | 139.2 KB (worst route 139.2 KB) | 139.2 KB (worst route 139.2 KB) | **139.2 KB** (worst route 139.2 KB) | 4.2 KB |

Measured reproducibly with `node scripts/measure-bundle.mjs` (gzip level 9 over every
`.js` the route fetches). Hard limits are unchanged and must not be relaxed; the targets
are reached gradually with lazy loading, code splitting, dependency optimisation and
district-specific asset loading — never by removing functionality or artistic quality.

Levers, in order of expected gain:

- **Game route (done in M5):** the audio engine (synthesis, scores, SFX) now loads on the
  first gesture; `V3Kingdom` and `V3Sanctuary` load behind `useDistrictNear` when the
  traveler gets close or a hero shot asks for them; the Journal panel is a dynamic chunk.
  That recovered 11.6 KB while M5 added the living world (day/night, journal, secrets).
- **Game route (remaining):** `three` (~134 KB gzip) and the React/R3F runtime are the
  floor for the 3D route; the next candidates are the post-processing stack and the
  terrain/foliage shader modules, which are still in the boot chunk. `V3Living` and the
  journal content are small (~4 KB gzip together).
- **Atlas route:** the 139 KB is the Next.js App Router client runtime + React; the pages
  themselves are static. Options: drop the client runtime from the Atlas route (plain
  static HTML with no hydration), or trim unused Next client chunks.
- **M7 evaluation (left in the backlog):** the two remaining levers were checked on the
  M7 build and deliberately not taken inside a ship milestone — lazy-loading the
  post-processing stack would change the boot sequence and the district-nearness
  contract that M6's soak and visual-regression evidence covers (the Kingdom and
  Sanctuary gameplay modules already load behind `useDistrictNear` since M5); dropping
  hydration on the static Atlas pages would replace the App Router shell and its
  client-side navigation with hand-written pages. Both are larger than
  "low-risk with zero regression" and are the first candidates for a future
  performance milestone. M7 itself recovered the game route from 597.1 KB to 586.5 KB
  by keeping `asset()` out of the `loadMaterialLibrary` default parameter (see
  `docs/decisions.md` D-030) and by using plain anchors in the 404 page instead of
  `next/link`.

## QA findings (from M6, 2026-12-28)

- **Real-GPU frame rate:** unverified (SwiftShader only). Mobile Low proxy is 16.2 fps
  portrait (75.0 ms avg / 168.8 ms p95) and 11.9 fps landscape (87.9 ms / 263.0 ms) —
  the ≥ 30 FPS mobile gate needs a hardware pass (`docs/m1-v3-hardware-verification.md`).
- **Audio listening pass:** still pending (evaluation by construction and signal analysis).
- **Real portfolio content:** pending; `docs/content-intake.md` lists what Adam must supply
  and how to flip the demonstration flags.
- **Low-tier visual trade-offs:** the four waystone runes merge into one static mesh (opacity
  pulse only, no rotation/scale), crystal pedestals are skipped, sky-garden flowers fold into
  the tree mesh, rune hearts and the waterfall lip are skipped. These keep low ≤ 69 calls.
- **Medium-tier trade-offs:** to stay under the 100-call budget, medium merges the set by
  material (30 meshes), merges the waystone runes, limits set shadow casters to roofs/timber/
  plaster/planks and drops the bloom pass; it keeps 1024² shadows and the full living set.
- **Low-tier `mainCalls`:** peaks at 72 at the sky-garden (both the kingdom and sanctuary
  modules are mounted there because the sky-garden sits between them); the budgeted GPU
  `calls` metric there is 50, and the village start is 56.
- **Headroom targets:** game 581.9 KB vs 540 KB (v1.0.1; 586.5 KB at M7); Atlas 139.2 KB vs 135 KB (hard limits pass).

## Visual polish (from the M5 blind review, Subagent 33)

- **Night sky:** the night is the golden-hour sky plate under a dark veil (warm horizon band
  in the village, mauve kingdom night vs deep-blue village night, no stars). A dedicated
  night sky plate or a star layer would make the night sky as authored as the golden one.
- **NightLayer loop:** the night pad is a 24 s four-chord loop (~12 cycles over a 5-minute
  night); a longer progression or variation would wear better.
- **Fireflies:** subtle — 3–4 px specks, 8 at low tier; slightly larger/brighter sprites or
  a few more at low tier would make the dusk "fireflies rise" moment land.
- **Living-world props:** waystones and crystals now have plinths/bands/pedestals and glow
  sprites, and the sky-garden tree is faceted, but they are still procedural shapes next to
  the pixel-art world; pixel-textured props would close the gap.
- **Headroom targets:** game 585.2 KB vs 540 KB target; Atlas 137.2 KB cover / 139.2 KB worst route vs 135 KB target
  (hard limits pass) — see the headroom table above.

## Visual polish (from the M4 blind review, Subagent 32)

- **Opening cloud curtain:** reads as two blurred panes with a visible 50/50 seam; a single
  continuous bank with a soft centre join would sell the parting better.
- **Atlas chart:** labels cluster around the north of the island (Journey Tower / Archive
  Islet / Project Kingdom); the chart is sparser than the brief's "star-chart lines" ideal
  — more constellation lines and marginalia would enrich it.
- **Mobile Atlas:** the chart and index still sit above the room heading (compacted to a
  280 px chart + horizontal index strip at M4).
- **Control hint:** fades after ~1.6 s of cumulative movement; could fade on the first
  deliberate move.

## Visual polish (from the M3-V3.1 blind reviews, Subagent 31)

- **Great hall rose window:** out of frame in its own dialogue view and reads as a gold
  seal in the hero; raise the hall framing and give the window amber panes with twelve
  dark mullions.
- **Pavilion interiors:** the Atlas and Orrery rooms are still flat plaster with flat
  lighting (the Forge has a light shaft); add timber/plaster variation and a light shaft.
- **Journey Tower beacon:** a flat translucent wedge; a tapered, graded beam would read
  better. The lookout prompt also stays over the toast during the panorama.
- **Gate threshold:** the traveler's head grazes the gatehouse lintel for ~1 m at
  z ≈ −24.6..−25.6 (transient, not a blocking occlusion).
- **Mobile project panel:** covers the miniature; consider a shorter demo card or a lower
  sheet.
- **Torch and brazier flames:** plain orange ellipsoids.
- **Desktop project panel:** Outcomes/Media/Links sit below the fold at 1280×720 with only
  a thin scrollbar as the cue.
- **Duplicated hint:** the panel footer says "Press E or USE to try it" while the hint bar
  says "E interact".

## Visual polish (from the M2-V3.3 blind review, Subagent 28)

- Sanctuary base materials: paving, altar crystal, cliff walls, pines (partly addressed in
  M3-V3.1).
- Village bridge / stream / guard-torch placement (partly addressed in M3-V3.1).

## Pending verification

- **Real-GPU frame rate** is unverified on this device (SwiftShader software rasterizer
  only). All frame-time figures are proxies; the 60 FPS desktop and 30 FPS mobile targets
  stay explicitly pending until hardware measurements exist.
- **Audio** has not been auditioned by ear (evaluation is by construction and signal
  analysis).
- **Real portfolio content** is not yet available; every sample string is labelled
  demonstration content until Adam supplies authentic details.

## Ship notes (M7, 2026-12-28)

- **Deploy target:** GitHub Pages, public repository, project site at
  https://daniam-id.github.io/pixelverse/ (subpath `/pixelverse/`), deployed by
  `.github/workflows/pages.yml` on push to `main` and `workflow_dispatch`. The workflow
  is inert until Pages is enabled with Source: GitHub Actions.
- **Rollback target:** annotated tag `v1.0.0` on the merged `main` commit — the last verified
  deployment (v1.0.1 is the current production version); procedure in `docs/deploy.md`.
- **Secret scan:** clean (working tree + full history) — table in `docs/deploy.md`.
- **Still open for Adam:** real portfolio content (`docs/content-intake.md`), a
  real-hardware `?perf=1` run (`docs/m1-v3-hardware-verification.md`), and an audio
  listening pass.

## Patch release (v1.0.1, 2026-12-29)

- **Scope:** post-release stabilization S0–S7 and repository hardening; no new features, no
  visual identity, gameplay, art or budget changes (see `docs/release-notes.md` and
  `docs/decisions.md` D-031).
- **Quality gate:** `.github/workflows/quality.yml` runs on every pull request as the single
  required `quality` check on `protect-main` (strict up-to-date policy, no bypass actors);
  Actions requires SHA-pinned actions (`sha_pinning_required: true`).
- **Bundle:** game 581.9 KB gzip (from 586.5 KB at M7), returning 579.4 KB, Atlas 139.2 KB
  (worst route unchanged); hard limits pass, headroom targets still open (see above).
- **Rollback target:** the last verified deployment — the v1.0.0 deploy on `main` `2ed92ae`,
  run `52256882671` (re-run verified success on 2026-12-28); v1.0.1 is the current production
  version (`main` `d3a36d8`, deploy run `52442508365`). Procedure in `docs/deploy.md`.
- **Still open for Adam:** real portfolio content (`docs/content-intake.md`), a real-hardware
  `?perf=1` run (`docs/m1-v3-hardware-verification.md`), and an audio listening pass.
