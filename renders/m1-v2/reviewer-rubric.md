# PIXELVERSE — M1-V2 Independent Blind Visual Review (A vs B vs C)

**Reviewer:** Independent blind art director / visual reviewer — no stake in any approach, no knowledge of the author's preference.
**Date:** 2026-12-27 (Asia/Jakarta).
**Scope:** The three playable Origin Village green experiments — **A** (hand-painted 2D layered plates + parallax + y-sorted depth), **B** (handcrafted 3D geometry + world-scaled 32 px/m pixel-art textures + 2D characters + 3D sky), **C** (hybrid 2.5D: painted backdrop plates + 3D set + 2D characters) — same location, camera framing, golden-hour lighting.

---

## 0. Materials inspected and method

- **Benchmark renders (1920×1080):** `final-a/b/c.png` (HUD on), `clean-a/b/c.png` (HUD off), `side-by-side.png`, `side-by-side-stacked.png`, `side-by-side-with-m1r.png`, plus the M1-R baseline `renders/PIXE-2/hero-green-hud.png`.
- **Close-ups:** `v2a-prompt.png`, `v2b-prompt.png`, `v2c-prompt.png`, `v2a-dialogue.png`, `v2b-bell.png`, `v2c-bell.png`.
- **Mobile (390×844 CSS, 780×1688 px):** `v2a-mobile.png`, `v2b-mobile.png`, `v2c-mobile.png`.
- **Recordings (1280×720, 25 fps):** `v2-a.mp4` (16.0 s), `v2-b.mp4` (18.2 s), `v2-c.mp4` (17.4 s) — inspected as 1 fps contact sheets plus targeted frames.
- **Performance:** `v2-perf.json`.
- **Live builds:** opened all three public URLs in headless Chromium (Playwright, 1600×900, SwiftShader) — benchmark framing, normal play view, orbit drag, wheel zoom, walking. Zero console errors on all three. Orbit/zoom works in B/C normal play view (the `?shot=green` benchmark mode locks the camera); A has no orbit/zoom by design.
- **Detail crops** at 1.5–3× magnification of the sky, buildings, ground, characters, banners, mobile header/footer, and coordinate-grid overlays for defect locations.

**Caveats that affect a fair comparison:**

1. **Maturity confound.** The pipeline report states A adds 0 new hand-drawn sprites — it re-composes the existing, iterated M1-R 2D art library. B/C's 3D set is a first pass authored in Blender from primitives + the existing 32 px/m texture library. So the gap is partly "mature 2D art vs first-pass 3D art", not purely "2D vs 3D". The 3D geometry itself is genuinely crafted; many of B/C's weaknesses are texture/shader/asset-pass issues that are fixable.
2. **Capture environment.** This device has no GPU; all renders are SwiftShader. B/C benchmark PNGs were captured at internal 960×540 (`res=0.5`) and upscaled to 1920×1080, so they are softer than A's crisp 640×360 pixel-art upscale; the B/C recordings were captured at `?quality=medium&res=0.4` and are visibly blurrier than the PNGs. Real-GPU image quality and frame rate are unverified.
3. **Shared assets.** All three share the same HUD, prompts, dialogue box, toast, characters, and location layout; differences below are pipeline differences, not HUD differences.
4. **Baseline context.** All three experiments are a clear step up from the M1-R baseline (`hero-green-hud.png`), which reads as 2D sprites scattered on a flat 3D terrain under a noisy sky. A and C are the biggest leaps.

---

## 1. Score table (0–10)

| Criterion | A — 2D layered | B — 3D | C — hybrid 2.5D |
|---|---:|---:|---:|
| Material craftsmanship | **8.0** | 6.5 | 6.5 |
| Architectural detail | **8.5** | 7.5 | 7.5 |
| Composition | **9.0** | 6.5 | 7.5 |
| Character integration | **8.5** | 5.5 | 5.5 |
| Atmospheric depth | **8.0** | 5.5 | 7.5 |
| Original artistic identity | **8.5** | 6.5 | 8.0 |
| Gameplay appearance / cohesion | **8.0** | 6.5 | 6.5 |
| Overall premium feel | **8.5** | 6.5 | 7.0 |
| Would a player stop and admire the world | **8.5** | 6.0 | 7.5 |
| **Average** | **8.4** | **6.3** | **7.1** |

