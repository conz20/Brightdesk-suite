# Electron version review, 17 December 2026

**Status: on 17 December 2026 the owner approved 45.8.0 on condition that the installers build with it. On 18 December the owner approved merging, and it is on main in all ten products. The Suite followed on the same day. Installer results are in the checkpoint.**

The owner's approved baseline is Electron 45.6.0. Pages uses it. The Suite and the other nine products already pin 45.6.1, which the owner has not approved.

## Update, 1 January 2027: 45.8.3

All eleven programs move to Electron 45.8.3, and to Rust 1.101.0, so that they share one version of each.

- npm published Electron 45.8.3 on 30 December 2026 (29 December in its [release notes](https://releases.electronjs.org/release/v45.8.3)). It is a stable release of the same Electron 45 line: Chromium stays at 156.0.8078.159 and Node.js at 24.24.0, with Chromium fixes backported.
- Its notes list no breaking changes. `protocol.registerSource()` no longer follows `asar` links that point outside the served root, and Linux packages leave out `libvulkan.so.1` and `ffmpeg.zip`.
- Rust 1.101.0 was released on 24 December 2026 ([release list](https://blog.rust-lang.org/releases/)).
- Each repository's own tests and installer builds check the move on Windows, macOS and Linux.

## Update, 23 December 2026: 45.8.2

All eleven programs move to Electron 45.8.2, so that they share one version. Pages and Notes went first.

- npm published it on 18 December 2026. It is a stable release of the same Electron 45 line.
- The official notes of [45.8.1](https://github.com/electron/electron/releases/tag/v45.8.1) and [45.8.2](https://github.com/electron/electron/releases/tag/v45.8.2) list only newer Chromium versions: 156.0.8078.157, then 156.0.8078.159. Node.js stays at 24.24.0.
- On Linux x64, the full tests, the licence check and the security audit pass with it for Lists, Planner, To Do, Workspace and the Suite, and each opened in it. Windows, macOS and the installers are checked by each repository's own builds.

## Recommendation of 17 December 2026

**Approve Electron 45.8.0 for all eleven programs, and move them together.** It is the only version tested here that contains Chromium 156.0.8078.149, and every program opened in it without errors.

Two conditions before the move:

1. Read the official 45.8.0 release notes. They could not be read during this review. npm published this version on 16 December 2026, only hours before the review.
2. The full tests and the installer builds pass on Windows, macOS and Linux with it.

If 45.8.0 turns out to have a problem, the second choice is 45.7.0. There is no reason to choose 45.6.2 over 45.7.0, and going back to 45.6.0 would remove fixes that ten programs already have.

## Comparison

| Version | On npm (UTC) | Chromium | Node.js | What changed | Opened without errors |
| --- | --- | --- | --- | --- | --- |
| 45.6.0 (approved) | 2 Dec | 156.0.8078.114 | 24.23.0 | Baseline | 11 of 11 |
| 45.6.1 (ten programs) | 3 Dec | 156.0.8078.129 | 24.23.0 | Newer Chromium; fixes brought in from ANGLE, Chromium, Dawn, dxc, leveldb, Skia and V8 | 11 of 11 |
| 45.6.2 | 8 Dec | 156.0.8078.129 | 24.23.0 | Windows: Ctrl+C in detached child processes; faster loading of cached scripts | 11 of 11 |
| 45.7.0 | 9 Dec | 156.0.8078.129 | 24.23.0 | Fixes brought in from ANGLE, Chromium, Dawn, icu, Skia, V8 and WebRTC | 11 of 11 |
| 45.8.0 | 16 Dec | 156.0.8078.149 | 24.24.0 | Release notes not read | 11 of 11 |

Electron 46 is a prerelease, so it was not considered.

## Security

- Google's Extended Stable update of 8 December, Chrome 156.0.8078.149, lists 25 security fixes, some of them critical. Of the versions above, only 45.8.0 contains that Chromium version.
- Electron sometimes brings single fixes into an older Chromium version. 45.6.1 and 45.7.0 did this, but their notes do not name the vulnerabilities. So this review does not claim which of the 25 fixes the older versions lack.
- CVE-2026-125350, which was used in real attacks, was fixed in Chromium 156.0.8078.96. All five versions are newer than that.

## Compatibility and dependencies

- All five belong to Electron 45. The notes that could be read (45.6.1, 45.6.2, 45.7.0) list no breaking changes.
- No Brightdesk program has an installed npm package that must be compiled for one Electron version.
- The `electron` package has the same dependencies and Node.js requirement in 45.6.1 and 45.8.0.
- electron-builder 26.18.1 does not need to change for any of them. Packaging with the newer versions has not been tried.

## How it was tested

Each program was opened in each version on Linux with a virtual screen: 55 runs. The test accepted the terms, opened every workspace and recorded errors from the main process, the page and the console. There were none.

Not tested: Windows, macOS, installers, updating from an older version, printing, and long editing sessions. Pages was tested from the branch that became commit `7d2f3ee`.

## If the owner approves

Change these together in every program: `package.json`, the lockfile, third-party notices, version tests and documentation. Then update the baseline in `AGENTS.md`. Publish only after the full tests pass.

## Sources

- https://releases.electronjs.org/release/v45.6.1
- https://releases.electronjs.org/release/v45.6.2
- https://releases.electronjs.org/release/v45.7.0
- https://github.com/electron/electron/releases/tag/v45.8.0 (the stored copy had no notes)
- https://chromereleases.googleblog.com/2026/12/extended-stable-update-for-desktop_01679392821.html
- npm registry, package `electron`, read on 17 December 2026 (Sydney)
- Chromium versions: reported by each running copy of Electron
