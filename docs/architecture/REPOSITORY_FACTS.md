# Brightdesk repository facts

Facts read from each repository's `main` branch on 17 December 2026 (Australia/Sydney). Responsibilities and boundaries are in [REPOSITORY_HANDOFF_MAP.md](REPOSITORY_HANDOFF_MAP.md); this page holds only values that were read from files.

- **Verified:** every value in the table, at the commit shown. All 29 commits were compared with the remote `main` when the page was written.
- **Unknown:** whether each repository builds, installs or runs. Nothing here is test or installer evidence.
- A dash means that the file or setting does not exist at the repository root.
- To check whether a row is stale, compare its commit with `git ls-remote https://github.com/conz20/<repository> refs/heads/main`. Re-read only the rows that differ.

| Repository | Commit | Node | Electron | electron-builder | Rust | Version | Test files | Workflows |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Brightdesk-suite | `b3bf85afb486` | 26.14.0 | 45.6.1 | 26.18.1 | 1.100.1 | 0.1.0 | 65 | 9 |
| Brightdesk-Pages | `1fc8017da378` | 26.14.0 | 45.6.0 | 26.18.1 | - | 0.1.0 | 88 | 15 |
| Brightdesk-Sheets | `bcc1326bfbf0` | 26.14.0 | 45.6.1 | 26.18.1 | - | 0.1.0 | 57 | 2 |
| Brightdesk-Decks | `866c7444b40e` | 26.14.0 | 45.6.1 | 26.18.1 | - | 0.1.0 | 62 | 4 |
| Brightdesk-Notes | `2f7f1d17ebae` | 26.14.0 | 45.6.1 | 26.18.0 | - | 0.1.0 | 74 | 4 |
| Brightdesk-Database | `e561f5b7bf77` | 26.14.0 | 45.6.1 | 26.18.1 | - | 0.1.0 | 44 | 2 |
| Brightdesk-Forms | `6528cd239188` | 26.14.0 | 45.6.1 | 26.18.1 | - | 0.1.0 | 45 | 2 |
| Brightdesk-AI | `9e865ff0cd54` | 26.14.0 | - | - | 1.100.1 | - | 14 | 6 |
| Brightdesk-Lists | `9be54cda66a9` | 26.14.0 | 45.6.1 | 26.18.1 | 1.100.1 | 0.1.0 | 41 | 4 |
| Brightdesk-Planner | `8366dce50a96` | 26.14.0 | 45.6.1 | 26.18.1 | 1.100.1 | 0.1.0 | 49 | 4 |
| Brightdesk-To-Do | `f9194ad126d2` | 26.14.0 | 45.6.1 | 26.18.1 | 1.100.1 | 0.1.0 | 48 | 4 |
| Brightdesk-Workspace | `940bbb57db83` | 26.14.0 | 45.6.1 | 26.18.1 | 1.100.1 | 0.1.0 | 45 | 4 |
| Brightdesk-Fonts | `830636ee6291` | 26.14.0 | - | - | - | 0.1.0 | 17 | 2 |
| Brightdesk-Localization | `fbc1d47c58d5` | 26.14.0 | - | - | - | 0.1.0 | 5 | 1 |
| Brightdesk-Engine | `159140df6507` | - | - | - | 1.100.1 | - | 5 | 2 |
| Brightdesk-Design-System | `9f48464a63ad` | 26.14.0 | - | - | - | 0.1.0 | 9 | 2 |
| Brightdesk-Common-Libs | `215ec46f5ebf` | 26.14.0 | - | - | - | 0.1.0 | 10 | 1 |
| Brightdesk-Common-Actions | `94055fc48cbd` | 26.14.0 | - | - | - | 0.1.0 | 2 | 2 |
| Brightdesk-Developer-Tools | `ab5e6ffe2dad` | 26.14.0 | - | - | - | 0.1.0 | 31 | 2 |
| Brightdesk-Extensions | `eb4791b9d4a7` | 26.14.0 | - | - | - | 0.1.0 | 3 | 1 |
| Brightdesk-Wiki | `03b60c4450cb` | 26.14.0 | - | - | - | 0.1.0 | 9 | 1 |
| Brightdesk-Release-Tools | `1d609cd590d6` | 26.13.1 | - | - | - | 0.1.0 | 6 | 1 |
| Brightdesk-Services | `b20f7b640f41` | 26.14.0 | - | - | - | 0.1.0 | 3 | 1 |
| Brightdesk-Type-Preview | `14da6292a0a9` | 26.14.0 | - | - | - | 0.1.0 | 8 | 2 |
| Brightdesk-Assets | `93951cb4df57` | 26.14.0 | - | - | - | 0.1.0 | 23 | 12 |
| Brightdesk-Printing | `31ae7993345e` | 26.14.0 | - | - | - | 0.1.0 | 12 | 1 |
| Brightdesk-Voice | `74beac938c01` | 26.14.0 | - | - | 1.100.1 | 0.1.0 | 8 | 1 |
| Brightdesk-Archives | `66c1cb2c3d56` | - | - | - | - | - | 3 | 5 |
| Brightdesk-Resource-Delivery | `0873f33be7fd` | 26.14.0 | - | - | - | 0.1.0 | 14 | 1 |

Electron is the locked version from `package-lock.json`. Test files are those named `*.test.*`; Rust tests are not counted.

## Differences from the recorded toolchain

| Finding | Detail | Action |
| --- | --- | --- |
| Electron | The Suite and nine products lock 45.6.1; Pages locks 45.6.0. `AGENTS.md` and `PROJECT_MEMORY.md` say 45.6.0. | Not changed. `AGENTS.md` authorises newer stable versions, so moving Pages and both documents to 45.6.1 fits; check the official release first. |
| electron-builder | Notes declares 26.18.0; every other application declares 26.18.1. | Not changed. Align Notes with 26.18.1. |
| Node.js | Release-Tools declares 26.13.1; the baseline is 26.14.0. | Release-Tools PR #10 covers this and waits for the owner. |
