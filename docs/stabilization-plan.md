# PIXELVERSE — Post-release stabilization plan (Phase S0 → v1.1.0)

**Baseline:** v1.0.0 — `main` `2ed92aedb5a2ff5ad74073fa602959a356232ef9`, annotated tag `v1.0.0`, GitHub Release `v1.0.0`, live at https://daniam-id.github.io/pixelverse/
**Audit:** [`reports/post-release-audit-v1.0.0.md`](../reports/post-release-audit-v1.0.0.md) (2026-12-28) · **Status:** proposed — fixes wait for Adam's approval; the audit PR carries the report and docs only.
**Done in S0 (audit PR):** audit report; tunnel URL sweep + tunnel retirement; `docs/deploy.md` / `docs/release-notes.md` rollback corrections (verified by drill); `docs/m1-v3-hardware-verification.md` numbers and hardware-pass instructions; `docs/content-intake.md` corrections; this plan; GitHub Release `v1.0.0` from the existing tag.
**Done in S1–S7 (v1.0.x):** merged in PRs #12–#18 (`main` `3b298ec`); S7's protection settings were approved by Adam and applied on 2026-12-29 (required `quality` check on `protect-main`, `sha_pinning_required: true`). **Next:** v1.0.1 patch release (PR on `release-v1.0.1`).

## Principles

- **v1.0.0 is the immutable release baseline.** Tag `v1.0.0` and the GitHub Release stay where they are; no history rewrite, no tag movement, no branch deletion without Adam's approval.
- **Small, verified PRs.** Each stabilization item lands as its own PR with the full gate run on the final head (tsc, lint, unit, E2E, root build, subpath build + `verify:subpath`, bundle measurement, live check) and a `docs/quality-gates.md` row.
- **Budgets unchanged.** Hard limits stay: game ≤ 600 KB gzip, Atlas ≤ 150 KB gzip (no 3D engine), draw calls 150 / 100 / 70, triangles 400k / 250k / 150k, textures ≤ 120, assets ≤ 30 MB. The −10 % headroom targets (540 / 135 KB) stay gradual and are never met by removing functionality or art.
- **No architectural changes in patches.** v1.0.x is settings, docs, tests, small fixes; v1.1.0 carries the content pass, PQF enforcement, headroom work and debt cleanup.

## Prioritized plan

| ID | Item | Severity | Effort | Lands in | Owner |
|---|---|---|---|---|---|
| **S1** | Repository security hardening: secret scanning + push protection, Dependabot alerts/updates, `main` + tag rulesets, workflow least-privilege + SHA pinning, repo metadata, close PR #6 (removes the failing `quality.yml`), branch cleanup; optional `v*` tag policy on the `github-pages` environment (B6) | major | S | v1.0.x | Adam (settings) + agent (workflow PR) |
| **S2** | Licensing & provenance: root `LICENSE` + `package.json` licence, `THIRD_PARTY_NOTICES.md`, align `docs/asset-provenance.md` | major | S | v1.0.x | Adam (licence choice) + agent |
| **S3** | Dependency & dead-code cleanup: remove unused deps (`gsap`, `@react-three/drei`, `jsdom`, `@vitejs/plugin-react`), unused assets, 26 lint warnings, stale `quality.spec.ts` perf assertion; decide `/v2/*` + legacy root `/`; dependency refresh | minor | S–M | v1.0.x (deps/assets/lint) · v1.1.0 (`/v2` decision, upgrades) | agent + Adam |
| **S4** | Docs & evidence hygiene: sanitize internal paths (`renders/m6/visual-regression.json`, `renders/PIXE-2/...` refs), fix stale docs (hardware "unmount", backlog 586.0, deploy self-references), decide `docs/superpowers/`, add audit link | minor | S | v1.0.x | agent |
| **S5** | SEO & metadata polish: canonical on `/`, `/v3/`, `/v2/*`; unique titles for `/v2/a|b|c`; JSON-LD; Search Console sitemap; robots.txt subpath note; cache-header note | minor | S | v1.0.x | agent |
| **S6** | PQF 1.0 salvage: v1.0.x docs/tests (`constitution`, `AGENTS.md`, `architecture.md`, `pqf-operations.md`, PR template, normative gate matrix, `core.mjs` + `budgets.json` + `core.test.mjs`, `quality.spec.ts` replacement); v1.1.0 CI (adapted `measure.mjs`, re-pinned v1.0.0 baseline, calibrated thresholds, `quality.yml`, required checks) | major | M–L | v1.0.x + v1.1.0 | agent + Adam (branch protection) |
| **S7** | Automated quality enforcement: PR quality workflow (`quality.yml`), bundle budget gate (`pqf:bundle`), subpath E2E in CI, required status checks / Actions hardening (applied 2026-12-29) | major | M | v1.0.x | agent + Adam (settings) |
| **S8** | Accessibility, UX & audio polish: persist mute/volume, fix any live audit findings, audio listening pass, playthrough polish | minor | S–M | v1.1.0 | agent + Adam (listening) |
| **S9** | Performance headroom & hardware verification: Adam's laptop + phone `?perf=1` run; lazy post stack / district gameplay modules / Atlas hydration drop to reach 540 / 135 KB; 10-minute soak on the final build | minor | L | v1.1.0 | Adam (hardware) + agent |
| **S10** | Content pass: real portfolio content via `docs/content-intake.md`, flip demonstration flags, verify live | — | M | v1.1.0 | Adam + agent |

