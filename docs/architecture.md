# Pixelverse architecture — current map and evolution

## Current snapshot (M2-V3.3, main 3666c3f)
- Next.js App Router static export; client-only game via dynamic import. / loads V1 (app/GameLoader.tsx); /v2/ and /v2/{a,b,c}/ are comparisons; /v3/ loads approved hybrid pipeline (app/v3/page.tsx). Production route change is a separate owner decision.
- React Three Fiber / Three.js / Drei; no engine replacement. SceneV3 composes terrain, set, foliage, trees, character sprites, sanctuary, lights and post-processing. V3Game handles boot, audio, input and diagnostic API; V3HUD presents state.
- src/game/world/{village,sanctuary}/layout.ts and terrain.ts define world geometry and interactions; src/game/v3/layout.ts composes V3 placements and navigation. src/game/systems/ owns reusable movement, navigation, collision, camera and quality. V3 currently consumes src/game/v2/{input,state}.ts; this is a known dependency, not permission to duplicate it.
- src/game/audio/ owns engine, music/SFX, DSP and synthesis. src/game/theme/ owns palettes, typography, rendering colors.
- tools/blender/make_v3_set.py and tools/pixelart/v3plates.ts generate original hybrid models and plates, alongside sprite/texture generators. Runtime outputs are public/. Record source and license in asset-provenance.md. Reports and renders are evidence, not runtime inputs.
- Vitest covers pure systems and content invariants; Playwright exercises browser behavior. scripts/pqf/ measures V3 and compares pinned baseline on the same runner.

## Evolution guardrails
- Scene components compose rendering; gameplay and camera calculations should be testable independently; world data should not depend on HUD. Shared contracts must not import district render components.
- Add a district with typed layout, colliders, walkable connectivity, interaction state, local lighting/audio, visual reference and explicit resource budget. Extend baseline scenarios and tests before accepting it.
- Incrementally extract camera, runtime contracts and district orchestration only when touching related code and tests prove equivalent behavior. No blanket directory move or engine swap.
- Profile resource loading and disposal (after multiple district transitions); preserve lazy loading and avoid duplicate material/texture/geometry creation. Introduce region loading only if metrics justify it.
- Existing V1/V2 comparisons, V3 runtime and active M3 branch are deliberately untouched by PQF. M3 may extend the scenario set after integration; don't overwrite its tests or artwork.

## Decision process
Record consequential choices in docs/decisions.md (context, alternatives, rationale, trade-offs, verification, rollback). Track actionable debt in GitHub Issues with labels and owners once authorized; until then use docs/pqf-operations.md. Review architecture every 3 milestones or on critical changes. Avoid arbitrary file-size/coverage targets; measure coupling, repeated logic and regression impact.
