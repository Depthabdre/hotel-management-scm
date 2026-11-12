# Configuration Identification and Naming Conventions

Version 0.1 — draft, 2026-11-12. Configuration Manager: Abdulhakim Kedir.

## Scope and identification

The controlled academic workflow is staff login, role dashboard and guest check-in. Actual artifacts and absent deliverables are numbered in **ci-inventory.md**, the canonical register replacing the previously proposed CSV filename. The supplied Configuration Identification text provides the existing CI IDs, owners, four statuses, version rules and approval process. Its nine IDs and owners are preserved. The refined SCMP is referenced but has not itself been supplied; verify its rules before approval.

Team: Abel Teferi (ETS0035/15), Project Lead; Abdrehim Misbah (ETS0013/15), Development Lead; Abdulhakim Kedir (ETS0017/15), Configuration Manager; Abdulkerim Adem (ETS0020/15), Requirements and Design Lead; Mesud Melaku (ETS0916/15), Testing and Audit Lead.

CI identifiers use `HMS-<CATEGORY>-<NUMBER>`, starting at 001 per category and remaining unchanged after renames or ownership changes. DOC covers documents; UI covers designs; SRC covers source/styles; DATA covers schema, migrations and fixtures; TEST covers cases/results; CFG covers configuration and dependencies. New IDs continue each category after its existing highest number. Owners report changes; the Configuration Manager verifies paths and recorded revisions after approved merges.

Statuses are Planned (identified, absent), Draft (present, in review), Approved (accepted by team), and Baselined (included in an approved baseline). Compiling code does not make it Approved.

Categories cover requirements, design, source code, database scripts, synthetic fixtures, test cases/results, configuration, user documentation and release records. Existing runtime files are identified by repository-relative path and Git blob/commit; module versions come from package.json rather than invented per-file versions. Missing artifacts are Planned with no assigned released version.

## Naming and version rules

Submission documents use descriptive lowercase hyphenated names under `docs/`. The canonical inventory filename is `docs/ci-inventory.md`. Source retains actual Next.js `src/app/[locale]` route groups, backend `src`, Prisma migration timestamps, framework test paths and case-sensitive imports. Do not rename these into proposed generic PHP/HTML paths or flatten their directories. Preserve lockfile names and dependency versions.

New academic document drafts start at 0.1; the first approved revision is 1.0, then 1.1, 1.2 and subsequent approved revisions. Package versions remain frontend 0.1.0 and backend 1.0.0 until a deliberate version change. Git full commit SHA identifies an immutable configuration. Baseline labels use `BL1`, `BL2`, etc.; a label is published only after explicit team approval. A candidate is not an approved release.

## Repository and change control

Fresh private repository `Depthabdre/hotel-management-scm`, branch `main`; original HMS history remains outside this repository. Review selected files and secret exclusions before commit. Record proposed change, affected CI IDs/paths, validation, reviewer and disposition in a future issue/PR. Changes after BL1 approval require a new commit and review; do not move BL1. The baseline record can be completed in a follow-up commit without retagging the approved candidate.

## Baseline preparation and approval

`docs/initial-project-baseline-record.md` identifies the candidate SHA and links the exact file manifest. The manifest records all files in the candidate (excluding its own checksum entry to avoid self-reference). Approval date, approvers and tag link remain pending. After explicit approval tag the recorded SHA, push and verify `refs/tags/BL1` resolves to that SHA on GitHub. Record approval and verification in a subsequent commit. No test pass, sign-off, owner or tag publication is presumed.
