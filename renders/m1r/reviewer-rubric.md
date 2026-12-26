# M1-R fresh reviewer rubrics — PIXELVERSE Visual Reconstruction

Two independent reviewers with no part in building the scene scored the M1-R renders blind: one compared the four experiments A–D (anonymised), one scored the final reconstruction (anonymised). Both used the same ten-criterion rubric as the M1 rounds (see `renders/m1/reviewer-rubric.md`).

---

## Part 1 — Experiment comparison (fresh blind reviewer, Subagent 18)

**Method:** reviewed all four 1920×1080 renders at full frame plus 2× nearest-neighbor crops of the center, left, right and sky regions to inspect pixel-level craft. UI/HUD was not shown, so criterion 8 is **N/A** for all four; totals are out of **90** (9 scored criteria). No files were modified.

**Anonymised mapping:** exp-1 = B (3D kit + handcrafted surfaces), exp-2 = A in-engine (older in-engine capture), exp-3 = C (Blender models + handcrafted textures), exp-4 = A 2D composition prototype (`a-village-green.png`).

| Experiment | Comp | Light | Material | Arch | Character | Color | Depth | UI | Originality | Premium test | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|
| exp-1 (B, kit) | 5 | 6 | 4 | 6 | 6 | 5 | 5 | N/A | 5 | 4 — NO | 46/90 |
| exp-2 (A in-engine, earlier capture) | 5 | 5 | 4 | 6 | 4 | 5 | 6 | N/A | 4 | 4 — NO | 43/90 |
| exp-3 (C, Blender) | 6 | 6 | 4 | 6 | 5 | 5 | 6 | N/A | 5 | 4 — NO | 47/90 |
| exp-4 (A 2D composition) | 7 | 7 | 7 | 7 | 8 | 8 | 7 | N/A | 8 | 7 — YES | 66/90 |

**Key findings**

- **exp-4 (A 2D composition) is the clear winner** and the only experiment that passes the premium screenshot test (7 — YES): clean authored pixel clusters, disciplined complementary palette (indigo/purple sky, cream/peach cloud sea, teal roofs, warm cream walls, green trees, red/teal banners, orange accents), readable characters (green-hat villager, white-bearded wizard, blue-hooded hero with orange scarf, purple-robed mage), and distinctive floating-world set pieces (floating islands with windmill and waterfall, starry indigo sky over a golden cloud sea). Its weaknesses: flat stage-like composition and lighting (buildings in a row, flat plaza, limited depth/volumetric light) and "residual structured dithering in the sky gradient, cloud sea, and some foliage/rock".
- **exp-1/2/3 share the same failure**: "heavy dither/speckle noise" in tree canopies, cloud strips, sky, ground and roofs, plus a "flat brown/olive hillside" in the wide views. exp-3 (Blender) had the best wide establishing viewpoint and a real focal light pool at the bell pavilion; exp-1 had the richest architectural density but a claustrophobic, cut-off composition.
- **Reviewer's bottom line:** "Build the final reconstruction on exp-4's craft and palette discipline (clean clusters, disciplined complementary palette, readable characters, floating-world set pieces), and borrow exp-3's wide establishing viewpoint and focal light pool to fix exp-4's flat stage depth and flat lighting."
- **Reviewer's single biggest lever for exp-4:** "Break the stage row into a layered, angled diorama with foreground/midground/background occlusion and stronger directional golden-hour light/shadows, and clean up the residual sky/cloud dithering."

**Decision taken from this review:** reconstruct Origin Village with **Experiment A** (hand-authored pixel-art village sprites in 3D space) combined with the shared surface work from B (clean posterized terrain atlases, calm layered cloud sea, no dither, lowered hills, recomposed cameras), and act on the reviewer's levers: remove every remaining ordered-dither handover from the hand-drawn plates, make the terrain a clean posterized ground with a directional warm-west / cool-east light wash and warm light pools, and keep the 3D diorama depth (foreground trees/characters, midground buildings, background cloud sea/isles/mountains). Recorded in `docs/decisions.md` D-015.

---

## Part 2 — M1-R reconstruction, first pass (fresh blind reviewer, Subagent 19)

**Method:** reviewed seven anonymised screenshots (four 1920×1080 hero shots without HUD, hero-green with desktop HUD, 390×844 mobile gameplay, 1920×1080 unstaged follow-camera gameplay) at full frame and 2× nearest-neighbor crops. No files modified.

