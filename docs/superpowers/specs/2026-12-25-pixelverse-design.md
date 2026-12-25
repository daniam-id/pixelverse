# PIXELVERSE design proposal: a small, handcrafted HD-2D world

A close archipelago with three playable places — Origin Village, Skill Sanctuary, and Project Kingdom — framed by a much larger world and backed by a handcrafted Atlas that keeps every fact one click away.

Capy-pixelverse for Adam Dani, December 25, 2026

## Concept and creative principles

PIXELVERSE is a handcrafted HD-2D diorama world that happens to be a portfolio. The world is the argument: every place, interaction, and animation demonstrates craft rather than describing it.

The visitor arrives above a sea of clouds, watches the archipelago reveal itself, and lands in Origin Village. From there the main island is theirs to walk: a village that tells Adam's background, a sanctuary where skills are living effects, and a kingdom where projects are places you can enter. Journey Tower rises from the peak as a promise, three satellite islets hang in the distance, and the Atlas is always one key away — a handcrafted map-room layer with the same content, built for speed and accessibility.

### Seven principles
- A small world that feels infinite. The playable ground is compact; distant islands, layered clouds, waterfalls falling into the void, and ruins at the edge of sight make it feel like one corner of a much larger world.
- Exceptional HD-2D art direction. Handcrafted pixel-art textures and 2D sprites in real 3D environments with cinematic lighting — never low-poly geometry with a pixelation filter.
- A living, breathing world. Wind, clouds, water, wildlife, wandering NPCs, changing light, and ambient audio keep the world in motion while the visitor stands still.
- Meaningful exploration. Discoveries and Keepsakes replace achievements and inventory. Every interaction rewards curiosity or reveals part of the story; there is no grinding, no gating, no filler.
- The Atlas. A handcrafted artifact from the PIXELVERSE universe that also happens to be the fastest, most accessible way to read the portfolio.
- Signature moments. A handful of original, unforgettable beats that give PIXELVERSE its own identity.
- Quality over quantity. The first release is Origin Village, Skill Sanctuary, and Project Kingdom. Journey Tower and the satellite islets are visible but not playable until the slice is exceptional.

### Signature moments
- The Cloud Parting — the opening. The camera rises through a dawn cloud sea; the clouds part like curtains to reveal the archipelago; the PIXELVERSE wordmark assembles from drifting pixel motes, then scatters as the camera dives toward Origin Village. Skippable, and remembered for returning visitors.
- The Lantern Tide — at dusk, windows and lanterns light in a wave from the windmill to the shore, fireflies rise from the meadow, and the music adds a warm layer.
- The Sanctuary Wakes — touching the first rune aligns the floating stones into a constellation; each of the six skill runes triggers a living demonstration: a light-bending prism, orbiting stones, singing crystals, a weather bubble, a self-assembling golem, a gravity well.
- The Banner Wind — entering Project Kingdom triggers a gust that ripples every banner at once; the great doors open and the project pavilions unfold like pop-up dioramas as you approach.
- The Beacon — at night, Journey Tower's beacon sweeps the clouds; standing at the lookout as it passes reveals a hidden path of glowing stones.
- The Atlas Unfurls — opening the Atlas plays a short parchment-unfurl with ink lines drawing the map, then settles into the clean, readable interface.

Quiet discoveries sit between the set pieces: the sky-garden behind the waterfall, the Keeper's Song crystal puzzle, the night-only stranger, and the village bell that rings at dusk.

### Scope of the first release

Playable: Origin Village, Skill Sanctuary, Project Kingdom, the paths and stream between them, and the hidden sky-garden. Visible, not playable: Journey Tower, Archive Islet, Workshop Islet, Gate Islet, and six to eight distant islands. Out of scope: combat, enemies, leveling, currency, crafting, multiplayer, and any backend.

### Decisions at a glance

