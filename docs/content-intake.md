# PIXELVERSE — content intake checklist

**Live site:** https://daniam-id.github.io/pixelverse/ · **Version:** v1.0.0 · **Deploy:** push to `main` (GitHub Pages workflow) — see [`docs/deploy.md`](deploy.md).

Everything a visitor reads in the five portfolio rooms of the Atlas (Profile, Projects,
Skills, Experience, Contact) and in the field journal comes from typed data in
`src/content/`. The real content pass is a data edit: fill the files below, flip the
`demonstration` flags, rebuild — no component changes are needed for the portfolio
content.

World copy is separate and is **not** in `src/content/`: the island's place names, NPC
lines and interactable text live in the game layout (`src/game/v3/layout.ts`
`V3_INTERACTABLES`, `src/game/world/{sanctuary,kingdom}/layout.ts`), and the fixed
headings and UI strings live in the components (`V3Help.tsx`, `V3Intro.tsx`,
`V3HUD.tsx`, `app/atlas/*/page.tsx`). Changing the world fiction or those headings is a
code edit. The island content is handcrafted and can ship as it is.

## At a glance

| # | What to send | File | Flag to flip when real |
|---|---|---|---|
| 1 | Name, role, headline, 2–4 intro paragraphs, 3–5 facts | `src/content/profile.ts` | `PROFILE.demonstration = false` |
| 2 | Three project case studies (overview, problem, approach, tech, outcomes, links) | `src/content/projects.ts` | `PROJECTS[i].demonstration = false` per project |
| 3 | Six skills (name, effect, label, body, craft, tools) | `src/content/skills.ts` | `SKILLS_DEMO = false` |
| 4 | 2–4 experience entries (period, role, org, summary, highlights) | `src/content/experience.ts` | `EXPERIENCE_DEMO = false` |
| 5 | Contact headline, blurb, 2–4 links with real `href`s | `src/content/contact.ts` | `CONTACT.demonstration = false` |
| 6 | Site name, owner, title, description, tagline | `src/content/site.ts` | — |
| 7 | Field journal entries (optional — world fiction, safe to keep) | `src/content/{keepsakes,discoveries,threads}.ts` | `JOURNAL_DEMO = false` in `site.ts` |

**Rules:** no invented employers, dates, metrics, links or personal details. Every
sample section is labelled **Demonstration content** until its flag is flipped; the
labels disappear on their own. The island itself (Origin Village, Skill Sanctuary,
Project Kingdom, the Journal, the keepsakes, discoveries and threads) is handcrafted
world content and can ship as it is.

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
- `src/content/atlas.ts` — the five Atlas rooms (label, numeral, href, blurb); the field journal is a separate page (`/atlas/journal/`).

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
4. Build and verify the Pages target locally: `npm run build:pages && npm run verify:subpath`.
5. Commit and push to `main` — the `Deploy to GitHub Pages` workflow rebuilds and deploys
   https://daniam-id.github.io/pixelverse/ automatically (or run `gh workflow run pages.yml
   --repo daniam-id/pixelverse --ref main`). Check the live site afterwards: the
   Demonstration content bands and the "Demonstration case study" chip are gone from the
   sections you filled, and the Atlas still reads without JavaScript.

## Checklist for Adam

- [ ] Profile: name, role, headline, intro paragraphs, facts (and `PROFILE.demonstration = false`)
- [ ] Projects: three case studies with real links (and `PROJECTS[i].demonstration = false` each)
- [ ] Skills: six entries (and `SKILLS_DEMO = false`)
- [ ] Experience: 2–4 real entries (and `EXPERIENCE_DEMO = false`)
- [ ] Contact: real email / GitHub / LinkedIn / other links (and `CONTACT.demonstration = false`)
- [ ] Site metadata: final title / description / tagline if different
- [ ] Field journal: keep as world fiction or replace (and `JOURNAL_DEMO = false`)
- [ ] Optional: a real portrait or project screenshots for the Atlas / project panels (none ship today; every image is code-drawn)

## What is deliberately not sample content

- The island itself: Origin Village, the Skill Sanctuary, Project Kingdom, the Journal,
  the keepsakes, discoveries and threads are handcrafted world content.
- The Atlas chart, the field journal layout and the in-game HUD.
- No personal metrics, employers, dates or links are invented anywhere: the sample
  rows say "Sample entry" / "Not published yet" / "demonstration link" on purpose.
