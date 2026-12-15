# Hotel Management System — SCM assignment

[Public academic repository](https://github.com/Depthabdre/hotel-management-scm)

Academic scope: staff login → role dashboard → guest check-in. Configuration Manager: **Abdulhakim Kedir**. BL1 is pending team approval.

## Submission documents

- [SCM Tool Identification and Demonstration — Group Report](docs/scm-tool-identification-and-demo.md)
- [CI Inventory](docs/ci-inventory.md)
- [Configuration Identification and Naming Conventions](docs/configuration-identification-and-naming-conventions.md)
- [Initial Project Baseline Record](docs/initial-project-baseline-record.md)

The supplied Configuration Identification text has been reconciled: existing nine CI IDs and owners are retained, actual paths corrected, and discovered artifacts added. The refined SCMP file/text remains unavailable (the second supplied response repeated the identification document); `docs/scmp.pdf` is Planned. Confirm the SCMP before baseline approval.

## Implementation and layout

`src/frontend` is Next.js **16.2.9**, React **18.3.1**, TypeScript, Tailwind and next-intl. `src/backend` is Express **5.2.1**, TypeScript and Prisma **7.8.x** with PostgreSQL 16. Package versions are preserved, including backend 1.0.0 and frontend 0.1.0. Node >=22.12 and pnpm 10.28.1 are the backend's declared prerequisites.

Framework directories stay intact inside each package. Backend `test/` and frontend `e2e/` remain in their configured locations; root `tests/` holds the test plan and verification report. `releases/` holds release metadata. Additional source modules remain because the app entry point imports their routers, dashboards depend on shared services, and TypeScript builds the package as a whole. They are supporting implementation, not additional assessed workflows.

See [artifact inspection](docs/artifact-inspection.md) for exact entry points and exclusions, [test plan](tests/check-in-test-cases.md), and [user guide](docs/user-guide.md).

## Local setup

### Prerequisites

Install Node.js 22.12 or later, pnpm 10.28.1, and Docker with Compose. Use a disposable local database. The Compose file binds PostgreSQL to `127.0.0.1:5434`, while the backend and frontend use ports `4000` and `3001` respectively. Free those ports before starting the project.

### Start the database and API

From the repository root, start PostgreSQL, then check its container status:

```sh
docker compose -f src/compose.yaml up -d
docker compose -f src/compose.yaml ps
```

Once PostgreSQL is running, configure the API, apply migrations, and seed the local database:

```sh
cd src/backend
cp .env.example .env
```

Check that `DATABASE_URL` in `.env` points to the local `hms_scm` database on port `5434`. Replace the JWT placeholders with local random values, then run:

```sh
pnpm install --frozen-lockfile
pnpm exec prisma migrate deploy
pnpm exec prisma generate
pnpm exec prisma db seed
pnpm exec ts-node-dev --respawn --transpile-only src/server.ts
```

### Start the web app

In a second terminal opened at the repository root:

```sh
cd src/frontend
cp .env.example .env.local
pnpm install --frozen-lockfile
pnpm dev
```

### Open the check-in demo

1. Open http://localhost:3001/en/login and sign in as `frontdesk@hotel.local` with the local fixture password `password123`.
2. From the front desk dashboard, follow the [check-in walkthrough](docs/user-guide.md). Use a confirmed reservation, an available room, and a synthetic guest with an ID type, code, and uploaded ID URL.
3. Configure Cloudinary in the local backend `.env` if you need to upload a synthetic ID image. The example placeholders cannot upload files. Keep real guest records out of the repository.

Keep `NEXT_PUBLIC_API_URL=http://localhost:4000` so the browser connects to the local Express API. SMTP and Telegram are only needed for their respective workflows, and this demo does not require a payment integration.

## Reproducibility

Use committed package lockfiles. No `.env`, database dumps, original history, installed dependencies, generated outputs or captured browser reports are tracked. See `tests/verification-report.md` for checks and limitations. BL1 will point to the candidate commit in the baseline record only after explicit team approval.
