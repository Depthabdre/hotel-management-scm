# Scoped test plan — v0.1

Tests remain under framework paths; no relocation required.

| Case | Expected result | Existing evidence |
|---|---|---|
| Invalid/valid staff login | Invalid credentials rejected; seeded staff reaches dashboard | `src/frontend/e2e/01-auth.spec.ts`, backend auth test directory |
| Role dashboard | Authenticated role data returned; unauthorized access refused | `src/backend/test/dashboard/get-dashboard.spec.ts` |
| Confirmed reservation with ID | Check-in records stay, occupies room and opens folio | `src/backend/test/reservations/check-in-reservation.spec.ts` |
| Pending reservation / missing ID / wrong role | Check-in rejected | Same backend check-in spec |
| Interactive workflow | Verify guest, capture ID, complete check-in | `src/frontend/e2e/04-checkin-checkout.spec.ts`, lifecycle specs |

## Successful check-in walkthrough

1. Sign in with the synthetic front desk account and confirm that its role dashboard loads.
2. Select a confirmed reservation for an available room. Verify that the synthetic guest has an ID type, ID code, and uploaded ID URL. Follow the [user guide](../docs/user-guide.md) when an upload is needed.
3. Complete the check-in. Verify that the reservation is `CHECKED_IN`, the room is `OCCUPIED`, and the folio is `OPEN`.
4. Record the commit SHA, execution date, result, and any test output in the [verification report](verification-report.md).

## Check-in rejection cases

The existing [reservation integration suite](../src/backend/test/reservations/check-in-reservation.spec.ts) covers these API responses:

| Condition | Expected response |
|---|---|
| No authentication | `401` |
| Housekeeping role attempts check-in | `403` |
| Reservation is pending | `409 INVALID_STATUS_TRANSITION` |
| Confirmed reservation has a guest without ID | `400 ID_REQUIRED` |
| Another stay already occupies the room | `409 ROOM_NOT_AVAILABLE`. The reservation remains `CONFIRMED`. |
| Reservation is already checked in | `409 INVALID_STATUS_TRANSITION` |

## Running the suites

For integration tests create a separate disposable `hms_scm_test` database, copy backend `.env.test.example` to `.env.test`, and migrate it with `pnpm test:db:migrate`. Never run against a shared database. Then `pnpm test -- test/auth test/dashboard test/reservations/check-in-reservation.spec.ts`. Browser tests require both applications, seeded fixtures and `pnpm exec playwright install chromium`; run from frontend: `pnpm exec playwright test e2e/01-auth.spec.ts e2e/04-checkin-checkout.spec.ts`. Existing suites may contain broader cases outside academic scope.

Record actual execution in verification-report.md; test presence does not imply passing execution.
