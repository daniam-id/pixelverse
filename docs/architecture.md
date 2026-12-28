# Pixelverse architecture — current map and evolution

## Current snapshot (v1.0.0, main 2ed92ae, tag v1.0.0)
- Next.js App Router static export (`output: 'export'`), deployed to GitHub Pages under `/pixelverse/` by `.github/workflows/pages.yml`; `NEXT_PUBLIC_BASE_PATH` drives `basePath` and every public asset URL through `asset()` (`src/content/paths.ts`). Client-only game via dynamic import.
- Routes: `/v3/` is the production Adventure Mode (approved Art-First HD-2D Hybrid pipeline, `app/v3/page.tsx` → `V3Game`); `/atlas/` + five rooms + `/atlas/journal/` are the static Quick Access Mode (readable without JavaScript); `/` loads the legacy M1-R root (`app/GameLoader.tsx` → `PixelverseCanvas`); `/v2/` and `/v2/{a,b,c}/` are the M1-V2 pipeline comparisons. Removing `/` and `/v2/*` from the production build is a v1.1.0 owner decision.
- React Three Fiber / Three.js; no engine replacement. `SceneV3` composes terrain, set, foliage, trees, character sprites, sanctuary, kingdom, living set, lights and post-processing. `V3Game` handles boot, audio, input and the diagnostic API (`window.__pixelverse`); `V3HUD` presents state; `V3Kingdom` and `V3Sanctuary` load lazily behind `useDistrictNear` and stay mounted, hidden when far.
- `src/game/world/{village,sanctuary,kingdom}/layout.ts` and `terrain.ts` define world geometry and interactions; `src/game/v3/layout.ts` composes V3 placements and navigation. `src/game/systems/` owns reusable movement, navigation, collision, camera and quality. V3 consumes `src/game/v2/{input,state}.ts`; this is a known dependency, not permission to duplicate it.
- `src/game/audio/` owns engine, music/SFX, DSP and synthesis (live Web Audio, zero audio files). `src/game/theme/` owns palettes, typography and rendering colors. `src/content/` holds the typed portfolio content and world fiction; world copy for interactables lives in the game layouts.
- `tools/blender/make_v3_set.py` and `tools/pixelart/v3plates.ts` generate original hybrid models and plates, alongside sprite/texture generators. Runtime outputs are `public/`. Record source and license in `docs/asset-provenance.md`. Reports and renders are evidence, not runtime inputs.
- Vitest covers pure systems and content invariants; Playwright exercises browser behavior (root build on `127.0.0.1:4399`, `PW_BASE_PATH` for the subpath build). `scripts/pqf/core.mjs` holds the PQF 1.0 pure checks (manifest/evidence validation, budget evaluation, pixel diff, asset inventory, JS gzip); `scripts/pqf/budgets.json` is the single structural budget source. The measurement harness, pinned baseline and PR CI are v1.1.0 work.

## Evolution guardrails
- Scene components compose rendering; gameplay and camera calculations should be testable independently; world data should not depend on HUD. Shared contracts must not import district render components.
- Add a district with typed layout, colliders, walkable connectivity, interaction state, local lighting/audio, visual reference and explicit resource budget. Extend baseline scenarios and tests before accepting it.
- Incrementally extract camera, runtime contracts and district orchestration only when touching related code and tests prove equivalent behavior. No blanket directory move or engine swap.
- Profile resource loading and disposal (after multiple district transitions); preserve lazy loading and avoid duplicate material/texture/geometry creation. Introduce region loading only if metrics justify it.
- `/` and `/v2/*` are historical comparators; do not extend them. The V3 route and the Atlas are the product.

## Decision process
Record consequential choices in `docs/decisions.md` (context, alternatives, rationale, trade-offs, verification, rollback). Track actionable debt in `docs/pqf-operations.md` (TD-01…TD-12) until GitHub Issues are authorized. Review architecture every 3 milestones or on critical changes. Avoid arbitrary file-size/coverage targets; measure coupling, repeated logic and regression impact.
