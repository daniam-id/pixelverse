# PIXELVERSE

An original handcrafted HD-2D interactive portfolio world. The approved hybrid experience is /v3/; historical comparison routes / and /v2/ remain available.

## Local setup
Use Node 24 and the lockfile (`npm ci`). Run `npm run dev` for development or `npm run build && npm run serve` for static export. Install Chromium with `npx playwright install chromium` (use --with-deps on Linux if needed).

## Quality
Read [AGENTS.md](AGENTS.md), [constitution](docs/constitution.md), [architecture](docs/architecture.md), [art direction](docs/visual-identity.md), [quality gates](docs/quality-gates.md), and [PQF operations](docs/pqf-operations.md). Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run e2e`, `npm run pqf:test` and `npm run perf`. The latter rebuilds on the current commit and measures V3; `npm run perf:legacy` is the original V1 comparator. Full golden comparison is in CI. See docs/quality-gates.md for commands and caveats.
