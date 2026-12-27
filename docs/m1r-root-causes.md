# M1-R — Root-cause analysis of the round-5 visual gap

**Status:** written before any M1-R experiment or reconstruction work.
**Evidence base:** the round-5 blind review (`renders/m1/reviewer-rubric.md`, Subagent 15, head `dc0508f`), the round-3 and round-4 reviews, the code at `dc0508f`, and the renders in `renders/m1/`.

**Round-5 result:** 5 / 6 / 4 / 7 / 6 / 7 / 7 / 8 / 7 / 5 — only UI/HUD craft reaches 8; the premium handcrafted indie RPG screenshot test is **NO** (5/10). The reviewer's summary: the handcrafted 2D layer (sky plate, cloud banks, trees, isles, sprites, HUD) is "genuinely good" and the golden-hour palette is "genuinely appealing", while "the rendering of the 3D world itself" is the weakest aspect — "heavy ordered dithering turns plaster, hillsides, cobblestones and especially the cloud sea into noisy mush that fights the clean pixel plates".

The gap is not a lack of effort or polish passes: five rounds (M1 → M1.1 → M1.2 → M1.3) moved individual scores by 1–2 points but never moved material craft above 4 or composition above 5. The causes below are structural to the production method, not to tuning constants.

---

## RC-1 — Ordered dither is baked into the pipeline at three levels

The reviewer's single biggest lever (round 5): "kill the dither noise on 3D surfaces and the cloud sea — replace per-pixel Bayer dither with clean, deliberate pixel-cluster shading (3–4 posterized light bands per material) and rebuild the in-scene cloud sea from the calmer cloud-bank plates."

Dither is not one setting; it is produced in three independent places, so lowering the screen-space amount (M1.3: 0.055 → 0.02) did not remove it:

1. **Texture recipes.** `tools/textures/palette.ts` exposes `ditherPick(x, y, ramp, t)` (4×4 Bayer) and 15 call sites across `recipes/{stone,dirt,fabric,metal,parchment,water}.ts` use `ditherPick`/`bayer4` to blend value ramps inside the 32×32 / 64×64 albedo tiles. The `deNoise` pass added in M1.3 only removes isolated 1–2 px speckles; it leaves every ordered-dither checkerboard intact. At 32 px per metre, a 32×32 tile repeats every metre across a wall or hillside, so the Bayer pattern reads as a regular screen-door grid ("checkerboard plaster and corduroy hillside in hero-approach.png").
2. **Screen-space palette quantiser.** `src/game/scene/PixelverseGradeEffect.ts` quantises every pixel of the 640×360 frame to the 95-colour `RENDER_PALETTE` with `col + (bayer4(px) - 0.5) * uDither` before nearest-colour matching. Even at `uDither = 0.02`, any smooth gradient (terrain lighting, cloud sea, sky, shadows) is broken into a 4×4 checkerboard of two palette colours. The round-4 reviewer noticed the inversion directly: `quality-low.png` (less post) read cleaner than `quality-high.png`.
3. **Hand-painted plates.** The cloud-sea tile (`tools/pixelart/clouds.ts`, `buildCloudSeaTile`) and the ridge strips (`tools/pixelart/ridges.ts`) are drawn with `ditherBand`/`bayer` handovers. The cloud-sea tile is tiled 22×22 over a 1400 m plane (`CloudSea.tsx`), so its dither and billow pattern repeat across the whole horizon ("striped static in the cloud sea in hero-overlook.png/hero-windmill.png").

**Consequence:** the dominant surface area of every frame is a high-frequency two-colour pattern. The eye reads it as noise/static, not as material. The reviewer scored material & texture craft 4/10 in rounds 4 and 5 despite the contact sheet showing strong limestone, timber, roof, fabric and metal atlases — the atlases are fine at 1:1, the *rendered* surfaces are not.

