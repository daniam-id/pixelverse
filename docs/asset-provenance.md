# PIXELVERSE — Asset Provenance

Every shipped asset is original and reproducible from this repository. No AI-generated art ships; image generation is reserved for moodboard and concept exploration only. No external asset packs are used unless licensed and recorded below.

| Asset group | Location | Method | Source / license | Notes |
|---|---|---|---|---|
| Pixel-art textures | `public/assets/textures/` | Procedural, code-drawn | Original — `tools/textures/` (MIT, this repo) | 24 materials × albedo/normal/roughness (72 PNGs, 137 KB); deterministic seeds; 25-color palette; 32 px/m; contact sheet `renders/m1/textures-contact-sheet.png` |
| Pixel character sprites | `public/assets/sprites/` | Procedural, code-drawn | Original — `tools/sprites/` (MIT, this repo) | 6 characters × 8×4 atlas (48×64 frames, anchor 24×58), 185 KB; palette-indexed part maps; contact sheet `renders/m1/sprites-contact-sheet.png` |
| Pixel-art scene sprites | `public/art/` | Handcrafted pixel-art generator (code-drawn, palette-indexed) | Original — `tools/pixelart/` (MIT, this repo) | Trees/foliage atlas 512×384 (8 sprites), distant-isle atlas 1024×960 (6 sprites), sign atlas 384×128 (8 boards with 3×5 pixel font), windmill sail 64×192, 4 tileable cloud-bank strips + 512×512 cloud-sea tile, 3 ridge strips; every pixel snapped to the ART palette (25 master colours + derived ramp steps); deterministic seeds; contact sheet `renders/m1/art-contact-sheet.png`; manifest `public/art/manifest.json`; verified by `tests/unit/pixelart.test.ts` |
| Village geometry | `src/game/world/kit/` | Procedural Three.js geometry | Original — this repo | Modular kit + bespoke hero pieces: 6 buildings, bridge, bell frame, well, overlook, 20+ props, rocks; merged per material. Trees, windmill sails, signs, distant isles, cloud banks and ridges are rendered from the pixel-art atlases above as instanced billboards/cross-planes |
| Terrain, sky, clouds, water shaders | `src/game/scene/` | Original GLSL | Original — this repo | — |
| Audio | `src/game/audio/` | Live Web Audio synthesis | Original — this repo | Zero audio files; 16-bar theme + ambient bed + 10 SFX; evaluation in `renders/m1/audio-report.md`; offline reference renderer `tools/audio/render-offline.ts` |
| Fonts | `public/fonts/` | Self-hosted open-source fonts | SIL OFL 1.1 — license files in `public/fonts/licenses/` | Pixelify Sans (wordmark), Alegreya + italic (narrative/display), Inter (UI), JetBrains Mono (numerals); 5 woff2 files, 154.7 KB; fetched by `tools/identity/fetch-fonts.mjs` |
| UI icons and wordmark | `src/game/ui/`, `public/assets/ui/` | Code-drawn SVG / pixel maps | Original — this repo | `wordmark.svg` (710×168 pixel lettering with lantern + compass star), `mark.svg` (32×32 lantern mark); HUD icons are text glyphs; built by `tools/identity/build-wordmark.mjs` |
| Visual identity plates | `renders/m1/identity/` | Code-drawn concept sheets (Playwright/Chromium) | Original — this repo | 6 × 1920×1080 art-direction references (`tools/identity/render.ts`); concept references only, not shipped in `public/` |
| Audio analysis charts | `renders/m1/audio-offline/` | Offline render + analysis | Original — this repo | Spectrograms, waveform, `analysis.json`, `summary.md` from `tools/audio/render-offline.ts` |
| Benchmark screenshots | `renders/m1/` | Playwright Chromium captures of the real build | Original — this repo | 1920×1080 hero shots + quality tiers, 390×844 mobile, contact sheets |
| Placeholder content | `src/content/` | Authored placeholder text | Original — this repo | Clearly labeled placeholder until real content arrives |

## Rules

1. Every new asset group is added to this table in the same commit that introduces it.
2. AI image generation may be used for moodboard/concept exploration only, and those files live under `renders/m1/identity/` labeled as concept references — never in `public/`.
3. Licensed assets require a recorded license file and URL before they ship.
