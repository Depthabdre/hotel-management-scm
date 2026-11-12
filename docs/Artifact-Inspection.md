# Artifact inspection — 2026-11-12

Inspected local `../horan-hms` working copy, upstream HEAD `c41753b5a898852a301b0d0a90226666e302b063`. Original working tree was clean and has not been edited. This academic repository starts a fresh history.

| Artifact class | Actual evidence / submission location |
|---|---|
| Login | `src/frontend/src/app/[locale]/(auth)/login/page.tsx`, `src/frontend/src/components/auth/LoginForm.tsx`, `src/frontend/src/hooks/useAuthMutations.ts`, `src/backend/src/routes/auth.routes.ts`, corresponding controller/service and auth middleware |
| Dashboard | `src/frontend/src/app/[locale]/(dashboard)/dashboard/page.tsx`, `src/frontend/src/components/dashboard/`, `src/frontend/src/hooks/dashboard/useDashboard.ts`, backend dashboard route/controller/service |
| Guest check-in | `src/frontend/src/app/[locale]/(dashboard)/checkin/page.tsx`, `src/frontend/src/components/checkin/CheckInWizard.tsx`, `steps/VerifyGuestStep.tsx`, `steps/UploadIdStep.tsx`, `steps/CompleteCheckInStep.tsx`; backend reservation and guest route/controller/service, validators, room service, upload provider |
| Requirements | No standalone HMS requirements document found. Source comments reference a PRD but the PRD is absent. Planned in ci-inventory.md. Assignment JPG/PDF retained only in original assignment folder. |
| Design | No standalone UML/design document found. Reconstructed scope diagram in `docs/scope-design.md` is new, not an original approved design. |
| Database | `src/backend/prisma/schema.prisma`, complete ordered migration chain, migration lock, Prisma config |
| Sample data | `src/backend/src/prisma/seed.ts`; guest identities sanitized to synthetic fixtures. No database dump copied. |
| Tests | `src/backend/test/` (Jest/Supertest, includes auth, dashboard and reservation check-in); `src/frontend/e2e/` (Playwright auth and check-in/lifecycle specs) |
| Test reports | Existing original Playwright/Lighthouse outputs found but omitted because they can embed session data. New `tests/verification-report.md` records this submission's checks. |
| Configuration | Package manifests, lockfiles, TS/Next/Jest/Playwright/ESLint configs, generated safe environment examples, academic Compose file |
| User documentation | Original root/backend README exist but are stale. New root README and `docs/user-guide.md` describe actual commands. |

Source selection includes backend and frontend runtime dependency closure, shared libraries, localization, API documentation, PDF worker and referenced UI assets. Server entry point imports ancillary modules (notifications, billing, rooms, reports, housekeeping, public booking), so their code remains to avoid broken imports. No company plans, assistant coverage notes, `context.md`, `context.py`, agent/tool settings, original CI workflows, `.git`, `.env`, build caches, browser traces or operational data were copied.

The original Next `src/app/api` is a separate mock API containing guest-like fixtures and a password-free mock login. It is excluded; the academic UI points directly to Express at port 4000. Changes to the copied seed are privacy sanitization only. No original file was modified.