**What "fixed" looks like:** no ordered dither anywhere in the 3D surface path or the cloud sea; each material authored as 3–4 flat value bands with hand-placed cluster transitions (pixel clusters of 2–6 px, not 1 px checkerboards); the screen-space quantiser either removed or reduced to a nearest-palette snap with zero dither; the cloud sea built from the calm cloud-bank language (large soft value steps, no repeating tile pattern).

---

## RC-2 — Procedural kit forms are simple and repetitive

Evidence from the round-5 review, criterion 4 (architecture, 7/10 — the highest non-HUD score, but still short):

- "the floating isles still read as flat shelves with a thin green rim and toothed dark underside, the gate islet's top is a plain grey slab, and the lighthouse and bell pavilion are too small to register as landmarks in the wide hero shots. The cropped red house in hero-approach.png is a large, plain mass that adds little."
- Round 3: "the 3D buildings are simple box-and-roof forms", "the gate is two plain beige/purple columns with no detail".

Code evidence:

- `src/game/world/kit/buildings.ts` builds every house from the same primitives: `box` walls + `prism`/`cone` roof + a handful of boxes for chimneys, dormers, balconies and beams (`createEldersHouse`, `createInn`, `createCottage`, `createWorkshop`, `createStorehouse`, `createWindmill`). There are no authored silhouettes: no jettied upper floors, no curved or stepped gables, no stone plinths with individual blocks, no timber-frame patterns that follow the structure, no roof sag or ridge tiles, no chimneys with pots, no shutters with hinges, no signs hanging from brackets, no ivy or wear.
- The same kit pieces are reused across the village with only rotation/scale variation (`layout.ts` `BUILDINGS`, `PROPS`, `TREES`), and the terrain is a single heightfield mesh with a 4-texture splat (`Terrain.tsx`), so hillsides are smooth low-poly slopes with a tiled texture rather than shaped landforms with cliff faces, ledges, paths cut into the slope, or terraced ground.
- The isles are drawn as 2D sprites (good craft) but the village itself — the thing the player walks around in — is the procedural kit.

**Consequence:** even with perfect materials, the forms read as "low-poly prototype" rather than "handcrafted diorama". The reviewer's architecture score has plateaued at 7 because the silhouettes are generic.

**What "fixed" looks like:** authored silhouettes and structural detail for the hero buildings and landmarks — either hand-drawn pixel-art building sprites (full control of silhouette, timber framing, roof tiles, windows, signs, wear) or custom-modeled geometry with authored profiles — plus a village layout composed around sightlines rather than a grid of kit pieces.

---

## RC-3 — The cloud sea is a flat textured plane, not layered cloud formations

Evidence from the round-5 review, criterion 7 (depth, 7/10) and criterion 1 (composition, 5/10):

- "the cloud sea fills roughly three-quarters of the frame while the sky is a thin strip" (hero-overlook)
- "the cloud sea highlights are not controlled — in hero-overlook.png and hero-windmill.png the cream/white cloud field is the brightest, highest-contrast thing in frame and flattens the lighting"
- "the cloud sea's cream/white and orange/lavender bands are also pushed to a higher contrast than the surrounding palette"
- Round 4: "the high-contrast cloud-sea tiles read as camo rather than clouds, which flattens depth and overwhelms the focal points".

Code evidence:

- `src/game/scene/CloudSea.tsx` renders one 1400×1400 plane at `y = -17` with a 512×512 tile repeated 22×22, a UV scroll and a distance haze mix. There is no geometry, no parallax, no layered banks, no height variation, no occlusion of the far plane by nearer clouds. The "cloud banks" (`CloudBanks` in `PixelArt.tsx`) are four flat strips of billboards placed at fixed radii; they do not compose with the plane into a volumetric sea.
- The cloud-sea tile (`tools/pixelart/clouds.ts`) is built from the same bump/dither generator as the strips but at a higher contrast and with a repeating billow layout; tiled 22×22 it produces the "camo" pattern the reviewer flagged.
- The plane is the brightest, highest-contrast element in the frame (cream `#FFE6A8` / `#F6E7C8` against violet `#9A78A8`), so it outranks the village and the landmarks in visual hierarchy.

