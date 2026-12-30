# Brightdesk repository facts

Facts read from each repository's `main` branch through the GitHub API on 29 December 2026, about 4:30 am Australia/Sydney (17:30 UTC); the Pages and Planner rows on 30 December 2026, about 9:30 am Sydney; the Sheets row on 30 December 2026, about 9:30 pm Sydney. Responsibilities and boundaries are in [REPOSITORY_HANDOFF_MAP.md](REPOSITORY_HANDOFF_MAP.md); this page holds only values that were read from files.

- **Verified:** every value in the table, at the commit shown.
- **Unknown:** whether each repository builds, installs or runs. Nothing here is test or installer evidence.
- A dash means that the file or setting does not exist at the repository root.
- To check whether a row is stale, compare its commit with `git ls-remote https://github.com/conz20/<repository> refs/heads/main`. Re-read only the rows that differ.

| Repository | Commit | Node | Electron | electron-builder | Rust | Version | Test files | Workflows |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Brightdesk-suite | `6d8fd2f0b585` | 26.14.0 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 75 | 10 |
| Brightdesk-Pages | `5a6bf47cd52e` | 26.14.0 | 45.8.2 | 26.18.1 | - | 0.1.0 | 162 | 19 |
| Brightdesk-Sheets | `8370c2ceac25` | 26.14.0 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 135 | 5 |
| Brightdesk-Decks | `b0432b0bb257` | 26.14.0 | 45.8.2 | 26.18.1 | - | 0.1.0 | 135 | 7 |
| Brightdesk-Notes | `7498d73d83f4` | 26.14.0 | 45.8.2 | 26.18.1 | - | 0.1.0 | 122 | 7 |
| Brightdesk-Database | `485f5e03dd61` | 26.14.0 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 95 | 5 |
| Brightdesk-Forms | `a4241e3896d8` | 26.14.0 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 94 | 5 |
| Brightdesk-AI | `9e865ff0cd54` | 26.14.0 | - | - | 1.100.1 | - | 14 | 6 |
| Brightdesk-Lists | `7565463c24bd` | 26.14.0 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 93 | 7 |
| Brightdesk-Planner | `2e158a42ca9f` | 26.14.0 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 100 | 7 |
| Brightdesk-To-Do | `ed5f03b13bb0` | 26.14.0 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 98 | 7 |
| Brightdesk-Workspace | `043c9e90a887` | 26.14.0 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 99 | 7 |
| Brightdesk-Fonts | `2d6d412f40bc` | 26.14.0 | - | - | - | 0.1.0 | 21 | 5 |
| Brightdesk-Localization | `d8bf9a908f1a` | 26.14.0 | - | - | - | 0.1.0 | 9 | 2 |
| Brightdesk-Engine | `35acba8a3fb4` | - | - | - | 1.100.1 | - | 5 | 2 |
| Brightdesk-Design-System | `9f48464a63ad` | 26.14.0 | - | - | - | 0.1.0 | 9 | 2 |
| Brightdesk-Common-Libs | `215ec46f5ebf` | 26.14.0 | - | - | - | 0.1.0 | 10 | 1 |
| Brightdesk-Common-Actions | `94055fc48cbd` | 26.14.0 | - | - | - | 0.1.0 | 2 | 2 |
| Brightdesk-Developer-Tools | `ab5e6ffe2dad` | 26.14.0 | - | - | - | 0.1.0 | 31 | 2 |
| Brightdesk-Extensions | `eb4791b9d4a7` | 26.14.0 | - | - | - | 0.1.0 | 3 | 1 |
| Brightdesk-Wiki | `dd6cf9747d9a` | 26.14.0 | - | - | - | 0.1.0 | 10 | 1 |
| Brightdesk-Release-Tools | `1d609cd590d6` | 26.13.1 | - | - | - | 0.1.0 | 6 | 1 |
| Brightdesk-Services | `b20f7b640f41` | 26.14.0 | - | - | - | 0.1.0 | 3 | 1 |
| Brightdesk-Type-Preview | `d56232e6689d` | 26.14.0 | - | - | - | 0.1.0 | 12 | 5 |
| Brightdesk-Assets | `7f1cf94e1de6` | 26.15.1 | - | - | - | 0.1.0 | 28 | 12 |
| Brightdesk-Printing | `dc5b2a9942b0` | 26.14.0 | - | - | - | 0.1.0 | 13 | 1 |
| Brightdesk-Voice | `0ad86897f247` | 26.14.0 | - | - | 1.100.1 | 0.1.0 | 30 | 7 |
| Brightdesk-Archives | `afd7f9ff9610` | - | - | - | - | - | 2 | 4 |
| Brightdesk-Resource-Delivery | `fd6d74cd364f` | 26.14.0 | - | - | - | 0.1.0 | 18 | 1 |

Node is `engines.node` in `package.json`. Electron is the locked version from `package-lock.json`. Rust is the channel in `rust-toolchain.toml` (at the root or in `rust/`). Test files are those named `*.test.*` outside `node_modules`; Rust tests are not counted. Workflows are the files in `.github/workflows`.

## Differences from the recorded toolchain

The baseline in the Suite's `AGENTS.md` (23 December 2026) is Node.js 26.14.0, Electron 45.8.2, electron-builder 26.18.1 and Rust 1.100.1.

| Finding | Detail | Action |
| --- | --- | --- |
| Electron | The Suite and all ten products now lock 45.8.2. | Done. The 17 December gap (45.6.0 and 45.6.1) is closed. |
| electron-builder | The Suite and all ten products declare 26.18.1. | Done. |
| Rust | Every repository with a toolchain file uses 1.100.1. Among the ten products, Pages, Decks and Notes have no Rust toolchain file. | None. |
| Node.js | Release-Tools still declares 26.13.1. | Release-Tools [PR #10](https://github.com/conz20/Brightdesk-Release-Tools/pull/10) covers this and is still open. |
| Node.js | Assets declares 26.15.1, set in Assets #91 on 19 December 2026. Every other repository declares 26.14.0. | Not changed here. Confirm whether 26.15.1 is an official LTS release and either move the portfolio to it or bring Assets back to 26.14.0. |