**One-line rationale per criterion:**

- **Material craftsmanship.** A: crisp, warm, hand-tuned pixel-art sprites (roof tiles, brick, timber, windows, flowers, banners, characters); weak spots are the flat cloud sea, noisy hedges, and the striped box on the floating island. B/C: real beveled 3D geometry and good roof-tile/stone/timber textures, but the ground cobble/dirt blend, speckled grass/foliage, busy shingle roof, and flat untextured surfaces (inn roof backside) drag it down.
- **Architectural detail.** A: richest readable ornament — inn dormers, shutters, flower boxes, balcony, chimneys, half-timbering, tower railing, pavilion roof finial, well, annex, banners, lamps, benches, signpost, rune stone. B/C: genuine 3D structure (curved/sagging roofs, hip caps, dormers, balconies, lathe-turned well/bell, timber frames) but some awkward proportions/bare faces (squat tower, giant shingle roof on the elder's house, bare inn gable, bell reads as a blob, cross-shaped signpost).
- **Composition.** A: classic side-on village panorama — bell pavilion center, inn right, tower/house left, trees framing, floating isles and cloud sea in the sky; balanced and readable. B: closer 3/4 diorama; the sky is a thin noisy strip, the huge right foreground tree blocks the stream/bridge, the ground dominates the lower third. C: same diorama, but the painted sky (windmill island centered above the bell pavilion) restores the top of the frame; the bottom plate and big right tree still crowd the foreground.
- **Character integration.** A: crisp, saturated, grounded with contact shadows, y-sorted occlusion; limitation: single front-facing static pose. B/C: NPCs are crisp, but the traveler is badly washed out by a bright lantern halo (pale/ghostly), characters don't pick up the warm 3D lighting, and they sit on noisy ground.
- **Atmospheric depth.** A: layered parallax plates, hazed mountain layers, floating isles, cloud sea, foreground grass/lamp post; the cloud sea is too bright/flat and the waterfall threads are thin. B: 3D sky is the weakest element — jagged sawtooth ridges, cut-off stalactite islands, glitchy cyan waterfall streaks, flat mustard sky; little aerial haze. C: painted sky/cloud sea/foreground plate restore the "above the clouds" depth, but the cloud band has a straight top seam and the foreground plate is flat/disconnected.
- **Original artistic identity.** A: the "village above the clouds" idea is fully expressed in one unified hand-painted image (dusk sky, floating isles, windmill, cloud sea, teal roofs, warm windows, rune banners, golden bell). C: close to A in the benchmark shot thanks to the painted sky + windmill island; in normal play the sky is often out of frame and the 3D set reads more generic. B: the noisy sky undermines the concept; reads as a 3D fantasy village diorama.
- **Gameplay appearance / cohesion.** A: desktop gameplay is the most cohesive (crisp 2D, smooth camera pan, parallax, prompts/dialogue/toast all match, 122 fps on SwiftShader, 0.2 s load); mobile is poor (letterboxed 390×219 strip, huge empty bands, clipped HUD). B/C: the follow camera close-up exposes the noisy ground and blobby trees; washed-out traveler and cross signpost hurt; mobile fills the screen (better than A) but the HUD header still overflows; 2.4–2.6 fps on SwiftShader (unverified on GPU).
- **Overall premium feel.** A: reads as a polished, cohesive indie pixel-art adventure. C: promising hybrid, held back by the shared 3D noise and plate integration. B: good buildings, held back by sky, ground/foliage noise, and character halo.
- **Stop and admire.** A: the benchmark shot is a genuine postcard. C: the painted sky + windmill island make the benchmark shot pretty, but the noisy midground/foreground plate show on inspection. B: the inn/pavilion are nice, but the sky band and noisy ground/trees break the spell.

---

## 2. Experiment A — detailed review

### What works

- The strongest single image of the three. Warm golden-hour palette, crisp pixel-art sprites, clear focal hierarchy (bell pavilion center, inn right, tower + elder's house left, trees framing, floating isles + cloud sea above).
- Building art is rich and readable: inn (teal tiled roof, two lit dormers, chimney, half-timbering, teal shutters, flower boxes, balcony, stone base), elder's house (red tile roof, chimney, porch, shutters, lit windows), stone tower (conical teal roof, railing, stonework), bell pavilion (tiled hip roof, gold finial, clear golden bell with clapper), well (blue tiled roof, stone ring), annex, benches, signposts, banners with runes, lanterns, rune stone, chest, cart, barrels, flower beds.
- Characters are crisp and saturated (traveler blue hood + orange scarf + satchel + lantern; elder white beard + green robe + staff; child green hat + yellow shirt; purple-robed villager with cyan orb), grounded with contact shadows, and y-sorted (the traveler walks behind the pavilion, well, trees, and inn; in live play the traveler is correctly occluded by the orange tree).
- Sky/backdrop: dusk gradient with stars, layered hazed mountain silhouettes, three floating islands (left trees + spire, center-left striped building, right windmill + trees + crystals), cream/peach cloud sea, foreground grass blades.
- Gameplay: smooth camera pan with parallax (sky 0.20, back 0.50, world 1.00, foreground 1.15), crisp 640×360 internal upscale, clean HUD/prompt/dialogue/toast, bell swing overlay, 122 fps / 8.2 ms avg on SwiftShader, 0.19 s load, 260 KB gzip JS, 34 draw calls.

### Concrete defects (1920×1080 `clean-a.png` coordinates)

1. **Placeholder striped box building on the center-left floating island (x≈600–760, y≈240–300).** A flat beige box with red/white horizontal stripes and a red vertical stripe; no roof, windows, or depth. It reads as an unfinished placeholder and is the single most jarring asset in the sky. (The same asset reappears on C's left island.)
2. **Cloud sea band is flat, bright, and dune-like (y≈360–520 across the frame).** Cream/peach wavy stripes with little cloud structure; it is brighter than the village and competes with the lit windows. The two thin waterfall threads (x≈320, y≈240–330 and x≈880, y≈300–360) are 1–2 px wide and end abruptly at the cloud band — they read as hanging ropes.
3. **Foreground is weak and the ground is repetitive.** The cobblestone plaza (y≈840–1080) is a large uniform repeating rounded-stone pattern occupying ~22% of the frame with little variation; the bottom-edge foreground is only a thin strip of grass blades (y≈1040–1080) and dark corner blobs. The hedges in front of the left house (x≈60–420, y≈700–800) and behind the bell wall are dark green dithered noise with tiny dots — they read as static rather than foliage.
4. **Inn right wing and annex.** The inn's right wing wall (x≈1500–1700, y≈560–700) is a flat pale wall with one window and a diagonal timber — bare next to the rich front facade. The red-roofed annex (x≈1340–1520, y≈660–840) overlaps the inn facade awkwardly. The orange tree at the right edge (x≈1700–1920, y≈640–960) is cut off by the frame.
5. **Characters are single front-facing static sprites.** No side/back views, no directional walk cycle (the traveler slides facing the camera in the recording); the purple villager's face is a plain yellow square. This is shared with B/C (asset limitation), but A's crispness makes the static pose more noticeable.
6. **World is a 960 px painted strip with visible edges.** In live play, walking right reveals a flat stone boundary wall + hedge (right edge) and walking left reveals a dark cliff slab + hedge (left edge); the camera clamps. The parallax layers are only 960–1100 px wide, so the pan range is small.
7. **Mobile is broken.** On 390×844 the 16:9 canvas is letterboxed into a ~390×219 strip in the middle of the screen with huge empty navy bands above and below; the HUD header overflows (the "Sound on" button is clipped at the right edge, "Compare" is off-screen). The game is barely visible on a phone.
8. **Minor:** sky gradient banding is stylistic but the top navy band is very flat/dark; stars are sparse; the bell pavilion's back wall is a flat repeating brick texture with a flat hedge strip on top; the inn's roof is a large flat teal area with limited tile variation.

### Top 3 defects

1. Placeholder striped box building on the floating island (x≈600–760, y≈240–300).
2. Flat, bright, dune-like cloud sea + thread-like waterfalls (y≈360–520; x≈320 and x≈880).
3. Mobile letterboxing + clipped HUD (390×219 game strip, "Sound on" clipped, "Compare" off-screen) — plus the repetitive cobblestone foreground as the main desktop weakness.

---

## 3. Experiment B — detailed review

### What works

- Real 3D space with genuine depth, shadows, and camera freedom: orbit drag and wheel zoom work in normal play view; buildings hold up from other angles (verified live from orbit-left, orbit-right, and pitched-down views).
- The 3D geometry is genuinely crafted: the inn (curved teal tiled roof, two lit dormers, stone chimney with red pots, half-timbered facade, many lit windows, timber porch, stone base), the bell pavilion (teal hip roof with tile highlights and finial, four posts, hanging golden bell, wooden base/railing), the stone tower (conical teal roof, corbel ring, stone bricks), the elder's house (large shingled roof, timber frame, lit window, door), the well (stone ring, blue tiled roof, teal water), banners (red/blue with gold trim and runes), rune stone (glowing cyan glyphs), benches, flower beds, cart, fences, rocks, stream with white foam.
- Warm golden-hour lighting, lit windows, emissive glow, shadows; the 2D NPCs (purple villager, green-hat child, elder) are crisp and match the pixel-art style.
- Mobile fills the portrait screen (much better than A's letterbox), with the joystick/USE button and prompt.

### Concrete defects (1920×1080 `clean-b.png` coordinates)

1. **The 3D sky band is the worst element (y≈0–160 across the full width).** Dark purple stalactite island undersides are cut off by the top edge (x≈0–160, 480–560, 640–800, 880–960, 1040–1120, 1360–1440, 1600–1680, 1840–1920); behind them is a sawtooth purple mountain ridge (y≈40–120) against a flat mustard-yellow sky; three thin bright-cyan waterfall streaks (x≈330, y≈0–130; x≈990, y≈0–140; x≈1370, y≈0–120) look like rendering glitches. The cloud sea (y≈130–260) is a cream/yellow wavy band. It reads as a procedural placeholder, not a painted sky, and it breaks the "village above the clouds" fantasy.
2. **The traveler is washed out by a bright lantern halo (x≈960–1040, y≈760–880).** The blue hood turns pale cyan, the face and scarf are overexposed, and the sprite looks ghostly/semi-transparent next to the crisp purple villager (x≈1280–1360, y≈660–760) and green-hat child (x≈500–560, y≈740–820). In live play the traveler walking left next to the child is starkly pale. Characters also don't pick up the warm 3D point lights.
3. **Ground cobblestone/dirt blend is noisy and blotchy (y≈700–1080, especially the plaza and path to the inn).** Tan dirt patches with speckled texture and irregular dithered edges look like camouflage/spilled sand; the cobble pattern repeats visibly; the stream bank (x≈1100–1920, y≈880–1080) is a pale grey/white band that reads as snow/ice, and the water is flat blue with white squiggles. In the normal follow camera (live play view) the ground fills most of the frame, so this is the dominant texture in gameplay.
4. **Foliage is blobby and speckled.** The big right foreground tree (x≈1280–1920, y≈640–1080) is a huge bright-green noisy blob covering the lower-right quarter and hiding the stream/bridge; the left tree (x≈0–440, y≈300–840) is a heavy dark-green blob; pines are stacked cones; bushes are noisy blobs; grass is high-frequency speckle with yellow dots. The leaf texture reads as static, not stylized foliage.
5. **Inn right gable and roof backside (x≈1600–1900, y≈330–720).** The right gable wall is a large bare pale-pink wall with one window; the roof's right back slope (x≈1780–1900, y≈330–460) is a flat untextured dark-blue triangle — looks like a missing texture/backface. Dormer cheeks are flat pale planes.
6. **Elder's house roof (x≈700–1040, y≈360–600).** A huge orange-brown shingle texture that reads as woven wicker/basket — busy and repetitive; the house wall is mostly hidden behind the pavilion.
7. **Bell pavilion and props.** The bell (x≈820–900, y≈600–700) reads as a golden blob/shell with a swirl, partly hidden behind chunky banded posts; the base railing is a cluttered low fence with thin dark posts and X-braces; the signpost in front of the traveler (x≈700–760, y≈780–900) reads as a wooden cross/scarecrow, not a signpost; the red banner (x≈1080–1150, y≈700–860) is a stiff flat rectangle with a vertical seam; the blue banner (x≈600–650, y≈600–720) is similarly flat.
8. **Tower proportions and texture (x≈520–720, y≈80–640).** Squat/wide (silo-like) rather than slender; brick texture is large and noisy with strong mortar lines and a light horizontal band under the roof.
9. **Mobile HUD overflow.** The header row overflows 390 px: "Benchmark view" and "Sound on" are visible, "Compare" is clipped at the right edge (same in C; in A "Sound on" itself is clipped).
10. **Performance (this device).** 417 ms avg / 725 ms p95, 2.4 fps on SwiftShader, 415 draw calls (279 main), 131k triangles, 116 textures, 142 geometries, 2.13 s load, 569 KB gzip JS + 2.75 MB models. Real-GPU performance unverified.

### Top 3 defects

1. Noisy, jagged 3D sky band: cut-off stalactite islands, sawtooth ridges, glitchy cyan waterfall streaks, flat mustard sky (y≈0–160).
2. Washed-out traveler halo (x≈960–1040, y≈760–880) — the main character is the least readable sprite in the scene.
3. Noisy cobblestone/dirt ground + speckled blobby foliage (y≈700–1080; right foreground tree x≈1280–1920, y≈640–1080).

---

## 4. Experiment C — detailed review

### What works

- The painted sky plate is a major upgrade over B: purple-to-peach dusk gradient with stars, the windmill island centered above the bell pavilion (x≈660–1060, y≈0–200), the left island with trees (x≈0–330, y≈120–260), a small right island, and a peach cloud band. The benchmark shot immediately reads as "village above the clouds" again.
- Same genuine 3D set as B (inn, pavilion, tower, elder's house, well, banners, rune stone, benches, flower beds, stream) with orbit/zoom working in normal play view; the 3D set holds up from other angles.
- The foreground foliage plate (bottom y≈980–1080) frames the bottom edge and adds a layer of depth in the benchmark shot; the top-right sky has three soft glowing orbs (x≈1800–1900, y≈30–80) that add a little atmosphere.
- Mobile fills the portrait screen; the bottom plate frames the bottom edge.

### Concrete defects (1920×1080 `clean-c.png` coordinates)

1. **All shared 3D defects from B remain:** washed-out traveler halo (x≈960–1040, y≈760–880); noisy cobblestone/dirt ground (y≈700–1080); speckled blobby 3D trees (right foreground tree x≈1280–1920, y≈640–1080; left tree x≈0–440, y≈300–840); bare inn gable + flat blue roof triangle (x≈1600–1900, y≈330–720); busy orange shingle roof on the elder's house (x≈700–1040, y≈360–600); bell reads as a golden blob; cross-shaped signpost (x≈700–760, y≈780–900); stiff flat banners; squat noisy-brick tower.
2. **Cloud sea plate has a visible straight top seam and is flat (y≈200–300).** On the left (x≈0–480, y≈200–215) the peach cloud band starts with a straight horizontal edge against the sky — a hard seam, not a cloud silhouette. The band itself is a flat orange/peach strip with a few lighter streaks, much plainer than A's cloud sea. The straight edge becomes more obvious when the camera pitches.
3. **Foreground foliage plate is flat, repetitive, and disconnected (y≈980–1080 across the full width).** A row of dark teal-green rounded blobs with small flowers; the hue is bluer/flatter than the 3D foliage; the top edge is a hard cut across the 3D cobblestone and stream; it covers the stream/bridge (x≈1100–1920, y≈980–1080) and the bottom of the plaza. In normal play view it appears as a thin strip of dark green pebbles along the bottom edge, sitting on the noisy 3D grass — it reads as a pasted-on decorative border, not real foreground.
4. **Left floating island's striped box building (x≈40–200, y≈130–180).** Same flat beige/red striped placeholder box as A; partially hidden behind the HUD in the benchmark shot.
5. **Backdrop/midground mismatch.** The painted sky is soft, low-contrast, and atmospheric; the 3D midground is high-contrast, saturated, and noisy (speckled grass, bright green trees, blotchy ground) with little aerial haze, so the 3D set looks pasted in front of the plate rather than living in it. The DOM plates are tuned for ±25° yaw / 25–50° pitch; a wider orbit would expose their limits (the report acknowledges this).
6. **Top-right orbs (x≈1800–1900, y≈30–80).** Three soft blurry glowing orbs read as airbrushed bokeh, inconsistent with the crisp pixel-art sky and the rest of the image.
7. **Mobile HUD overflow** (same as B: "Compare" clipped at right edge); the bottom plate covers the bottom edge; otherwise fills the screen.
8. **Performance (this device).** 389 ms avg / 942 ms p95, 2.6 fps on SwiftShader, 403 draw calls (267 main), 129k triangles, 107 textures, 130 geometries, 1.91 s load, 569 KB gzip JS + 2.75 MB models + 297 KB plates. Real-GPU performance unverified.

### Top 3 defects

1. Shared 3D set noise: washed-out traveler halo, noisy cobblestone/dirt ground, speckled blobby 3D trees (same coordinates as B).
2. Foreground plate: flat repetitive teal blobs, hard top edge, different hue, covers the stream (y≈980–1080).
3. Cloud sea plate: straight horizontal top seam on the left (x≈0–480, y≈200–215) and flat peach band; plus the placeholder striped box on the left island (x≈40–200, y≈130–180).

---

## 5. Placeholder vs technical limitation vs artistic choice

**Looks like a placeholder / unfinished asset:**

- The striped box building on the floating island (A center-left x≈600–760, y≈240–300; C left x≈40–200, y≈130–180): flat beige/red striped box with no roof/windows/depth. Not a style choice.
- B's 3D sky (jagged sawtooth ridges, cut-off stalactite islands, 1–2 px cyan waterfall streaks, flat mustard sky): procedural sky limitation, not a deliberate style.
- Inn right roof backside flat blue triangle (B/C x≈1780–1900, y≈330–460): missing texture/backface.
- Signpost rendered as a wooden cross (B/C x≈700–760, y≈780–900): geometry/readability failure.
- Bell rendered as a golden blob/shell (B/C x≈820–900, y≈600–700): geometry/texture limitation.
- C's cloud plate straight top edge (x≈0–480, y≈200–215) and hard-edged bottom plate: DOM-layer compositing limitation (no feathered mask / depth integration), not an artistic choice.
- Traveler halo (B/C): billboard/lantern-glow shader limitation, not a choice.
- Noisy ground/foliage/shingle textures (B/C): first-pass procedural texture library limitation (no human/AI art pass), not a choice.
- Single front-facing static character sprites (all three): shared asset limitation (no side/back/walk frames), not a choice.
- Mobile HUD overflow (all three) and A's mobile letterbox: CSS/layout limitation.
- A's 960 px world width with visible cliff/wall edges: scope/technical limitation.

**Artistic choices (keep):**

- A's pixel-art sky banding, warm teal-and-gold palette, chunky readable sprites, banner runes, rune stone, windmill, floating isles, bell pavilion focal point.
- B/C's curved/sagging roofs, beveled timber frames, lit windows, warm lantern pools, 3D well/bell/banners geometry.
- C's painted dusk gradient + stars + windmill island placement; the soft orbs are borderline (intentional bokeh, but inconsistent with pixel art — either crisp them up or remove them).
- A's foreground grass blades and framing trees.

**Measurement caveats (not defects):**

- B/C 2.4–2.6 fps are SwiftShader software-rasterizer numbers on a GPU-less device; 130k triangles / ~270 meshes / 415 draw calls / 2048² shadow map + bloom is plausibly 60 fps on real hardware, but it has not been verified. B/C benchmark PNGs are 960×540 internal upscaled; recordings are `res=0.4` medium quality and blurrier than the PNGs.
- A's 122 fps / 8.2 ms avg is on the same software rasterizer and is a genuine strength (34 draw calls, 0 triangles, 260 KB gzip JS, 0.19 s load).

---

## 6. Pipeline recommendation

**Recommendation: adopt C's hybrid 2.5D architecture as the production pipeline — but as a "C + A" hybrid, not C as shipped. Pull A's hand-painted 2D art into C's 3D set, and do not start full-world production until the shared 3D defects below are fixed and real-GPU performance is verified. If the product commits to a fixed side-on 2D camera (no orbit/zoom), choose A instead.**

**Why C (with A's art) over B and over pure A:**

- **Identity:** PIXELVERSE's most original asset is "a village above the clouds" — the dusk sky, floating isles, windmill, and cloud sea. C's painted plates preserve that identity far better than B's procedural 3D sky, and the benchmark shot with the windmill island above the bell pavilion is the second-best postcard after A.
- **Playable space:** C keeps the real 3D set (orbit/zoom, real shadows, depth-correct occlusion, buildings that hold up from other angles, shared 2.75 MB model library) — something A cannot do. The 3D geometry is genuinely crafted (roofs, dormers, timber, well, bell, banners, rune stone).
- **Extensibility:** new districts reuse the Blender set + 32 px/m texture library; the backdrop is 3 small, cheap, art-directable plates (297 KB) that can be repainted per district or time of day without touching gameplay geometry.
- **Why not pure A:** A is the best-looking today (8.4 vs 7.1 vs 6.3) and the fastest (122 fps on SwiftShader, 0.2 s load, 260 KB gzip JS), but it is a 960 px painted strip with a fixed camera, visible world edges, single-pose characters, and no orbit/zoom. Every new building, prop, or camera angle needs new hand-painted art; the full game's world scope and cinematic shots would be expensive and constrained. A is the right choice only if the game is deliberately a fixed-camera 2D adventure.
- **Why not pure B:** B has the weakest sky and the least identity; C is strictly better for the same 3D cost (it adds only 297 KB of plates and a DOM parallax layer).

**Exactly which parts to combine:**

- **From C (keep):** the hybrid architecture (3D playable set + painted sky/cloud plates + 2D characters); the 3D building/prop geometry and 32 px/m texture pipeline (inn, pavilion, tower, elder's house, well, banners, lanterns, rune stone, benches, cart, fences, stream, terrain); the orbit/zoom follow camera; the painted sky gradient, stars, and windmill island.
- **From A (bring in):** the hand-painted 2D foliage (tree canopies, pines, bushes, hedges, grass tufts, flowers) as 3D-space billboards or 3D trunk + painted canopy — A's trees are visibly better than B/C's blobby 3D canopies; the foreground framing (grass blades, lamp post, flowers) instead of C's flat blob plate; the cloud sea treatment (richer cream/peach cloud shapes, soft irregular top edge — no straight seam); the crisp character art and contact shadows (fix the traveler halo); the 2D layered renderer as the low-end/mobile fallback tier (with a proper portrait layout).
- **From B (only if a free 360° camera is required):** the 3D sky/ridges/isles as a fallback, but it needs a full repaint/upgrade first — it is currently the weakest element of all three.

**Pre-production fix list (in priority order):**

1. **Character integration:** remove/tone down the traveler's lantern halo so the sprite stays crisp; let the 2D character shader sample the nearest 2–3 warm point lights (or bake a warm rim from the lantern direction); add contact shadows. (B/C)
2. **Foliage:** replace the 3D canopy blobs with A's hand-painted tree/pine/bush sprites as billboards (or 3D trunk + painted canopy); calm the grass speckle. (B/C)
3. **Ground:** calm the cobblestone/dirt blend — fewer, larger clusters, stronger path shape, cleaner stone pattern; fix the pale grey/white stream bank so it reads as stone/moss, not snow. (B/C)
4. **Sky/backdrop:** repaint the cloud band with a soft irregular top edge and richer cloud shapes; replace the striped box building on the left island; crisp up or remove the blurry top-right orbs; render the plates as 3D planes/cylindrical sky so they respond to pitch and a wider orbit. (C)
5. **Foreground plate:** repaint to match the 3D foliage hue and integrate with a soft/irregular edge (or drop it and use 3D foreground props + painted overhanging branches); stop it covering the stream. (C)
6. **3D set fixes:** texture the inn's right gable wall and roof backside (no flat blue triangle); calm the elder's house shingle roof; make the bell read as a bell (clear silhouette, clapper, rim highlight); redesign the signpost (proper board/arrow, not a cross); simplify the pavilion base railing; fix the tower proportions/brick scale. (B/C)
7. **Mobile:** wrap/scale the HUD header so "Compare" is not clipped; for A's fallback tier, add a portrait layout instead of letterboxing. (All)
8. **Hardware verification:** measure C on a real GPU (mid-range laptop + mobile) before committing; if the 3D tier cannot hold 60 fps, ship A's 2D layered renderer as the low tier and keep C for capable devices.

**Main risk of choosing C:**

- **Performance and art-production cost on real hardware.** The 3D tier is 130k triangles / ~270 scene meshes / 415 draw calls / 2048² shadow map + bloom; on this GPU-less device it runs at 2.4–2.6 fps (SwiftShader), and real-GPU performance is unverified. If it cannot hold 60 fps on mid-range hardware, the hybrid's 3D set becomes a liability and the team must maintain a second 2D tier. The second risk is art-direction drift: without a real art pass on the 3D textures/foliage/ground and character lighting, C stays "a noisy 3D diorama with a pretty sky" and never reaches A's cohesion. The third risk is the backdrop's limited orbit (±25° yaw / 25–50° pitch); a wider camera breaks the DOM-plate illusion unless the plates become 3D planes/cylindrical sky.

**When A would be the better pick:** if the game is a fixed-camera 2D adventure (Zelda-like / classic RPG framing) with no orbit/zoom and a modest world scope — A is the most cohesive, fastest, cheapest, and the strongest single image; its cost is world scope (every new building/prop needs a new hand-painted sprite) and no camera freedom.

**When B would be the better pick:** only if the product requires a fully free 360° orbit / cinematic fly-throughs and is willing to invest in a full 3D sky/atmosphere repaint — B is the conventional engine pipeline and scales to arbitrary viewpoints, but its backdrop is currently its weakest part.

---

## 7. Bottom line

- **A wins on visual quality today (8.4):** the most cohesive, crisp, warm, and complete image; the best characters, composition, and identity; by far the best performance. Its ceiling is structural: flat 2D, fixed camera, 960 px strip, single-pose characters, broken mobile layout.
- **C is the best 3D option (7.1):** the painted sky + windmill island restore the game's identity, and the 3D set gives real playable space and extensibility; it is held back by the shared 3D noise (ground, foliage, traveler halo, bare inn gable, bell/signpost) and the flat, hard-edged foreground plate / cloud seam.
- **B is third (6.3):** good 3D buildings, but the procedural sky band, noisy ground/foliage, and washed-out traveler make it the least cohesive.
- **Recommended path:** C's hybrid architecture + A's 2D foliage/foreground/cloud/character art, after the pre-production fix list and real-GPU verification. If the game is fixed-camera 2D, take A.
