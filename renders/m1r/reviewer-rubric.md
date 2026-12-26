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

_(pending — Subagent 20 was spawned 2026-12-26 14:37 UTC on the post-fix renders `shot-1..7.png` and remained queued for a worker when the M2 branch was committed; this part is filled in when it returns. The M1-R gate remains **not met** at `87beaf0` per Part 2: 50/100, premium test NO.)_
