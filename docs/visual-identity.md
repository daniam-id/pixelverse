# PIXELVERSE Visual Identity Guide

**Milestone 1 · Origin Village benchmark · v1.0 · 2026-12-25**

This is the working art-direction bible for PIXELVERSE. It covers the eight identity dimensions required by the M1 plan: architectural language, environmental motifs, character proportions, typography, iconography, color relationships, lighting behavior, and magical effects. Every rule here is concrete enough to implement and specific enough to review against.

The visual thesis: **a handcrafted diorama at golden hour**. Chunky, readable 3D forms wear crisp 16/32-bit pixel textures, lit like a miniature film set, with 2D pixel characters as the only things that move like sprites.

## How to use this guide

- **Artists** use the rules, pixel dimensions, and palette ramps here to draw sprites, icons, textures, and elevations. The concept plates under `renders/m1/identity/` are the visual reference.
- **Engineers** use the tokens and numbers here to wire materials, lights, shaders, UI, and fonts. The single sources of truth are `src/game/theme/palette.ts`, `src/game/theme/typography.ts`, and `src/game/theme/fonts.css`.
- **Reviewers** check work against the eight sections and the checklist at the end. If a rule is broken, the review names the section and the rule.

### The six concept plates

| Plate | File | What it proves |
|---|---|---|
| 01 | `renders/m1/identity/moodboard.png` | Golden-hour diorama mood, wordmark, typography specimen, Origin Village color script |
| 02 | `renders/m1/identity/palette-sheet.png` | All 25 colors, tone ramps, 60-30-10 usage, measured contrast, five location scripts |
| 03 | `renders/m1/identity/character-proportions.png` | 48×64 cast lineup, 1:2.5 head-to-body, four-direction silhouettes, palette ramps |
| 04 | `renders/m1/identity/architectural-language.png` | Six Origin Village elevations and the ten shared grammar rules |
| 05 | `renders/m1/identity/iconography.png` | 24 pixel icons on a 16×16 grid, construction rules, silhouette test |
| 06 | `renders/m1/identity/lighting-magic.png` | Lighting diagram, light budget, day/night ramp, six magical effect swatches |

All six plates are original art drawn in code from `tools/identity/`. Regenerate them with `npx tsx tools/identity/render.ts`.

---

## 1. Architectural language

Origin Village is built from one kit of parts. Every building shares the same plinth, timber frame, roof grammar, rune lintel, and lantern bracket. **Silhouette changes; grammar never does.**

### 1.1 The shared grammar

| Element | Pixel dimensions | Palette | Rules |
|---|---|---|---|
| **Stone plinth** | 3 px tall (4 px on the windmill), 1 px proud of the wall on each side | `weatheredStone` base, `warmLimestone` top row, `shadowStone` bottom row | Block joints every 4 px in `shadowStone`. The plinth always sits on the ground line and never floats. |
| **Timber frame** | 1 px beams | `shadowStone` posts and plates, `sepia` mid rail and corner braces | Posts at both corners and mid-span; top plate and sill; mid rail at 52% of wall height (second rail at 78% on two-storey walls). Diagonal braces at every corner. |
| **Plaster infill** | Between beams | `warmLimestone` base, `cloudCream` left 2 px highlight, `weatheredStone` right 2 px shadow | Sparse grain pixels only. Light is baked top-left. |
| **Terracotta roof** | Pitch 38° (`roofH = 0.42 × width`), 2 px eave overhang | `terracotta` base, `autumnAmber` left slope, `waxRed` right slope | Tile rows every 2 px; alternating tile notches; `shadowStone` eave underside and bargeboard outline; 3 px ridge cap. |
| **Teal slate roof** | Same pitch and overhang as terracotta | `deepTealRoof` base, `aqua` left slope, `deepTeal` right slope | Same tile rhythm. Used on the inn, workshop, windmill cap, and tower cones. |
| **Lantern bracket** | 5 px iron arm, 3×4 px lantern | `shadowStone` arm, `gold` frame, `emberOrange` glass, `sunGold` flame | Mounted at two-thirds wall height beside the door. 1 px chain. Glow pixels in `sunGold` at the sides. |
| **Rune-carved lintel** | 3 px tall beam, 2 px wider than the door on each side | `shadowStone` beam, `sepia` top row, `runeCyan` glyphs | Three 2×2 glyphs centered over the door. Glyph patterns: `10/01`, `11/10`, `01/11`. Never more than three glyphs. |
| **Windmill sails** | 4 diagonal spars, 2 px thick, 25 px arm in elevation | `shadowStone` spars, `cloudCream` cloth, `foam` highlight, `horizonPeach` shadow, `gold` hub and tips | Four 4×4 cloth panels per arm. Hub is a 3 px gold disc with a `sunGold` highlight. |
| **Banner shapes** | Swallowtail 4×8 px (5×9 on the inn), 1 px pole | `waxRed` cloth, `gold` top stripe and diamond, `shadowStone` pole | Swallowtail notch cut 1 px at the bottom center. Pennant variant (tapered triangle) is reserved for gates and the Kingdom. |
| **Window grammar** | 4×5 px (larger 8×6 workshop window) | `ink` frame, `emberOrange` fill, `sunGold` upper 2/3, `cloudCream` highlight pixel, `sepia` mullion, `warmLimestone` sill | Optional 2 px flower box in `sepia` with `waxRed` and `sunGold` blooms. Windows always glow warm. |
| **Door grammar** | 6×10 px arched (11×12 double, 15×14 barn door) | `sepia` planks, `amber` top row, `shadowStone` plank lines, `ink` frame, `gold` knob, `warmLimestone` step | Arched top row is 1 px narrower. Double doors get a center seam, two knobs, and cross-bracing. |
| **Chimney and smoke** | 4 px stack, 6 px cap | `weatheredStone` stack, `warmLimestone` left edge, `shadowStone` right edge and cap | Three `cloudCream` puffs with `foam` highlight and `horizonPeach` shadow, drifting right on the wind. Crooked variant offsets 2 px at mid-height. |

### 1.2 The six Origin Village buildings