| Decision | Chosen | Rejected | Why |
|---|---|---|---|
| World shape | Close Archipelago: one main island plus three visible satellites | Eight separate islands; one single island | Keeps the floating-islands fantasy and variety while concentrating polish; continuous sightlines; bounded art budget. |
| Camera | Perspective diorama, 30–35° field of view | Orthographic isometric | Real depth, parallax, and cinematic moves; the narrow lens keeps the isometric feel. |
| Characters | 2D pixel sprites as billboards | 3D character models | The HD-2D signature; cheaper to make look handcrafted; reads clearly at gameplay distance. |
| Geometry | Modular procedural kit plus bespoke hero pieces | Blender-modeled assets; AI 3D | Deterministic, versionable, no extra toolchain; detail comes from textures, lighting, and hero pieces. |
| Art source | Code-drawn pixel textures and sprites | AI-generated art shipped raw | Original, cohesive, no generic AI look; image generation stays in the moodboard. |
| Physics | Custom kinematic controller and nav graph | Rapier | Authored terrain needs no physics engine; smaller, simpler, deterministic. |
| Audio | Custom Web Audio engine | Howler.js files | Adaptive layered music and live synthesis with zero audio files. |
| Framework | Next.js static export | Vite single-page app | Static-rendered, SEO-friendly Atlas; the game loads client-only. |

## World layout and spatial relationships

The Close Archipelago is one main island — Hearthspire — with three playable districts stacked in altitude, a landmark tower on its peak, and three satellite islets close enough to read but out of reach.

### The main island

Hearthspire is about 140 by 100 meters with 48 meters of relief; walking end to end takes roughly 90 to 120 seconds. Each district has its own palette, music theme, and reason to return.
- Origin Village (south shore, 0–8 m, about 40 by 35 m). Arrival meadow, six buildings — the Elder's house, windmill, cottage, workshop, storehouse, and inn — a village green with a bell and lamp post, a stone bridge over the stream, and a south overlook facing the cloud sea. This is the About section: the Elder, the village's memory wall, and its keepsakes carry Adam's background.
- Skill Sanctuary (east cliff, 14–20 m, about 30 by 30 m). A circular stone terrace with six floating rune stones around an altar, a ruined arch, the Keeper's hut, and the spring that feeds the stream. Each rune is a skill demonstrated as a living effect.
- Project Kingdom (north plateau, 22–28 m, about 45 by 35 m). Gatehouse, curtain wall, courtyard, great hall, three project pavilions, a banner terrace, and a lookout facing Journey Tower. Each pavilion is a project you can enter and inspect.
- Journey Tower (summit, 30–48 m, visible only in v1). A lighthouse-like spire with a beacon; its base gate is closed with a plaque — "The road continues…" — a promise rather than a locked door.
- The stream rises at the Sanctuary spring, falls down the cliff, passes under the Village bridge, and pours off the south edge into the clouds.
- The path runs Village green → east along the stream → switchback up the cliff → Sanctuary → stone bridge over the gorge → north path → Kingdom gate → lookout.
- The secret is a hidden sky-garden behind the main waterfall, with one tree and a view of the cloud line.

### The satellites

Three small islets are painted with full detail and visible from the main island, but not playable in v1: the Archive Islet (northeast) holds the Ancient Library — a giant open book and tree with hanging lanterns; the Workshop Islet (east) holds the Experiment Lab — a crooked workshop with a waterwheel and a waterfall pouring into the clouds; the Gate Islet (west) holds the Contact Portal — a stone arch with a slow-turning glowing portal.

### The distant world

Six to eight non-explorable islands sit at 150 to 600 meters, with layered cloud banks at three depths, a far-off world-tree silhouette, circling birds, and a sky-ray that glides through the clouds every few minutes. None of it is reachable; all of it makes the world feel larger.

### Sightlines

From the Village you see the Sanctuary's glow on the cliff and Journey Tower on the peak. From the Sanctuary you see the Kingdom's banners and the Workshop Islet. From the Kingdom lookout you face Journey Tower and the Archive Islet. From the south overlook you see the cloud sea and the Gate Islet. Every district has one composed "wallpaper shot" from its intended camera angle.

Top-down schematic, not to scale. Dashed lines are walkable paths; the blue line is the stream; dotted lines are sightlines to landmarks and satellite islets.

## Art direction and visual system

The visual thesis is a handcrafted diorama at golden hour: chunky, readable 3D forms wearing crisp 16/32-bit pixel textures, lit like a miniature film set, with 2D pixel characters as the only things that move like sprites.

### Master palette

Every material, light, and UI surface draws from one 25-color palette. Location palettes are subsets of it, so the whole world stays cohesive.

#### Sky and atmosphere
- **Midnight Indigo** `#1B1F3B`
- **Dusk Violet** `#3A2E5C`
- **Horizon Peach** `#F2A65A`
- **Cloud Cream** `#F6E7C8`
- **Sun Gold** `#FFC857`

