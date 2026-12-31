# Brightdesk repository facts

Facts read from each repository's `main` branch through the GitHub API on 31 December 2026, about 10:35 pm Australia/Sydney (11:35 UTC), after the move to Node.js 26.15.1. Responsibilities and boundaries are in [REPOSITORY_HANDOFF_MAP.md](REPOSITORY_HANDOFF_MAP.md); this page holds only values that were read from files.

- **Verified:** every value in the table, at the commit shown.
- **Unknown:** whether each repository builds, installs or runs. Nothing here is test or installer evidence.
- A dash means that the file or setting does not exist at the repository root.
- To check whether a row is stale, compare its commit with `git ls-remote https://github.com/conz20/<repository> refs/heads/main`. Re-read only the rows that differ.

| Repository | Commit | Node | Electron | electron-builder | Rust | Version | Test files | Workflows |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Brightdesk-suite | `1a26776b007a` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 75 | 10 |
| Brightdesk-Pages | `fab1fbe1865f` | 26.14.0 | 45.8.2 | 26.18.1 | - | 0.1.0 | 172 | 19 |
| Brightdesk-Sheets | `261d2ecdda4c` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 138 | 5 |
| Brightdesk-Decks | `65106425bf5c` | 26.15.1 | 45.8.2 | 26.18.1 | - | 0.1.0 | 145 | 7 |
| Brightdesk-Notes | `f5b91ffa4fbe` | 26.15.1 | 45.8.2 | 26.18.1 | - | 0.1.0 | 129 | 7 |
| Brightdesk-Database | `0b02cd258c6b` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 103 | 5 |
| Brightdesk-Forms | `8967e21f7cf3` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 98 | 5 |
| Brightdesk-AI | `edfd0df03fa3` | 26.14.0 | - | - | 1.100.1 | - | 14 | 6 |
| Brightdesk-Lists | `a9e23b09db30` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 98 | 7 |
| Brightdesk-Planner | `50a4c3e9ac76` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 105 | 7 |
| Brightdesk-To-Do | `43886ed39235` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 103 | 7 |
| Brightdesk-Workspace | `3ddcc69dc383` | 26.15.1 | 45.8.2 | 26.18.1 | 1.100.1 | 0.1.0 | 106 | 7 |
| Brightdesk-Fonts | `3e3e20618b6c` | 26.15.1 | - | - | - | 0.1.0 | 21 | 5 |
| Brightdesk-Localization | `5a3b3e7af6d7` | 26.15.1 | - | - | - | 0.1.0 | 9 | 2 |
| Brightdesk-Engine | `45f38b6576b7` | - | - | - | 1.100.1 | - | 6 | 3 |
| Brightdesk-Design-System | `bd517ddaa431` | 26.15.1 | - | - | - | 0.1.0 | 9 | 2 |
| Brightdesk-Common-Libs | `0fe86ce6a89d` | 26.15.1 | - | - | - | 0.1.0 | 11 | 1 |
| Brightdesk-Common-Actions | `e4d5b2fadcef` | 26.15.1 | - | - | - | 0.1.0 | 3 | 2 |
| Brightdesk-Developer-Tools | `408b29237c5e` | 26.15.1 | - | - | - | 0.1.0 | 31 | 2 |
| Brightdesk-Extensions | `4e4b2cd7dfcd` | 26.15.1 | - | - | - | 0.1.0 | 3 | 1 |
| Brightdesk-Wiki | `3e5486545430` | 26.14.0 | - | - | - | 0.1.0 | 10 | 1 |
| Brightdesk-Release-Tools | `ef918cff5fce` | 26.15.1 | - | - | - | 0.1.0 | 7 | 1 |
| Brightdesk-Services | `3475dbe4b0ed` | 26.15.1 | - | - | - | 0.1.0 | 5 | 1 |
| Brightdesk-Type-Preview | `d9517ec5a950` | 26.15.1 | - | - | - | 0.1.0 | 12 | 5 |
| Brightdesk-Assets | `a2b149b9ed53` | 26.15.1 | - | - | - | 0.1.0 | 29 | 13 |
| Brightdesk-Printing | `72241965157c` | 26.15.1 | - | - | - | 0.1.0 | 14 | 1 |
| Brightdesk-Voice | `807174286dfa` | 26.15.1 | - | - | 1.100.1 | 0.1.0 | 31 | 8 |
| Brightdesk-Archives | `6c97f923eac0` | - | - | - | - | - | 2 | 4 |
| Brightdesk-Resource-Delivery | `127b3879fe9c` | 26.15.1 | - | - | - | 0.1.0 | 19 | 1 |

Node is `engines.node` in `package.json`. Electron is the locked version from `package-lock.json`. Rust is the channel in `rust-toolchain.toml` (at the root or in `rust/`). Test files are those named `*.test.*` outside `node_modules`; Rust tests are not counted. Workflows are the files in `.github/workflows`.

## Differences from the recorded toolchain

The baseline in the Suite's `AGENTS.md` (23 December 2026) is Node.js 26.15.1, Electron 45.8.2, electron-builder 26.18.1 and Rust 1.100.1.

| Finding | Detail | Action |
| --- | --- | --- |
| Electron | The Suite and all ten products now lock 45.8.2. | Done. The 17 December gap (45.6.0 and 45.6.1) is closed. |
| electron-builder | The Suite and all ten products declare 26.18.1. | Done. |
| Rust | Every repository with a toolchain file uses 1.100.1. Among the ten products, Pages, Decks and Notes have no Rust toolchain file. | None. |
| Node.js | The owner approved moving every repository to 26.15.1. 24 repositories now declare it in `package.json`, including Release-Tools (was 26.13.1). Engine and Archives have no `package.json`. | Done for these. Release-Tools #10 (the older 26.14.0 change) was closed. |
| Node.js | Pages, AI and Wiki still declare 26.14.0 on `main`. Their changes are open: [Pages #464](https://github.com/conz20/Brightdesk-Pages/pull/464) (cross-product checks re-running), [AI #83](https://github.com/conz20/Brightdesk-AI/pull/83) (waits for private Actions minutes on 1 January) and [Wiki #50](https://github.com/conz20/Brightdesk-Wiki/pull/50) (the Cloudflare preview needs its `NODE_VERSION` setting changed). | Merge each when its checks pass. |
