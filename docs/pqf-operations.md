# PQF 1.0 operations

## Rollout and ownership
PQF 1.0 is the governance + measurement layer: `docs/constitution.md`, `AGENTS.md`, `docs/architecture.md`, the normative gate matrix in `docs/quality-gates.md`, the single structural budget source `scripts/pqf/budgets.json` (150/100/70 draw calls, 400k/250k/150k triangles, 120 textures, 600 KiB JS, 30 MiB runtime assets), the pure checks in `scripts/pqf/core.mjs` with `tests/pqf/core.test.mjs` (`npm run pqf:test`), and the PR template `.github/pull_request_template.md`.

**v1.0.x (in the repo now):** docs, budgets, core checks and tests, PR template, `.pqf/` ignore. **v1.1.0 (not yet):** the measurement harness (`measure.mjs`), the pinned baseline manifest (`tests/baselines/manifest.json`), the visual comparator (`compare.mjs`), the PR CI workflow (`.github/workflows/quality.yml`), required status checks and branch rules. Until then, run the gates manually on every PR and record the results in the PR body.

Once CI is demonstrated stable, Adam can approve enabling required status checks and branch rules: PR only, no force push/deletion, reset stale approvals, resolve reviews, owner-approved emergency bypass. GitHub settings and real hardware evidence remain pending until actually verified. Tag accepted releases only after approval.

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
| TD-03 | P0 | One V3 structural budget configuration | `scripts/pqf/budgets.json` added (S6); consumers migrated in v1.1.0 | tests consume shared config; legacy limits explicitly separate |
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