| # | Building | Footprint | Roof | Silhouette anchor | Signature details |
|---|---|---|---|---|---|
| 01 | **Elder's house** | 46 px wide, 22 px wall | Terracotta, 26 px half-width | Round tower annex with teal cone | Round gable window, rune lintel, flower box, tower rune band and banner |
| 02 | **Windmill** | 27 px base tapering to 17 px, 46 px tall | Teal cap, 11 px cone | Four diagonal sails, 25 px arm | Timber gallery ring at two-thirds height, gold finial, rune lintel |
| 03 | **Cottage** | 36 px wide, 17 px wall | Terracotta, 21 px half-width | Low and wide, single chimney | Round gable window, two flower boxes, low garden wall |
| 04 | **Workshop** | 42 px wide, 20 px wall | Teal, 24 px half-width | Crooked chimney and lean-to annex | 11 px double door, 8×6 mullioned window, hanging gold sign |
| 05 | **Storehouse** | 48 px wide, 20 px wall | Terracotta, 27 px half-width | Barn-scale roof and hayloft hoist | 15 px barn door, gable hayloft door, crates and barrels |
| 06 | **Inn** | 54 px wide, 28 px wall (two storeys) | Teal, 30 px half-width | Twin chimneys, dormer, balcony banners | Four windows, hanging sign, twin lanterns, rune lintel |

**Roof silhouette rules**

- Terracotta and teal alternate along the village row so no two adjacent roofs share a color.
- The windmill is the tallest silhouette (sails reach 65 px above ground); the Elder's tower is second; the inn is the widest roof.
- Journey Tower is a slender 40 px spire with a teal cone, balcony ring, and gold beacon. It is visible from the village but not playable in M1.
- Every roof has a 2 px eave overhang and a 1 px `shadowStone` underside. No flat roofs, no domes except tower cones.

**Elevation source:** `tools/identity/buildings.js` (110×84 pixel grid, ground line at y = 76). The plate is `renders/m1/identity/architectural-language.png`.

---

## 2. Environmental motifs

The world should feel like one corner of a much larger place. Motifs are layered back to front in every hero shot: **background vista, midground subject, foreground framing**.

### 2.1 Motif rules

| Motif | How to draw it | Palette | Density and placement |
|---|---|---|---|
| **Floating islets** | Flat grassy plateau (4–5 px cap), 10–14 px cliff face, tapered rock underside with 3–5 hanging spires. Waterfall off one edge. | `duskViolet` / `midnightIndigo` body, `horizonPeach` rim on the top-left, `moss` / `sunlitLeaf` cap, `shadowStone` underside | 3 distant islets visible from the village; 6–8 far islets at 150–600 m. Distant islets use the `distant-islets` script (desaturated blue-violet, low contrast). |
| **Cloud sea** | Three overlapping banks of lobed puffs. Each bank is a heightfield of semicircular bumps; shade by depth below the local top plus a right-side bias, with dithered transitions. | Back bank: `cloudCream` top, `horizonPeach` mid, `autumnAmber` shadow. Mid and front banks: `cloudCream` top, `horizonPeach` mid, `duskViolet` shadow. `foam` highlights on top-left. | Never draw flat horizontal bands. Back bank sits at the horizon, mid bank wraps the island base, front bank fills the bottom third. |
| **Waterfalls into clouds** | 4–5 px wide column with a 1–2 px sine wobble; `aqua` body, `foam` streaks every 3–4 px, `deepTeal` right edge. Mist puff at the base. | `aqua`, `foam`, `deepTeal`, `cloudCream` mist | One waterfall off the south edge of Hearthspire, one at the Sanctuary spring, one on the Workshop Islet. Always ends in a cloud puff, never in a hard line. |
| **Lanterns** | 1 px `shadowStone` post, 3 px arm, 3×4 px `gold` lantern, `emberOrange` glass, `sunGold` flame, 2 `sunGold` glow pixels. | `gold`, `emberOrange`, `sunGold`, `shadowStone` | Posts every 30–40 px along paths and bridges. At dusk they light in a wave (see Lantern Tide). |
| **Rune stones** | Standing stone 6×11 px, `weatheredStone` body, `warmLimestone` left edge, `shadowStone` right edge, 2–3 `runeCyan` glyphs, moss at the base. | `weatheredStone`, `warmLimestone`, `runeCyan`, `moss` | Six around the Sanctuary altar; one or two in the village green and behind the waterfall. Always paired with a cyan glow ring. |
| **Sky-rays** | Diagonal beams from the upper-left at 35°, 8–14 px wide, dithered `horizonPeach` → `sunGold` → `cloudCream`. | `horizonPeach`, `sunGold`, `cloudCream` | 2–4 beams in hero shots, strongest near the sun and over the cloud sea. Never full-screen. |
| **Birds** | 3–5 px V silhouettes, 1 px body, 2 px wings. | `midnightIndigo` / `duskViolet` | 5–7 birds in a loose flock near the sun or the distant islets. 2–3 px drift per second. |
| **Butterflies** | 2–3 px wing pairs, 1 px body. | `sunGold`, `sunlitLeaf`, `aqua`, `cloudCream` | 3–5 around flowerbeds and the village green in daytime. 2-frame flutter. |
| **Fireflies** | 1–2 px `sunGold` / `emberOrange` core with four diagonal halo pixels. | `sunGold`, `emberOrange`, `gold` | 24–40 at dusk in the meadow and near lanterns. Rise from the grass, drift 3–5 s. |
| **Falling leaves** | 1–2 px pixels or 2×2 px leaf shapes. | `autumnAmber`, `sunlitLeaf`, `terracotta` | 3–5 on screen at once, drifting right and down with a 2-frame flutter. |

### 2.2 Composition rules

- **Three depth layers** in every hero shot: foreground framing (foliage, arch, lantern), midground subject, background vista.
- **Leading lines** from paths, stream, bridges, and banners. A warm focal point against a cool surround. Rule of thirds for hero shots.
- **Silhouette test:** each landmark reads as a black shape: Tower spire, Sanctuary arch, Kingdom gate, windmill, giant tree.
- **Sky gradient bands** (pixel-art dither, not smooth): `midnightIndigo` → `duskViolet` → `horizonPeach` → `sunGold` → `cloudCream` near the sun. Dither bands are 10–16 px tall in a 480×270 art frame.

**Moodboard source:** `tools/identity/moodboard-scene.js` (480×270 art grid, scaled 4×). The plate is `renders/m1/identity/moodboard.png`.

---

## 3. Character proportions

Characters are 2D pixel sprites rendered as camera-facing billboards inside the 3D diorama. They are the only things that move like sprites, which is the HD-2D signature.

### 3.1 Grid and proportions

