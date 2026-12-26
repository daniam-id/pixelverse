# M1-R — Visual experiments A–D (Origin Village green)

**Purpose:** before committing to a reconstruction pipeline, produce materially different visual experiments of the same Origin Village viewpoint (the village green, 1920×1080) and compare them against the HD-2D quality benchmark with a fresh reviewer. Each experiment is timeboxed; the notes below record the visual result, maintainability, performance and production cost honestly.

**Viewpoint:** the Origin Village green — bell pavilion, inn, stone tower, elder's house, well, characters, cobblestone plaza, with the cloud sea and distant isles behind.

**Renders:** `renders/m1r/experiments/`
- `a-village-green.png` — Experiment A, 2D composition prototype (640×360 → 3× nearest)
- `a-village-green-engine.png` — Experiment A, in-engine (Three.js scene, sprites as billboards in 3D space)
- `b-village-green.png` — Experiment B, in-engine (3D kit buildings + handcrafted surfaces)
- `c-village-green.png` — Experiment C, in-engine (Blender-authored hero models + handcrafted textures)
- Experiment D — **not available** (see below)

---

## Experiment A — Hand-authored pixel-art village (2D HD-2D sprites in 3D space)

**What was built:** a new hand-drawn pixel-art building/prop pipeline (`tools/pixelart/buildings.ts`) — every building and prop drawn pixel by pixel with flat posterized lighting bands (3–4 per material), hand-placed clusters, no ordered dither, light from the upper left and cool violet shadow sides. Sprites: inn (half-timbered, teal scalloped roof, dormers, chimney, balcony, porch, hanging sign, ivy), stone tower (ashlar courses, conical teal roof, gallery, pennant), elder's house (terracotta gable, timber frame, porch), bell pavilion (stone plinth, posts, curved teal hip roof with gold finials, lathe-like gold bell with rim highlight and dark cavity, banners, lanterns), windmill (tapered stone tower, teal cap, four lattice sails), cottage, workshop (forge chimney, barn door), storehouse (hay loft, double doors, crates), plus well, lamp post, banners, signpost, bench, barrels, flower bed, fence, rune stone, chest and cart. The sprites are packed into `public/art/buildings.png` (4×6 atlas, 256×224 cells) and rendered in the Three.js scene as instanced Y-billboards (`src/game/scene/BuildingSprites.tsx`) anchored at their base, with contact shadows, warm tint and fog; the 3D kit pieces for those kinds are skipped while their colliders and light sockets are kept. The terrain was rebuilt with clean posterized atlases (grass, dirt path, cobblestone, cliff rock — 3–4 flat bands, no dither), the northern/eastern hills were lowered so the village sits on an open plateau with the cloud sea and isles behind it, the cloud sea was rebuilt as a calm banded shader plus layered cloud-bank billboards (including foreground banks), and the screen-space dither was set to zero.

**Visual result:** the strongest of the experiments. The village reads as handcrafted pixel art: crisp silhouettes, readable materials (plaster, timber, teal tiles, terracotta, stone, gold), warm window glow, a clear focal hierarchy (bell pavilion centre, inn right, tower left, cloud sea and isles behind), and characters that sit in the scene rather than on it. The 2D composition prototype (`a-village-green.png`) shows the ceiling of the approach when every element is hand-drawn; the in-engine render (`a-village-green-engine.png`) shows the same sprites in 3D with depth, fog, contact shadows and the follow camera. Weaknesses: the 3D terrain between sprites is still flatter than the sprites (grass/dirt read as textured ground rather than drawn ground), and the sprites are billboards, so at very low camera pitches the perspective is stylised rather than literal.

**Maintainability:** high. Each sprite is a deterministic TypeScript function (no binary source art), palette-exact (ART palette), covered by unit tests, and regenerated with `npx tsx tools/pixelart/export.ts`. Adding or editing a building is a code change in one file; the atlas manifest drives the renderer. Colliders and lights stay in the existing kit/layout code.

**Performance:** better than the kit baseline. mainCalls 57 (was 71), total GPU calls ~87–100 (was 129), triangles ~46k (was ~97k), textures 87–96 (was 123). The sprites are one instanced draw call plus one instanced shadow draw call.

**Production cost:** high authoring effort (the building/prop sprite set is ~1,100 lines of drawing code), low runtime cost, no external tools or licences.

---

## Experiment B — Hybrid handcrafted surfaces (3D world kept, surfaces rebuilt)

**What was built:** the same scene with the 3D kit buildings kept (`?kit=1`), but with the handcrafted surface pass: screen-space dither removed, terrain atlases rewritten as clean posterized pixel-cluster tiles (no dither), the cloud sea rebuilt as a calm banded shader plus layered cloud-bank billboards, the hills lowered and the hero camera recomposed. The kit buildings use the existing handcrafted building atlases (plaster, timber, roof, stone, gold, fabric).

**Visual result:** cleaner than the M1.3 baseline — the screen-door noise is gone and the cloud sea is calm — but the 3D kit forms still read as low-poly boxes and prisms with flat textures: the inn is a large box with a teal roof and a lattice of beams, the bell pavilion is a small 3D frame with a gold cone, the elder's house is a box with a porch. The result reads as a stylised 3D prototype rather than handcrafted pixel art; the gap to the HD-2D benchmark is in the forms, not the surfaces.

