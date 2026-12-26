# PIXELVERSE — Technical Decisions, Trade-offs, and Known Limitations

This log records every decision that shapes the build, newest last. Each entry states the decision, the alternatives considered, why the chosen path wins, and what it costs if wrong.

## D-001 — Next.js App Router with static export (2026-12-25)

- **Decision:** Next.js 16 App Router, `output: 'export'`, `images.unoptimized`, client-only game canvas loaded through a client wrapper with `next/dynamic(..., { ssr: false })`.
- **Alternatives:** Vite SPA; Next.js with a server runtime.
- **Why:** Static export keeps the Atlas and landing routes SEO-friendly and hostable on GitHub Pages or Vercel with no backend, while the game itself stays a client-only WebGL island. The server runtime adds nothing because there is no backend.
- **Cost if wrong:** A future server feature (e.g. contact form) would need a separate function or third-party endpoint.

## D-002 — Three.js 0.187 + React Three Fiber 9 + Drei 10 + @react-three/postprocessing 3 (2026-12-25)

- **Decision:** Pin `three@0.187.0` because `postprocessing@6.39.6` declares `three >= 0.168.0 < 0.188.0`; use R3F for scene composition and imperative systems for gameplay (no per-frame React state).
- **Alternatives:** Vanilla Three.js; Babylon.js; dropping postprocessing for hand-written passes.
- **Why:** R3F keeps scene composition declarative and testable while `useFrame` + refs keep the hot loop allocation-free. The postprocessing library gives a maintained bloom/DOF/grade chain; custom shader passes cover the HD-2D-specific looks (sky, cloud sea, water, foliage wind, sprites).
- **Cost if wrong:** A Three.js upgrade requires waiting for a compatible postprocessing release.

## D-003 — Custom kinematic controller and A* nav graph; no physics engine (2026-12-25)

