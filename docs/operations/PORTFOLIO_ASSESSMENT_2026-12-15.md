# Brightdesk portfolio assessment — 15 December 2026

Read-only assessment made by Claude from a cloud session. Every statement below is marked
**Verified** (seen directly in this session) or **Not yet verified**.

## A. Repository inventory

**Verified:** all 29 authorised repositories exist under `conz20`, use `main`, and the session
can push to each. All 29 were cloned and surveyed.

| Visibility | Repositories |
|---|---|
| Public (14) | suite, Pages, Sheets, Decks, Database, Forms, Planner, To-Do, Workspace, Assets, Wiki, Extensions, Developer-Tools, Design-System |
| Private (15) | Notes, Lists, Engine, Common-Libs, Common-Actions, Fonts, Localization, AI, Archives, Printing, Release-Tools, Resource-Delivery, Services, Type-Preview, Voice |

The 8 December record said 13 public / 16 private; one repository has changed visibility since.

Approximate size (tracked files): suite 1,909 · Pages 1,731 · Sheets 1,354 · Decks 386 ·
To-Do 355 · Planner 354 · Forms 339 · Database 337 · Lists 321 · Workspace 298 · Notes 295 ·
all infrastructure repositories under 140.

## B. Architecture (summary)

- **Suite** is an Electron + Vite npm-workspaces monorepo that already contains all ten app
  modules (`apps/*`, `packages/*`) and the release scripts for the 11 targets
  (`dist:<app>:<os>`, `release:verify:*`).
- **Ten app repositories** are each standalone Electron projects with `PRODUCT_SCOPE_LOCK.md`,
  `PROJECT_MEMORY.md` and `AGENTS.md`. They overlap with the suite's `apps/*` copies — the
  source-of-truth direction between them is **not yet verified** and is a priority question.
- **Engine** is Rust (Node-API engine used by the suite's `native:build`).
- **Voice** mixes Node and Rust. All other infrastructure repositories are Node.
- **AI** holds internal agent tooling and the Project #4 automation attempts.

## C. Application status

All ten apps exist as Electron projects with tests. The suite's own records say integration
is done but real-user workflows, accessibility, persistence, installers and cross-platform
behaviour are **not verified**. Per-app maturity was not re-measured in this pass.

## D. Shared infrastructure

Common-Libs (16 open PRs), Design-System, Engine, Fonts, Localization and Common-Actions exist
and are small. Duplication between app repositories and the suite's `apps/*` is the main
suspected duplication; not yet measured.

## E. Existing automation — the most important findings

1. **Private-repo CI is not running. (Verified.)** Every recent GitHub Actions job in private
   repositories (checked: Common-Libs) fails before starting with: *"The job was not started
   because recent account payments have failed or your spending limit needs to be increased."*
   Public repositories run normally (suite CI, quality gate, Rust engine all green on 14 Dec).
2. **Branch and PR sprawl. (Verified.)** About 1,800 branches and 1,700 pull requests across
   the 29 repositories (Pages alone: 310 branches, 297 PRs). Open PRs sampled: suite 67,
   Notes 56, AI 26, Common-Libs 16. There are visible duplicates, e.g. suite #200/#201 (same
   title) and Common-Libs #31/#32, and two `automation/project4-event-forwarder-*` branches in
   almost every repository.
3. **Project #4 cannot be read or updated from Claude cloud sessions. (Verified.)** Projects
   (v2) need GitHub's GraphQL API, which is unavailable there. Board updates must run as a
   GitHub Actions workflow holding an owner-created token secret.
4. **Existing Claude scheduled tasks:** one, already ended (Common-Libs PR #32 check-in).

## F. Priorities

1. Restore a working test signal (see E1) — the cloud session can run tests itself meanwhile.
2. Stop PR growth and consolidate the backlog before adding more PRs.
3. Shared infrastructure, then Notes (owner priority), Pages, Sheets.
4. Release/installer verification for 11 targets × 6 artifacts (66).

## G. Autonomous work configuration

| Layer | What is actually available | Limit |
|---|---|---|
| Cloud development | Claude scheduled tasks start fresh cloud sessions with no computer needed | Each run draws on the Claude Pro usage allowance; runs can stop at a limit |
| Continuous automation | GitHub Actions on **public** repos (free) | Private repos blocked by billing (E1) |
| Automatic recovery | `docs/operations/CHECKPOINT.md` + runbook; every run reads it first and writes it last | Work done since the last saved checkpoint is lost if a run is cut off |

A 10-minute cadence for Claude runs is not realistic on Claude Pro; GitHub Actions on a public
repo can run every 10–15 minutes for free once a token exists.

## H. Implementation roadmap

1. **Unblock** — owner decisions listed in `CHECKPOINT.md`.
2. **Backlog consolidation** — per-repo open-PR report; mark superseded/duplicate PRs.
3. **Toolchain alignment** — finish Node 26.14 / electron-builder 26.18.1 PRs already open.
4. **Shared infrastructure** — Common-Libs, Design-System, Engine.
5. **Notes** (OneNote workflow reference; NoteCraft licence review first).
6. **Pages**, then **Sheets** (GridCraft licence review first).
7. **Release verification** — build each target on public-repo runners; checksums; install,
   upgrade and uninstall tests.
8. **Project #4 sync** — one public-repo workflow, 50 mutations per run, verified read-back.

## I. Access and security audit

**Verified problem:** the Claude GitHub connection can also reach `conz20/AI-Feature-Hider`,
which is outside the 29. Access is therefore **not** technically restricted to Brightdesk.
Claude enforces the 29-repository allowlist itself (see the runbook), but the reliable fix is
for the owner to remove that repository from the Claude GitHub App's repository selection.
The local `gh` CLI token in this environment is invalid; GitHub access works through the
session's git proxy and the REST API.