| Property | Rule |
|---|---|
| **Sprite grid** | 48 × 64 px. Transparent background. |
| **Figure height** | 56 px for adults (y = 5 to y = 60). Child: 46 px (y = 7 to y = 53). Stranger: 57 px (y = 4 to y = 61). |
| **Head-to-body ratio** | **1 : 2.5**. Head is 16 px tall (y = 5 to y = 20); body is 40 px tall (y = 20 to y = 60). Head is 28.5% of the figure. Child: 13 px head, 33 px body (1 : 2.54). |
| **Feet and shadow** | Feet rest on y = 60. Shadow ellipse is 24 px wide and 3 px tall, centered at x = 24, y = 61–63, in `midnightIndigo` / `duskViolet`. |
| **Head width** | 12 px face block (x = 18 to x = 29), plus 1 px hood or hair on each side. Eyes are 2×2 px at y = 13–14, x = 21–22 and x = 26–27. |
| **Cloak** | A-line flare from 15 px at the shoulders (y = 21) to 25 px at the hem (y = 46). The hem is the widest point of every adult silhouette. |
| **Arms** | 4 px sleeves from the shoulders to the hands at y = 40–42. Left hand center (11, 41); right hand center (36, 41). |
| **Legs and boots** | Legs 5 px wide at x = 18–22 and x = 25–29. Boots 6 px wide with a 1 px toe extension at y = 57–60. |

### 3.2 Silhouette anchors

Every character has one unmistakable anchor that reads at gameplay distance:

- **Cloak:** the A-line hem and hood peak.
- **Satchel:** 8×8 px bag on the right hip, 1 px proud of the cloak, with a diagonal strap from the left shoulder.
- **Lantern:** 9×12 px lantern hanging from the left hand, extending the silhouette 9 px to the left.
- **Hood / hat / staff / banner / cap:** the character-specific anchor listed in the cast table.

### 3.3 Four-direction rules

- **Front and back** share one outline. The back view moves the satchel to the back-left and hides the face; the lantern stays in the left hand.
- **Left and right** mirror the profile. The lantern swings in front of the body, never behind. The satchel sits on the back hip. The nose is a 2×3 px bump.
- **Rim light** sits on the facing edge: `horizonPeach` on the left edge, `duskViolet` on the right edge. Direction reads even in pure silhouette.
- **Animations:** idle 2 frames (1 px head bob, 1 px cloak sway); walk 4 frames (2 px leg swing, 1 px arm swing, 1 px cloak sway); interact 1 frame (lantern raised 2 px, head nod).
- **In-scene rendering:** nearest-neighbor filtering, alpha test, vertex-shader pixel snap, scene lighting tint plus rim light, blob shadow. Sprites sort against 3D geometry so characters can walk behind buildings without popping.

### 3.4 Cast lineup and palette ramps

| Character | Role | Height | Silhouette anchor | Palette ramp (all from the 25) |
|---|---|---|---|---|
| **Traveler** | Player, the visitor | 56 px | Hood peak, scarf tail, satchel bulge, hanging lantern | `deepTealRoof` `#2E6F6E`, `aqua` `#4FB3BF`, `terracotta` `#B5533C`, `cloudCream` `#F6E7C8`, `sepia` `#8A6A45`, `gold` `#F2C14E`, `emberOrange` `#FF8A3D` |
| **Elder** | Village memory | 56 px | Wide pointed hat, long beard, staff ring | `duskViolet` `#3A2E5C`, `sepia` `#8A6A45`, `warmLimestone` `#C9B48A`, `cloudCream` `#F6E7C8`, `gold` `#F2C14E`, `autumnAmber` `#D98E3B` |
| **Keeper** | Sanctuary guardian | 56 px | Hood, circlet gem, tall orb staff | `midnightIndigo` `#1B1F3B`, `deepTeal` `#1E5F6E`, `runeCyan` `#7FE3E0`, `foam` `#D9F2F0`, `gold` `#F2C14E`, `portalViolet` `#9B6BFF` |
| **Herald** | Kingdom voice | 56 px | Curved plume, banner pole, swallowtail flag | `waxRed` `#A63A32`, `terracotta` `#B5533C`, `gold` `#F2C14E`, `sunGold` `#FFC857`, `cloudCream` `#F6E7C8`, `ink` `#2B2118` |
| **Child** | Village spark | 46 px | Round cap, messy tufts, pinwheel | `moss` `#3E7C4F`, `sunlitLeaf` `#8FBF5A`, `sunGold` `#FFC857`, `autumnAmber` `#D98E3B`, `cloudCream` `#F6E7C8`, `terracotta` `#B5533C` |
| **Stranger** | Night visitor | 57 px | Tall pointed hood, glowing eyes, void lantern | `midnightIndigo` `#1B1F3B`, `duskViolet` `#3A2E5C`, `portalViolet` `#9B6BFF`, `runeCyan` `#7FE3E0`, `shadowStone` `#4A4038`, `cloudCream` `#F6E7C8` |

**Palette swaps, not new palettes.** The Keeper and the Stranger reuse the Traveler's cloak geometry with deep teal or indigo ramps. Every character keeps one warm accent (`gold`, `emberOrange`, or `sunGold`) so the cast reads as one village.

**Source:** `tools/identity/characters.js` (48×64 pixel grid). The plate is `renders/m1/identity/character-proportions.png`. The final animated atlas is Task 4 (`tools/sprites/`).

---

## 4. Typography

PIXELVERSE uses five type roles. At most **three families** appear on screen at once. Pixel faces never render below **16 px**. The serif carries anything longer than **two lines**.

### 4.1 Type roles

| Role | Family | Weights | Min size | CSS variable | Use |
|---|---|---|---|---|---|
| **Wordmark** | Custom SVG pixel lettering (`public/assets/ui/wordmark.svg`) | Original | 32 px (wordmark), 24 px (mark) | `--pv-font-wordmark` | Title screen, loading, Atlas cover, identity plates |
| **Display** | Pixelify Sans | 400, 600, 700 | **16 px** | `--pv-font-display` | Location titles, labels, buttons, HUD headings |
| **Narrative** | Alegreya (roman + italic) | 400, 500, 700, italic 400 | **18 px** | `--pv-font-narrative` | Dialogue, lore, Atlas prose, anything over two lines |
| **UI** | Inter | 400, 500, 600 | **13 px** | `--pv-font-ui` | Controls, captions, metadata |
| **Mono** | JetBrains Mono | 400, 600 | **12 px** | `--pv-font-mono` | Project tech tags, code snippets, hex values |

### 4.2 Type scale

From `src/game/theme/typography.ts`:

| Token | Size | Typical role | Line height | Tracking |
|---|---|---|---|---|
| `displayXl` | 56 px | Title screen, plate titles | 1.05 | -0.01em |
| `displayLg` | 40 px | Location title cards | 1.1 | -0.01em |
| `displayMd` | 28 px | Section headings | 1.15 | 0 |
| `displaySm` | 20 px | Buttons, labels | 1.2 | 0.01em |
| `narrativeLg` | 22 px | Dialogue lead, pull quotes | 1.45 | 0 |
| `narrativeMd` | 19 px | Dialogue body, Atlas prose | 1.5 | 0 |
| `uiMd` | 15 px | Controls, menu items | 1.45 | 0 |
| `uiSm` | 13 px | Captions, metadata | 1.4 | 0.01em |
| `monoSm` | 12 px | Tech tags, code | 1.5 | 0 |

