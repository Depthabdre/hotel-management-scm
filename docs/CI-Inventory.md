# CI Inventory

Version 0.1 — provisional submission, 2026-11-12. Academic scope: login, dashboard and guest check-in.

Original inventory and refined SCMP are unavailable. `SCM-Pnn` identifiers are provisional additions, not replacements for existing CI IDs. Reconcile and retain original matching IDs and owners when supplied. Abdulhakim Kedir is the Configuration Manager; artifact ownership is pending team confirmation. Planned items are absent, not baselined. Directory groups resolve to exact individual paths in `releases/BL1-files.sha256`.

| No. | CI ID | Item | Actual / proposed path | Version identification | Status | Owner |
|---|---|---|---|---|---|---|
| 1 | SCM-P01 | CI inventory | `docs/CI-Inventory.md` | 0.1 | Draft | Pending team confirmation |
| 2 | SCM-P02 | Identification and naming | `docs/Configuration-Identification-and-Naming-Conventions.md` | 0.1 | Draft | Pending team confirmation |
| 3 | SCM-P03 | BL1 record | `docs/Initial-Project-Baseline-Record.md` | 0.1 | Candidate / approval pending | Pending team confirmation |
| 4 | SCM-P04 | Requirements / original PRD | `docs/Requirements.md` | — | Planned — not found | Pending team confirmation |
| 5 | SCM-P05 | Design diagram | `docs/Scope-Design.md` | 0.1 | Reconstructed draft | Pending team confirmation |
| 6 | SCM-P06 | Frontend runtime | `src/frontend/src/; src/frontend/messages/; src/frontend/public/` | package 0.1.0 | Selected / review pending | Pending team confirmation |
| 7 | SCM-P07 | Backend runtime / API docs | `src/backend/src/; src/backend/webapp/; src/backend/assets/` | package 1.0.0 | Selected / seed sanitized | Pending team confirmation |
| 8 | SCM-P08 | Schema and migration scripts | `src/backend/prisma/; src/backend/prisma.config.ts` | Git commit + migration directory IDs | Selected | Pending team confirmation |
| 9 | SCM-P09 | Synthetic sample data | `src/backend/src/prisma/seed.ts` | Git commit | Sanitized fixture | Pending team confirmation |
| 10 | SCM-P10 | Backend test cases / mocks | `src/backend/test/; src/backend/jest.config.js` | Git commit | Existing / execution pending | Pending team confirmation |
| 11 | SCM-P11 | Browser test cases | `src/frontend/e2e/; src/frontend/playwright.config.ts` | Git commit | Existing / execution pending | Pending team confirmation |
| 12 | SCM-P12 | Test plan and report | `tests/Test-Plan.md; tests/Verification-Report.md` | 0.1 | Draft / see actual results | Pending team confirmation |
| 13 | SCM-P13 | Manifests / locked dependencies | `src/backend/package.json; src/backend/pnpm-lock.yaml; src/frontend/package.json; src/frontend/pnpm-lock.yaml` | backend 1.0.0; frontend 0.1.0 | Selected | Pending team confirmation |
| 14 | SCM-P14 | Build / tool / local environment configuration | `src/compose.yaml; src/.prettierrc; src/backend/ and src/frontend/ root config files; .gitignore` | Git commit | Safe templates; credentials excluded | Pending team confirmation |
| 15 | SCM-P15 | User / setup documentation | `README.md; docs/User-Guide.md; docs/Artifact-Inspection.md` | 0.1 | New draft | Pending team confirmation |
| 16 | SCM-P16 | Release manifest / metadata | `releases/BL1-files.sha256; releases/README.md` | BL1 candidate | Approval pending | Pending team confirmation |
| 17 | SCM-P17 | Refined SCMP supplied input | `docs/SCMP.md` | — | Planned — input unavailable | Pending team confirmation |
| 18 | SCM-P18 | Original configuration identification supplied input | `docs/Original-Configuration-Identification.md` | — | Planned — input unavailable | Pending team confirmation |
