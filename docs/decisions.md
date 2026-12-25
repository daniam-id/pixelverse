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

## Known Limitations (living list)

- Paired device has no GPU; frame times measured under SwiftShader are not representative of capable desktop hardware.
- Blender is not installed; geometry is procedural Three.js. Alternatives are evaluated if quality falls short.
- Real portfolio content is not yet available; all personal content is placeholder.
- Audio quality is judged by a structured listening report; live synthesis vs offline-rendered audio is evaluated in Task 9.