**Consequence:** the signature premise ("a village above the clouds") is present but not beautiful: the cloud sea competes with the focal point instead of supporting it, and it reads as a texture rather than a place.

**What "fixed" looks like:** a cloud sea built as layered, soft, atmospheric formations — a calm base layer of large low-contrast billows fading into horizon haze, several parallax layers of hand-painted cloud banks at different heights/distances with subtle drift, controlled highlights (the sun side warm, the shadow side violet, overall value lower than the village focal point), no visible tiling, no dither, no harsh transitions.

---

## RC-4 — Composition is camera-only, not spatial

Evidence from the round-5 review, criterion 1 (5/10):

- hero-approach: "the village center is small and diffuse: the saturated red roof cropped at bottom-right and the bright cloud sea on the left pull the eye away from the windmill and bell pavilion, and the right hillside's diagonal stripes add noise."
- hero-overlook: "gives the gate arch a clean, uncropped focal point, but the cloud sea fills roughly three-quarters of the frame while the sky is a thin strip and the foreground trees are cut off at bottom-right."
- hero-green / hero-windmill: "readable but crop the inn roof, floating islands and bridge at the frame edges, and the traveler is a small element in a busy field."
- Characters: "sparse or absent in hero-approach.png, hero-windmill.png and hero-overlook.png (the traveler is a tiny blue dot at best)".

Code evidence:

- `HERO_SHOTS` (`layout.ts`) are four camera poses around a layout (`BUILDINGS`, `PROPS`, `TREES`) that was designed for the 38° follow camera. The hero poses are low-pitch (8–16°), so they look across the village rather than into it: foreground objects (the red storehouse roof, the autumn tree, the cliff) sit between the camera and the landmarks, and the landmarks (bell pavilion, lighthouse, gate arch) are far away and small.
- The follow camera (gameplay) is a 38° pitch orbit at 14–28 m; no gameplay view was composed — the reviewer only ever saw the four staged hero shots plus one mobile capture.
- There is no deliberate foreground/midground/background staging: no framing foliage or architecture at the frame edges, no leading lines, no sightline from the player's start position to a landmark, no NPC activity staged in the wide views (only 2 NPCs exist: elder and child, both near the green).

**Consequence:** even when individual assets improve, the frames do not read as composed screenshots; the eye has no single place to land, and the ordinary gameplay view is not designed to be beautiful.

**What "fixed" looks like:** recompose the village spatially — place the bell pavilion, inn, tower, windmill, gate arch and lighthouse as deliberate focal points with clear sightlines; frame each major viewpoint with foreground/midground/background layers; make landmarks larger and closer to the camera; stage 3–5 characters (traveler + NPCs) in every hero view and in the follow-camera view; remove or tone down competing foreground masses; compose the default gameplay camera view as carefully as the hero shots.

---

## RC-5 — Characters read as flat sprites placed on top of the 3D scene

Evidence from the round-5 review, criterion 5 (6/10):

- "characters are sparse or absent in hero-approach.png, hero-windmill.png and hero-overlook.png (the traveler is a tiny blue dot at best), rim light is not evident on any sprite in-scene, and only one or two NPCs populate the hero frames."
- Round 3: "the sprites look slightly soft/anti-aliased rather than crisp. Lantern light falloff on the ground and nearby props is minimal, and the characters don't pick up a strong golden rim light."

Code evidence:

- `src/game/characters/Sprite.tsx` renders each character as a camera-facing plane with a sprite atlas texture, a blob shadow and (for the traveler) a lantern glow. There is no rim-light term in the sprite shader, no light-direction tint, no ground-contact ambient occlusion beyond the blob, and the lantern is a point light + additive sprite rather than light falling on nearby geometry.
- The sprites are 48×64 px frames in a 640×360 internal frame, so at the follow-camera distance (14–28 m, fov 32) they are small; in the low-pitch hero shots they are smaller still.

