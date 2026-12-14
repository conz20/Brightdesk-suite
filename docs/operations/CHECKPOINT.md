# Brightdesk automation checkpoint

Last updated: 2026-12-15 (run 1). Read `AUTOMATION_RUNBOOK.md` first.

## Current state

- Assessment complete: `PORTFOLIO_ASSESSMENT_2026-12-15.md`.
- Task 1 done for the 16 reachable repos: report in draft PR
  [suite #206](https://github.com/conz20/Brightdesk-suite/pull/206) (base `ops/autonomous-operations`),
  file `docs/operations/OPEN_PR_REPORT_2026-12-15.md` on branch `claude/open-pr-report-20261215`.
- No task in progress. Next run: **task 2** (Notes toolchain).

## Blocked — needs owner (asked once; do not ask again)

1. **Private-repo GitHub Actions blocked by billing.** Jobs never start ("recent account
   payments have failed or your spending limit needs to be increased"). Claude will not touch
   billing. Owner options: fix the payment/spending setting, wait for the monthly free-minutes
   reset, or make selected private repos public. Meanwhile runs test inside the cloud session.
   *Re-checked run 1: still blocked — latest Common-Libs and Notes runs (14 Dec) failed with 0 steps.*
2. **Access is wider than the 29.** The Claude GitHub App can reach `AI-Feature-Hider`.
   Owner fix: remove it from the app's repository selection on GitHub.
3. **Project #4 board sync needs a token.** Owner creates a fine-grained token with
   Projects read/write and saves it as a secret in one public repo; Claude then builds the
   10–15 minute sync workflow there. *Run 1: secrets cannot be listed through the session
   proxy (403), so this cannot be confirmed from here; owner should say when it exists.*
4. **Direct push to `main` vs PR-only.** The 15 Dec instructions say push to `main` where
   permitted; the master instructions and earlier records say PRs only, no merges without
   approval. Until the owner says otherwise, runs use PRs.
5. **Backlog of ~1,700 PRs.** Closing duplicates needs owner approval; runs will only label
   and report them. *Run 1: 7 close candidates listed in the report (Lists #14, #21; Notes #10;
   Voice #44; Printing #2; suite #128, #156) — awaiting approval.*
6. **Scheduled task cannot reach 13 of the 29 repos (new, run 1).** HTTP 403 "not enabled for
   this session" for Pages, Sheets, Decks, Database, Forms, Planner, To-Do, Workspace,
   Design-System, Developer-Tools, Extensions, Wiki, Assets. Owner fix: in a claude.ai chat,
   attach all 29 repositories and recreate this scheduled task from that chat.

## Task queue

| # | Task | Repo | Status | Depends on |
|---|---|---|---|---|
| 1 | Per-repo open-PR report: classify duplicate / superseded / still-useful | all 29 | **Verified for 16 repos** (suite #206); 13 repos blocked by owner item 6 | — |
| 1b | Run the same report for the 13 missing repos (`docs/operations/tools/`) | 13 public repos | Blocked | owner item 6 |
| 2 | Land toolchain alignment on Notes (existing PRs #89, #91; test-fix #90; also check older #51) — verify tests locally, update PRs | Notes | **Ready — next** | — |
| 3 | Resolve duplicate pair Common-Libs #31/#32 — test both, recommend one (report: #32 = #31 + test, docs, notices) | Common-Libs | Ready | — |
| 4 | Resolve duplicate pair suite #200/#201 — recommend one (report: #201 is 189 commits / ~120 files, far wider than #200) | suite | Ready | — |
| 4b | Pick one of AI #73/#77 (Project #4 event forwarder) | AI | Backlog | owner item 3 |
| 5 | Measure app-repo vs `suite/apps/*` duplication; document source-of-truth direction | suite + 10 apps | Blocked (only Notes, Lists reachable) | 1, owner item 6 |
| 6 | NoteCraft repository and licence review | Notes | Ready | — |
| 7 | GridCraft repository and licence review | Sheets | Blocked | owner item 6 |
| 8 | Broadcast: locate all existing work and write its status | all 29 | Ready for the 16 reachable | 1 |
| 9 | Release dry-run: Linux AppImage + DEB for suite on a public runner; checksums | suite | Backlog | owner item 1 not needed (suite is public) |
| 10 | Project #4 sync workflow | public repo | Blocked | owner item 3 |

## Run log

- 2026-12-15 run 0: cloned and surveyed all 29; verified CI billing block, PR sprawl,
  GraphQL limit and access scope. No code changed.
- 2026-12-15 run 1: task 1 verified for 16 repos (267 open PRs: 4 dup, 3 superseded, 6 overlap) → suite #206; 13 repos unreachable (owner item 6); CI block re-confirmed. No PR closed or merged.
