# Brightdesk automation checkpoint

Last updated: 2026-12-15 (run 0 — initial assessment). Read `AUTOMATION_RUNBOOK.md` first.

## Current state

- Assessment complete: `PORTFOLIO_ASSESSMENT_2026-12-15.md`.
- No task in progress.

## Blocked — needs owner (asked once; do not ask again)

1. **Private-repo GitHub Actions blocked by billing.** Jobs never start ("recent account
   payments have failed or your spending limit needs to be increased"). Claude will not touch
   billing. Owner options: fix the payment/spending setting, wait for the monthly free-minutes
   reset, or make selected private repos public. Meanwhile runs test inside the cloud session.
2. **Access is wider than the 29.** The Claude GitHub App can reach `AI-Feature-Hider`.
   Owner fix: remove it from the app's repository selection on GitHub.
3. **Project #4 board sync needs a token.** Owner creates a fine-grained token with
   Projects read/write and saves it as a secret in one public repo; Claude then builds the
   10–15 minute sync workflow there.
4. **Direct push to `main` vs PR-only.** The 15 Dec instructions say push to `main` where
   permitted; the master instructions and earlier records say PRs only, no merges without
   approval. Until the owner says otherwise, runs use PRs.
5. **Backlog of ~1,700 PRs.** Closing duplicates needs owner approval; runs will only label
   and report them.

## Task queue

| # | Task | Repo | Status | Depends on |
|---|---|---|---|---|
| 1 | Per-repo open-PR report: classify duplicate / superseded / still-useful | all 29 | Ready | — |
| 2 | Land toolchain alignment on Notes (existing PRs #89, #91; test-fix #90) — verify tests locally, update PRs | Notes | Ready | — |
| 3 | Resolve duplicate pair Common-Libs #31/#32 — test both, recommend one | Common-Libs | Ready | — |
| 4 | Resolve duplicate pair suite #200/#201 — recommend one | suite | Ready | — |
| 5 | Measure app-repo vs `suite/apps/*` duplication; document source-of-truth direction | suite + 10 apps | Ready | 1 |
| 6 | NoteCraft repository and licence review | Notes | Ready | — |
| 7 | GridCraft repository and licence review | Sheets | Ready | — |
| 8 | Broadcast: locate all existing work and write its status | all 29 | Ready | 1 |
| 9 | Release dry-run: Linux AppImage + DEB for suite on a public runner; checksums | suite | Backlog | owner item 1 not needed (suite is public) |
| 10 | Project #4 sync workflow | public repo | Blocked | owner item 3 |

## Run log

- 2026-12-15 run 0: cloned and surveyed all 29; verified CI billing block, PR sprawl,
  GraphQL limit and access scope. No code changed.