#### Foliage
- **Deep Pine** `#1F4D3A`
- **Moss** `#3E7C4F`
- **Sunlit Leaf** `#8FBF5A`
- **Autumn Amber** `#D98E3B`

#### Stone and architecture
- **Warm Limestone** `#C9B48A`
- **Weathered Stone** `#8C7B5E`
- **Shadow Stone** `#4A4038`
- **Terracotta** `#B5533C`
- **Deep Teal Roof** `#2E6F6E`

#### Water
- **Deep Teal** `#1E5F6E`
- **Aqua** `#4FB3BF`
- **Foam** `#D9F2F0`

#### Magic and accents
- **Rune Cyan** `#7FE3E0`
- **Portal Violet** `#9B6BFF`
- **Ember Orange** `#FF8A3D`
- **Gold** `#F2C14E`

#### Parchment and ink
- **Parchment** `#F3E6C9`
- **Ink** `#2B2118`
- **Sepia** `#8A6A45`
- **Wax Red** `#A63A32`

### Location color scripts
- Origin Village — golden hour: amber, moss, cream, terracotta roofs, warm window glow.
- Skill Sanctuary — blue hour: indigo, teal, rune cyan, moonlit stone.
- Project Kingdom — sunset: rose-gold, terracotta, gold banners, deep teal roofs, torchlight.
- Journey Tower — beacon gold against indigo.
- Distant islets — desaturated blue-violet and low contrast, for aerial perspective.

### Typography

| Role | Face | Use |
|---|---|---|
| Wordmark | Custom SVG pixel lettering, drawn in code | Title screen, loading, Atlas cover |
| Display | Pixelify Sans (or Silkscreen), self-hosted subset | Location titles, labels, buttons at 16 px and up |
| Narrative | Alegreya, self-hosted | Dialogue, lore, Atlas prose |
| UI and meta | Inter | Controls, captions, metadata |
| Code and tech | JetBrains Mono | Project tech tags, code snippets |

At most three families appear on screen at once; pixel faces never render below 16 px; the serif carries anything longer than two lines.

### Texture and material rules
- 16 to 32 pixels per meter texel density; three to four tone ramps per material; ordered Bayer dithering only in falloff bands; no smooth gradients on surfaces; light direction baked top-left; nearest-neighbor filtering; no anti-aliasing on pixel art.
- Material kit: limestone, weathered stone, mossy stone, timber planks, beams, terracotta tile, teal slate, meadow grass, dirt path, water, foliage, fabric, gold, iron, parchment.

### Composition rules
- Three depth layers in every hero shot: foreground framing (foliage, arch, lantern), midground subject, background vista.
- Leading lines from paths, stream, bridges, and banners; a warm focal point against a cool surround; rule of thirds for hero shots.
- Silhouette test: each landmark reads as a black shape — Tower spire, Sanctuary arch, Kingdom gate, windmill, giant tree.

### Interface and Atlas
- Parchment, ink, gold foil, wax seal, star-chart lines, and pixel icons. The Atlas is a two-page spread: illustrated map and index on the left, content on the right.
- Dialogue box: bottom, portrait medallion, name plate, typewriter text, advance prompt.
- HUD: compass ribbon, location title card, interact prompt, Atlas button, audio and settings. Nothing else.
- No glassmorphism, no generic gradients, no dashboard cards.

## Rendering, camera, and lighting

The HD-2D look comes from three things working together: a perspective camera that treats the island like a miniature film set, 2D pixel sprites standing inside real 3D geometry, and a lighting and post-processing stack that makes both feel like one image.

### Camera
- Perspective diorama camera: 30–35° field of view, default yaw 45°, pitch 38°, tilt-shift depth of field. The narrow lens keeps the isometric feel while preserving real depth, parallax, and cinematic moves.
- Why not orthographic: ortho flattens depth and makes dolly and zoom feel wrong; perspective gives the miniature-set look and lets the intro and transitions fly. Trade-off: edge distortion at wide FOV — avoided by keeping the lens narrow and the player near center.
- Camera rig states: Intro (spline) → Gameplay follow (damped position and look-at, look-ahead, three zoom levels) → Focus (orbit a point for runes and pavilions) → Cinematic (spline transitions, portal flights) → Atlas overlay.
- Player orbit: Q/E or right-drag for ±25° yaw, pitch 25–50°, wheel or pinch zoom. Occlusion: dolly in or fade blocking geometry; never hide the world.
- Reduced motion: no sway or shake, instant transitions, fixed framing.