### 4.3 Typography rules

1. **Three families maximum on screen.** A typical screen uses Display + Narrative + UI. Mono replaces UI when tech tags appear. Never mix Display and Mono as competing headings.
2. **Pixel faces never below 16 px.** Pixelify Sans at 13 px loses its pixel rhythm. If a label must be smaller than 16 px, use Inter.
3. **Serif for more than two lines.** Dialogue, lore, and Atlas prose use Alegreya. Display faces are for short strings (titles, labels, buttons) only.
4. **Line height by role.** Display 1.05–1.1; headings 1.2–1.3; body 1.5–1.6. Anything wrapping to three or more lines uses at least 1.4.
5. **Tracking by size.** Display at 24 px and up takes -0.01em to -0.02em. Uppercase labels at 14 px or smaller take 0.05em to 0.2em. Body copy stays at 0.
6. **Measure.** Cap long-form text at 60–75 characters per line. Use `text-wrap: balance` on headings and `text-wrap: pretty` on paragraphs.
7. **Numbers.** Timers, counters, and numeric columns use `font-variant-numeric: tabular-nums`.
8. **Inputs.** Inputs render at 16 px on mobile so iOS Safari does not zoom.
9. **Punctuation.** Rendered copy uses typographic quotes, en dashes, and ellipses. Code keeps straight quotes.
10. **No font synthesis.** Load every weight the design uses. Do not rely on faux bold or faux italic.

### 4.4 Wordmark

The wordmark is original pixel lettering drawn in code, not a font.

- **File:** `public/assets/ui/wordmark.svg` (viewBox 710×168). Compact mark: `public/assets/ui/mark.svg` (32×32 lantern favicon).
- **Construction:** 5×7 pixel glyphs on a 10-unit cell. 1-cell letter gap, 3-cell word gap. Gold `#F2C14E` faces with a `sunGold` top-left bevel, `autumnAmber` bottom-right bevel, `waxRed` 1-cell drop shadow, and `cloudCream` glints on the top-left pixel of each letter.
- **Motifs:** a hanging lantern over the word gap (gold bracket, ember glass, sun-gold flame, cream core, glow pixels) and a 13×13 compass rose at the right end.
- **Clear space:** one letter cell (10 units) on all sides. Minimum width 240 px for the full wordmark, 24 px for the mark.
- **Don'ts:** never recolor off-palette, never stretch or rotate, never place the wordmark on a busy mid-tone without a dark backing or top shade, never re-typeset it in a font.

### 4.5 Self-hosted fonts

All fonts are self-hosted latin woff2 subsets in `public/fonts/`. Total payload: **154.7 KB** (budget: under 400 KB).

| File | Family | Weights covered | Size |
|---|---|---|---|
| `PixelifySans-latin.woff2` | Pixelify Sans | 400–700 (variable) | 11.7 KB |
| `Alegreya-latin.woff2` | Alegreya roman | 400–700 (variable) | 42.5 KB |
| `Alegreya-latin-italic.woff2` | Alegreya italic | 400 | 22.6 KB |
| `Inter-latin.woff2` | Inter | 400–600 (variable) | 47.2 KB |
| `JetBrainsMono-latin.woff2` | JetBrains Mono | 400–600 (variable) | 30.7 KB |

- **Licenses:** `public/fonts/licenses/OFL-pixelifysans.txt`, `OFL-alegreya.txt`, `OFL-inter.txt`, `OFL-jetbrainsmono.txt` (SIL Open Font License 1.1).
- **CSS:** `src/game/theme/fonts.css` holds the five `--pv-font-*` variables and is imported from `app/globals.css`; the `@font-face` rules live in an inline `<style>` in `app/layout.tsx` so their URLs go through `asset()` and follow `NEXT_PUBLIC_BASE_PATH` (D-030).
- **Reproduce:** `node tools/identity/fetch-fonts.mjs` re-downloads the latin subsets and license texts from Google Fonts.
- **No external requests:** the app never calls `fonts.googleapis.com` or `fonts.gstatic.com` at runtime.

**Specimen examples**

- Display: **Origin Village** (Pixelify Sans 600, 27 px, `gold` on `midnightIndigo`).
- Narrative: *The lanterns wake as the sun goes down.* (Alegreya italic 400, 20 px, `cloudCream` on `midnightIndigo`).
- UI: Explore the village · Open Atlas · Sound (Inter 500, 14 px, `cloudCream` on `midnightIndigo`).
- Mono: `deepTealRoof #2E6F6E` (JetBrains Mono 600, 12 px, `sunGold` on `midnightIndigo`).

---

## 5. Iconography

Every icon is drawn on the same **16 × 16** grid with a 1 px ink outline, top-left light, and one emissive accent. No anti-aliasing, no off-palette colors.

### 5.1 Construction rules

| Rule | Specification |
|---|---|
| **Grid** | 16 × 16 px. Live area is 14 × 14 with a 1 px transparent padding ring. |
| **Outline** | 1 px `ink` (`#2B2118`) on every silhouette edge. No partial alpha, no soft shadows, no blur. |
| **Light** | Top-left key: 1 px highlight (`sunGold` or `cloudCream`) on top and left faces; 1 px shadow (`autumnAmber`, `waxRed`, or `deepTeal`) on bottom and right faces. |
| **Mass** | 2 px minimum feature size. Single pixels are reserved for sparkles, runes, and eyes. |
| **Color** | Five palette colors maximum plus one emissive accent (`emberOrange`, `runeCyan`, or `gold`). Never introduce a new hue. |
| **Legibility** | The icon must read at 16 px on both `midnightIndigo` and `parchment`. If it needs a caption, redraw it. |
| **Silhouette test** | Fill the icon solid `ink` at 64 px. If the shape does not name the object, the icon is not finished. |

### 5.2 Icon set (24 icons)

| Category | Count | Icons | Use |
|---|---|---|---|
| **Skills** | 6 | Prism, Orbit, Song, Weather, Golem, Gravity | Six living runes in the Skill Sanctuary. Each is a skill demonstrated as an effect, not a badge. |
| **Keepsakes** | 4 | Lantern, Key, Feather, Bell | Found, not earned. Story objects carried in the satchel and shown in the Atlas. |
| **Discoveries** | 4 | Star, Rune Stone, Scroll, Chest | Quiet moments recorded in the Atlas as a constellation, never a checklist. |
| **Map markers** | 4 | Village, Sanctuary, Kingdom, Tower | One tiny elevation per district on the Atlas map, drawn in the same grammar as the world. |
| **UI ornaments** | 6 | Compass, Atlas, Sound, Settings, Corner, Divider | HUD ribbon, Atlas button, audio and settings controls, frame corners, section rules. |

