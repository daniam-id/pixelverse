# Pixelverse agent instructions (PQF 1.0)

Applies to every change, regardless of agent, model or tool. Read [constitution](docs/constitution.md), [quality gates](docs/quality-gates.md) and the relevant [architecture](docs/architecture.md), [visual identity](docs/visual-identity.md), [design specification](docs/superpowers/specs/2026-12-25-pixelverse-design.md), and [decisions](docs/decisions.md). Constitution takes precedence over conventions; explicit owner decisions are recorded, not silently inferred.

## Before editing
- Check branch, HEAD, working tree, target PR, approved baseline and other in-flight changes. Do not edit another agent's branch, preview, or unrelated files. State scope, acceptance criteria, risk level and tests.
- `/v3/` is the production route (Adventure Mode); `/atlas/` is the static Quick Access Mode; `/` (legacy M1-R root) and `/v2/*` (pipeline experiments) are historical comparators until the owner removes them from the production build (planned for v1.1.0). Reuse existing tools and modules. No engine migration, visual identity change, broad rewrite, new dependencies or budget relaxation without an explicit decision.
- Classify risk: low (docs/typo), medium (isolated fix/UI), high (camera, gameplay, rendering, district, assets), critical (stack, architecture, release, quality policy).

## Implementation and verification
- Prefer small, reversible changes. Keep gameplay logic testable, asset generators deterministic, and per-district resource lifetime explicit. Keep assets original and provenance recorded.
- Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and `npx playwright test` (E2E). For V3 changes run the perf harness on a fresh build; run `npm run pqf:test` when touching `scripts/pqf/`, and `node scripts/measure-bundle.mjs && npm run pqf:bundle` when touching bundles or budgets. CI runs the same gates on every PR in `.github/workflows/quality.yml` (job `quality`). See `docs/quality-gates.md` for exact scope and current exceptions.
- Do not disable or weaken tests, suppress errors, fabricate evidence, change approved baselines automatically, move release gates, approve your own work, or use telemetry from another commit as proof. New warnings need resolution or documented exception.
- Compare affected old districts and new ones with the approved baseline; capture hero AND actual play views, mobile, camera and interaction flows. Teleport/debug shots are diagnostic, not proof of navigation.
- High/critical work requires independent code and fresh visual review plus verifier; reviewer sees rubric, baseline and candidate, not executor score before initial assessment. Record reviewed SHA and unresolved findings. Human owner adjudicates artistically subjective results.
- Record exact commands, outcomes, SHA, browser/renderer/device, artifacts, limitations, and decisions in the PR/report. Mark unmeasured checks PENDING, not PASS. Any waiver must identify owner, scope, reason, expiry and follow-up.
- Never merge, deploy, change repository settings, promote a baseline, or modify someone else's work unless explicitly authorized. Only the owner/authorized maintainer accepts milestones and waivers. Follow the PR template.
