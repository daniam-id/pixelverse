# PQF 1.0 operations

## Rollout and ownership
PQF 1.0 is the governance + measurement layer: `docs/constitution.md`, `AGENTS.md`, `docs/architecture.md`, the normative gate matrix in `docs/quality-gates.md`, the single structural budget source `scripts/pqf/budgets.json` (150/100/70 draw calls, 400k/250k/150k triangles, 120 textures, 600 KiB game JS, 150 KiB Atlas JS, 30 MiB runtime assets), the pure checks in `scripts/pqf/core.mjs` with `tests/pqf/core.test.mjs` (`npm run pqf:test`), the bundle budget gate `scripts/pqf/check-bundle.mjs` (`npm run pqf:bundle`), the PR quality workflow `.github/workflows/quality.yml`, and the PR template `.github/pull_request_template.md`.

**v1.0.x (in the repo now):** docs, budgets, core checks and tests, bundle budget gate, PR template, `.pqf/` ignore, the PR quality workflow (S7: typecheck, lint, unit, PQF tests, root build, bundle budgets, root E2E, subpath build + `verify:subpath`, subpath E2E), and the repository protection settings applied on 2026-12-29 (required `quality` check on `protect-main`, `sha_pinning_required: true`). **v1.1.0 (not yet):** the measurement harness (`measure.mjs`), the pinned baseline manifest (`tests/baselines/manifest.json`), the visual comparator (`compare.mjs`), calibrated visual thresholds.

## Automated enforcement (S7)

`.github/workflows/quality.yml` runs on every pull request (`opened`, `synchronize`, `reopened`) and on `workflow_dispatch`. It is one job, `quality` (30-minute timeout, `contents: read`, SHA-pinned actions, npm + Playwright browser caches, concurrency group per PR with `cancel-in-progress`), and every step reuses an existing repository script — no validation logic is duplicated in YAML. Since 2026-12-29 `quality` is the required status check on `protect-main` (strict up-to-date policy, no bypass actors):

| Step | Command | Gate |
|---|---|---|
| Typecheck | `npx tsc --noEmit` | 0 errors |
| Lint | `npm run lint` | 0 errors, 0 warnings |
| Unit tests | `npx vitest run` | 257 tests |
| PQF core tests | `npm run pqf:test` | 10 tests |
| Root build | `npm run build` | static export succeeds |
| Bundle measurement | `node scripts/measure-bundle.mjs` | writes `renders/m7/bundle.json` |
| Bundle budget gate | `npm run pqf:bundle` | game ≤ 600 KiB gzip, Atlas cover + projects ≤ 150 KiB gzip, no three.js in the Atlas (`scripts/pqf/budgets.json`) |
| Root E2E | `npx playwright test` | 61 tests: smoke, rendering, gameplay, audio, quality (axe, keyboard, contrast, mobile, V3 low-tier budgets, bundle + asset budgets), M4–M6 |
| Subpath build | `npm run build:pages` | `/pixelverse/` export |
| Subpath verification | `npm run verify:subpath` | every route, asset, link, canonical/OG URL, robots/sitemap, 404 |
| Subpath E2E | `PW_BASE_PATH=/pixelverse npx playwright test --config playwright.subpath.config.ts tests/e2e/m4.spec.ts tests/e2e/m5.spec.ts tests/e2e/v3.spec.ts` | 24 tests against the subpath build (base-path regressions) |

**Automatically enforced on every PR:** typecheck, lint, unit tests, PQF core tests, root build, bundle budgets (game/Atlas/no-three), root E2E (including axe, keyboard, contrast, mobile, V3 low-tier draw-call/triangle/texture budgets, bundle and asset budgets), subpath build + `verify:subpath`, and the subpath E2E suite. A failure in any step fails the single `quality` check; there is no `continue-on-error`, no path filter and no second job to aggregate.

**Still manual or human judgment (not automated):**
- **Visual regression vs the approved baseline** — M6 evidence (`renders/m6/visual-regression.json`) is the current reference; a pinned baseline manifest and same-runner comparator land in v1.1.0 (`measure.mjs`, `compare.mjs`).
- **Independent code review, fresh visual review and verifier** — required by risk level (`docs/constitution.md` §8, `AGENTS.md`); the workflow cannot judge art, camera feel or gameplay quality.
- **Real hardware** — desktop ≥ 60 fps and mobile ≥ 30 fps on Adam's laptop and phone (`docs/m1-v3-hardware-verification.md`); SwiftShader numbers are a proxy only.
- **Audio listening pass** — `reports/post-release-audit-v1.0.0.md` §F checklist.
- **Waivers and owner acceptance** — an owner-approved PR comment with SHA, scenario, justification, expiry and follow-up; a waiver never becomes a machine PASS.
- **Content and artistic direction** — real portfolio content (`docs/content-intake.md`), copy, art and scope decisions.
- **Post-deploy live check** — `pages.yml` deploys `main` to GitHub Pages; the post-deploy checklist in `docs/deploy.md` is manual.
- **Workflow changes** — a PR that edits `.github/workflows/quality.yml` can weaken its own checks; reviewing workflow diffs is a human gate (the optional `workflows` rule below pins the workflow from `main`).

