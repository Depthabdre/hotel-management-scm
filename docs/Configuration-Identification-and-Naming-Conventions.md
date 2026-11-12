# Configuration Identification and Naming Conventions

Version 0.1 — draft, 2026-11-12. Configuration Manager: Abdulhakim Kedir.

## Scope and identification

The controlled academic workflow is staff login, role dashboard and guest check-in. Actual artifacts and absent deliverables are numbered in **CI-Inventory.md**. Original Configuration Identification and refined SCMP inputs have not been supplied locally; their IDs, owners and rules must be reconciled before approval. Provisional `SCM-Pnn` IDs must not overwrite existing IDs. Ownership awaits team confirmation.

Categories cover requirements, design, source code, database scripts, synthetic fixtures, test cases/results, configuration, user documentation and release records. Existing runtime files are identified by repository-relative path and Git blob/commit; module versions come from package.json rather than invented per-file versions. Missing artifacts are Planned with no assigned released version.

## Naming and version rules

Submission documents use descriptive hyphenated names under `docs/`. The canonical inventory filename is `docs/CI-Inventory.md`. Source retains actual Next.js `src/app/[locale]` route groups, backend `src`, Prisma migration timestamps, framework test paths and case-sensitive imports. Do not rename these into proposed generic PHP/HTML paths or flatten their directories. Preserve lockfile names and dependency versions.

New academic document drafts start at 0.1; substantive approved revisions increment the document version. Package versions remain frontend 0.1.0 and backend 1.0.0 until a deliberate version change. Git full commit SHA identifies an immutable configuration. Baseline labels use `BL1`, `BL2`, etc.; a label is published only after explicit team approval. A candidate is not an approved release.

## Repository and change control

Fresh private repository `Depthabdre/hotel-management-scm`, branch `main`; original HMS history remains outside this repository. Review selected files and secret exclusions before commit. Record proposed change, affected CI IDs/paths, validation, reviewer and disposition in a future issue/PR. Changes after BL1 approval require a new commit and review; do not move BL1. The baseline record can be completed in a follow-up commit without retagging the approved candidate.

## Baseline preparation and approval

`docs/Initial-Project-Baseline-Record.md` identifies the candidate SHA and links the exact file manifest. The manifest records all files in the candidate (excluding its own checksum entry to avoid self-reference). Approval date, approvers and tag link remain pending. After explicit approval tag the recorded SHA, push and verify `refs/tags/BL1` resolves to that SHA on GitHub. Record approval and verification in a subsequent commit. No test pass, sign-off, owner or tag publication is presumed.
