# Scoped test plan — v0.1

Tests remain under framework paths; no relocation required.

| Case | Expected result | Existing evidence |
|---|---|---|
| Invalid/valid staff login | Invalid credentials rejected; seeded staff reaches dashboard | `src/frontend/e2e/01-auth.spec.ts`, backend auth test directory |
| Role dashboard | Authenticated role data returned; unauthorized access refused | `src/backend/test/dashboard/get-dashboard.spec.ts` |
| Confirmed reservation with ID | Check-in records stay, occupies room and opens folio | `src/backend/test/reservations/check-in-reservation.spec.ts` |
| Pending reservation / missing ID / wrong role | Check-in rejected | Same backend check-in spec |
| Interactive workflow | Verify guest, capture ID, complete check-in | `src/frontend/e2e/04-checkin-checkout.spec.ts`, lifecycle specs |

For integration tests create a separate disposable `hms_scm_test` database, copy backend `.env.test.example` to `.env.test`, and migrate it with `pnpm test:db:migrate`. Never run against a shared database. Then `pnpm test -- test/auth test/dashboard test/reservations/check-in-reservation.spec.ts`. Browser tests require both applications, seeded fixtures and `pnpm exec playwright install chromium`; run from frontend: `pnpm exec playwright test e2e/01-auth.spec.ts e2e/04-checkin-checkout.spec.ts`. Existing suites may contain broader cases outside academic scope.

Record actual execution in Verification-Report.md; test presence does not imply passing execution.