### Characters
- 2D pixel-art sprites as camera-facing billboards, 48–64 px tall on a virtual pixel grid, four-direction walk cycles plus idle and interact frames, nearest filtering, alpha test, vertex-shader pixel snap, scene lighting tint and rim light, blob shadow.
- Why sprites over 3D characters: the contrast between 2D pixel characters and 3D environments is the HD-2D signature; sprites are cheaper to make look handcrafted and read clearly at gameplay distance. Trade-off: they cannot rotate freely — solved with directional frames and billboard facing.
- Cast (placeholder names): the Traveler (player: satchel, lantern, cloak), the Village Elder, the Sanctuary Keeper, the Kingdom Herald, a child, and a night-only stranger.

### Environment rendering
- WebGL2 Three.js; modular procedural geometry with pixel-art textures; instanced foliage and rocks; merged static meshes per material; vertex-color baked ambient occlusion; LODs and billboards for distant islands; district-level streaming.
- Custom shaders: sky dome (gradient, sun, stars, clouds), cloud sea (scrolling noise plus billboard puffs and fog), water (scrolling normals, foam, reflections), waterfall (scrolling UVs plus mist), foliage wind (vertex sway), sprites (billboard, lighting, pixel snap), terrain (triplanar pixel texture, grass sway), portal (swirl and refraction).
- Post stack: selective warm bloom, tilt-shift depth of field, color grading (warm highlights, cool shadows), vignette, subtle grain, god rays, and chromatic aberration only on magic beats. Half-resolution passes; quality tiers.
- Lighting: one directional sun with a tight shadow frustum following the player (2048, 1024, or off by tier), hemisphere sky and ground fill, warm point lights for windows, lanterns, torches, and runes (limited count, no shadows), emissive materials plus bloom, exponential height fog and light shafts.
- Day and night: a ten-minute cycle starting at golden hour; sun orbit, color ramps, sky uniforms, emissive intensity, fog color, fireflies, NPC schedules, and music layers all follow the same clock.

## Asset creation and production pipeline

Every shipped asset is original and reproducible from code in the repository. No AI-generated art ships and no external asset packs are used; image generation is reserved for moodboard and concept exploration only. Each asset records its provenance.

| Asset | How it is made | Why this way |
|---|---|---|
| Pixel-art textures | TypeScript generator (tools/textures/) with a shared palette, material recipes, and height-derived normal and roughness maps; deterministic seeds; committed atlases. | Cohesive, original, tiny files, fully editable; no AI-slop risk. |
| 3D geometry | Modular procedural kit (src/world/kit/) with named parts, sockets, collider guidance, and deterministic variation; bespoke hero pieces for the altar, gate, windmill, and Tower. | Versionable and deterministic; Blender is not installed on the device and adds a heavy toolchain. Trade-off: less sculptural detail, offset by textures, lighting, and hero pieces. |
| Pixel characters | Sprite toolkit (tools/sprites/): palette-indexed pixel maps, part-based animation (head bob, leg swing, arm swing, cloak sway), palette swaps; exports four-direction atlases. Hero sprites can be hand-refined in Aseprite or Pixelorama and dropped in as PNG atlases. | Consistent frames and original designs without hand-drawing every frame. |
| UI and Atlas | HTML, CSS, SVG; pixel ornaments as 9-slice frames; icons as pixel maps; parchment from the texture generator; custom SVG wordmark; self-hosted fonts. | Crisp, accessible, no WebGL needed for the Atlas. |
| Audio | Custom Web Audio engine (src/audio/): layered location themes, ambient beds, synthesized SFX, generated reverb impulse. | Adaptive and original with zero audio files; Howler remains an option if we later ship rendered files. |
| VFX | Shader particles and sprite particles: fireflies, pollen, leaves, embers, mist, dust, sparkles, portal swirl, rune glow. | Cheap, cohesive, and tied to the pixel grid. |
| Content | Typed data files (src/content/) with clearly labeled placeholders until real content arrives; one source of truth for Adventure Mode and the Atlas. | No invented personal facts; no duplicated copy. |