**Consequence:** the characters — the emotional centre of an RPG frame — read as stickers on a diorama rather than inhabitants of it.

**What "fixed" looks like:** a sprite shader with a sun-direction rim light (warm on the sun side, violet on the shadow side), a stronger contact shadow with soft falloff, lantern light that visibly pools on the ground and nearby props, and camera distances / sprite scale that make the traveler and NPCs read clearly in every hero and gameplay view; more NPCs staged in the village.

---

## RC-6 — The code-only asset restriction limited material craft and architectural detail

Evidence:

- `docs/decisions.md` D-010 records the M1 decision to keep code-drawn textures, code-drawn sprites and procedural Three.js geometry as the shipped pipeline, rejecting AI generation, licensed packs, Blender models and hand-painted atlases at that time.
- The one part of the project that was moved to hand-drawn pixel-by-pixel art in M1.1 (`tools/pixelart/`: trees, isles, cloud strips, signs, sails, sky plate) is the part every reviewer since round 3 has rated highest ("the 2D sprites are the best craft in the project", "genuinely good", "clean pixel art"). The part that stayed procedural 3D (buildings, terrain, cloud sea) is the part every reviewer has rated lowest (4–6).
- The round-5 reviewer's requested fixes are all authoring requests: "hand-placed cluster transitions", "rebuild weak atlas entries", "give its top grass, a path, runes and banners instead of a grey slab", "enlarge and open up the bell pavilion", "make the lighthouse a taller, striped, stronger-beamed landmark".

**Consequence:** the production method — not the amount of tuning — is the ceiling. Code-generated 32×32 tiling textures and box-and-prism geometry cannot express authored silhouettes, hand-placed pixel clusters, or a composed painting. The M1-R plan explicitly lifts this restriction: hand-authored pixel-art sprites/tiles, hand-painted plates, custom 3D models (Blender 5.0 is installable via apt on the device), and AI-assisted base art redrawn to the palette and pixel grid are all on the table, with provenance and usage rights recorded.

**What "fixed" looks like:** pick the production method that the evidence favours — hand-authored pixel-art village art (2D HD-2D sprites in 3D space) and/or handcrafted posterized surfaces and plates — and rebuild Origin Village with it, keeping the engineering foundation, systems, HUD, palette, typography and wordmark.

---

## Summary: cause → effect → M1-R response

| Root cause | Round-5 evidence | M1-R response |
|---|---|---|
| RC-1 Ordered dither at three levels | Material craft 4/10; "screen-door noise", "striped static", "chaotic cobblestone mosaic" | Remove dither from textures, grade and cloud sea; author 3–4 flat lighting bands per material with hand-placed clusters |
| RC-2 Simple procedural forms | Architecture 7/10 plateau; "flat shelves", "plain grey slab", "box-and-roof" | Hand-authored building/landmark art with real silhouettes and structural detail |
| RC-3 Flat textured cloud-sea plane | Depth 7/10; "cloud sea fills three-quarters of the frame", "camo", "highlights not controlled" | Layered, calm, atmospheric cloud formations built from the cloud-bank language; controlled values; no tiling |
| RC-4 Camera-only composition | Composition 5/10; competing/cropped frames, tiny landmarks and characters | Recompose the village spatially; clear focal point per view; foreground/midground/background; stage NPCs; compose gameplay views |
| RC-5 Flat sprites on top | Characters 6/10; no rim light, sparse NPCs, tiny in wide shots | Rim-lit, contact-shadowed, lantern-lit characters; more NPCs; camera distances and scale tuned |
| RC-6 Code-only restriction | 2D hand-drawn layer rated 7–8, procedural 3D rated 4–6 across rounds 3–5 | Run experiments A–D (2D HD-2D, hybrid surfaces, Blender models, AI-assisted) and select on evidence |

**Gate reminder:** the M1-R acceptance bar is ≥ 8/10 on every one of the ten criteria with fresh blind reviewers and the premium-screenshot question answered YES, judged from real browser-rendered evidence including unstaged gameplay views.