### S1 — Repository security hardening (v1.0.x) · major · S

- Enable GitHub **secret scanning**, **push protection**, non-provider patterns and validity checks; **Dependabot alerts** + **security updates** (Settings → Code security, or API). (Audit A1.)
- Add a **ruleset on `main`**: require pull request, block force pushes and deletions; add a **tag ruleset** protecting `refs/tags/v*` from update/delete. (A2.)
- Workflow least privilege in `.github/workflows/pages.yml`: move `pages: write` + `id-token: write` to the `deploy` job only; pin `actions/checkout`, `actions/setup-node`, `actions/upload-pages-artifact`, `actions/deploy-pages` to full commit SHAs; set `persist-credentials: false` on the build checkout. (A3.)
- Repo metadata: homepage `https://daniam-id.github.io/pixelverse/`, description, topics, wiki off, `delete_branch_on_merge: true`. (A4.)
- Close PR #6 (or keep as a reference draft) so the failing `quality.yml` workflow leaves the Actions tab; salvage its reusable parts under S6. (A12, D1.)
- Branch cleanup with Adam's approval: archive/delete the merged milestone branches (`m1-*` … `m7-v3-ship`). (A5.)

**Acceptance:** `gh api` shows secret scanning/push protection/Dependabot enabled and the rulesets active; a test push runs the hardened workflow green; Actions lists only `Deploy to GitHub Pages`.

### S2 — Licensing & provenance (v1.0.x) · major · S

- Adam picks the licence: recommended **MIT** for code (`src/`, `app/`, `scripts/`, `tools/`, `tests/`) and **CC BY-NC-SA 4.0** (or CC BY 4.0) for the art/portfolio copy, or all rights reserved for the copy. Add root `LICENSE` (+ `LICENSE-CONTENT` if split) and `"license"` in `package.json`. (A8.)
- Add `THIRD_PARTY_NOTICES.md`: bundled MIT packages (Next.js, React, React DOM, Three.js, @react-three/fiber, @react-three/postprocessing, zustand), Zlib (postprocessing), OFL fonts (licence files already in `public/fonts/licenses/`); drop `gsap` (unused, non-OSI). (A9.)
- Align `docs/asset-provenance.md` ("MIT, this repo" → the chosen licence) and fix its `renders/PIXE-2/...` references. (A10, E5.)

**Acceptance:** `LICENSE`, notices and `package.json` licence present; provenance table consistent; README links the licence.

### S3 — Dependency & dead-code cleanup (v1.0.x → v1.1.0) · minor · S–M

- Remove unused dependencies: `gsap`, `@react-three/drei`, `jsdom`, `@vitejs/plugin-react` (verify no imports; `npm ci`, build, unit, E2E). (E1.)
- Remove unused assets in `public/` (list in the audit §E); keep every file referenced by the scene, manifests, fonts or the debug `?models=1` path. (E3.)
- Fix the 26 ESLint warnings; replace the stale `renders/m1/perf.json` assertion in `tests/e2e/quality.spec.ts` with the live V3 low-tier budget smoke (from the PQF salvage); fix the 7 E2E specs that hardcode root paths (`/atlas/...`, `/v2/...`) so they pass against the subpath build; move `createGrassTuftGeometry` out of the kit barrel to restore D-018 (~1.6 KB gz). (E4, B7.)
- Decide the fate of the `/v2/*` experiments and the legacy V1 root `/` (E2): **A** keep as documented historical compare pages; **B** remove from the production build (`/` → redirect to `/v3/`, drop `/v2/*`, `src/game/v2/*`, `public/v2/*`, `public/models/v2/*`); **C** gate behind a build flag. Recommendation: **B** in v1.1.0 once Adam confirms the compare pages are no longer needed (they are linked from the HUD "Compare" button and the root page).
- Dependency refresh in v1.1.0 with full visual regression: `three` 0.187 → 0.188, `@types/three` 0.188, `eslint` 9 → 10, `typescript` 6 → 7, `@types/node` 24 → 26 (majors separately). (E6.)