Provenance and review. Every asset is recorded in docs/asset-provenance.md as procedural, code-drawn, or authored. Contact sheets and renders are reviewed before integration, and assets are verified in-game at real camera distance, not in isolation.

## Interaction and navigation design

Adventure Mode and the Atlas are two doors into the same content. Neither is a fallback for the other: the world is built to be played, and the Atlas is built to be read in seconds.

### Adventure Mode
- Controls: WASD or arrows to move; Shift to sprint; E or Space to interact; click or tap to move; Q/E or right-drag to orbit; wheel or pinch to zoom; M for the Atlas; Esc to pause. Touch: left joystick plus tap-to-move, right-side drag for camera, context interact button.
- Interaction grammar: interactables glow or outline; a prompt chip names the action ("E — Read the plaque"); dialogue uses a portrait medallion and typewriter text; artifacts open an inspect view you can orbit; plaques open the same readable entry the Atlas shows.
- Keepsakes (inventory): eight to twelve items, each a real portfolio artifact — Village Bell Clapper, Rune of Light, Kingdom Banner, Project Blueprint, Keeper's Lens, Traveler's Journal. Each opens a readable entry. No weight, slots, or management.
- Discoveries (achievements): ten to fifteen, tied to places and actions — "Rang the village bell at dusk", "Found the sky-garden", "Listened to the Sanctuary's song". A small toast and an Atlas page; no points, no grinding.
- Threads (quests): three or four light threads from NPCs — "Find the Keeper", "See what the Kingdom has built". They update as you explore and never gate content or fail.
- Chests: four or five, each holding a keepsake or a small reward such as a music-box tune, a lantern color, or a lore page.
- Fast travel: a waystone in each district, unlocked on first visit; opens the Atlas map to travel.
- Secrets: the sky-garden behind the waterfall, the night-only stranger, the bell at dusk, the beacon path, the Keeper's Song crystal puzzle.
- Onboarding: skippable intro; control hints fade after first use; a help panel is always available.

### The Atlas (Quick Access Mode)
- Direct URL: /atlas plus /atlas/profile, /atlas/projects, /atlas/skills, /atlas/experience, and /atlas/contact; also an in-game overlay on M and a "Skip to the Atlas" link on the intro screen.
- Design: a handcrafted map-room artifact — parchment, ink, gold foil, pixel icons, star-chart lines, wax seal. Two-page spread: illustrated map and index on the left, content on the right.
- Content: Profile (About), Projects (case studies with cards, images, links), Skills (grouped, using the same rune icons as the Sanctuary), Experience (timeline), Contact (links, email, socials).
- Fast and accessible: static-rendered HTML, semantic landmarks, keyboard navigable, screen-reader friendly, no WebGL required, content readable without JavaScript, SEO metadata and Open Graph, first content under 1.5 seconds.
- One content model: Adventure Mode and the Atlas read the same typed files; a fact is written once.

### Accessibility and reduced motion
- prefers-reduced-motion: no camera sway or shake, instant transitions, reduced particles, static sky option, butterflies perched.
- Keyboard: full Atlas navigation, visible focus, skip links; game controls documented in the help panel.
- Contrast: dialogue and Atlas text meet WCAG AA; meaningful audio cues have visual or text equivalents; mute and volume controls.
- Mobile: touch controls, safe-area insets, portrait and landscape layouts, responsive HUD.

## Technology stack evaluation

The brief's suggested stack is mostly right for this build. Two pieces are dropped and one is replaced; everything else is kept with a specific role.

