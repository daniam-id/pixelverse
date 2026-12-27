# PQF 1.0 operations

## Rollout and ownership
PQF is isolated from M3; do not merge/rebase M3, alter its preview or change GitHub settings during this PR. Review PQF independently. After M3 lands, reconcile using a dedicated integration branch and extend district scenarios (Kingdom bridge, actual traversal, gate, pavilion inspect, occlusion, hero/mobile). Use candidateOnly: true for new districts before their approved golden baseline exists. Do not replace M3's own tests. Once CI is demonstrated stable, Adam can approve enabling required status checks and branch rules: PR only, no force push/deletion, reset stale approvals, resolve reviews, owner-approved emergency bypass. GitHub settings and real hardware evidence remain pending until actually verified. Tag accepted releases only after approval.

## Verification and review
- Low: scoped check, normal PR review. Medium: independent code review + relevant tests. High: independent code review, fresh visual reviewer and verifier. Critical: full audit, owner approval before merge.
- Reviewer packet: exact candidate SHA, approved baseline commit, spec, nine-category rubric, unedited hero/play/mobile captures, live build, test/metric evidence. Blind reviewer gets no executor score/desired outcome before initial judgement; compare anchored prior district scores after initial scoring.
- Verifier repeats relevant commands against exact SHA; record status PASS/FAIL/PENDING/WAIVED, evidence paths, reviewer identity/date, severity and remaining defects.
- Visual diff flags require review even if intentionally changed. Do not edit golden images or thresholds just to pass. A waiver is an owner-approved PR comment with exact SHA, scenario, justification, expiry and linked follow-up; it never becomes a machine PASS.
- Owner approves milestone and separately approves a baseline manifest update pointing at the accepted immutable commit; initial M2 baseline is already approved. Keep comparator evidence (including per-district scores) and approve only after inspection.
- Automated reports are generated under .pqf/ (ignored). CI retains captures, diffs, metrics and logs 30 days. Keep essential historical scorecards and baseline commit references in Git; avoid adding bulk videos/PNGs on every pass. Don't delete historical evidence or rewrite Git history.

## Hardware
Run docs/m1-v3-hardware-verification.md on named laptop and phone with exact commit. Record browser, GPU/OS, DPR/quality, warm/cold, p95, 60s moving run, district transitions, texture/geometry counts before/after, and 10 minute mobile thermals/stability. No real GPU claim from SwiftShader. Audio listening and human accessibility checks also remain manual.

## Technical debt register
Initial proposed backlog; no issue mutations in the isolated PR. Link issues when authorized; priority, impact, owner, acceptance test and expiry are required.
| ID | Priority | Action | Acceptance |
|---|---|---|---|
| TD-01 | P0 | Canonical V3 measurement; retain legacy comparators | fresh V3 captures and resource checks |
| TD-02 | P0 | Stale artifact detection | mismatched SHA/run ID or missing case fails |
| TD-03 | P0 | One V3 structural budget configuration | tests consume shared config; legacy limits explicitly separate |
| TD-04 | P0 | Bundle headroom | profile lazy chunks; reduce without harming gameplay |
| TD-05 | P1 | V3/V2 runtime dependency | extract shared contract incrementally, prior tests pass |
| TD-06 | P1 | Scene responsibilities | isolated camera/district modules when needed |
| TD-07 | P1 | Visual regression | pinned baseline + same-runner comparison reviewed |
| TD-08 | P1 | Hardware verification | named real laptop and phone measurements |
| TD-09 | P1 | Evidence growth | artifact policy, no destructive history changes |
| TD-10 | P1 | Canonical routing | owner decision, route/SEO regression checks |
| TD-11 | P2 | README | document setup and quality entry points |
| TD-12 | P2 | Existing lint warnings | ratchet; no new warnings; remove incrementally |

At each PR document new debt; at each milestone review outstanding items; every three milestones inspect coupling, dependencies, bundle headroom and coverage; before release audit all gates. Never fix unrelated debt within a feature PR simply to hit zero.