### Repository protection settings (applied 2026-12-29 after Adam's approval)

Audit on 2026-12-28: ruleset `protect-main` (id `30691532`) had `deletion`, `non_fast_forward` and `pull_request` (0 approvals, merge/squash/rebase, `require_extra_approval_for_unattributed_changes: true`, no bypass actors) but **no `required_status_checks`**; ruleset `protect-release-tags` (id `30691534`) protects `refs/tags/v*` (deletion, non_fast_forward, update); Actions allowed all actions with `sha_pinning_required: false`; default workflow permissions `read`; `can_approve_pull_request_reviews: false`; `allow_auto_merge: false`; environment `github-pages` allows `main` only; no classic branch protection.

**Applied on 2026-12-29 (Adam approved; Captain applied):** item 1 (`required_status_checks` on `protect-main`: context `quality`, `integration_id: 15368`, `strict_required_status_checks_policy: true`, `do_not_enforce_on_create: false`, `bypass_actors: []`) and item 2 (`sha_pinning_required: true`). **Not applied:** item 3 (`allow_update_branch` stays `false`) and item 4 (the optional `workflows` rule). The payloads below are kept as the record of what was applied and what remains optional.

**1. Required status check on `protect-main` (applied 2026-12-29).** `PUT /repos/daniam-id/pixelverse/rulesets/30691532` with the existing rules plus `required_status_checks`:

```json
{
  "name": "protect-main",
  "target": "branch",
  "enforcement": "active",
  "bypass_actors": [],
  "conditions": { "ref_name": { "include": ["refs/heads/main"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    {
      "type": "pull_request",
      "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "required_reviewers": [],
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": false,
        "require_extra_approval_for_unattributed_changes": true,
        "allowed_merge_methods": ["merge", "squash", "rebase"]
      }
    },
    {
      "type": "required_status_checks",
      "parameters": {
        "strict_required_status_checks_policy": true,
        "do_not_enforce_on_create": false,
        "required_status_checks": [{ "context": "quality", "integration_id": 15368 }]
      }
    }
  ]
}
```

- `context: "quality"` is the single job name of `quality.yml`; `integration_id: 15368` binds it to the GitHub Actions app so another app cannot spoof the check.
- `strict_required_status_checks_policy: true` requires the PR branch to be up to date with `main` before merging; after another PR merges, update the branch (merge `main` into it) and the check re-runs. Set it to `false` if you prefer merging without updating branches (slightly weaker: the check may have run against an older base).
- `bypass_actors: []` stays empty: nobody, including the owner, can merge past the check. `required_approving_review_count: 0` stays: Adam is the sole maintainer and GitHub does not allow self-approval; the PR-only rule plus the required check is the enforcement.
- Apply with `gh api --method PUT repos/daniam-id/pixelverse/rulesets/30691532 --input protect-main.json` after `quality.yml` is on `main` (the check must have reported at least once for GitHub to offer the context; the API accepts it directly).

**2. Require SHA-pinned actions at the platform level (applied 2026-12-29).** `PUT /repos/daniam-id/pixelverse/actions/permissions`:

```json
{ "enabled": true, "allowed_actions": "all", "sha_pinning_required": true }
```

This makes GitHub reject any workflow step that uses a mutable tag instead of a full commit SHA; `pages.yml` and `quality.yml` already pin every action.

**3. Optional, not applied: enable "Update branch" for the strict policy.** `PATCH /repos/daniam-id/pixelverse` with `{ "allow_update_branch": true }` adds the one-click Update branch button to PRs (otherwise merge `main` into the branch locally).

**4. Optional, not applied: require the workflow itself.** A `workflows` rule (API type `workflows`, `parameters.workflows: [{ "repository_id": <repo id>, "path": ".github/workflows/quality.yml", "ref": "refs/heads/main" }]`) makes the workflow from `main` a required check, so editing or deleting `quality.yml` in a PR cannot skip it. It requires the workflow to exist on the default branch and may be plan-gated; try it after merge and keep it only if GitHub accepts it.

