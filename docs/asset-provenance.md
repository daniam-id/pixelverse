# PIXELVERSE — Asset Provenance

Every shipped asset is original and reproducible from this repository. No AI-generated art ships; image generation is reserved for moodboard and concept exploration only. No external asset packs are used unless licensed and recorded below.

| Asset group | Location | Method | Source / license | Notes |
|---|---|---|---|---|
| Pixel-art textures | `public/assets/textures/` | Procedural, code-drawn | Original — `tools/textures/` (MIT, this repo) | Deterministic seeds; 25-color palette; albedo + normal + roughness |
| Pixel character sprites | `public/assets/sprites/` | Procedural, code-drawn | Original — `tools/sprites/` (MIT, this repo) | Palette-indexed pixel maps, part-based animation |
| Village geometry | `src/game/world/kit/` | Procedural Three.js geometry | Original — this repo | Modular kit + bespoke hero pieces |
| Terrain, sky, clouds, water shaders | `src/game/scene/` | Original GLSL | Original — this repo | — |
| Audio | `src/game/audio/` | Live Web Audio synthesis | Original — this repo | Evaluation in `renders/m1/audio-report.md` |
| Fonts | `public/fonts/` | Self-hosted open-source fonts | See font license files | Pixelify Sans (OFL), Alegreya (OFL), Inter (OFL), JetBrains Mono (OFL) — recorded per file |
| UI icons and wordmark | `src/game/ui/`, `public/assets/ui/` | Code-drawn SVG / pixel maps | Original — this repo | — |
| Placeholder content | `src/content/` | Authored placeholder text | Original — this repo | Clearly labeled placeholder until real content arrives |

## Rules

1. Every new asset group is added to this table in the same commit that introduces it.
2. AI image generation may be used for moodboard/concept exploration only, and those files live under `renders/m1/identity/` labeled as concept references — never in `public/`.
3. Licensed assets require a recorded license file and URL before they ship.