**Maintainability:** medium-high. Texture recipes are code; the kit geometry stays as-is. Improving the forms would mean rewriting the kit piece by piece.

**Performance:** mainCalls 73, total GPU calls ~118, triangles ~96k, textures ~121 — the heaviest of the three experiments.

**Production cost:** medium (texture recipe rewrite + cloud sea + terrain), but it does not fix the root cause of the architecture/material gap.

---

## Experiment C — Custom 3D models + handcrafted textures (Blender 5.0)

**What was built:** Blender 5.0.1 was installed via apt on the device; `tools/blender/make_models.py` authors two hero buildings procedurally in Blender (bell pavilion: stepped stone plinth, four posts with capitals, top beams, back plank panel, lathe-revolved gold bell with crown loop and clapper, hip roof with upturned eaves, ridge cap, gold finials, banners, lanterns — 1,276 tris; inn: stone ground floor, jettied plaster upper floor, timber posts/rails/braces, gable teal roof with ridge and finials, two dormers, chimney, door and porch roof, mullioned glowing windows, balcony with balusters, terracotta cross-gable wing, hanging sign — 912 tris) and exports `public/models/bell_pavilion.glb` and `public/models/inn.glb`. `src/game/scene/ModelField.tsx` loads them with GLTFLoader and maps their materials onto the handcrafted pixel-art material library (`?models=1`).

**Visual result:** better silhouettes than the kit (a real hip roof, a lathe bell, dormers, balcony, jettied floor) and real 3D depth from every angle, but the surfaces read as flat-coloured low-poly geometry: the pixel-art textures are stretched across large faces and the models lack the pixel-level detail, outlines and hand-placed clusters that make Experiment A read as pixel art. It sits between B and A: more authored than B, less charming than A.

**Maintainability:** medium. The Blender script is deterministic and re-runnable (`blender -b --python tools/blender/make_models.py`), the glb files are small (95 KB + 73 KB), and the material mapping is one table; but editing a model means editing Python/Blender geometry, and UV/texture authoring per face is manual.

**Performance:** mainCalls 67, total GPU calls ~115, triangles ~50k, textures ~99 — heavier than A, lighter than B.

**Production cost:** high (Blender scripting, glTF export, material mapping, UV work) for a result that still reads as 3D low-poly.

---

## Experiment D — AI-assisted production (image generation → redraw to palette/pixel grid)

**Status: not available.** `tools.image.generate` returned `This organization is out of credits. Add credits to continue.` on the first call, and there is no local generative model or GPU on the device. The experiment could not be run; no AI-generated image was used for any shipped asset. If credits become available, the intended procedure is: generate a concept/base image of the village green, downsample to the 640×360 pixel grid, quantise to the ART palette, clean isolated pixels and redraw details by hand, then record provenance and usage rights in `docs/asset-provenance.md`.

---

## Comparison and decision

A fresh blind reviewer (Subagent 18) scored the four anonymised 1920×1080 renders on the 9 visible rubric criteria (UI/HUD not shown, so N/A; total out of 90):

| Experiment | Comp | Light | Material | Arch | Character | Color | Depth | UI | Originality | Premium test | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|
| exp-1 = B (kit + surfaces) | 5 | 6 | 4 | 6 | 6 | 5 | 5 | N/A | 5 | 4 — NO | 46/90 |
| exp-2 = A in-engine (earlier capture) | 5 | 5 | 4 | 6 | 4 | 5 | 6 | N/A | 4 | 4 — NO | 43/90 |
| exp-3 = C (Blender models) | 6 | 6 | 4 | 6 | 5 | 5 | 6 | N/A | 5 | 4 — NO | 47/90 |
| exp-4 = A 2D composition | 7 | 7 | 7 | 7 | 8 | 8 | 7 | N/A | 8 | 7 — YES | 66/90 |

The reviewer found exp-4 (the hand-authored pixel-art composition) the clear winner and the only one that passes the premium screenshot test: clean authored clusters, disciplined palette, readable characters, floating-world set pieces. exp-1/2/3 were all marked down for heavy dither/speckle noise in trees, clouds, sky and ground and for the flat brown/olive hillside; exp-3 had the best wide establishing viewpoint and focal light pool. The reviewer's bottom line: build the final reconstruction on exp-4's craft and palette discipline, borrow exp-3's wide viewpoint and focal light pool, break the stage row into a layered angled diorama with stronger directional golden-hour light, and clean up the residual sky/cloud dithering. Full scorecard: `renders/m1r/reviewer-rubric.md` Part 1.

**Decision (recorded in `docs/decisions.md` D-015):** reconstruct Origin Village with **Experiment A** (hand-authored pixel-art village sprites in 3D space) combined with the shared surface work from B (clean posterized terrain atlases, calm layered cloud sea, no dither, lowered hills, recomposed cameras), then act on the reviewer's levers: remove the remaining ordered-dither handovers from every hand-drawn plate (trees, clouds, sky, isles, ridges, sail), replace the lit 3D terrain material with a clean posterized ground shader (directional warm-west / cool-east light wash, warm lantern light pools, no dither), and keep the 3D diorama depth. Experiment D remains blocked (no image-generation credits, no local generative model); no AI-generated asset ships.