**Keep as-is:** `protect-release-tags` (id `30691534`), the `github-pages` environment (branch policy `main` only), `default_workflow_permissions: read`, `can_approve_pull_request_reviews: false`, `allow_auto_merge: false`, `required_approving_review_count: 0`. No classic branch protection is needed; rulesets cover `main` and `v*` tags.

## Verification and review
- Low: scoped check, normal PR review. Medium: independent code review + relevant tests. High: independent code review, fresh visual reviewer and verifier. Critical: full audit, owner approval before merge.
- Reviewer packet: exact candidate SHA, approved baseline commit, spec, nine-category rubric, unedited hero/play/mobile captures, live build, test/metric evidence. Blind reviewer gets no executor score/desired outcome before initial judgement; compare anchored prior district scores after initial scoring.
- Verifier repeats relevant commands against exact SHA; record status PASS/FAIL/PENDING/WAIVED, evidence paths, reviewer identity/date, severity and remaining defects.
- Visual diff flags require review even if intentionally changed. Do not edit golden images or thresholds just to pass. A waiver is an owner-approved PR comment with exact SHA, scenario, justification, expiry and linked follow-up; it never becomes a machine PASS.
- Owner approves milestone and separately approves a baseline manifest update pointing at the accepted immutable commit. Keep comparator evidence (including per-district scores) and approve only after inspection.
- Automated reports are generated under `.pqf/` (ignored). Keep essential historical scorecards and baseline commit references in Git; avoid adding bulk videos/PNGs on every pass. Don't delete historical evidence or rewrite Git history.

## Hardware
Run `docs/m1-v3-hardware-verification.md` on a named laptop and phone with the exact commit. Record browser, GPU/OS, DPR/quality, warm/cold, p95, 60 s moving run, district transitions, texture/geometry counts before/after, and 10 minute mobile thermals/stability. No real GPU claim from SwiftShader. Audio listening and human accessibility checks also remain manual.

## Technical debt register
Status at v1.0.0 (post-release audit, `reports/post-release-audit-v1.0.0.md`). Priority, impact, owner, acceptance test and expiry are required when moved to GitHub Issues.
| ID | Priority | Action | Status at v1.0.0 | Acceptance |
|---|---|---|---|---|
| TD-01 | P0 | Canonical V3 measurement; retain legacy comparators | open — v1.1.0 (`measure.mjs`) | fresh V3 captures and resource checks |
| TD-02 | P0 | Stale artifact detection | core checks in place (`validateEvidence`); `quality.spec.ts` stale `renders/m1/perf.json` assertion replaced in S3 | mismatched SHA/run ID or missing case fails |
| TD-03 | P0 | One V3 structural budget configuration | `scripts/pqf/budgets.json` added (S6); `check-bundle.mjs` and `quality.spec.ts` consume it (S7); `measure-bundle.mjs` verdict labels still carry the legacy hard/target numbers (v1.1.0) | tests consume shared config; legacy limits explicitly separate |
| TD-04 | P0 | Bundle headroom | open — 586.5 / 139.2 KB vs 540 / 135 KB targets | profile lazy chunks; reduce without harming gameplay |
| TD-05 | P1 | V3/V2 runtime dependency | open — `src/game/v2/{input,state}.ts` shared | extract shared contract incrementally, prior tests pass |
| TD-06 | P1 | Scene responsibilities | open | isolated camera/district modules when needed |
| TD-07 | P1 | Visual regression | M6 evidence exists; pinned baseline + same-runner compare in v1.1.0 | pinned baseline + same-runner comparison reviewed |
| TD-08 | P1 | Hardware verification | open — protocol in `docs/m1-v3-hardware-verification.md` | named real laptop and phone measurements |
| TD-09 | P1 | Evidence growth | open — `renders/` 144 MB | artifact policy, no destructive history changes |
| TD-10 | P1 | Canonical routing | `/` and `/v2/*` remain in the build; removal planned for v1.1.0 | owner decision, route/SEO regression checks |
| TD-11 | P2 | README | done — README documents setup and quality entry points | document setup and quality entry points |
| TD-12 | P2 | Existing lint warnings | done — 0 warnings after S3; keep at 0 | ratchet; no new warnings; remove incrementally |

At each PR document new debt; at each milestone review outstanding items; every three milestones inspect coupling, dependencies, bundle headroom and coverage; before release audit all gates. Never fix unrelated debt within a feature PR simply to hit zero.