### 5.3 Palette roles for icons

| Role | Colors | Notes |
|---|---|---|
| Outline | `ink` `#2B2118` | Every silhouette edge |
| Body | `warmLimestone`, `weatheredStone`, `sepia`, `deepTealRoof`, `terracotta`, `waxRed` | 2–3 mid tones per icon |
| Highlight | `sunGold`, `cloudCream`, `foam` | Top-left faces |
| Shadow | `autumnAmber`, `waxRed`, `deepTeal`, `shadowStone` | Bottom-right faces |
| Emissive | `emberOrange`, `runeCyan`, `gold` | One accent per icon |

### 5.4 Sizes in the interface

- **16 px:** HUD, dialogue name plate, inventory rows, Atlas index.
- **32 px:** Atlas map markers, dialogue portrait medallions, location cards.
- **48 px:** Discovery and keepsake detail headers.
- **64 px:** Silhouette test and empty-state ornaments only.

**Source:** `tools/identity/icons.js` (24 validated 16×16 pixel maps). The plate is `renders/m1/identity/iconography.png`.

---

## 6. Color relationships

Every material, light, and UI surface draws from one **25-color palette**. Location palettes are subsets of it, so the whole world stays cohesive.

### 6.1 The 25 colors

| Group | Color | Hex | Primary role |
|---|---|---|---|
| Sky & Atmosphere | Midnight Indigo | `#1B1F3B` | Night sky, deep shadow, UI ground |
| Sky & Atmosphere | Dusk Violet | `#3A2E5C` | Cool fill, twilight sky, shadow tint |
| Sky & Atmosphere | Horizon Peach | `#F2A65A` | Horizon glow, fog, warm midtone |
| Sky & Atmosphere | Cloud Cream | `#F6E7C8` | Cloud tops, body text on night, highlights |
| Sky & Atmosphere | Sun Gold | `#FFC857` | Key light, sun, warm highlight |
| Foliage | Deep Pine | `#1F4D3A` | Deep foliage, grass shadow |
| Foliage | Moss | `#3E7C4F` | Mid foliage, grass, moss drapes |
| Foliage | Sunlit Leaf | `#8FBF5A` | Lit foliage, grass caps, highlights |
| Foliage | Autumn Amber | `#D98E3B` | Warm foliage, terracotta roof highlight, skin shadow |
| Stone & Architecture | Warm Limestone | `#C9B48A` | Plaster walls, stone highlights, secondary text |
| Stone & Architecture | Weathered Stone | `#8C7B5E` | Plinths, chimneys, mid stone |
| Stone & Architecture | Shadow Stone | `#4A4038` | Timber beams, deep stone, outlines in architecture |
| Stone & Architecture | Terracotta | `#B5533C` | Terracotta roofs, warm accents |
| Stone & Architecture | Deep Teal Roof | `#2E6F6E` | Teal slate roofs, Traveler cloak |
| Water | Deep Teal | `#1E5F6E` | Deep water, waterfall edge, cool shadow |
| Water | Aqua | `#4FB3BF` | Water body, waterfall streaks, teal roof highlight |
| Water | Foam | `#D9F2F0` | Water highlights, cloud highlights, bright text |
| Magic & Accents | Rune Cyan | `#7FE3E0` | Rune glow, magic emissive, Sanctuary key |
| Magic & Accents | Portal Violet | `#9B6BFF` | Portal swirl, cool fill accent, night magic |
| Magic & Accents | Ember Orange | `#FF8A3D` | Lanterns, windows, warm practicals |
| Magic & Accents | Gold | `#F2C14E` | Wordmark, rewards, banners, UI foil |
| Parchment & Ink | Parchment | `#F3E6C9` | Atlas paper, dialogue panels |
| Parchment & Ink | Ink | `#2B2118` | Text on parchment, icon outlines, dark linework |
| Parchment & Ink | Sepia | `#8A6A45` | Secondary ink, timber, leather, satchels |
| Parchment & Ink | Wax Red | `#A63A32` | Seals, banners, alerts, terracotta shadow |

**Source of truth:** `src/game/theme/palette.ts` (`PALETTE`, `PALETTE_ENTRIES`, `LOCATION_SCRIPTS`). `tests/unit/palette.test.ts` asserts 25 unique colors and that every location script color is in the palette.

### 6.2 Tone ramps

Ramps hold 3 to 4 steps. Ordered Bayer dithering is used only in falloff bands. No smooth gradients on surfaces.

| Ramp | Steps (light to shadow) |
|---|---|
| **Sky** | `cloudCream` → `sunGold` → `horizonPeach` → `duskViolet` → `midnightIndigo` |
| **Foliage** | `sunlitLeaf` → `moss` → `deepPine` (plus `autumnAmber` for autumn trees) |
| **Stone** | `cloudCream` → `warmLimestone` → `weatheredStone` → `shadowStone` |
| **Water** | `foam` → `aqua` → `deepTeal` |
| **Magic** | `foam` → `runeCyan` → `portalViolet` → `midnightIndigo` |
| **Parchment** | `parchment` → `sepia` → `ink` (plus `waxRed` for seals) |

### 6.3 Location color scripts

| Location | Mood | Colors | Sky (zenith / horizon / sun) | Fog | Key | Fill | Accent |
|---|---|---|---|---|---|---|---|
| **Origin Village** | Golden hour: amber, moss, cream, terracotta roofs, warm window glow | `autumnAmber`, `moss`, `cloudCream`, `terracotta`, `sunGold`, `warmLimestone`, `deepPine`, `sunlitLeaf`, `emberOrange`, `horizonPeach` | `midnightIndigo` / `horizonPeach` / `sunGold` | `horizonPeach` | `sunGold` | `duskViolet` | `emberOrange` |
| **Skill Sanctuary** | Blue hour: indigo, teal, rune cyan, moonlit stone | `midnightIndigo`, `deepTeal`, `runeCyan`, `weatheredStone`, `duskViolet`, `aqua`, `foam` | `midnightIndigo` / `duskViolet` / `runeCyan` | `duskViolet` | `runeCyan` | `midnightIndigo` | `portalViolet` |
| **Project Kingdom** | Sunset: rose-gold, terracotta, gold banners, deep teal roofs, torchlight | `horizonPeach`, `terracotta`, `gold`, `deepTealRoof`, `emberOrange`, `sunGold`, `warmLimestone`, `waxRed` | `duskViolet` / `horizonPeach` / `gold` | `horizonPeach` | `gold` | `duskViolet` | `emberOrange` |
| **Journey Tower** | Beacon gold against indigo | `gold`, `sunGold`, `midnightIndigo`, `duskViolet`, `cloudCream` | `midnightIndigo` / `duskViolet` / `gold` | `duskViolet` | `gold` | `midnightIndigo` | `sunGold` |
| **Distant Islets** | Desaturated blue-violet and low contrast, for aerial perspective | `duskViolet`, `midnightIndigo`, `portalViolet`, `weatheredStone`, `cloudCream` | `midnightIndigo` / `duskViolet` / `cloudCream` | `duskViolet` | `cloudCream` | `midnightIndigo` | `portalViolet` |

