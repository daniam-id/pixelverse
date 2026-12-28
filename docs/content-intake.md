# PIXELVERSE — content intake checklist

Everything a visitor reads on the Atlas and in the world comes from typed data in
`src/content/`. No component holds copy of its own, so the real content pass is a data
edit: fill the files below, flip the `demonstration` flags, rebuild. Nothing in the
scene, the Atlas, the Journal or the field journal needs code changes.

Until the real content arrives, every sample section is labelled **Demonstration
content** in the Atlas (the band at the top of each page) and in the game (the
"Demonstration case study" chip in the project panel, the note in the in-game Atlas
overlay, and the band on `/atlas/journal/`). The labels disappear on their own when
the matching flag is set to `false`: `PROFILE.demonstration`, each
`PROJECTS[i].demonstration`, `SKILLS_DEMO`, `EXPERIENCE_DEMO`,
`CONTACT.demonstration`, and `JOURNAL_DEMO` (the in-game Atlas note stays while any
of the sections it shows is still demonstration).

## What to supply

### 1. Profile / About — `src/content/profile.ts`

| Field | What to send | Notes |
|---|---|---|
| `name`, `role`, `headline` | Your name, one-line role, one-line headline | Shown on the Atlas profile page and the village Elder's introduction |
| `intro[]` | 2–4 short paragraphs: who you are, how you work, what a visitor should leave with | Plain text; the first paragraph is the 30-second version |
| `facts[]` | 3–5 `{ label, value }` pairs (role, working on, based, open to…) | Keep values short — they sit in a two-column list |
| `keepsakes[]` | Optional: the keepsake names/where/body shown on the profile page | The in-world keepsakes live in `src/content/keepsakes.ts`; leave these unless you want them to differ |
| `demonstration` | Set `false` when every line above is yours | Removes the Demonstration content band from `/atlas/profile/` |

### 2. Projects — `src/content/projects.ts`

Three pavilions, three projects (`pavilion-atlas`, `pavilion-forge`, `pavilion-orrery`).
For each one:

| Field | What to send |
|---|---|
| `order`, `name`, `kind` | Numeral (`I`, `II`, `III`), project name, one-word kind (e.g. "Engine", "Tool") |
| `tagline` | One sentence shown under the name in the panel |
| `overview` | 2–3 sentences: what it is and why it exists |
| `problem`, `solution` | One short paragraph each — the panel shows them as Problem / Approach |
| `technologies[]` | 3–6 short tags |
| `outcomes[]` | 2–4 concrete outcomes (numbers welcome, but only real ones) |
| `mediaCaption` | One line describing the live miniature / media slot |
| `action` | Label of the panel's action button (e.g. "Set the orrery in motion") |
| `links[]` | `{ label, href }` — real URLs; a link without `href` renders as a labelled demonstration row |
| `demonstration` | Set `false` per project once its copy is real |

The pavilion names, dioramas and the kingdom's "Inspect …" prompts follow the project
`name` automatically. `DEMO_NOTE` in the same file is the panel's demonstration note.

### 3. Skills — `src/content/skills.ts`

Six runes (`rune-light`, `rune-motion`, `rune-sound`, `rune-weather`, `rune-making`,
`rune-gravity`). For each: `name`, `skill` (the effect the rune demonstrates), `label`
(interaction prompt), `body` (Sanctuary dialogue + Atlas entry), `craft` (how you
practise it), `tools[]` (3–6 tools). `SKILL_GROUPS` groups them on `/atlas/skills/`.
The Sanctuary rune stones, glyphs and constellation read from the same file. Set
`SKILLS_DEMO = false` in the same file when the six entries are real.

### 4. Experience — `src/content/experience.ts`

2–4 entries, newest first: `period` (e.g. "2024 — now"), `role`, `org`, `summary`
(2–3 lines), `highlights[]` (2–3 concrete outcomes). Set `EXPERIENCE_DEMO = false`
when the entries are real.

### 5. Contact — `src/content/contact.ts`

`headline`, `blurb`, and 2–4 `links`: `{ label, detail, href?, note }`. Add `href`
(https:// or mailto:) to make a row a live link everywhere it appears; leave it off
and the row stays a labelled demonstration row. Set `demonstration: false` when the
links are real.

### 6. Site metadata — `src/content/site.ts`

`SITE.name`, `owner`, `title`, `description`, `tagline`. `NEXT_PUBLIC_SITE_URL` is the
deploy URL used for canonical/OG links (set it at build time). `JOURNAL_DEMO` lives in
the same file: set it to `false` when the field journal entries are final (removes the
band from `/atlas/journal/`).

### 7. Optional world content (already authored, safe to keep)

- `src/content/keepsakes.ts` — 10 keepsakes (name, where, how, body, glyph).
- `src/content/discoveries.ts` — 14 discoveries (name, where, note).
- `src/content/threads.ts` — 4 light threads (title, giver, intro, steps).
- `src/content/atlas.ts` — the six Atlas rooms (label, numeral, href, blurb).

These are world fiction, not claims about Adam, so they can ship as they are.

## How to land the real content

1. Edit the files above (typed — `npx tsc --noEmit` catches a missing field).
2. Flip the matching flags to `false` (`PROFILE`, each `PROJECTS[i]`, `SKILLS_DEMO`,
   `CONTACT`, `EXPERIENCE_DEMO`, `JOURNAL_DEMO`). The Demonstration content bands and
   the "Demonstration case study" chip disappear; the in-game Atlas note stays only
   while any of the sections it shows is still demonstration.
3. Run `npx vitest run` (the content tests check counts, ids, glyphs and that every
   demonstration flag is a boolean) and `npx playwright test tests/e2e/m4.spec.ts
   tests/e2e/m5.spec.ts` (the Atlas and field-journal tests).
4. `NEXT_PUBLIC_SITE_URL=https://<your-domain> npm run build` and deploy.

## What is deliberately not sample content

- The island itself: Origin Village, the Skill Sanctuary, Project Kingdom, the Journal,
  the keepsakes, discoveries and threads are handcrafted world content.
- The Atlas chart, the field journal layout and the in-game HUD.
- No personal metrics, employers, dates or links are invented anywhere: the sample
  rows say "Sample entry" / "Not published yet" / "demonstration link" on purpose.
