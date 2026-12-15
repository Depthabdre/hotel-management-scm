# SCM Tool Identification and Demonstration

**Hotel Management System**

Software Configuration Management · Group report · December 15, 2026

| Team member | Project role |
| --- | --- |
| Abel Teferi | Project Lead |
| Abdrehim Misbah | Development Lead |
| Abdulhakim Kedir | Configuration Manager |
| Abdulkerim Adem | Requirements and Design Lead |
| Mesud Melaku | Testing and Audit Lead |
| Zeal Tesfaye | Release Documentation Lead |

## Contents

1. [Introduction](#1-introduction)
2. [Scope and method](#2-scope-and-method)
3. [Tool comparison](#3-tool-comparison)
4. [Practical findings](#4-practical-findings)
5. [Discussion and lessons learned](#5-discussion-and-lessons-learned)
6. [Conclusion](#6-conclusion)
7. [References](#7-references)

## 1. Introduction

A front desk employee needs reliable instructions to run the hotel check-in system. When those instructions change, how can a reviewer tell which version entered the project, what else changed and whether the resulting package is ready to share? We followed the setup guide from the configuration inventory through a merged pull request to a local release rehearsal.

The project covers staff login, the role dashboard and guest check-in. We evaluated each tool against three questions. What record does it produce? What can a reviewer verify from that record? How much extra work would it introduce for our six-person team?

## 2. Scope and method

The assignment identifies six software configuration management (SCM) activities. We examine Control in two parts. Change management records the decision to proceed. Configuration control governs how the authorized edits enter the shared project. This gives seven comparisons, each covering three tools.

The analysis follows NASA’s guidance on managing configuration items, recording changes and assessing conformance [1]. The tables describe available capabilities and their trade-offs. The practical findings come from the project records and the checks described in Section 4. The evidence snapshot is dated December 15, 2026.

## 3. Tool comparison

### 3.1 Planning

**Who owns the work, and what must happen before a baseline can be approved?**

The SCM plan assigns responsibilities. A planning tool turns those responsibilities into dated tasks, with a named owner and a visible dependency for each review.

| Tool | Application to the hotel project | Limitation |
| --- | --- | --- |
| [Jira](https://support.atlassian.com/jira-software-cloud/docs/create-or-remove-dependencies-on-your-timeline/) [2] | Show the dependency between completing the CI inventory and reviewing BL1 on a timeline. | The team must maintain dependency links as dates change. |
| [GitHub Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects) [3] | Place the inventory review, setup change and verification work on a board beside their issues and pull requests. | A board needs explicit fields for baseline, owner and due date. |
| [Azure Boards](https://learn.microsoft.com/en-us/azure/devops/boards/plans/review-team-plans) [4] | Use Delivery Plans to compare the frontend and backend work scheduled for each iteration. | Setting up teams and iterations adds work for one six-person group. |

We recommend GitHub Projects for weekly coordination. The existing SCM plan remains the authority for who can approve a baseline. A board card can link that decision to the evidence required for review.

### 3.2 Configuration identification

**Which item is under control, and which version are we inspecting?**

A configuration item (CI) is an artifact the team has chosen to manage. Its identifier should survive a rename or revision. A version reference then tells a reviewer exactly which contents to retrieve.

| Tool | Application to the hotel project | Limitation |
| --- | --- | --- |
| [Git](https://git-scm.com/docs/gitrevisions) [5] | Combine a commit hash with README.md to retrieve the setup guide as it existed at a specific revision. | The team must maintain the link between file paths and permanent CI identifiers. |
| [Apache Subversion](https://svnbook.red-bean.com/en/1.6/svn-book.pdf#page=28) [6] | Pair a repository path with a global revision number to recover the guide and its surrounding project tree. | The global number advances when unrelated files change. |
| [Perforce Helix Core](https://help.perforce.com/helix-core/server-apps/cmdref/current/content/CmdRef/filespecs.html) [7] | Use a depot path and file revision to identify one mockup, or a changelist to identify a coordinated update. | The depot and changelist workflow would require a separate system for this project. |

Git fits the existing register. HMS-DOC-003 names the setup guide throughout its life. The expression d761304:README.md selects its contents immediately after the setup change merged.

### 3.3 Change management

**Should a proposed change go ahead?**

A change request should capture the problem, affected items, expected benefit, risk and acceptance criteria. The decision record should also identify who approved, deferred or rejected the request and why.

| Tool | Application to the hotel project | Limitation |
| --- | --- | --- |
| [GitHub Issues](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms) [8] | Use an issue form with required fields for the CI identifier, current behavior and expected outcome. | The team must record the decision and reviewer explicitly. |
| [Jira Service Management](https://support.atlassian.com/jira-service-management-cloud/docs/what-is-the-change-management-workflow-in-service-projects) [9] | Route a higher-risk change through assessment, approval and implementation stages. | A formal service workflow takes more configuration than a small documentation change warrants. |
| [GitLab Issues](https://docs.gitlab.com/user/project/description_templates/) [10] | Standardize requests with a description template and use labels, assignees and milestones for triage. | Using a separate tracker would split the request from the GitHub review discussion. |

We recommend a GitHub issue form. For example, a proposed change to the missing-ID message should identify HMS-SRC-002 and HMS-TEST-001. The acceptance criterion is that the front desk sees a clear explanation and the reservation stays confirmed. This is an illustrative request.

### 3.4 Configuration control

**How does the team ensure that only the intended edits reach the shared branch?**

After a decision, the developer makes the change on a branch. Reviewers compare the diff with the agreed scope, inspect the checks and decide whether the proposed revision can merge.

| Tool | Application to the hotel project | Limitation |
| --- | --- | --- |
| [GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) [11] | Require pull requests, approving reviews and successful checks on a protected main branch. | Opening a pull request alone leaves those rules unenforced unless the repository is configured for them. |
| [GitLab](https://docs.gitlab.com/user/project/repository/branches/protected/) [12] | Set separate permissions for merging and pushing to protected branches. | Direct push permissions need careful configuration to preserve review requirements. |
| [Bitbucket Cloud](https://support.atlassian.com/bitbucket-cloud/docs/suggest-or-require-checks-before-a-merge/) [13] | Check approval counts and build results before a pull request merges. | Enforcement options depend on the workspace plan. |

GitHub is the practical choice because the project already uses pull requests. PR #1 provides a concrete scope check. Its three commits changed the setup guide, and the merge diff shows only README.md.

### 3.5 Configuration status accounting

**Which changes have landed, and which items are still awaiting acceptance?**

A status record ties the item, revision, decision and verification result to a point in time. A merged change can still belong to a baseline awaiting approval.

| Tool | Application to the hotel project | Limitation |
| --- | --- | --- |
| [GitHub CLI](https://cli.github.com/manual/gh_pr_list) [14] | Query pull request numbers, states, merge dates and head branches for a repeatable status summary. | The output needs to be matched to CI IDs and baseline decisions. |
| [Azure Boards](https://learn.microsoft.com/en-us/azure/devops/boards/queries/query-faqs) [15] | Use work item queries to list unresolved verification tasks by state and owner. | Query accuracy depends on consistent work item updates. |
| [GitLab Issue Boards](https://docs.gitlab.com/user/project/issue_board/) [16] | Group requests by labels or milestones to show what awaits review or testing. | Board columns only reflect the statuses the team records. |

We used GitHub CLI alongside the CI inventory. On December 15, 2026, PR #1 had merged, PR #2 remained open and BL1 awaited approval. Each record answers a different question about readiness.

### 3.6 Configuration auditing

**Does the candidate contain the expected artifacts, and do they meet the agreed requirements?**

A physical configuration audit checks the delivered items against their records. A functional audit examines evidence that the system satisfies its requirements. Each needs a clearly identified revision.

| Tool | Application to the hotel project | Limitation |
| --- | --- | --- |
| [Shasum](https://perldoc.perl.org/shasum) [17] | Check the SHA-256 digest of each archived file against the candidate manifest. | A matching digest establishes byte equality for a listed file. Extra files and application behavior require separate checks. |
| [Jenkins](https://www.jenkins.io/doc/book/pipeline/pipeline-as-code/) [18] | Fingerprint build artifacts to trace which downstream builds consumed each version. | The relevant jobs must be configured to record fingerprints. |
| [GitHub Actions](https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations) [19] | Generate artifact attestations that associate a build output with its source and workflow. | A reviewer must verify the attestation and examine functional test results separately. |

Shasum was sufficient for the recorded file check. We recommend attaching automated check-in test results to the same revision in GitHub Actions. That would let an auditor compare the requirement, the implementation and the observed result.

### 3.7 Release management

**What exact revision can another person retrieve and run?**

A release associates a named version with selected source, relevant files and notes explaining what changed. The responsible team member should be able to reproduce the package from its recorded revision.

| Tool | Application to the hotel project | Limitation |
| --- | --- | --- |
| [GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases) [20] | Publish release notes and downloadable files for a Git tag. GitHub also provides source archives. | A source archive still requires installation instructions and runtime dependencies. |
| [GitLab Releases](https://docs.gitlab.com/user/project/releases/) [21] | Associate a tag with release notes, assets and a release job in a pipeline. | A separate GitLab pipeline would duplicate some of this project’s existing repository workflow. |
| [Octopus Deploy](https://octopus.com/docs/best-practices/deployments/releases-and-deployments) [22] | Capture a deployment process and package versions in a release snapshot for deployment to multiple environments. | The team would need to configure packages, environments and deployment steps. |

GitHub Releases fits the planned course releases. A release entry can point to the approved revision, describe the supported check-in workflow and disclose any pending checks. The local packaging exercise below illustrates the step before publication.

## 4. Practical findings

### 4.1 Tracing the setup guide

The CI inventory assigns HMS-DOC-003 to the README. In PR #1, commit 99dd37d listed the required software and ports. Commit 9ee8b9e separated database, API and frontend startup. Commit 827eff2 clarified how to use synthetic data for the check-in demonstration.

The command git diff --name-status d761304^1 d761304 compared the merge with the previous state of main. Its only result was M README.md. This confirms the scope of the integrated change. It also explains why the check-in test documentation in PR #2 must be tracked separately.

[Configuration item inventory](https://github.com/Depthabdre/hotel-management-scm/blob/51cb2eb41ca00684c62c97ac69a774fdcb295445/docs/ci-inventory.md) · [PR #1 · Setup guide](https://github.com/Depthabdre/hotel-management-scm/pull/1/files) · [PR #2 · Check-in test cases](https://github.com/Depthabdre/hotel-management-scm/pull/2)

### 4.2 Checking the baseline candidate

The BL1 record identifies candidate commit 51cb2eb. We extracted that revision with git archive and checked each listed file with shasum -a 256 -c against releases/BL1-files.sha256. All 568 checksummed entries matched. The manifest excludes its own checksum.

The candidate predates the README merge. Checking the updated guide against the older manifest would flag a legitimate edit. This is why the baseline record includes the exact revision. The verification report records successful type checks and a backend build. Database integration and browser workflow checks remained outstanding.

[BL1 candidate record](https://github.com/Depthabdre/hotel-management-scm/blob/ab3ca16b1fa70ed6e41d03a8a2bdaf4f2e669391/docs/initial-project-baseline-record.md) · [SHA-256 manifest](https://github.com/Depthabdre/hotel-management-scm/blob/51cb2eb41ca00684c62c97ac69a774fdcb295445/releases/BL1-files.sha256) · [Verification report](https://github.com/Depthabdre/hotel-management-scm/blob/51cb2eb41ca00684c62c97ac69a774fdcb295445/tests/verification-report.md)

### 4.3 Packaging a reproducible snapshot

In a temporary clone, we created the annotated tag demo-v0.1 at d761304. We verified its target, generated a source ZIP with git archive and tested the archive with unzip -tq. The archive passed its integrity check.

The rehearsal produced a retrievable snapshot of the merged setup instructions. The tag and package stayed local. At the time of verification, the project had no published GitHub release. A future release decision should also consider the outstanding functional checks.

[Project releases](https://github.com/Depthabdre/hotel-management-scm/releases)

## 5. Discussion and lessons learned

The most useful link in the review was the one between the inventory and the merge. The inventory identified the guide and its owner. The pull request explained the edits. The merge comparison established exactly which file entered main.

The audit exposed a second distinction. All 568 recorded file checks could pass while the browser workflow remained untested. For guest check-in, the team would still need to demonstrate that a confirmed reservation becomes checked in, the room becomes occupied and a folio opens. A separate rejection case should verify what happens when the guest has no ID.

For the next change, the team should record the CI identifier in the issue, link the issue in the pull request and attach the test result to the reviewed commit. This would give the configuration manager a short, verifiable path from the request to a release decision.

## 6. Conclusion

Git and GitHub already provide the project’s revision history and change records. The most useful additions are a structured request form, an owner and due date for each review, and automated verification tied to a commit. Together with the existing inventory and checksum manifest, these records would let the team explain what changed, what was verified and what remains to be approved.

## 7. References

1. [NASA Software Engineering Handbook, A.08. Software Configuration Management](https://swehb.nasa.gov/spaces/SWEHBVD/pages/133235384/A.08%2BSoftware%2BConfiguration%2BManagement)
2. [Jira — planning](https://support.atlassian.com/jira-software-cloud/docs/create-or-remove-dependencies-on-your-timeline/)
3. [GitHub Projects — planning](https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects)
4. [Azure Boards — planning](https://learn.microsoft.com/en-us/azure/devops/boards/plans/review-team-plans)
5. [Git — configuration identification](https://git-scm.com/docs/gitrevisions)
6. [Apache Subversion — configuration identification](https://svnbook.red-bean.com/en/1.6/svn-book.pdf#page=28)
7. [Perforce Helix Core — configuration identification](https://help.perforce.com/helix-core/server-apps/cmdref/current/content/CmdRef/filespecs.html)
8. [GitHub Issues — change management](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms)
9. [Jira Service Management — change management](https://support.atlassian.com/jira-service-management-cloud/docs/what-is-the-change-management-workflow-in-service-projects)
10. [GitLab Issues — change management](https://docs.gitlab.com/user/project/description_templates/)
11. [GitHub — configuration control](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
12. [GitLab — configuration control](https://docs.gitlab.com/user/project/repository/branches/protected/)
13. [Bitbucket Cloud — configuration control](https://support.atlassian.com/bitbucket-cloud/docs/suggest-or-require-checks-before-a-merge/)
14. [GitHub CLI — configuration status accounting](https://cli.github.com/manual/gh_pr_list)
15. [Azure Boards — configuration status accounting](https://learn.microsoft.com/en-us/azure/devops/boards/queries/query-faqs)
16. [GitLab Issue Boards — configuration status accounting](https://docs.gitlab.com/user/project/issue_board/)
17. [Shasum — configuration auditing](https://perldoc.perl.org/shasum)
18. [Jenkins — configuration auditing](https://www.jenkins.io/doc/book/pipeline/pipeline-as-code/)
19. [GitHub Actions — configuration auditing](https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations)
20. [GitHub Releases — release management](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases)
21. [GitLab Releases — release management](https://docs.gitlab.com/user/project/releases/)
22. [Octopus Deploy — release management](https://octopus.com/docs/best-practices/deployments/releases-and-deployments)