**Acceptance:** `npm ls` clean; `npm run build` + unit + E2E green; bundle unchanged or smaller; lint 0 warnings.

### S4 — Docs & evidence hygiene (v1.0.x) · minor · S — **done in the S4 PR**

- Sanitize internal paths: the 27 `.capy/...` `baselinePng` values and the `m6` capture paths in `renders/m6/visual-regression.json` are rewritten to repo-relative paths; `renders/PIXE-2/...` and `~/.capy/...` references in reports and rubrics are rewritten to repo-relative paths (or marked as scratch, not committed); `docs/superpowers/` stays public as design history. (A7, E5.)
- Fix stale docs: `docs/backlog.md` M6 headroom row 586.0 → 586.5 and the M7 lazy-load wording; `docs/decisions.md` Known Limitations, D-018 materials claim, D-027 22 vs 26 warnings, author counts 65/10 → 66/11, preview wording; `docs/quality-gates.md` missing M3 section, M1 asset breakdown, M2/M4 stale rows, `mobile-audit.json` note, "6 rooms" wording, live-deploy row; `docs/visual-identity.md` wordmark viewBox and `fonts.css` claims; `docs/deploy.md` self-referential `/home/ubuntu` / `capy.ai` claims and the S1 workflow note; `reports/m6-v3-qa.md` capture reference; link this audit from `docs/release-notes.md` and `README.md`; add the S0 audit gate section to `docs/quality-gates.md`. `docs/asset-provenance.md` (broken table, missing M3/M4/M7 rows, stale sizes, licence wording) is rewritten in the S2 PR. (The hardware doc, content-intake, deploy rollback and release-notes rollback were already fixed in S0.) (E5.)
- Add `docs/architecture.md` (v1.0.0) and `AGENTS.md` from the PQF salvage (S6).

**Acceptance:** `git grep trycloudflare` only matches prose (D-030 in `docs/decisions.md`, the `docs/deploy.md` secret-scan table, the audit report); markdown link check passes; docs numbers match `renders/m7/` evidence.

### S5 — SEO & metadata polish (v1.0.x) · minor · S

- Add canonical links to `/`, `/v3/`, `/v2/`, `/v2/a|b|c`; unique titles/descriptions for `/v2/a|b|c`. (B1.)
- Add JSON-LD (`Person` + `WebSite`) to the root/Atlas layout. (B5.)
- Submit `https://daniam-id.github.io/pixelverse/sitemap.xml` to Google Search Console; document that `robots.txt` only works at the domain root (`https://daniam-id.github.io/robots.txt` → 404 today). (B2.)
- Document GitHub Pages' `cache-control: max-age=600` on hashed chunks; if the site moves to Cloudflare Pages/Vercel, apply the immutable `_next/static` headers already in `docs/deploy.md`. (B3.)

**Acceptance:** live HTML carries canonical on every route; sitemap submitted; docs updated.

### S6 — PQF 1.0 salvage (v1.0.x docs/tests; v1.1.0 CI) · major · M–L