| Criterion | Score | Reviewer's one-line reason |
|---|---|---|
| 1. Composition & visual hierarchy | 4 | Cluttered hero shots with no clear focal point; character tiny/hidden and landmarks cropped. |
| 2. Lighting & atmosphere | 6 | Cohesive warm golden-hour mood, but flat lighting with no directional shading, cast shadows, or glow spill. |
| 3. Material & texture craft | 4 | Pervasive speckle noise, checkerboard-dithered sails, flat yellow bell, and flat banded cloud sea. |
| 4. Architecture & environment design | 6 | Strong variety of landmarks (windmill, bell pavilion, manor, portal), but cropped/obscured and let down by flat terrain. |
| 5. Character integration | 4 | Readable close-up sprite, but tiny/low-contrast in hero shots, half-hidden in the windmill shot, absent in the overlook, dead-center in the follow shot. |
| 6. Color harmony & palette discipline | 7 | Cohesive warm cream/orange/green/purple palette (~95–100 game colors), marred by confetti speckles and vector HUD color bloat. |
| 7. Depth & sense of place | 6 | Floating-village concept and layered backdrop give real sense of place, but flat cloud bands and no atmospheric perspective flatten depth. |
| 8. UI/HUD craft | 3 | Smooth vector UI over pixel art, literal "Placeholder" text in the mobile shot, dev camera selector in the unstaged shot, redundant mobile controls. |
| 9. Originality & signature identity | 6 | Appealing floating-island village above a cloud sea with portal and windmill, but familiar cozy-RPG tropes and generic craft dilute signature. |
| 10. Premium handcrafted indie RPG test | 4 — **NO** | None of the seven shots would pass as a premium handcrafted indie RPG screenshot. |
| **Total** | **50/100** | |

**Verdict: NOT MET** — no criterion reaches 8 (highest: colour harmony 7); premium question NO.

**Concrete defects the reviewer named (and what was done in the fix pass):**

| Defect | Fix applied |
|---|---|
| 1px speckle in tree canopies (per-pixel `hash2` luminance noise in `trees.ts`) | replaced with 4×4 cluster noise (`cluster(x >> 1, y >> 1)`) for both broadleaf and pine canopies |
| Checkerboard/dithered windmill sails (rotated integer lattice left half the cloth pixels empty) | `drawSail` rewritten as a solid screen-space-scanned rotated rectangle with clean cream/parchment/shade bands, red trim and timber bars |
| Flat yellow bell | gold band thresholds widened (more shade/deep on the right), crown shadow added, highlight streak kept |
| Confetti flowers on the ground (2×2 flowers in the grass atlas + 240 instanced flowers in 5 tints) | grass atlas flowers removed; instanced flowers cut to 64/36/16 and restricted to warm cream/gold tints, slightly larger |
| Flat banded cloud sea | cloud-sea shader adds a sun-facing billow slope term (sun-facing flanks lift one band, lee flanks drop one) before the 6-band quantisation |
| Blue-roofed inn cut off at right edge in the green shot | green camera pulled back and re-centred: `(11.5, 11, 17) → (−1.5, 4.2, −2.8)` fov 38 |
| Huge orange foreground blob half-hiding the character in the windmill shot | windmill camera raised and shifted: `(0, 12.5, 25) → (−14, 5.5, 8.5)` fov 38 |
| Gate islet small and cramped at the top edge in the overlook shot | overlook camera moved closer/lower: `(0, 9, 14) → (−13, 3, 38)` fov 40 |

**Not addressed in this pass (reported honestly):** the HUD is DOM/CSS vector UI over the pixel grid (a stylistic mismatch the reviewer scored 3/10); the unstaged gameplay shot shows the in-game "Camera · Hero Shots" switcher and key-hint strip (dev-facing HUD elements); the mobile dialogue toast carries the required "· Placeholder" label; the follow camera crops out the sky/cloud sea; the character face is simple; the terrain is still a textured heightfield rather than drawn ground.

---

## Part 3 — M1-R reconstruction, post-fix re-review (fresh blind reviewer, Subagent 20)

**Returned 2026-12-26T18:28Z.** Reviewed the seven post-fix shots (`shot-1..7.png` at `87beaf0`) at full frame, 2× crops and 4× native zooms; no project files modified.

