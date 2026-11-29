# Phase 1B.5 — Security, PostgreSQL Verification and CI Foundation

## Goal
Prepare the integrated LeadPilot main branch for real customer traffic by modernizing framework dependencies, remediating vulnerabilities, verifying the booking runtime on real PostgreSQL, adding automated GitHub Actions CI, and updating production-readiness documentation.

## Starting state
- Verified latest `origin/main`: `8e8c107d752573912fd1dc6c237abde145abf61a`.
- New branch: `phase-1b5-security-baseline` from latest `origin/main`.
- PR #1 and PR #2 are merged; PR #3 must be opened to main and left unmerged.
- No production deployment, credentials, database, email, WhatsApp or payment calls.

## Global constraints
- Work only on `phase-1b5-security-baseline`.
- Do not modify `main` or historical Phase 1A/1B commits.
- Do not merge PR #3, PR #1 or PR #2.
- Do not start Phase 1C appointment lifecycle work.
- Do not use `npm audit fix --force`.
- Windows shell had no system Node/npm; verification used a portable Node 24 install in the temp directory and Vercel Sandbox (Node 24). Never assume a globally installed runtime.
- Never use `pkill -f 'next start'`; kill stale server by PID only.
- QA scripts must point to localhost only.
- PostgreSQL verification must use an isolated disposable database, never production credentials.
- TDD: write failing tests before production changes where behavior changes.

## Phases

### Phase 1: Baseline inspection and dependency audit
**Status:** complete
- Inspect package.json, package-lock.json, npm ls, npm audit --json and npm audit --omit=dev in Node 24 sandbox.
- Record exact before versions and advisory paths; inspect official Next.js support/security guidance.
- Decide target versions for Next.js 16.x Active LTS, React, TypeScript, Playwright, Vite, Vitest, Tinypool, PostCSS and Zod.
- Save evidence to findings.md.

### Phase 2: Framework modernization
**Status:** complete
- Upgrade next/react/react-dom/eslint-config-next/@types/react/@types/react-dom together.
- Inspect migration requirements; preserve App Router, API behavior, auth, DB adapters, hours/timezone logic, booking transactions, conversation flows and UI.
- Commit framework upgrade separately where practical.

### Phase 3: Transitive dependency remediation
**Status:** complete
- Resolve reported advisories individually with compatible upgrades; use overrides only when justified and documented.
- Run npm audit and npm audit --omit=dev; target zero critical/high and document unavoidable findings.
- Add regression tests before any major Zod migration.

### Phase 4: PostgreSQL booking runtime harness
**Status:** complete
- Add isolated disposable PostgreSQL test command `npm run qa:booking:postgres`.
- Use real schema `db/schema.postgres.sql` and actual booking service.
- Cover initialization, success/duration, overlap, race, replay, concurrent offer selections, rollback, failed BEGIN cleanup, notification dedupe, tenant isolation and manual conflicts.
- No SQL-string substitution or production data.

### Phase 5: GitHub Actions CI
**Status:** complete
- Add `.github/workflows/` workflow for PRs to main and pushes to main.
- Use Node 24, dependency cache, Playwright browser deps, isolated SQLite/PostgreSQL services.
- Run npm ci, typecheck, test, build, qa:booking, qa:booking:postgres and qa:mobile.

### Phase 6: Full verification
**Status:** complete
- Clean install and run all required commands in disposable sandbox.
- Record exact exit codes, versions, test counts and any failures by name.
- Verify no production calls or deploys.

### Phase 7: Documentation updates
**Status:** complete
- Update PRODUCTION.md, Phase 1A report and Phase 1B report with integration state, security/CI verification and SQLite vs PostgreSQL vs local sandbox vs GitHub Actions vs production distinctions.
- Do not claim production readiness prematurely.

### Phase 8: Commit, push and PR #3
**Status:** complete
- Commit all task-related source/test/config/lockfile/docs changes in meaningful separate commits.
- Push to origin/phase-1b5-security-baseline and verify local HEAD equals remote.
- Open PR #3 to main with before/after audit and verification counts.
- Verify PR head SHA and changed files through GitHub.
- Stop for independent review; do not merge.

## Next Step
Final verification and documentation commit, push, verify local HEAD equals `origin/phase-1b5-security-baseline`, open PR #3 to `main` with audit before/after and verification counts, then stop for independent review. Do not merge or start Phase 1C.