- **v1.0.x (S–M, no CI/architecture):** `docs/constitution.md`, `AGENTS.md`, `docs/architecture.md` (v1.0.0 content), `docs/pqf-operations.md`, `.github/pull_request_template.md`, normative gate matrix in `docs/quality-gates.md` aligned to the current accepted budgets (historical results kept), hardware-protocol extension merged into the current doc, `scripts/pqf/core.mjs` + `budgets.json` (150/100/70 calls, 400k/250k/150k triangles) + `tests/pqf/core.test.mjs`, `.pqf` ignores, `quality.spec.ts` stale-artifact replacement, `pqf:test` script.
- **v1.1.0 (M–L, needs calibration):** adapt `measure.mjs` (`intro=0&clock=golden&clockrate=0`, expanded v1.0.0 scenarios incl. Kingdom/Atlas/day-night/mobile landscape), re-pin `tests/baselines/manifest.json` to `2ed92ae`/`v1.0.0` with approved baseline PNGs and calibrated thresholds, per-tier budgets in `core.mjs`, perf/baseline capture + compare steps in `quality.yml`, required status checks + branch protection (owner), `perf` naming + docs updates. (The PR CI workflow itself landed in S7, v1.0.x.)
- **Drop from PR #6:** README rewrite, M2-V3.3 baseline/scenario set, stale PQF quality-gates section, M2 architecture snapshot, cosmetic `package.json` escape change.

**Acceptance:** CI green on a test PR; the budget gate fails on a deliberate regression; baseline compare runs end-to-end; docs match the workflow.

### S7 — Automated quality enforcement (v1.0.x) · major · M — **done in the S7 PR**

- **`.github/workflows/quality.yml`** — `pull_request` (`opened`, `synchronize`, `reopened`) + `workflow_dispatch`; `permissions: contents: read`; SHA-pinned actions (checkout v7.0.1, setup-node v7.2.0, cache v5.1.0, upload-artifact v5.0.0); `cache: npm` + Playwright browser cache; concurrency group per PR with `cancel-in-progress`; one job `quality` with a 30-minute timeout; steps reuse existing scripts only: `npm ci`, `npx tsc --noEmit`, `npm run lint`, `npx vitest run`, `npm run pqf:test`, `npm run build`, `node scripts/measure-bundle.mjs`, `npm run pqf:bundle`, `npx playwright test`, `npm run build:pages`, `npm run verify:subpath`, `PW_BASE_PATH=/pixelverse npx playwright test --config playwright.subpath.config.ts tests/e2e/m4.spec.ts tests/e2e/m5.spec.ts tests/e2e/v3.spec.ts`; failure diagnostics uploaded only on failure. No `continue-on-error`, no path filters.
- **Bundle budget gate** — `scripts/pqf/check-bundle.mjs` (`npm run pqf:bundle`) reads `renders/m7/bundle.json` and `scripts/pqf/budgets.json` and exits non-zero on a hard-limit breach (game ≤ 600 KiB, Atlas cover + projects ≤ 150 KiB, no three.js in the Atlas); `evaluateBundle` lives in `scripts/pqf/core.mjs` with tests in `tests/pqf/core.test.mjs`; `atlasJavascriptGzipBytes: 153600` added to `budgets.json`; `tests/e2e/quality.spec.ts` now reads `budgets.json` instead of hardcoding the limits.
- **Subpath E2E in CI** — `scripts/serve-out.mjs` accepts `BASE_PATH`; `playwright.subpath.config.ts` reuses `playwright.config.ts` and serves the `build:pages` output under `/pixelverse/`; the m4 + m5 + v3 specs run with `PW_BASE_PATH=/pixelverse`.
- **Docs** — `docs/pqf-operations.md` ("Automated enforcement (S7)" + "Proposed repository protection settings"), `docs/quality-gates.md` (automated vs manual table, S7 gate results), this plan, README, PR template.
- **Repository protection settings (approved by Adam, applied 2026-12-29):** `required_status_checks` (`context: "quality"`, `integration_id: 15368`, `strict_required_status_checks_policy: true`, `bypass_actors: []`) added to ruleset `protect-main` (id `30691532`); `sha_pinning_required: true` on Actions permissions. Not applied: `allow_update_branch`, the optional `workflows` rule. Exact payloads in `docs/pqf-operations.md`.
- **Validation:** `quality.yml` green on the PR's final head; intentional regressions (base-path, bundle budget, lint/type/unit) each fail the relevant step on temporary commits that are reverted — run IDs in `docs/quality-gates.md` "Gate results (S7)".

**Acceptance:** CI green on a test PR; the budget gate fails on a deliberate regression; a base-path regression fails the subpath E2E; docs match the workflow; protection settings proposed for Adam's approval.

### S8 — Accessibility, UX & audio polish (v1.1.0) · minor · S–M

- Persist mute and volume in `localStorage` (only the intro-seen flag is stored today). (F1.)
- Live axe/keyboard/contrast audit is clean (B8: 0 violations, min 5.28:1, keyboard pass) — keep it as a regression gate.
- Audio listening pass (Adam): use the checklist in the audit §F; fix any issues found; optionally add an automated level/clipping check on the music mix. (F2.)
- Pick the highest-value items from the fresh-eyes playthrough notes (audit §F).

