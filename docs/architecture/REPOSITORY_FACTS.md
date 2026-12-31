# Brightdesk repository facts

Facts read from each repository's `main` branch through the GitHub API on 1 January 2027, about 2:45 am Australia/Sydney (15:45 UTC on 31 December), after the move to Node.js 26.15.1 and the seven new kinds of English. Responsibilities and boundaries are in [REPOSITORY_HANDOFF_MAP.md](REPOSITORY_HANDOFF_MAP.md); this page holds only values that were read from files.

- **Verified:** every value in the table, at the commit shown.
- **Unknown:** whether each repository builds, installs or runs. Nothing here is test or installer evidence.
- A dash means that the file or setting does not exist at the repository root.
- To check whether a row is stale, compare its commit with `git ls-remote https://github.com/conz20/<repository> refs/heads/main`. Re-read only the rows that differ.

| Repository | Commit | Node | Electron | electron-builder | Rust | Version | Test files | Workflows |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Brightdesk-suite | `5851525d6937` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 76 | 10 |
| Brightdesk-Pages | `151bcafd333a` | 26.15.1 | 45.8.2 | 26.18.1 | - | 0.1.0 | 175 | 19 |
| Brightdesk-Sheets | `69c0752704bc` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 140 | 5 |
| Brightdesk-Decks | `036196db1c25` | 26.15.1 | 45.8.2 | 26.18.1 | - | 0.1.0 | 149 | 7 |
| Brightdesk-Notes | `4b68348942ec` | 26.15.1 | 45.8.2 | 26.18.1 | - | 0.1.0 | 130 | 7 |
| Brightdesk-Database | `ae286b9e367d` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 105 | 5 |
| Brightdesk-Forms | `a82eedb7240b` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 101 | 5 |
| Brightdesk-AI | `49c9bbff5872` | 26.15.1 | - | - | 1.100.1 | - | 14 | 6 |
| Brightdesk-Lists | `f22341a31191` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 100 | 7 |
| Brightdesk-Planner | `1c6aea1bca5a` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 109 | 7 |
| Brightdesk-To-Do | `751eab19cbd7` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 106 | 7 |
| Brightdesk-Workspace | `043ab7427e35` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 109 | 7 |
| Brightdesk-Fonts | `3e3e20618b6c` | 26.15.1 | - | - | - | 0.1.0 | 21 | 5 |
| Brightdesk-Localization | `dcf86a7d49a2` | 26.15.1 | - | - | - | 0.1.0 | 9 | 2 |
| Brightdesk-Engine | `45f38b6576b7` | - | - | - | 1.100.1 | - | 6 | 3 |
| Brightdesk-Design-System | `bd517ddaa431` | 26.15.1 | - | - | - | 0.1.0 | 9 | 2 |
| Brightdesk-Common-Libs | `0fe86ce6a89d` | 26.15.1 | - | - | - | 0.1.0 | 11 | 1 |
| Brightdesk-Common-Actions | `e4d5b2fadcef` | 26.15.1 | - | - | - | 0.1.0 | 3 | 2 |
| Brightdesk-Developer-Tools | `408b29237c5e` | 26.15.1 | - | - | - | 0.1.0 | 31 | 2 |
| Brightdesk-Extensions | `4e4b2cd7dfcd` | 26.15.1 | - | - | - | 0.1.0 | 3 | 1 |
| Brightdesk-Wiki | `f7c711551869` | 26.15.1 | - | - | - | 0.1.0 | 10 | 1 |
| Brightdesk-Release-Tools | `ef918cff5fce` | 26.15.1 | - | - | - | 0.1.0 | 7 | 1 |
| Brightdesk-Services | `3475dbe4b0ed` | 26.15.1 | - | - | - | 0.1.0 | 5 | 1 |
| Brightdesk-Type-Preview | `d9517ec5a950` | 26.15.1 | - | - | - | 0.1.0 | 12 | 5 |
| Brightdesk-Assets | `a2b149b9ed53` | 26.15.1 | - | - | - | 0.1.0 | 29 | 13 |
| Brightdesk-Printing | `e89ae9e9737d` | 26.15.1 | - | - | - | 0.1.0 | 14 | 1 |
| Brightdesk-Voice | `807174286dfa` | 26.15.1 | - | - | 1.100.1 | 0.1.0 | 31 | 8 |
| Brightdesk-Archives | `7144b7f0e6c8` | - | - | - | - | - | 2 | 4 |
| Brightdesk-Resource-Delivery | `127b3879fe9c` | 26.15.1 | - | - | - | 0.1.0 | 19 | 1 |

Node is `engines.node` in `package.json`. Electron is the locked version from `package-lock.json`. Rust is the channel in `rust-toolchain.toml` (at the root or in `rust/`). Test files are those named `*.test.*` outside `node_modules`; Rust tests are not counted. Workflows are the files in `.github/workflows`.

## Differences from the recorded toolchain

The baseline in the Suite's `AGENTS.md` (23 December 2026) is Node.js 26.15.1, Electron 45.8.2, electron-builder 26.18.1 and Rust 1.100.1.

| Finding | Detail | Action |
| --- | --- | --- |
| Electron | The Suite and all ten products now lock 45.8.2. | Done. The 17 December gap (45.6.0 and 45.6.1) is closed. |
| electron-builder | The Suite and all ten products declare 26.18.1. | Done. |
| Rust | Every repository with a toolchain file uses 1.100.1. Among the ten products, Pages, Decks and Notes have no Rust toolchain file. | None. |
| Node.js | The owner approved moving every repository to 26.15.1. All 27 repositories with a `package.json` now declare it, including all ten products, the Suite, AI ([#83](https://github.com/conz20/Brightdesk-AI/pull/83)) and Wiki ([#50](https://github.com/conz20/Brightdesk-Wiki/pull/50)). Engine and Archives have no `package.json`; Archives pins 26.15.1 in `.node-version` ([#58](https://github.com/conz20/Brightdesk-Archives/pull/58)). The Wiki's Cloudflare `NODE_VERSION` is 26.15.1 for Production and Preview. | Done. Release-Tools #10 (the older 26.14.0 change) was closed. |