### 6.4 60-30-10 usage

Every scene and UI surface follows **60% field, 30% structure, 10% focal**. Never invert the ratio: the 10% is the warm focal point against a cool surround.

| Scene | 60% field | 30% structure | 10% focal |
|---|---|---|---|
| **Origin Village** | `warmLimestone`, `cloudCream`, `autumnAmber` | `moss`, `deepPine`, `terracotta` | `sunGold`, `emberOrange` |
| **Skill Sanctuary** | `midnightIndigo`, `deepTeal` | `weatheredStone`, `duskViolet` | `runeCyan`, `portalViolet` |
| **Project Kingdom** | `horizonPeach`, `terracotta`, `warmLimestone` | `deepTealRoof`, `duskViolet` | `gold`, `emberOrange` |

### 6.5 Warm key, cool fill

- **Key light** is warm: `sunGold` or `gold`.
- **Fill light** is cool: `duskViolet` or `midnightIndigo`.
- **Shadows** lean violet or deep teal, never neutral black. `shadowStone` is the darkest neutral and is reserved for architecture and ink.
- **Practicals** are warm: `emberOrange` and `gold`.
- **Magic** is cool: `runeCyan` and `portalViolet`.

### 6.6 Measured contrast notes

Ratios are WCAG 2.1 contrast ratios computed from the hex values in `palette.ts` (see `tools/identity/render.ts`).

| Pair | Ratio | Level | Rule |
|---|---|---|---|
| `cloudCream` on `midnightIndigo` | 13.16 | AAA | Default body text on night surfaces |
| `parchment` on `midnightIndigo` | 13.00 | AAA | Body text on night surfaces |
| `ink` on `parchment` | 12.73 | AAA | Default body text on parchment |
| `gold` on `midnightIndigo` | 9.58 | AAA | Display text and labels on night |
| `ink` on `gold` | 9.38 | AAA | Text on gold buttons and seals |
| `cloudCream` on `waxRed` | 5.25 | AA | Text on wax red banners and seals |
| `cloudCream` on `deepTealRoof` | 4.75 | AA | Text on teal roofs |
| `portalViolet` on `midnightIndigo` | 4.55 | AA | Magic labels on night |
| `cloudCream` on `terracotta` | 4.03 | AA-L | Large text only (18 px+ or 14 px bold) |
| `sepia` on `parchment` | 4.01 | AA-L | Large text only; use `ink` or `shadowStone` for body |
| `gold` on `parchment` | 1.36 | FAIL | Never use gold as text on parchment; use `ink` or `waxRed` |
| `duskViolet` on `midnightIndigo` | 1.32 | FAIL | Never use dusk violet as text on midnight indigo |

**Rules**

1. Gold is a night-surface accent and a decorative foil. On parchment, use `ink` (12.73) or `shadowStone` (8.15) for text, and `waxRed` (5.19) for labels.
2. `terracotta`, `moss`, `sepia`, and `weatheredStone` carry large text only.
3. Never rely on color alone to carry meaning; pair it with an icon or a label.
4. Every albedo pixel in a texture or sprite is one of the 25 palette colors. No off-palette colors, no smooth gradients on surfaces.

**Plate:** `renders/m1/identity/palette-sheet.png`.

---

## 7. Lighting behavior

The HD-2D look comes from three things working together: a perspective camera that treats the island like a miniature film set, 2D pixel sprites standing inside real 3D geometry, and a lighting stack that makes both feel like one image.

### 7.1 Golden-hour key

| Property | Rule |
|---|---|
| **Direction** | Sun sits upper-left. Key light elevation 35°, azimuth 315° (upper-left). In the moodboard the sun is at art (116, 134) in a 480×270 frame. |
| **Color** | `sunGold` `#FFC857` (Origin Village key), `gold` `#F2C14E` (Project Kingdom and Journey Tower key), `runeCyan` `#7FE3E0` (Skill Sanctuary key). |
| **Intensity** | 2.2 (High and Medium), 1.8 (Low). |
| **Shadows** | Cast lower-right. Length 1.6× object height. Soft edge 1–2 px. Shadow color `duskViolet` or `midnightIndigo`, never pure black. |
| **Shadow map** | One directional light with a tight shadow frustum following the player: 2048 (High), 1024 (Medium), off (Low). |
| **Baked light** | Textures bake top-left light: 1 px highlight on top and left faces, 1 px shadow on bottom and right faces. |

### 7.2 Cool fill

| Property | Rule |
|---|---|
| **Source** | Hemisphere light: sky `duskViolet` `#3A2E5C`, ground `moss` / `warmLimestone`. |
| **Intensity** | 0.55. |
| **Shadows** | None. |
| **Purpose** | Lifts shadow sides into violet so nothing reads as black. Keeps the warm key from turning the scene monochrome. |

### 7.3 Warm practicals

| Property | Rule |
|---|---|
| **Sources** | Windows, lanterns, torches, hearths. |
| **Colors** | `emberOrange` `#FF8A3D` and `gold` `#F2C14E`. |
| **Intensity** | 1.2. Radius 4–6 m. No shadows. Maximum 8 active point lights. |
| **Emissive materials** | Window glass, lantern glass, and flames use emissive materials plus bloom. |
| **Glow** | 2–3 dithered `sunGold` pixels around each lantern in pixel art; a soft bloom pass in 3D. |

### 7.4 Emissive magic

| Property | Rule |
|---|---|
| **Colors** | `runeCyan` `#7FE3E0`, `portalViolet` `#9B6BFF`, `emberOrange` `#FF8A3D`. |
| **Intensity** | 2.0–3.0. |
| **Rule** | Emissive pixels are drawn on the effects layer and never receive scene lighting. They only add bloom. |
| **Bloom** | Threshold 0.85, strength 0.6 (High and Medium), off (Low). Selective warm bloom. |
| **Chromatic aberration** | Only on magic beats (portal, rune activation, Beacon sweep). |

### 7.5 Fog and atmosphere