| Criterion | Score | One-line reason |
|---|---:|---|
| 1. Composition & visual hierarchy | 6 | Shot-4 is strong and shots 3/6/7 have clear anchors, but shot-1 has no focal point, shot-2's giant left tree dominates, and landmarks are cropped/occluded across hero shots. |
| 2. Lighting & atmosphere | 6 | Warm golden-hour palette and purple/teal accents create a cozy mood, but there are no cast shadows, glows, or atmospheric perspective; the cloud sea is uniformly bright and cyan beams are flat strips. |
| 3. Material & texture craft | 4 | Flat fills plus random single-pixel speckle on bushes, round trees, roofs, bell, grass, path, stream, and stone; cloud sea is striated bands reading as sand; windmill sails are blank strips; cobblestone is a repeating tile. |
| 4. Architecture & environment design | 6 | Timber-framed houses, teal/orange roofs, bell pavilion, windmill, tower, stream, banners, floating islands, and portal island form a coherent village, but key landmarks are under-designed and the cloud sea is repetitive. |
| 5. Character integration | 5 | Hero is charming in close-up (shot-7) and centered in shot-6, but tiny/low-contrast in hero shots 1–3, absent in shot-4, and lacks outline/shadow/glow so it merges with the tan path; NPCs are flat blocks. |
| 6. Color harmony & palette discipline | 7 | Cohesive warm cream/peach/orange/tan with green, teal, purple, and red; 87–101 colors in hero scenes on a crisp 3px grid; tan cloud sea and brown hill are close in value and noisy dark bushes muddy midtones. |
| 7. Depth & sense of place | 6 | Layered sky/mountains/floating islands/cloud sea/hill/village/foreground and village props create a real diorama, but the cloud sea reads as flat dunes, there is no aerial perspective or cast shadow, and shots 6–7 collapse into a flat cobblestone plaza. |
| 8. UI/HUD craft | 5 | HUD is clean, readable, and palette-consistent with good touch controls, but it is smooth/anti-aliased off the 3px grid, shot-6 says "Placeholder", shot-7 shows a dev camera bar and keyboard tutorial, and there is no RPG HUD substance. |
| 9. Originality & signature identity | 6 | "A village above the clouds" with floating islands, windmill, bell pavilion, portal island, teal roofs, and lantern-carrying hooded traveler is recognizable, but it leans on familiar cozy-fantasy tropes and the sand-like cloud sea undercuts the core concept. |
| 10. Premium handcrafted indie RPG screenshot test | 5 — **NO** | Charming and cohesive at full frame, but flat lighting, noisy/flat materials, under-detailed landmarks, weak hero staging, cropped landmarks, "Placeholder" text, and a dev camera bar keep it below premium handcrafted indie standards. |
| **Total** | **56/100** | |

**Verdict: NOT MET** — no criterion reaches 8 (highest: colour harmony 7); premium question NO. The fix round moved the total from 50 → 56 (characters 4 → 5, HUD 3 → 5, composition 4 → 6, lighting 6 → 6, material 4 → 4, architecture 6 → 6, colour 7 → 7, depth 6 → 6, originality 6 → 6, premium 4 → 5) but material craft, lighting and the premium test did not move.

**Strongest / weakest / biggest lever (reviewer's words):** strongest = colour harmony & palette discipline (7) and shot-4's portal-island composition; weakest = material & texture craft (4) — flat fills + random speckle, sand-like striated cloud sea, blank windmill sails, flat bell, noisy stone walls, repetitive cobblestone; single biggest lever = "replace flat fills and random single-pixel speckle with deliberate pixel-cluster materials and directional lighting, starting with the cloud sea (make it read as volumetric clouds, not sand), windmill sails, bell, roofs, stone walls, and cobblestone", then remove "Placeholder"/dev camera UI and restage hero shots 1–3.

**Concrete defects named:** no cast shadows / glows / atmospheric perspective; cloud sea reads as sand dunes; speckle noise on bushes, round canopies, pavilion roof, bell, grass, path, stream, stone walls (~9% isolated-pixel rate in shots 1–2); cropped landmarks (top floating islands, bottom-right house, foreground roofs, bell-pavilion roof in shot-7); tiny/low-contrast hero in hero shots 1–3, no character in shot-4, no outline/shadow/glow in 6–7; smooth vector HUD off the pixel grid; "Placeholder" in the mobile dialogue; dev camera bar + keyboard tutorial in the unstaged shot; duplicate "Tap USE" + "USE" on mobile.

**Relation to M1-V2:** this is the review of the M1-R procedural pipeline at `87beaf0` and confirms the gate is not met (50 → 56/100, premium NO). It is the reason Adam opened M1-V2: the three M1-V2 experiments (A hand-painted 2D layered, B handcrafted 3D with real shadows/glows, C hybrid 2.5D with painted cloud/sky plates) directly target the reviewer's biggest levers — material craft, volumetric cloud sea, cast shadows and glows, hero staging — and are reported in `reports/m1-v2-pipeline.md`.
