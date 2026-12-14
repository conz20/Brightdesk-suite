# Brightdesk autonomous development runbook

This file is the standing instruction set for every unattended Claude run on Brightdesk.
A run must read this file and `CHECKPOINT.md` before doing anything else.

## 1. Hard boundary

Work only in these 29 repositories under `conz20`:

Brightdesk-suite, Brightdesk-Pages, Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes,
Brightdesk-Database, Brightdesk-Forms, Brightdesk-AI, Brightdesk-Lists, Brightdesk-Planner,
Brightdesk-To-Do, Brightdesk-Workspace, Brightdesk-Fonts, Brightdesk-Localization,
Brightdesk-Engine, Brightdesk-Design-System, Brightdesk-Common-Libs, Brightdesk-Common-Actions,
Brightdesk-Developer-Tools, Brightdesk-Extensions, Brightdesk-Wiki, Brightdesk-Release-Tools,
Brightdesk-Services, Brightdesk-Type-Preview, Brightdesk-Assets, Brightdesk-Printing,
Brightdesk-Voice, Brightdesk-Archives, Brightdesk-Resource-Delivery.

Before any clone, push or API call, check the target against this list (case-insensitive).
Never read, clone or change any other repository, including AI-Feature-Hider / Hide Gemini.

## 2. Never, without the owner's explicit approval

Merge into `main`, publish a release, force-push, rewrite history, delete a repository or an
important branch, close or delete someone's PR or branch, change billing or account security,
enable paid services, add a new product repository, or expose a secret.

## 3. The run loop (one batch per run)

1. Read `CHECKPOINT.md`. If the previous run left a task `in progress`, resume it first.
2. Pick the first `Ready` task in the queue whose dependencies are done and that is not blocked.
3. Inspect the existing code and the repo's `AGENTS.md`, `PROJECT_MEMORY.md` and README.
4. Make the change on a branch named `claude/<short-task>-<yyyymmdd>`. Prefer updating an
   existing open PR for the same work over opening a new one; never open a duplicate.
5. Run the repo's own tests in the cloud session (`npm ci && npm test`, or `cargo test`).
   GitHub Actions in private repos is currently blocked, so the session's own test run is the
   evidence. Record the exact command and result.
6. Push and open (or update) one PR with a summary, the test evidence and assumptions.
7. Update `CHECKPOINT.md`: what was done, PR link, test result, next task. Commit it to the
   `ops/autonomous-operations` branch so the next run can resume.
8. If time or usage remains, take the next task. Stop cleanly before limits: always leave the
   checkpoint written.

## 4. When something is blocked

Record the exact blocker in `CHECKPOINT.md` under *Blocked — needs owner*, then move to the
next independent task. Do not repeat a question the checkpoint already lists.

## 5. Decisions without asking

For ordinary, reversible engineering choices, pick the safest, most compatible option that
fits existing conventions, note the assumption in the PR, and continue.

## 6. Reporting

Never call something finished, tested or connected unless a command in this run proved it.
Distinguish *verified*, *attempted* and *blocked* in every checkpoint entry.
