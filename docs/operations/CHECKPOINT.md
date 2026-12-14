# Brightdesk agent checkpoint

Durable checkpoint for the scheduled Brightdesk development agent. The primary copy is GitHub issue conz20/Brightdesk-suite#207; this file mirrors it on main. Scheduled runs read both first, resume unfinished work, and update both at the end.

_Last updated: 15 Dec 2026, ~08:30 Sydney (scheduled run)._

## Working rules (owner instructions, 15 Dec 2026)
- Verified changes are published directly to `main` (`git -c push.negotiate=true push origin HEAD:main`). A PR is opened only if branch protection rejects the push.
- Only the 29 allowlisted `conz20/Brightdesk-*` repositories. No paid security products. No `--no-verify`, force-push or history rewrites.
- Verify every published commit on remote main (`git ls-remote` / `gh api`) before recording it here.

## Completed (verified on remote main)
| Repo | Commit | Change | Verification |
| --- | --- | --- | --- |
| Brightdesk-suite | c55b713 | fix(runtime): read required Node version only from engines.node | node:test 348/348, vitest 2/2 |
| Brightdesk-suite | 17a90b6 | fix(build): run electron-builder without a shell in build-app (Semgrep spawn-shell-true) | node:test 351/351 |
| Brightdesk-suite | 48362cb | fix(deps): override archiver-utils glob to patched 15.0.5 (GHSA-c6wh-w8c3-cv3g) | node:test 353/353; `npm audit --omit=dev` 0 |
| Brightdesk-Common-Libs | 215ec46 | fix(gradient): accept angle colour-stop positions in conic gradients | `node --test` 109/109 (was 107/108); 2 tests fail without the fix |
| Brightdesk-Notes | a51b677 | fix(notes): add the page-tree module the page-tree test requires | `npm test` 199 pass, 0 fail, 2 skipped (was MODULE_NOT_FOUND) |

Suite baseline on main at 498ce67 (this run): node:test 368/368, vitest 2/2.

Superseded open PRs (same change now on main; the owner can close them): Common-Libs #31 and #32, Notes #90.

## Unfinished work
None. No uncommitted patches.

## Next development tasks
1. **Brightdesk-Lists: lockfile out of sync.** `npm@11 ci` fails: `lock file's electron@45.6.0 does not satisfy electron@45.6.1`. Regenerate the lockfile with npm 11 (not npm 10), then fix the 2 failing tests: `manifest, lockfile and CI use the current stable and security-fixed dependencies` and `release preflight treats all ten approved apps as release-ready implementations`. Check Lists PRs first.
2. **Brightdesk-Fonts: stale catalogue assertion.** `test/font-catalogue.test.mjs:633` "tracks the first five pinned Google Fonts families..." expects fontCount 5 / fileCount 10; the catalogue now has 8 / 13. Confirm the three extra families are intentional and verified (pins, licences, hashes) before updating the test; if they are not, fix the catalogue instead. Check Fonts PRs first.
3. **Brightdesk-Notes: production advisories.** `npm@11 audit --omit=dev`: 8 moderate (fast-xml-parser <=5.12.0, glob <=14.0.5, uuid <11.1.1). Look for non-downgrading upgrades or targeted overrides (as done in Suite 48362cb); Dependabot PR #67 (mammoth) may cover part of it.
4. Suite Semgrep ERROR triage is done: `spawn-shell-true` in build-native.js, verify-local-release.js and setup/bootstrap-dev.js uses fixed arguments only; `insecure-innerhtml`/`insecure-document-method` at src/app.js:467 and :885 are false positives (inputs go through safeHtml's allowlist).
5. Continue across the other allowlisted repos. Test status on main this run: Localization 54/54, AI 215/215, Printing 144/144, Release-Tools 41/41, Resource-Delivery 129/129, Services 43/43, Type-Preview 60/60, Voice 110/110, Common-Actions 19/19 all pass. Engine and Archives have no npm test (Engine is Rust: run `cargo test`). Repos in the allowlist that this cloud session cannot reach yet: Pages, Sheets, Decks, Database, Forms, Planner, To-Do, Workspace, Design-System, Developer-Tools, Extensions, Wiki, Assets (they are not in the session's GitHub repository scope; Pages/Sheets/etc. exist only as folders inside Brightdesk-suite here).

## Toolchain notes for cloud runs (verified 15 Dec 2026)
- **Node:** cloud runner has Node 22.23.5; Node 26.14.0 is not downloadable. Install with npm 11: `ELECTRON_SKIP_BINARY_DOWNLOAD=1 npx -y npm@11 ci --engine-strict=false`, test with `npm test --engine-strict=false`. Plain npm 10 reports a false lockfile mismatch. State the Node version in commit messages.
- **Semgrep CE (free):** `pip install --break-system-packages semgrep`; rules via `git clone --depth 1 https://github.com/semgrep/semgrep-rules`; `semgrep scan --metrics=off --oss-only --disable-version-check --config <rules>/javascript --config <rules>/typescript --config <rules>/generic/secrets ...`. The semgrep.dev registry is blocked.
- **npm audit:** `npx -y npm@11 audit --omit=dev` works.
- **Gitleaks:** not installable in cloud runs (GitHub release downloads and proxy.golang.org blocked). Semgrep `generic/secrets` covers secrets meanwhile. Owner option: allow `proxy.golang.org` or `objects.githubusercontent.com` in claude.ai Settings > Capabilities.
- **AUTOMATION_RUNBOOK.md:** not on Suite main; it exists only in open PR #205 (ops/autonomous-operations), whose PR-only wording is superseded by the 15 Dec owner instructions above.
- **Rails QA hook (`/rails-cto-qa`):** irrelevant to these Node/Electron repos; recorded once, never retried.
- **Semgrep Guardian / paid scanners:** never reinstall or require.
