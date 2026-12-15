# Brightdesk agent checkpoint

Durable checkpoint for Brightdesk development agents. The primary copy is GitHub issue conz20/Brightdesk-suite#207; this file mirrors it on main. Every run reads both first, resumes unfinished work, and updates both at the end. If a run cannot write to #207, it updates this file and says so here.

_Last updated: 15 Dec 2026, ~15:05 Sydney (interactive cloud session). #207 was last edited ~14:34 Sydney and is older than this file for the items marked **(new)**._

## Working rules (owner instructions, 15 Dec 2026)
- Only the 29 allowlisted `conz20/Brightdesk-*` repositories. Never touch AI-Feature-Hider, Hide-Gemini-in-Google-Workspace or any other repo.
- Verified changes go directly to `main` (`git -c push.negotiate=true push origin HEAD:main`). Open a PR only where branch rules require one (Pages). Merge your own PR once every required check passes; never merge or close a PR another run created without the owner's OK.
- No `--no-verify`, force-push, history rewrites or paid security products. Verify every published commit on remote main before recording it.
- **One agent at a time (new).** On 15 Dec 2026 two agents worked the same list at once (this cloud session and another run, probably local Claude Code). The owner chose the cloud session to continue. Before starting a task, fetch main in the target repo and skip anything another run published in the last hour.

## Completed (verified on remote main)
| Repo | Commit | Change |
| --- | --- | --- |
| Suite | c55b713, 17a90b6, 4af80d7, 48362cb, ca53c33 | runtime check reads engines.node; shell-free build-app; archiver-utils glob override; README |
| All 10 products | Pages aa1a242 (PR #313), Sheets 4df649d, Decks 56a0752, Notes f79b255, Database 9de795a, Forms 60ca951, Lists f7d9a05+040d9d0, Planner 3ddd17d, To-Do f9194ad, Workspace 46c806a | shell-free build-app + `tests/build-app-invocation.test.js` (3 tests) |
| Pages / Notes | 290e979 (PR #314), 47299e2, 72d4692 | CI workflow fixes; Notes moved to Node 26.14.0 |
| Common-Libs / Notes | 215ec46 / a51b677 | conic-gradient angle stops; Notes page-tree module |
| Sheets, Decks, Database, Forms, Notes **(new)** | bcc1326, 2f030ef, 51370de, b392564, ea5b159 | `.gitignore` with `/node_modules/` (published by the other run, 14:35 Sydney) |
| Suite **(new)** | d570eaa | product links refreshed to all ten current mains |

Planner, To-Do, Workspace and Lists already ignored `/node_modules/`.

## Open, waiting on the owner
- **Pages PR #315 (new)**: adds `.gitignore` (`/node_modules/`) + README note. Created by the other run, so not merged by the cloud session. At ~15:00 Sydney: Project, README freshness and archive-sync checks passed; "Check Brightdesk Pages" still running.
- Pages maintenance workflow tests Suite from branch `ci/github-hosted-runners-independent-of-macbook` (Node 24.22.2); point it at `main` or update that branch.
- Licence choice (MIT vs Brightdesk Freeware), "Save as PDF" and NoteCraft's location are undecided: do not change.
- Private repos (Notes, Lists, others) cannot run GitHub Actions until the account billing/spending limit is fixed. Agents never change billing.

## Decision: suite build-time npm advisories (new)
`npm@11 audit` (all deps) on suite main d570eaa: 10 moderate, 0 high/critical; `--omit=dev`: 0. All 10 are one advisory, glob <=14.0.5 (GHSA-c6wh-w8c3-cv3g, absolute `ignore` pattern bypassed when root/cwd contains braces), via glob 7.2.3 in `@electron/asar` 3.4.1 and `rimraf` 2.6.3 (temp -> electron-winstaller), all under electron-builder 26.18.1.
- No patched glob 7.x exists (fixed in 14.0.6+ / 15.0.5). Both consumers use the callback API (`promisify(glob.glob)`, `glob(p, opts, cb)`) that glob 9+ removed, so an override would break packaging.
- npm's suggested fix is a downgrade to electron-builder 25.1.8: rejected.
- Not reachable: electron-builder packs asar via `createPackageFromStreams` (no glob); `@electron/universal` calls `createPackageWithOptions` with `{ unpack }` only; rimraf passes `{ nosort, silent }`. None passes `ignore`.
- **Accepted for now.** Revisit when electron-builder 27 is stable (27.0.0-alpha.17 uses `@electron/asar` 4.3.4 -> glob ^14.0.2). Do not chase with overrides.

## Unfinished work
None uncommitted.

## Next development tasks (prioritised)
1. Pages PR #315: merge once the owner OKs it (or a run that created it merges it).
2. Failing tests/checks on main in every repo (Step 2.4). Install with `ELECTRON_SKIP_BINARY_DOWNLOAD=1 npx -y npm@11 ci --engine-strict=false` before running `npm test`; the three build-app tests fail without an install.
3. Open PRs (about 267 across 16 repos): review, finish useful ones, list duplicates. Known superseded: Common-Libs #31, #32, Notes #90.
4. Pages features and bugs: create, edit, save, reopen, import, export, crash recovery.
5. Installers (11 targets x 6 packages): build and test on GitHub runners for public repos.
6. Shared-library consolidation plan; supporting repos; docs and Wiki.

## Toolchain notes for cloud runs (verified 15 Dec 2026)
- **GitHub access (new):** `gh` CLI token (GH_TOKEN) is invalid in cloud runs. The GitHub connector can read issues/PRs but gets 403 on issue comments, so #207 cannot be updated from cloud runs until the owner grants it issue write access. git works through the session proxy, but only for repos attached to the session (`add_repo` with push access); unattached repos give 403 on push even when public.
- **Node:** cloud runner has Node 22.23.5; Node 26.14.0 is not downloadable. Node 26.14.0 validation = GitHub Actions "Brightdesk Suite CI".
- **README freshness:** any push changing non-`.md` files must also change root `README.md`. Suite `tests/readme-document-boundaries.test.js` forbids `/licen[cs]|security|vulnerabilit|MIT/i` in README.md (also matches `--omit`).
- **Semgrep CE (free):** `pip install --break-system-packages semgrep`; rules from `git clone --depth 1 https://github.com/semgrep/semgrep-rules`; semgrep.dev registry blocked.
- **npm audit:** `npx -y npm@11 audit` (add `--omit=dev` for production only).
- **Gitleaks:** not installable in cloud runs; use Semgrep `generic/secrets`.
- **Semgrep Guardian / paid scanners:** never reinstall or require.