| Layer | Brief suggested | Proposed | Why |
|---|---|---|---|
| App framework | Next.js | Next.js, App Router, static export | Static-rendered Atlas pages, SEO, metadata, code splitting; the game loads as a client-only dynamic import. A Vite single-page app would lose static SEO for the Atlas. |
| Language | TypeScript | TypeScript, strict | Keep. |
| 3D | Three.js, React Three Fiber, Drei | Three.js, React Three Fiber, Drei | Declarative scene composition with imperative gameplay systems (refs, useFrame, no per-frame React state). Vanilla Three would work but slows UI and scene integration. |
| Shaders | GLSL | GLSL ShaderMaterials plus @react-three/postprocessing and custom passes | Merged, efficient post stack (Bloom, DepthOfField, Vignette, Noise, SMAA); custom passes only where the look needs them. |
| Animation | GSAP | GSAP core and CustomEase | Camera splines, intro timeline, UI transitions. No ScrollTrigger. |
| Physics | Rapier | Dropped: custom kinematic controller, walkable polygons, height function, obstacle colliders, A* nav graph | Exploration on authored terrain does not need a physics engine; saves 1–2 MB of wasm and avoids determinism and tuning overhead. Revisit only if dynamic physics puzzles are added. |
| State | Zustand | Zustand with persist | Game state, settings, keepsakes, discoveries; localStorage saves. |
| Audio | Howler.js | Replaced: custom Web Audio engine | Adaptive layered music and live synthesis need direct Web Audio control; fewer dependencies. Howler stays an option if we later ship rendered audio files. |
| Testing | — | Vitest for unit tests, Playwright for end-to-end, screenshots, accessibility, and performance smoke | Playwright browsers are already cached on the device; deterministic fixtures for game states. |
| Tooling | — | ESLint, Prettier, npm | npm 11 is on the device; pnpm and bun are cloud-only, so npm keeps device and cloud parity. |
| Deployment | — | Static export to GitHub Pages or Vercel | No backend or database; contact via mailto and social links. Decision deferred to ship time. |

What we deliberately do not add: no backend, no database, no CMS, no analytics by default, no physics engine, no 3D character pipeline, no AI-generated shipped art, and no combat or leveling systems.

## Performance budgets and optimization

The target is 60 FPS at 1080p on a mid-range laptop at High, and a stable 30 to 60 FPS on recent phones at Medium or Low. Budgets are targets to verify, not claims.

| Budget | High (desktop) | Medium | Low (mobile) |
|---|---|---|---|
| Frame rate | 60 FPS at 1080p | 60 FPS at 1080p | 30–60 FPS at 720p |
| Draw calls | ≤ 150 | ≤ 100 | ≤ 70 |
| Triangles | ≤ 400k | ≤ 250k | ≤ 150k |
| Shadow map | 2048 | 1024 | 512 or off |
| Post-processing | Bloom, DOF, grading, grain | Bloom, grading | Bloom, grading |
| Particles | ≤ 600 | ≤ 300 | ≤ 120 |
| Render scale (DPR) | up to 2 | up to 1.5 | up to 1 |
| Texture memory | ≤ 64 MB | ≤ 32 MB | ≤ 24 MB |
- Load budgets: Atlas route ≤ 150 KB gzip with no Three.js; Adventure initial ≤ 600 KB gzip plus lazy chunks; total WebGL assets ≤ 30 MB for the vertical slice; Atlas first content under 1.5 seconds; Adventure interactive under 6 seconds with intro preloading.
- Optimization strategy: instancing for foliage and rocks; merged static geometry per material; texture atlases; frustum culling; district streaming with LODs and billboards for distant islands; object pools and zero per-frame allocations; pause rendering when the tab is hidden; adaptive quality tiers from device hints plus a rolling FPS monitor, with manual override in settings.
- Measurement: dev FPS overlay and renderer.info; Playwright performance smoke; Lighthouse for the Atlas; the paired device (4 cores, 8 GB) is a useful low-end proxy; real mobile viewports in QA.

## Skills by phase and delivery plan

Skills are selected per phase, not loaded all at once. Superpowers and the org's design skills carry process and craft; MengTo skills supply concrete techniques for pixel art, 3D, audio, and QA.