| Property | Rule |
|---|---|
| **Fog type** | Exponential height fog. |
| **Color** | `horizonPeach` `#F2A65A` in Origin Village and Project Kingdom; `duskViolet` `#3A2E5C` in Skill Sanctuary, Journey Tower, and Distant Islets. |
| **Density** | 0.008, height falloff 0.15. |
| **Aerial perspective** | Distant islets use the `distant-islets` script: desaturated blue-violet, low contrast, 3 layered cloud banks at different depths. |
| **God rays** | From the upper-left, matching the key direction. 2–4 beams in hero shots. |
| **Post chain** | Selective warm bloom, tilt-shift depth of field, color grading (warm highlights, cool shadows), vignette, subtle grain, god rays. Half-resolution passes. |

### 7.6 Day/night cycle

A 10-minute cycle starts at golden hour. Sun orbit, color ramps, sky uniforms, emissive intensity, fog color, fireflies, NPC schedules, and music layers all follow the same clock.

| Phase | Time | Sky (zenith → horizon) | Key | Fill | Fog |
|---|---|---|---|---|---|
| **Golden hour** | 17:42 | `midnightIndigo` → `duskViolet` → `horizonPeach` → `sunGold` | `sunGold` | `duskViolet` | `horizonPeach` |
| **Sunset** | 18:30 | `midnightIndigo` → `duskViolet` → `terracotta` → `horizonPeach` | `gold` | `duskViolet` | `horizonPeach` |
| **Blue hour** | 19:15 | `midnightIndigo` → `deepTeal` → `duskViolet` → `aqua` | `runeCyan` | `midnightIndigo` | `duskViolet` |
| **Night** | 22:00 | `midnightIndigo` → `midnightIndigo` → `duskViolet` → `duskViolet` | `gold` | `midnightIndigo` | `duskViolet` |

### 7.7 Light budget and quality tiers

| Parameter | Value |
|---|---|
| Key intensity | 2.2 |
| Fill intensity | 0.55 |
| Practical intensity | 1.2 |
| Emissive intensity | 2.0 |
| Fog density | 0.008 |
| Active practical lights | 8 maximum, no shadows |
| Shadow map | 2048 / 1024 / off |

| Tier | Shadows | Bloom | Particles | God rays |
|---|---|---|---|---|
| **High** | 2048 | On | 100% | On |
| **Medium** | 1024 | On | 60% | On |
| **Low** | Off | Off | 8 per effect | Off |

**Plate:** `renders/m1/identity/lighting-magic.png`. **Source:** `tools/identity/lighting-scene.js`.

---

## 8. Magical effects

Magic in PIXELVERSE is a demonstration, not a decoration. Each effect is tied to a place, a skill, or a signature moment, and each one is built from palette colors on the pixel grid.

### 8.1 The six effect swatches

| Effect | Where | Colors | Motion | Blend and budget |
|---|---|---|---|---|
| **Rune Glow** | Skill Sanctuary, six runes | `runeCyan`, `foam`, `portalViolet` | Pulse 2.4 s; glyphs brighten in sequence | Additive, bloom 0.9, 12 motes |
| **Portal Swirl** | Gate Islet, contact portal | `portalViolet`, `runeCyan`, `midnightIndigo` | Rotate 8 s; two spiral arms; refraction | Screen plus refraction, 24 particles |
| **Fireflies** | Origin Village meadow at dusk | `sunGold`, `emberOrange`, `sunlitLeaf` | Drift 3–5 s; rise from the grass at dusk | Additive, bloom 0.7, 24–40 particles |
| **Motes** | Sunbeams, pollen and dust | `cloudCream`, `sunGold`, `horizonPeach` | Slow rise 6 s; sway with wind | Additive, 30 particles (12 on Low) |
| **Lantern Tide** | Dusk beat, windmill to shore | `emberOrange`, `gold`, `sunGold` | Wave 0.18 s per building, 1.2 s total | Emissive plus bloom; music layer fades in |
| **Beacon** | Journey Tower at night | `gold`, `sunGold`, `cloudCream` | Sweep 6 s; reveals hidden path stones | Volumetric cone, bloom 1.0 |

### 8.2 Magic rules

1. **Emissive is never lit.** Emissive pixels are drawn on the effects layer and skip the light map. They only add bloom.
2. **Magic is cool, practicals are warm.** Magic uses `runeCyan` or `portalViolet`. Warm practicals stay `emberOrange` and `gold`.
3. **Pixel-snapped particles.** Particles snap to the pixel grid. Soft alpha becomes a 4×4 ordered dither (`keep if a > 0.1 + 0.8 × bayer`), never a blur.
4. **Still state and reduced motion.** Every effect has a still state and stops under `prefers-reduced-motion`. Bloom is the only motion that remains.
5. **Quality tiers.** High: all effects, bloom, god rays, 100% particles. Medium: all effects, bloom, 60% particles. Low: emissive cores only, no bloom, 8 particles per effect.
6. **Chromatic aberration** only on magic beats, never on the base image.

### 8.3 Signature moments mapped to effects

| Moment | Effects used |
|---|---|
| **The Cloud Parting** | Wordmark motes assemble from drifting `cloudCream` / `sunGold` pixels, then scatter |
| **The Lantern Tide** | Lantern Tide wave plus Fireflies plus warm music layer |
| **The Sanctuary Wakes** | Rune Glow on six runes, Portal Swirl on the altar, floating stones |
| **The Banner Wind** | Banner cloth ripple, Motes, a gust of `cloudCream` leaves |
| **The Beacon** | Beacon sweep plus hidden path stones glowing `gold` |
| **The Atlas Unfurls** | Parchment unfurl, ink lines drawing the map, wax seal stamp |

**Plate:** `renders/m1/identity/lighting-magic.png`. **Source:** `tools/identity/lighting-scene.js`.

---

## 9. Implementation map

| Path | Purpose |
|---|---|
| `src/game/theme/palette.ts` | 25 colors, entries, location scripts, helpers (committed in Task 1) |
| `src/game/theme/typography.ts` | Font roles and type scale (committed in Task 1) |
| `src/game/theme/fonts.css` | `--pv-font-*` variables (the `@font-face` rules are in `app/layout.tsx`) |
| `public/fonts/*.woff2` | Self-hosted latin subsets (154.7 KB total) |
| `public/fonts/licenses/OFL-*.txt` | SIL Open Font License 1.1 texts |
| `public/assets/ui/wordmark.svg` | Original pixel-lettering wordmark |
| `public/assets/ui/mark.svg` | 32×32 lantern mark for favicon and HUD |
| `tools/identity/fetch-fonts.mjs` | Re-downloads fonts and licenses |
| `tools/identity/build-wordmark.mjs` | Rebuilds the wordmark and mark SVGs |
| `tools/identity/render.ts` | Renders all six plates with Playwright Chromium |
| `tools/identity/*.html`, `*.css`, `*.js` | Concept sheet sources and pixel-art generators |
| `renders/m1/identity/*.png` | Six 1920×1080 concept plates |
| `docs/visual-identity.md` | This guide |

