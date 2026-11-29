# Phase 1B.5 Progress

## Session ledger
- Fetched origin; confirmed main merge SHA `8e8c107d752573912fd1dc6c237abde145abf61a`.
- Created branch `phase-1b5-security-baseline` from latest `origin/main`.
- Created Phase 1B.5 plan with 8 phases and wrote baseline audit evidence.
- Added Zod schema regression tests before upgrading Zod.
- Upgraded framework/tooling, applied Next 16 async API migration, regenerated package-lock.json, then migrated schemas to Zod 4.
- Added local PostgreSQL booking QA harness and notification dedup test.
- Added GitHub Actions CI workflow.
- Updated PRODUCTION.md, Phase 1A report and Phase 1B report.

## Verification results
| Command | Exit | Result |
|---|---|---|
| `npm ci --no-audit --no-fund` | 0 | 406 packages (Node 24.22.3 / npm 11.19.1) |
| `npm run typecheck` | 0 | clean |
| `npm test` | 0 | 16 files / 109 tests (15 files / 108 passed, 1 file / 1 test skipped: real-PG notification test guarded by `QA_POSTGRES_TESTS`) |
| `npm run build` | 0 | Next 16.4.6, 57 static pages |
| `npm audit` | 0 | 0 vulnerabilities |
| `npm audit --omit=dev` | 0 | 0 vulnerabilities |
| `QA_BASE=http://localhost:3100 npm run qa:booking` | 0 | 88 PASS / 0 fail |
| `DATABASE_URL=<local-postgres> npm run qa:booking:postgres` | 0 | 95 PASS / 0 fail |
| `QA_POSTGRES_TESTS=1 DATABASE_URL=<local-postgres> npx vitest run tests/postgres-notifications.test.ts` | 0 | 1 PASS |

## Errors encountered
- Next 16 typecheck failed on async `cookies()` in `src/lib/auth.ts`; fixed by awaiting cookies in read/set/clear helpers.
- Next 16 build failed on sync dynamic route params; fixed by awaiting `params` in five handlers across three route files.
- Zod 4 typecheck failed on single-argument `z.record`; fixed with `z.record(z.string(), z.unknown())`.
- Initial PostgreSQL rollback probe landed inside seeded appointment times and returned 409; moved to +7 days and re-verified.
- Vercel Sandbox Amazon Linux lacked `postgresql-server`; installed `postgresql15-server`/`postgresql15` instead.
- Turbopack emitted two non-failing dynamic-filesystem warnings in `src/lib/db.ts`; documented, build exit remains 0.

## Reboot check
- Where am I: Phase 8 (commit/push/PR) after documentation updates.
- Where going: final verification commit, push, PR #3, stop.
- Goal: security baseline, PostgreSQL runtime evidence and CI without production changes.
- Learned: Next 16 async APIs, Zod 4 schema changes, local PostgreSQL QA mechanics.
- Done: framework upgrade, audits, PostgreSQL QA, CI, docs.
- Next: commit docs, full verification at final SHA, push, open PR #3.