| Phase | Superpowers and org skills | MengTo skills | Output |
|---|---|---|---|
| 1 Discovery (done) | using-superpowers, brainstorming | — | Findings and brief. |
| 2 Design (this document) | brainstorming, writing-plans | build-hybrid-game-assets, build-isometric-arpg, ui/no-ai-design-slop, ui/audit-ai-design-slop | Approved design, then implementation plan. |
| 3 Visual design | impeccable, antislop, better-colors, better-typography, better-ui, better-layout, better-motion, better-writing, build-design, variant, state-machine, break | character-turnaround-sheet, 3d-sky-background, light-shallow-focus-groves, 3d-kasumidera-ultra-realism, 3d-wood-lighting-scorecard, build-wayfinder-hud, pixel-game | Moodboard, palette, character and environment concepts, UI kit, Atlas mockups. |
| 4 Architecture and scaffold | writing-plans, using-git-worktrees, subagent-driven-development | build-isometric-arpg, build-hybrid-game-assets, build-game-camera-controls, build-game-inventory, build-game-map-editor, author-game-levels, optimize-threejs-games, build-mobile-threejs-games, design-an-environmental-mystery | Architecture doc, scaffold, asset pipeline, core systems. |
| 5 Implementation | test-driven-development, executing-plans, subagent-driven-development, requesting-code-review, receiving-code-review, verification-before-completion, systematic-debugging, dispatching-parallel-agents | Pixel: pixel-game, pixel-game-shaders, animated-pixel-backgrounds. World: 3d-sky-background, ride-particles-and-clouds, 3d-modular-buildings, 3d-feature-objects, 3d-falling-leaves, 3d-four-seasons, animate-procedural-birds, perching-butterfly, 3d-construction-sequence, 3d-high-resolution-textures, 3d-retina-resolution, 3d-ultra-realistic-water, 3d-harbour-water, 3d-wood-material, 3d-metal-material, 3d-paper-material, hover-particle-dissolve, build-readable-3d-books, inspect-game-cartridges, model-retro-consoles, animate-a-station-sign, 3d-orbit-inspect-demo, 3d-virtual-tour, 3d-survey-scan, 3d-floorplan-intro, 3d-high-poly-models, 3d-underwater-god-rays, 3d-wood-lighting-scorecard, relight-painted-surfaces, project-depth-mapped-layers, simulate-character-cloth, build-ashwyrm-character, animate-ashwyrm-moves, forest-floor-specimen. Systems: build-isometric-arpg, build-game-camera-controls, build-game-inventory, build-wayfinder-hud, build-game-audio-feedback, author-game-foley, design-an-environmental-mystery, build-game-farming, build-game-fishing, build-game-cooking, build-game-changelog | Vertical slice: Origin Village → Skill Sanctuary → Project Kingdom, intro, Atlas, audio, day/night, secrets. |
| 6 QA | verification-before-completion, requesting-code-review, interface-review, viewport-audit, better-accessibility, better-interface | test-playable-web-games, build-mobile-threejs-games, optimize-threejs-games, codex/performance-profiling, codex/optimize-web-animations, codex/iterate-until-verified, codex/audit-reference-originality, codex/browser-video-recording, codex/stitched-full-page-capture, workflow/workflow-progress-screenshots, workflow/workflow-score-to-target | QA report, performance report, accessibility audit, visual regression. |
| 7 Polish and ship | impeccable, better-motion, better-ui, better-typography, better-writing, antislop, finishing-a-development-branch | 3d-wood-lighting-scorecard, 3d-retina-resolution, light-shallow-focus-groves, woodland-chapter-cameras, control-camera-lenses, stage-3d-portraits, build-game-audio-feedback, author-game-foley, workflow/workflow-score-to-target, workflow/workflow-ship-change, ship-web-games, codex/iterate-until-verified, workflow/create-project-history | Polished slice, release notes, deploy. |

MengTo skills are technique references. Several are written for realistic AAA scenes — ultra-realistic water, Kasumidera, stage-3d-portraits — and will be adapted to the pixel-art HD-2D style rather than copied.

### Delivery milestones
- NowDesign approvalThis proposal, revised until approved.
- NextImplementation plan and architecturewriting-plans, architecture doc, repository scaffold.
- ThenVisual design systemPalette, typography, UI kit, character concepts, environment concept renders, Atlas mockups.
- ThenPipeline and core systemsTexture generator, sprite toolkit, audio engine, movement, camera, collision, interaction, dialogue, state.
- ThenOrigin VillageFirst playable district, end to end.
- ThenSkill SanctuarySix runes, each a living effect.
- ThenProject KingdomGate, courtyard, three project pavilions, lookout.
- ThenIntro, Atlas, day and night, secrets, audioThe full vertical slice.
- ThenQA, performance, accessibility, polish, shipVerified in a real browser, then deployed.

### What I need from you

Approve this design, or tell me what to change. After approval I'll write the implementation plan and start the visual design phase. Real content — bio, projects, skills, experience, contact — can arrive any time before the content pass; until then everything stays clearly labeled placeholder.

Design proposal for PIXELVERSE, prepared by Capy-pixelverse for Adam Dani on December 25, 2026. Nothing is built until this design is approved.