### Regenerate everything

```bash
node tools/identity/fetch-fonts.mjs        # fonts + licenses
node tools/identity/build-wordmark.mjs     # wordmark.svg + mark.svg
npx tsx tools/identity/render.ts           # all six plates
npx tsx tools/identity/render.ts --only=moodboard,palette-sheet
```

### Integration notes

- `src/game/theme/fonts.css` is imported from `app/globals.css`; the `@font-face` rules are emitted by `app/layout.tsx` via `asset()` (D-030).
- Sprite atlases (Task 4) should follow the 48×64 grid, 1:2.5 ratio, and palette ramps in section 3.
- Texture recipes (Task 3) should follow the ramps and top-left baked light in sections 6 and 7.
- Geometry (Task 5) should follow the ten shared grammar rules in section 1.
- Scene lighting (Task 6) should follow the light budget and day/night table in section 7.

---

## 10. Review checklist

- [ ] Every albedo pixel is one of the 25 palette colors.
- [ ] Every building has a stone plinth, timber frame, terracotta or teal roof, rune lintel, and lantern bracket.
- [ ] Every character is 48×64, 1:2.5 head-to-body, with a readable silhouette anchor and a 4-direction set.
- [ ] At most three font families appear on one screen; pixel faces are 16 px or larger; Alegreya carries anything over two lines.
- [ ] Every icon is 16×16 with 1 px padding, 1 px ink outline, top-left light, and one emissive accent.
- [ ] The 60-30-10 ratio holds; the 10% focal point is warm against a cool surround.
- [ ] Key light comes from the upper-left; fill is cool; shadows are violet, never black.
- [ ] Emissive magic is never lit; magic is cyan or violet; practicals are ember or gold.
- [ ] Text meets WCAG AA on its rendered background; gold is never text on parchment.
- [ ] Every effect has a still state and respects `prefers-reduced-motion`.
- [ ] Every shipped asset is recorded in `docs/asset-provenance.md`.

---

## 11. V3 production lessons — diorama cameras, project miniatures and district composition

Measured on the Art-First HD-2D hybrid pipeline across M3-V3 and M3-V3.1 (Project Kingdom). These are the rules to reuse for the next district instead of rediscovering them.

### 11.1 Occlusion is solved, not nudged

- Describe every solid set piece the camera can swing behind as an **occluder box** (centre + half extents) and keep the list next to the layout that builds them (`kingdomOccluders()`).
- Run the default orbit through `resolveOrbit(target, chest, yaw, pitch, dist, boxes, limits)`: test the traveler→camera line **and** the target→camera line, reject camera positions inside a box, and only then search pitch → yaw → distance in ascending penalty order. A clear orbit is returned untouched (`adjusted: false`), so the tuned framing is never disturbed by the solver.
- Bounds (`yawMin/Max`, `pitchMin/Max`, `distMin/Max`) are the design contract: the solver may not leave them.
- Never fix occlusion by moving the hero-shot coordinates only — the play orbit, the inspection framing and the portrait camera all need to pass the same test.
- Re-verify with a probe that teleports across the district and prints the solved yaw/pitch/distance, plus a raycast check that the focal landmark and the traveler's chest are both visible.

### 11.2 Inspection framing for a miniature

- A low three-quarter front view **under the pavilion eave** (pitch ≈ 0.18, distance 4.3–5.4, fov 38) beats any overhead view: the roof overhang is part of the frame, not an obstruction.
- Test each candidate camera against the district's clutter: reject positions within 2.0 m of a torch, banner pole or pavilion post (those become giant foreground blobs), reject blocked lines, and fall back to a **shorter distance or the other front quarter** rather than lifting the camera above the eave.
- Hide the traveler during a project inspection (`visible = project === null`) — the miniature is the character of that shot.
- Keep fold-out props (plaques, boards) out of the front opening: hang them on the side wall.

### 11.3 Project miniature craft

- One batched vertex-coloured toon mesh per miniature (plus a few animated parts) — 15–30 readable parts, palette from the district script, one focal gold accent.
- One **signature interaction** per miniature with an unmistakable cause → effect: hammer → anvil sparks, orbit rings → alignment, hologram → bloom. Add idle life (rising embers, spinning armillary, planets on individual speeds) so the miniature is never static.
- Position comes from one helper (`dioramaSpot`) shared by the mesh, the glow billboard and the inspection focus so they can never drift apart.
- Presentation copy lives in editable data (`src/content/projects.ts`): overview / problem / solution / technologies / outcomes / media / links. Sample copy is labelled **Demonstration case study** on the panel itself — never ship "placeholder" strings, and never invent personal metrics.

### 11.4 Built set-piece rules learned here

- **Bridges:** the deck must be one continuous ribbon grid whose winding faces outward (deck top, underside, both sides, both parapet faces, cap). A run of tilted slabs always reads as rubble, however carefully the pitch is computed.
- **Compass rose:** a banded mosaic ring + a **split-facet star** (four long cardinal points, four shorter diagonals, eight slender minor points) + gold hub and boss, over a per-tessera grain and joint pattern. A symmetric 8-petal flower decal never reads as a compass.
- **Rose window:** layer it — stone back plate, outer ring, glowing glass, tracery spokes, petal panes, hub boss, glowing core — and close the gable wall behind it.
- **Torches:** flared iron basket with a rim, glowing coals, gold collar, and a flame billboard at least 1.2 m tall.
- **Raised hall:** a stepped stone podium (base course, podium, cap) with a front flight and cheek walls does more for "elevated" than moving the building.

### 11.5 Portrait (mobile) hero composition

- Horizontal FOV is `2·atan(tan(vFov/2)·aspect)`; on a 390×844 phone a 42° vertical FOV is only ~20° wide, so a 30 m castle needs ≥ 85 m of distance or a wider FOV. Use **k ≈ 1.7 and fov 50** together, target the compound centre and shift the target sideways so the subject also centres horizontally.
- Check the bottom third is filled (cliff, bridge, trees) and the top third carries the sky/beacon; no clipped towers at the frame edge.
- Badge text hides ≤ 520 px so the badge stays one line.

### 11.6 Startup readiness

- Split district GLB loading into **core** (first frame) and **district** phases, expose a small `v3AssetState`, and fire the ready signal after three frames on the core set; only booting straight into a district hero shot waits for that district's set.