**Acceptance:** mute/volume survive a reload; listening checklist signed off; no new a11y findings.

### S9 — Performance headroom & hardware verification (v1.1.0) · minor · L

- Adam runs the `?perf=1` protocol on a laptop and a phone (`docs/m1-v3-hardware-verification.md`, updated in S0 with the accurate M6 proxy numbers, the Pages URLs and the "Running the hardware pass (Adam)" section); results recorded in the report. (C1, B4.)
- Headroom levers to reach 540 / 135 KB: lazy-load the Kingdom/Sanctuary gameplay modules + the post-processing stack; drop hydration on the static Atlas pages; measure after each with `scripts/measure-bundle.mjs` + visual regression. (C2.)
- Re-run the 10-minute memory soak on the final build (the S0 live 150 s soak was flat: heap 35.7–39.6 MB, geometries/textures flat after the first district cycle).

**Acceptance:** hardware numbers recorded; bundle ≤ 540 / 135 KB or the gap documented; soak flat.

### S10 — Content pass (v1.1.0) · Adam

- Adam supplies the real content via [`docs/content-intake.md`](content-intake.md); flip the demonstration flags; `npm run build:pages && npm run verify:subpath`; push to `main` (the Pages workflow deploys); verify the live site.

**Acceptance:** no Demonstration content bands on real sections; live verified.

## Proposed v1.1.0 roadmap (ordered)

1. **Content pass** — real portfolio content (`docs/content-intake.md`), flip flags, verify live. Highest user value.
2. **Hardware verification + audio listening pass** — Adam's laptop + phone `?perf=1` run; listening checklist; fix findings.
3. **PQF 1.0 enforcement** — PR CI, bundle gate, subpath E2E and the required `quality` check landed in S7 (v1.0.x); remaining: pinned v1.0.0 baseline, calibrated visual gate.
4. **Performance headroom** — reach 540 KB game / 135 KB Atlas targets (lazy post stack, lazy district gameplay modules, Atlas hydration drop) with visual regression.
5. **Debt cleanup** — remove `/v2` experiments + legacy root (or gate), unused deps/assets, lint warnings, sanitize evidence, LICENSE + notices.
6. **SEO / accessibility / UX polish** — canonical + JSON-LD, mute/volume persistence, playthrough polish.
7. **Dependency refresh** — three 0.188, eslint 10, typescript 7, @types/node 26 with full regression.

## What lands in v1.0.x vs v1.1.0

| v1.0.x (patch, low risk) | v1.1.0 (minor, needs calibration / Adam) |
|---|---|
| S1 security settings + workflow hardening + PR #6 close | S3 `/v2` + legacy root decision, dependency upgrades |
| S2 LICENSE + notices + provenance alignment | S6/S7 remaining: baseline re-pin, calibrated visual gate, required checks (Adam) |
| S3 unused deps/assets, lint warnings, stale perf test | S8 mute/volume persistence, audio listening fixes, playthrough polish |
| S4 docs/evidence sanitization, stale docs, audit link | S9 hardware verification, headroom levers, soak |
| S5 canonical/JSON-LD, Search Console, cache notes | S10 content pass |
| S6 PQF docs/tests salvage (`constitution`, `AGENTS.md`, `architecture.md`, `pqf-operations.md`, PR template, `core.mjs` + `budgets.json` + tests) | |
| S7 automated quality enforcement (`quality.yml`, `pqf:bundle`, subpath E2E, protection settings applied) | |

## Verification for every stabilization PR

`npx tsc --noEmit` · `npm run lint` (0 errors, 0 warnings) · `npx vitest run` · `npm run pqf:test` · `npm run build` · `node scripts/measure-bundle.mjs && npm run pqf:bundle` · `npx playwright test` · `npm run build:pages && npm run verify:subpath` · `PW_BASE_PATH=/pixelverse npx playwright test --config playwright.subpath.config.ts tests/e2e/m4.spec.ts tests/e2e/m5.spec.ts tests/e2e/v3.spec.ts` · live check on https://daniam-id.github.io/pixelverse/ after deploy · `docs/quality-gates.md` row updated. Since S7 the same gates run automatically on every PR in `.github/workflows/quality.yml` (job `quality`).