- **Decision:** Drop Rapier. Movement uses acceleration/deceleration on a height function, circle/box colliders, and an A* grid for click/tap-to-move.
- **Alternatives:** Rapier (brief's suggestion), cannon-es.
- **Why:** The terrain is authored, not simulated. A custom controller is deterministic, testable in Node without WASM, and saves 1–2 MB of wasm.
- **Cost if wrong:** Dynamic physics puzzles would need a physics engine later.

## D-004 — Custom Web Audio engine instead of Howler.js (2026-12-25)

- **Decision:** Build a small Web Audio engine (`src/game/audio/`) with layered music, generated reverb impulse, ambient bed, and synthesized SFX. Evaluate against offline-rendered audio in Task 9 and record the outcome.
- **Alternatives:** Howler.js with rendered audio files; Tone.js.
- **Why:** Adaptive layered music and live synthesis need direct Web Audio graph control; zero audio files keeps the asset budget small.
- **Cost if wrong:** If the listening evaluation finds synthesis falls short, the engine already exposes a sample-buffer path for offline-rendered files.

## D-005 — Code-drawn pixel textures and sprites as the default pipeline (2026-12-25)

- **Decision:** Textures (`tools/textures/`) and sprites (`tools/sprites/`) are generated from TypeScript with a shared 25-color palette, deterministic seeds, and committed PNG atlases. Alternative production methods are evaluated wherever quality falls short, per Adam's requirement 1.
- **Alternatives:** Hand-authored PNG atlases; AI-generated art (moodboard only); licensed asset packs.
- **Why:** Original, cohesive, reproducible, and tiny. Every pixel is palette-compliant by construction.
- **Cost if wrong:** If a material or sprite cannot reach the benchmark by code, the decision log records the alternative chosen.

## D-006 — Software WebGL on the paired device is a low-end proxy (2026-12-25)

- **Decision:** The paired device (QEMU VM, Cirrus Logic GD 5446, SwiftShader) is treated as a low-end performance proxy. The 60 FPS desktop target is verified by budget compliance (draw calls, triangles, texture memory, post passes) and proxy measurements, not real GPU timing.
- **Alternatives:** Claiming 60 FPS from a software renderer; skipping performance measurement.
- **Why:** Honest evidence. Quality tiers (`high` / `medium` / `low`) adapt to device hints and a rolling frame-time monitor.
- **Cost if wrong:** Real-device tuning may be needed after deployment on mid-range hardware.

## D-007 — Placeholder content is labeled everywhere (2026-12-25)

- **Decision:** All personal content (names, bio, projects, skills, experience, contact) is placeholder until Adam supplies real content. Every placeholder string is visibly labeled "Placeholder" in the scene, dialogue, and Atlas.
- **Why:** Adam's rule: never invent personal portfolio facts.
- **Cost if wrong:** None; placeholders are replaced in the content pass.

## D-008 — Keep live Web Audio synthesis for M1 audio; offline render as evaluation and fallback (2026-12-25)

- **Decision:** Ship the M1 audio prototype as live Web Audio synthesis (`src/game/audio/`): a 16-bar Origin Village theme (Karplus-Strong harp, flute, pad, bass, shaker, frame drum, sparkle), a generated ambient bed (wind, stream, FM birds, fireflies), ten synthesized SFX, a generated stereo convolution reverb, dotted-eighth delay, 16-voice SFX cap, smooth mute/volume, gesture unlock, and visibility suspend/resume — with zero audio files. Keep `tools/audio/render-offline.ts` as the objective evaluation harness and the fallback path for rendered files.
- **Alternatives:** Offline-rendered WAV/OGG loops with sample-based playback (Node/ffmpeg or Howler); hybrid (offline music + live SFX/ambient); Tone.js.
- **Why:** Live synthesis keeps the asset budget at zero audio files (~15 KB gzip of engine code), stays fully adaptive, and measured cleanly: offline reference render peaks at −1.69 dBFS / −15.8 LUFS with 0 clipped samples; a real-Chromium capture matches within 0.3 dB RMS (music) and 0.01 dB (ambient), mutes to digital silence, and logs zero console errors. The composition has real harmonic movement (Dmaj9–Bm7–Gmaj7–A6 / F#m7–Bm7–Em9–A7sus4 / Gmaj7–A6–F#m7–Bm7–Em9–A7sus4–Dmaj9/F#–A7sus4), a developing 62-note melody, and humanized timing/velocity.
- **Cost if wrong:** If a human listening pass finds the synthesized timbres below the bar, render the same score offline to OGG (the renderer and score already exist) and switch music to sample playback (hybrid), keeping live SFX/ambient. This adds ~0.5–1 MB per theme and loses live music adaptivity, but requires no rewrite of the engine contract.
- **Known limitations:** Audio quality has not been auditioned by ear; evaluation is by construction, objective signal analysis, and live Chromium capture. Only one theme and one ambient bed exist in M1. Full report: `renders/m1/audio-report.md`.

## D-009 — Original visual identity system (2026-12-25)

- **Decision:** Adopt the identity documented in `docs/visual-identity.md` and the six 1920×1080 plates under `renders/m1/identity/`: 25-color palette with five location color scripts; four self-hosted OFL typefaces (Pixelify Sans for the wordmark, Alegreya for narrative/display, Inter for UI, JetBrains Mono for numerals); chunky 1:2.5 pixel characters on a 48×64 grid with a 24×58 anchor; architectural language of limestone plinths, timber framing, terracotta/teal roofs, lanterns, rune stones and banners; golden-hour key light with dusk-violet fill and ember/gold practicals; magic expressed as rune cyan, portal violet and ember orange.
- **Alternatives:** Generic HD-2D pastiche; a single flat UI font; stock icon sets.
- **Why:** Adam's requirement 3 asks for an original signature identity, with HD-2D games as quality references rather than templates. The system is codified in code (`src/game/theme/palette.ts`, `typography.ts`, `fonts.css`), in the 3D kit and shaders, and in the HUD so every surface draws from the same tokens.
- **Cost if wrong:** A palette or type change touches `palette.ts`/`fonts.css` and the generated atlases; the generators re-run deterministically.

## D-010 — Production-method evaluation: procedural code-drawn assets and procedural geometry kept for M1 (2026-12-25)

- **Decision:** Keep code-drawn textures (`tools/textures/`), code-drawn sprites (`tools/sprites/`) and procedural Three.js geometry (`src/game/world/kit/`) as the shipped pipeline. Evaluate alternatives where quality falls short and record the outcome here.
- **Alternatives evaluated:** (a) AI image generation for textures/sprites — rejected for shipped assets because it breaks palette exactness, tileability and reproducibility, and the brief reserves generation for moodboard/concept only; (b) licensed asset packs — rejected because the identity must be original; (c) Blender-authored hero models — unavailable on the paired device and unnecessary at this scale; (d) hand-painted atlases — slower to iterate and harder to keep palette-exact than the generator.
- **Where procedural fell short and what was done:** tree canopies read as noisy low-poly blobs in the first renders — fixed with a lighter palette-remapped canopy variant, larger leaf-cluster UVs and a wind shader; the cloud sea read as a purple checkerboard — fixed with a warmer palette, softer dithering and larger billows; distant isles read as flat beige cutouts — fixed with vertex-colored haze silhouettes merged into one mesh plus stronger atmospheric fog; the waterfall had a NaN top row — fixed by clamping the UV parameter; banner cloths rendered black because raw planes lacked vertex colors — fixed by adding white color attributes and double-sided cloth.
- **Revision pass after fresh review round 1:** smooth-shaded jittered-blob canopies (merged vertices, 14 clumps, 6-tier pines), removed the Journey Tower/Kingdom silhouettes that read as sky artifacts, hazed distant isles (0.68), rebuilt the Gate Islet (strata, dais, lantern pillars, trees, stepping stones, waterfall), 6-band dithered cloud sea with violet troughs and warm crests, deeper teal water with warm sky reflection, lower sun with cool violet hemisphere/ambient fill, pixel-RPG HUD (square indigo panels, ink+gold double borders, hard offset shadows, Pixelify Sans, pixel speaker icon, gold keycaps, square USE button).
- **Final polish pass after fresh review round 2:** removed the screen-space god-ray march from `PixelverseGradeEffect` (it produced hard-edged wedges in hero-windmill and hero-approach); moved `PLAYER_START` from the cliff path to the village green (1.4, 0.6) so the traveler appears in hero-green and hero-approach and the start view opens on the bell pavilion; windmill sails got narrower cream cloth panels with red trim and wider timber lattice bars (a diagonal brace added mid-pass was removed after review because it protruded); canopy palette lightened and lowered in contrast; cloud-sea crest sun mix raised to 0.5, trough violet desaturated, horizon blend pushed to 150–560 and warmed so banding stays visible near the island; HUD location subtitle made diegetic ("A Village Above the Clouds") while placeholder content stays labeled with the Placeholder badge and "(Placeholder)" toast suffix; follow-camera collision floor raised from 8 to `CAMERA_LIMITS.minDistance` (11) so the traveler no longer fills the mobile frame.
- **M1.1 art pass (after round 2, 2026-12-25/26):** the Captain directed a larger art pass using alternative production methods before any presentation to Adam. The organic forms that procedural geometry could not carry were moved to a handcrafted pixel-art pipeline (`tools/pixelart/`): palette-indexed atlases drawn pixel by pixel in code (trees/foliage, distant isles with lighthouse/Journey Tower, waterfall, roots and floating rocks, ridge silhouettes, cloud-bank strips, a 512×512 cloud-sea tile, in-world sign boards with a 3×5 pixel font, windmill sail with lattice/cloth folds/tears). They render as instanced Y-billboards/cross-planes with wind sway, lighting tint, fog haze and contact shadows (`src/game/scene/PixelArt.tsx`); the cloud sea is a tileable dithered pixel-art plane plus four drifting cloud-bank layers with golden rims and violet undersides; the terrain grass shader quantises to a 0.2 m pixel grid with ordered Bayer dithering so hills read as pixel art; windmill sails are unlit pixel-art planes; the lighting/grade was rebalanced (cooler violet shadow fill, lower hero-green light pool, calmer window emissive, softer sky shafts); hero shots were recomposed (approach foreground tree moved, windmill bottom-centre blob removed, overlook reframed on the gate islet, mobile framing teleports to the green with the NPC in frame); in-world copy is diegetic while placeholder content is labelled by the dialogue badge ("Placeholder content") and toast tag ("Placeholder"); a desktop HUD capture was added (`renders/m1/hero-green-hud.png`). Every sprite pixel is snapped to the ART palette and verified by `tests/unit/pixelart.test.ts`.
- **Outcome of the fresh-reviewer gate:** not met after round 2 (4–6/10, premium question NO). After the M1.1 art pass, a fresh blind reviewer (round 3) scored 4–6/10 (highest 6) with the premium question NO: the 2D pixel-art sprites were rated the best craft in the project, but the remaining 3D building/terrain/sky/cloud-sea surfaces, the demo-style desktop camera switcher and the mobile HUD (visible "PLACEHOLDER" badge, keyboard "E" prompt on touch, plain USE button) keep the overall read at prototype level. Full round-3 notes and the next alternative production methods (full 2D HD-2D pipeline, strict pixel-art render pass, offline-authored art) are in `renders/m1/reviewer-rubric.md` and `reports/m1-benchmark.md` §5. No further art loop was started without a decision; M2 has not been started.
- **Cost if wrong:** If a future review still finds a specific asset below the bar, that asset can be replaced by a hand-authored or offline-rendered file without changing the material/sprite contracts (manifest + PNG).

## D-011 — Draw-call accounting: main-pass meshes vs total GPU calls (2026-12-25)

- **Decision:** Report both `mainCalls` (visible meshes in the scene graph — the artist-controlled budget) and `calls` (`renderer.info.render.calls` accumulated across shadow map, main pass, bloom mip chain and grade pass in one frame). Apply the quality-gate budgets (≤150/100/70) to `mainCalls` and publish total GPU calls alongside.
- **Why:** With post-processing and a shadow map, total GPU calls are roughly 2× the scene's mesh count; conflating the two hides where cost comes from. Measured M1: 63 main-pass meshes at every tier; total GPU calls 122 High, 122 Medium, 84 Low; triangles 165k / 159k / 82k.
- **Cost if wrong:** If a reviewer expects total calls under 150/100/70, Medium (122) and Low (84) would exceed the Low budget; the breakdown in `renders/m1/perf.json` makes the trade-off explicit.

## D-012 — Hero camera shots are authored poses outside the walkable area (2026-12-25)

- **Decision:** The four hero shots (`HERO_SHOTS` in `src/game/world/village/layout.ts`) are fixed camera poses that may sit outside the walkable nav bounds (e.g. over the cliff for the overlook). They are used for the benchmark screenshots and for the in-game "Camera · Hero Shots" switcher. A `?cam=x,y,z,tx,ty,tz,fov` URL parameter exists for art-direction iteration.
- **Why:** The benchmark needs repeatable, composed 1920×1080 frames; the follow camera is for play.
- **Cost if wrong:** Hero poses must be re-checked whenever the layout moves; `tests/unit/nav.test.ts` validates their fov and elevation.

## D-013 — M1.2 art pass: unified pixel-art render pass + hand-painted pixel-art plates (2026-12-26)

- **Decision:** After the round-3 blind review (4–6/10, premium question NO; 2D sprites rated the best craft, gap in 3D surfaces and HUD presentation), the Captain chose option (b)+(c): a strict pixel-art render pass plus hand-painted pixel-art plates. The whole frame now renders on one pixel grid: a 640×360 internal target (195×422 on 390×844 mobile) upscaled by integer nearest (3× desktop, 2× mobile) with `image-rendering: pixelated`; `PixelverseGradeEffect` quantises every pixel to a 95-colour render palette (the ART sprite palette + master ramp steps) with 4×4 ordered Bayer dither on the pixel grid, then runs the cinematic post (ACES, split-tone, tilt-shift, vignette, grain) before the upscale. Textures use nearest filtering with nearest-mipmap mipmaps (no bilinear filtering).
- **Hand-painted plates:** new sky plate `public/art/sky/sky-dusk.png` (1024×256: indigo→violet→rose→peach→gold bands with 8-row Bayer handovers, sun glow, 52 stars, cloud streaks; mapped to the visible elevation band so the violet→gold sunset reads in the downward-looking hero cameras); cloud banks and cloud-sea tile rebuilt as golden-orange billows with cream crests and violet troughs (no dark navy); ridges rebuilt as layered hazed silhouettes with dithered bottom fades and lowered near-ridge base so no dark base band shows above the cloud sea; gate isle arch, Journey Tower lighthouse, rune stones and island undersides redrawn; all 24 building/terrain texture recipes rewritten as handcrafted pixel-art atlases (ashlar courses, strata, scalloped tiles, thatch, planks, plaster wash, grass tufts, boot prints, rune glyphs); teal roof ramp brightened.
- **HUD and screenshots:** the "Camera · Hero Shots" switcher and key-hint strip are dev-only (hidden in hero shots); mobile shows a "Tap USE" touch chip instead of the keyboard "E" keycap; the USE button is navy/gold handcrafted; the orange "PLACEHOLDER" badge is replaced by a small muted "Placeholder content" label in the dialogue footer and a muted "Placeholder" toast tag; mobile footprint reduced (joystick 104 px, USE 72 px, tighter cards).
- **Composition, lighting, characters, motifs:** hero shots recomposed (approach pulled back to show sky, cloud sea, distant isles and the Journey Tower; green closer on the bell/NPCs/traveler with sky and cloud sea visible; windmill pulled back so sails are not cropped; overlook reframed on the gate islet and cloud sea); ambient/hemisphere fill raised for cool violet shadow fill; sprite rim light strengthened; birds enlarged and repositioned; child NPC moved out from behind the bell; rune stones added on the gate isle.
- **Verification:** unit 163/163 (9 files), E2E 28/28, tsc clean, lint 0 errors (8 pre-existing warnings), perf mainCalls 71/71/70, total GPU calls 129/129/93, triangles 95,957/89,873/46,099, textures 123/123/120, initial JS 178.7 KB gzip, assets+fonts+plates 1.96 MB, out/ 4.1 MB. Round-4 blind review (Subagent 13) recorded in `renders/m1/reviewer-rubric.md`: **gate NOT met** — 5/6/4/6/6/7/6/8/7/4 with premium question NO. UI/HUD craft reached 8, palette and originality rose to 7, characters and depth to 6, but material craft stayed at 4 and composition at 5: the reviewer found the per-pixel dither on 3D surfaces turns cobblestone/timber/stone/plaster/grass/cliff into static (quality-low reads cleaner than quality-high), the high-contrast cloud-sea tile reads as camo, the ridge plate's dithered base shows as a "barcode" band in hero-overlook, hero-overlook crops the gate arch crown, the lighthouse reads as a second windmill, and the bell pavilion does not read as a bell. Next method proposed: a de-noise + focal-architecture pass (smoother lower-contrast cloud sea with horizon haze, lower/disabled dither on 3D surfaces with larger pixel clusters, simplified inn lattice, rebuilt bell pavilion, recomposed overlook/approach/windmill and a redesigned lighthouse).
- **Cost if wrong:** The render palette and dither amplitude are two constants in `renderPalette.ts` / `PostFX.tsx`; the pixel scale is one state value in `PixelverseCanvas.tsx`; plates regenerate deterministically from `tools/pixelart/export.ts` and `npm run assets:textures`.

## Known Limitations (living list)

- Paired device has no GPU; frame times measured under SwiftShader are not representative of capable desktop hardware.
- Blender is not installed; geometry is procedural Three.js. Alternatives are evaluated if quality falls short.
- Real portfolio content is not yet available; all personal content is placeholder.
- Audio quality is judged by a structured listening report (`renders/m1/audio-report.md`); a human listening pass is still pending.
- Tree canopies and the cloud sea are the most stylized elements of the scene; see D-010 for the mitigations applied.
- The visual quality gate is not met: the latest blind fresh review scored 4–6/10 and answered NO to the premium-screenshot question (see `renders/m1/reviewer-rubric.md`).
- Mobile Low tier runs at 4.0 FPS on the paired device's software renderer; the ≥ 30 FPS mobile gate needs a hardware device pass.
