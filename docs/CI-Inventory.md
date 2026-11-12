# CI Inventory

Revision 0.1 — 2026-11-12. Academic scope: login, dashboard and guest check-in.

The first nine entries retain the supplied register order, CI IDs and owners. Proposed HTML and JSON paths are corrected to the existing Next.js/Express/Prisma implementation. New IDs continue numbering within each category. No artifact has team approval yet. Planned means identified but absent; Draft means present and under review; Approved means team accepted; Baselined means included in an approved baseline. New ownership assignments follow the supplied team roles and await confirmation. The SCMP was referenced by the supplied register but its actual text/file has not been supplied; its former Draft status is corrected to Planned for this repository because the artifact is absent.

Abdulhakim Kedir maintains this canonical `docs/ci-inventory.md`, replacing the proposed `docs/ci-register.csv` path. CI IDs stay fixed across revisions. Source versions below record the initial academic import SHA; subsequent document changes use the new candidate revision identified in the baseline record. Package versions remain backend 1.0.0 and frontend 0.1.0. Exact file membership and file checksums are recorded in `releases/BL1-files.sha256`; directory groups mean all files under those paths in the candidate. Grouped CI contents are identified by a commit containing all listed paths. Missing planned paths are not included in the candidate.

| No. | CI ID | Item | Verified / planned repository path | Version | Owner | Status |
|---|---|---|---|---|---|---|
| 1 | HMS-DOC-002 | Requirements | `docs/requirements.md` | Pending first draft 0.1 | Abdulkerim Adem | Planned |
| 2 | HMS-UI-001 | Login, dashboard and check-in mockups | `docs/ui-mockups.pdf` | Pending first draft 0.1 | Abdulkerim Adem | Planned |
| 3 | HMS-SRC-001 | Next.js login and role dashboard; Express auth and dashboard | `src/frontend/src/app/[locale]/(auth)/login/page.tsx; src/frontend/src/app/[locale]/(dashboard)/dashboard/page.tsx; src/frontend/src/components/auth/; src/frontend/src/components/dashboard/; src/backend/src/routes/auth.routes.ts; src/backend/src/routes/dashboard.routes.ts; corresponding controllers/services` | 8ab973a136251e5c052ed0e93594641a1ac53b85 | Abdrehim Misbah | Draft |
| 4 | HMS-SRC-002 | Guest check-in TSX and Express reservation/guest logic | `src/frontend/src/app/[locale]/(dashboard)/checkin/page.tsx; src/frontend/src/components/checkin/; src/backend/src/routes/reservation.routes.ts; src/backend/src/services/reservation.service.ts; guest routes/controllers/services` | 8ab973a136251e5c052ed0e93594641a1ac53b85 | Abdrehim Misbah | Draft |
| 5 | HMS-SRC-003 | Shared Tailwind stylesheet | `src/frontend/src/app/globals.css` | 8ab973a136251e5c052ed0e93594641a1ac53b85 | Abdrehim Misbah | Draft |
| 6 | HMS-DATA-001 | Synthetic room and guest seed (Prisma, not JSON store) | `src/backend/src/prisma/seed.ts` | 8ab973a136251e5c052ed0e93594641a1ac53b85 | Abdrehim Misbah | Draft |
| 7 | HMS-TEST-001 | Guest check-in test cases and automated tests | `tests/check-in-test-cases.md; src/backend/test/reservations/check-in-reservation.spec.ts; src/frontend/e2e/04-checkin-checkout.spec.ts` | Candidate commit; see baseline record | Mesud Melaku | Draft |
| 8 | HMS-DOC-003 | Project setup and usage | `README.md` | 0.1 | Abdrehim Misbah | Draft |
| 9 | HMS-DOC-001 | Refined SCMP | `docs/scmp.pdf` | Source register lists 0.1; file unavailable | Abdulhakim Kedir | Planned |
| 10 | HMS-DOC-004 | CI Inventory | `docs/ci-inventory.md` | 0.1 | Abdulhakim Kedir | Draft |
| 11 | HMS-DOC-005 | Configuration identification and naming | `docs/configuration-identification-and-naming-conventions.md` | 0.1 | Abdulhakim Kedir | Draft |
| 12 | HMS-DOC-006 | Initial baseline record | `docs/initial-project-baseline-record.md` | 0.1 | Abdulhakim Kedir | Draft |
| 13 | HMS-DOC-007 | Artifact inspection | `docs/artifact-inspection.md` | 0.1 | Abdulhakim Kedir | Draft |
| 14 | HMS-DOC-008 | User guide | `docs/user-guide.md` | 0.1 | Abdrehim Misbah | Draft |
| 15 | HMS-UI-002 | Reconstructed workflow design | `docs/scope-design.md` | 0.1 | Abdulkerim Adem | Draft |
| 16 | HMS-DATA-002 | Prisma database schema | `src/backend/prisma/schema.prisma` | 8ab973a136251e5c052ed0e93594641a1ac53b85 | Abdrehim Misbah | Draft |
| 17 | HMS-DATA-003 | Ordered database migrations and lock | `src/backend/prisma/migrations/` | 8ab973a136251e5c052ed0e93594641a1ac53b85 | Abdrehim Misbah | Draft |
| 18 | HMS-TEST-002 | Login/dashboard tests and supporting fixtures | `src/backend/test/; src/frontend/e2e/ (excluding check-in files assigned HMS-TEST-001)` | 8ab973a136251e5c052ed0e93594641a1ac53b85 | Mesud Melaku | Draft |
| 19 | HMS-TEST-003 | Submission verification report | `tests/verification-report.md` | Candidate commit; see baseline record | Mesud Melaku | Draft |
| 20 | HMS-CFG-001 | Manifests and locked dependencies | `src/backend/package.json; src/backend/pnpm-lock.yaml; src/backend/pnpm-workspace.yaml; src/frontend/package.json; src/frontend/pnpm-lock.yaml; src/frontend/pnpm-workspace.yaml` | 8ab973a136251e5c052ed0e93594641a1ac53b85 | Abdrehim Misbah | Draft |
| 21 | HMS-CFG-002 | Framework, lint, test and build configuration | `src/backend/ root configuration files; src/frontend/ root configuration files; src/.prettierrc` | 8ab973a136251e5c052ed0e93594641a1ac53b85 | Abdrehim Misbah | Draft |
| 22 | HMS-CFG-003 | Safe environment examples, Compose and Git exclusions | `src/backend/.env.example; src/backend/.env.test.example; src/frontend/.env.example; src/compose.yaml; .gitignore` | 8ab973a136251e5c052ed0e93594641a1ac53b85 | Abdulhakim Kedir | Draft |
| 23 | HMS-SRC-004 | Shared runtime dependencies, localization and UI assets | `src/backend/src/; src/backend/webapp/; src/backend/assets/; src/frontend/src/; src/frontend/messages/; src/frontend/public/; src/frontend/scripts/ (excluding files assigned HMS-SRC-001/002/003 and HMS-DATA-001)` | 8ab973a136251e5c052ed0e93594641a1ac53b85 | Abdrehim Misbah | Draft |
| 24 | HMS-CFG-004 | Release manifest and instructions | `releases/BL1-files.sha256; releases/README.md` | Candidate commit; see baseline record | Abdulhakim Kedir | Draft |
