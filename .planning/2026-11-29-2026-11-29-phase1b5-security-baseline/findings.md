# Phase 1B.5 Findings

## Baseline
- Verified `origin/main` = `8e8c107d752573912fd1dc6c237abde145abf61a` (merge of PR #2 after PR #1).
- Created `phase-1b5-security-baseline` from that SHA.
- Local Windows shell has no Node/npm/npx; verification will use a disposable Vercel Sandbox with Node 24.

## Baseline dependency audit (fresh, Node 24 sandbox)
- Node v24.22.3, npm 11.19.1; `npm ci --no-audit --no-fund` exit 0; `npm ls --depth=0` exit 0.
- Installed versions: next 14.2.5, react/react-dom 18.3.1, @types/react 18.3.31, @types/react-dom 18.3.7, typescript 5.5.4, playwright 1.49.1, vitest 2.1.3, zod 3.23.8, postcss via Next 14, Vite/Vitest transitive, tinypool transitive.
- Vercel project `leadpilot` nodeVersion is `24.x` (read via get_project; no settings changed).
- `npm audit --json` exit 1: 10 total — 3 critical, 4 high, 3 moderate:
  - next critical (range <=16.3.0-preview.10, fix to 14.2.35 but 14.x is unsupported per Next support policy; official advisories include patched 16.4.5/16.4.1 fixes)
  - vitest critical, tinypool critical
  - playwright high (<1.55.1, fix 1.65.1), postcss high (<=8.5.22), vite high (<=6.4.3), zod high (<4.6.6, fix 4.6.7 major)
  - @vitest/mocker moderate, esbuild moderate, vite-node moderate
- `npm audit --omit=dev --json` exit 1: 3 total — next critical, postcss high, zod high.
- Next.js support policy: 16.x Active LTS (released 2025-10-21); 15.x Maintenance LTS extended to 2027-01-31; 14.x unsupported. Official GitHub advisories confirm current 16.x patches at 16.4.5/16.4.6.
- npm registry latest at implementation time: next 16.4.6, react/react-dom 19.3.1, @types/react 19.3.3, @types/react-dom 19.3.0, eslint-config-next 16.4.6, playwright 1.65.1, vitest 5.1.2, vite 8.4.0, zod 4.6.7, postcss 8.5.34, tinypool 2.2.0.
- Next 16 migration notes: Node >=20.9, TS >=5.1, React 19 App Router, Turbopack default, async Request APIs, no `next lint`, remove legacy `experimental.instrumentationHook`; repo config only has that obsolete flag plus security headers, so config change is minimal.
- Zod usages are confined to `src/lib/validation.ts` and `src/lib/business-hours.ts` (47 matches); need regression tests before zod@4 migration.

## Decisions
- Upgraded to Next.js 16.4.6 / React 19.3.1 / TypeScript 5.9.3 / Playwright 1.65.1 / Vitest 5.1.2 / Zod 4.6.7. `eslint-config-next` was added at 16.4.6.
- Migrated Next 16 async APIs: `cookies()` is awaited in `src/lib/auth.ts`; five dynamic route handlers across appointments, leads and conversations accept `params: Promise<{ id: string }>` and await it; `tsconfig.json` uses `react-jsx` and includes Next 16 generated types; `next-env.d.ts` references Next 16 route/param types.
- Zod 4 changes: `z.record(z.string(), z.unknown())`, string issue codes (`code: 'custom'`) and `{ message: 'Unknown timezone' }` refine params; schema behavior is covered by `tests/zod-schemas.test.ts` (7 tests).
- No npm overrides were needed. `npm audit` and `npm audit --omit=dev` both exit 0 with 0 vulnerabilities.

## Implementation and verification evidence
- Commits: `b764a27` plan; `9a01ed9` baseline audit + Zod regression tests; `11748f8` framework/tooling upgrade; `018793c` Next 16 migration fixes + regenerated lockfile; `fc60595` Zod 4 migration; `1752402` PostgreSQL booking QA harness; `b48057d` rollback probe date fix; `b23ab60` PostgreSQL notification dedup test; `cf98094` GitHub Actions CI.
- Fresh local verification (portable Node 24.22.3 / npm 11.19.1): `npm ci` 0 (406 packages); `npm run typecheck` 0; `npm test` 0 — 16 files / 109 tests (15 files / 108 passed, 1 file / 1 test skipped because the real-PG notification test is guarded by `QA_POSTGRES_TESTS`); `npm run build` 0 — Next 16.4.6, 57 static pages; `npm audit` 0; `npm audit --omit=dev` 0.
- SQLite booking QA: `QA_BASE=http://localhost:3100 npm run qa:booking` 0 — 88 PASS, 0 fail.
- PostgreSQL runtime: disposable local PostgreSQL 15.19 server, database `leadpilot`, real `db/schema.postgres.sql`; `DATABASE_URL=<local> npm run qa:booking:postgres` 0 — 95 PASS, 0 fail, including forced-failure rollback via trigger injection, concurrency, replay, durations, PATCH guards and ordinary-reply classification. Guarded `QA_POSTGRES_TESTS=1 npx vitest run tests/postgres-notifications.test.ts` 0 — 1 PASS on real PostgreSQL.
- CI workflow `.github/workflows/ci.yml`: PRs targeting `main` and pushes to `main`; Node 24; npm cache; Playwright `--with-deps`; typecheck, unit tests, build, SQLite booking QA, mobile QA, PostgreSQL booking QA, PostgreSQL notification test and audits. Live GitHub Actions results are pending PR #3.
- Turbopack emits two non-failing warnings about dynamic filesystem access in `src/lib/db.ts`; build still exits 0. No behavior change was made for these warnings.
- No production database, credentials, environment variables, email, WhatsApp, payment integration or Vercel deployment was touched.
