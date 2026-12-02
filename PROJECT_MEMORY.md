# Brightdesk project memory

The owner has explicitly authorised updating every Brightdesk toolchain and dependency to the newest official stable, non-prerelease version where applicable. This instruction, given 2 December 2026, supersedes earlier fixed version pins and candidate holds. Do not ask for a separate decision for each routine stable update. Verify official upstream version and compatibility, then align package manifests, lockfiles, Cargo manifests/locks, runtime selectors, container images, scripts, workflows, regression tests, audit standards, README files and technical documentation. Keep work in reviewable branches; exact-head checks must pass before declaring an update verified. Do not use prereleases or downgrade. This authorisation does not approve merges, releases, deployments, paid compute, billing changes, secrets access or repository/account settings changes.

The coordinated target currently under review is Node.js 26.14.0 LTS, Rust 1.100.1 stable, Electron 45.6.0 stable (bundled Node.js 24.23.0), and electron-builder 26.18.1. This is a migration target in existing pull requests, not a claim that the changes are already merged into main or released. Supporting toolchains are updated only where their source/manifest actually uses them. See docs/VERSION_COMPATIBILITY.md for official source records, per-repository state and verification evidence.

The approved customer-product scope is exactly ten products:
- Pages
- Sheets
- Decks
- Notes
- Database
- Forms
- Lists
- Planner
- To Do
- Workspace

All ten approved app modules are integrated into the main Brightdesk suite. The codebase includes dedicated feature modules, service/workspace modules where appropriate, and automated tests. Integration is not the same as final product acceptance: real user workflows, accessibility, persistence, upgrades, uninstall and platform installers still require verification.

Outlook, OneDrive and Teams are excluded. Do not add them.

Brightdesk is an independent desktop product with original branding and implementation. Keep installers native to their target operating systems. Keep work within free/no-cost tooling. Do not request payment details, enable paid services or publish a release without explicit owner approval.

Read README.md before each development stage and update it as work progresses. Do not claim tests or builds passed unless they were actually run successfully.
## Permanent README, licence and security separation — portfolio-wide

This is a standing rule for **all 29 Brightdesk repositories**. Keep the three root documents separate:

- `README.md`: Brightdesk/project/product identity, approved branding, purpose, scope, features, setup and verified status only. Never put licence grants, legal restrictions, licensing explanations, security policy, vulnerability-reporting instructions or security procedures in it.
- `LICENSE`: the complete operative software licence for only the material it actually covers. Keep third-party notices and item-level font/asset licences separate.
- `SECURITY.md`: vulnerability reporting and security policy only. Do not merge it with the README or licence.

Do not use a copyright mark as a substitute for the original Brightdesk Suite identity. Keep the original four-panel mark and wordmark unchanged.

## Owner-directed future licensing target — 29 November 2026

The owner has directed a **non-MIT Brightdesk Freeware Licence** as the future target for eligible Brightdesk-owned customer software: free of charge, personal and internal-business use, no subscriptions/trials/accounts/activation, and no resale, sublicensing, redistribution or modified proprietary copies without permission. This direction supersedes the previous recommendation to retain MIT as the future target.

This does **not** remove or narrow any existing MIT grants. The current Suite and ten customer-product repositories still contain MIT notices/package declarations, and third-party rights remain separate. Do not replace existing LICENSE files or claim the new licence is active until contributor/rights-holder clearance, written permissions where needed, file-level third-party review, clear version/file boundaries and qualified legal review are complete. The detailed decision and non-operative draft are held in the private Brightdesk-Archives repository.


## Toolchain and repository audit — 2 December 2026

Suite `main` and all ten embedded product workspaces match the approved Suite baseline: Node.js 24.22.2, Electron 45.2.1, electron-builder 26.18.0 and Rust 1.99.1. The ten standalone products and supporting repositories have observed Node.js/Rust differences; they are unresolved drift, not new approvals. The current candidate review is Node.js 24.23.0 (same-major LTS), Node.js 26.14.0 (separate major-LTS trial), Rust 1.100.1, Electron 45.5.0 and electron-builder 26.18.1. Keep candidates separate from approved pins until coordinated exact-head checks pass.

The portfolio contains 29 repositories: 28 working repositories plus Brightdesk-Archives. The 2 December read-only inventory covers Suite, all ten standalone products and 17 supporting repositories, but checks only root package manifests and root Rust toolchain files. It does not prove lockfile, selector, workflow, script, container, branch or release-build consistency. See docs/VERSION_COMPATIBILITY.md.

Public 0.1.0 builds, installers, uninstallers, downloads and updates must be GitHub/Cloudflare-hosted and must not depend on the owner's MacBook or other personal hardware. Use only included no-cost hosted capacity; do not enable paid runners or services. See docs/ENGINEERING_AND_RELEASE_STANDARD.md.


## Extended standalone toolchain and exact-head review — 2 December 2026

The ten standalone product main branches are internally consistent across package.json, package-lock.json root engine metadata, .nvmrc, .node-version and their dev-container Node base image: eight use Node.js 24.22.3 (Pages, Sheets, Decks, Database, Forms, Planner, To Do and Workspace); Notes and Lists use 24.22.2. All ten lockfiles currently resolve Electron 45.2.1, electron-builder 26.18.0, electron-updater 6.8.11 and builder-util-runtime 9.7.0. This is observed main-branch drift, not a new portfolio approval. Lists has Rust 1.99.1; Planner, To Do and Workspace have Rust 1.100.1; six products have no root rust-toolchain.toml.

Latest exact-head workflow snapshot is recorded in docs/VERSION_COMPATIBILITY.md. Planner #39, To Do #37 and Workspace #35 restore the approved Node 24.22.2 / Rust 1.99.1 pins and their quality/README checks pass. The separate Node 26.14 / Rust 1.100.1 candidate branches for Planner #38, To Do #36 and Workspace #34 also pass their quality/README checks; Database #55 and Forms #55 Node 26.14 trials pass. Notes #47 now passes its exact-head product quality workflow (lock verify, install, licence check, full tests, release preflight and high-severity audit) and README freshness on GitHub-hosted runners; its installer matrix and publish jobs were skipped. The branch still uses Node.js 24.22.3 rather than the approved Suite baseline 24.22.2, and its ten local SVGs are included by the src/**/* package rule without explicit customer-installer bundling approval. The product-window-only CSS and regression test now encode the 232 px expanded / 76 px compact outer rail and separate 192 px inner workspace panes; running desktop visual review and actual installer verification remain outstanding. Keep PR #47 a draft. Notes #51 and Lists #28/#34 are unverified because their latest jobs failed before executing steps. None of these runs verifies installer artifacts or a release. Keep all current candidates separate from the approved Suite baseline.


## Latest live main-branch toolchain and dependency security recheck — 2 December 2026

This section supersedes the earlier standalone product pin snapshot above for Pages, Sheets and Decks. Their current main branches have since moved to Node.js 26.14.0.

| Product | Node.js | electron-builder | Locked tar |
|---|---:|---:|---:|
| Pages | 26.14.0 | 26.18.1 | 8.0.4 |
| Sheets | 26.14.0 | 26.18.1 | 8.0.4 |
| Decks | 26.14.0 | 26.18.1 | 8.0.4 |
| Notes | 24.22.2 | 26.18.0 | 7.5.22 |
| Database | 24.22.3 | 26.18.0 | 7.5.22 |
| Forms | 24.22.3 | 26.18.0 | 7.5.22 |
| Lists | 24.22.2 | 26.18.0 | 7.5.22 |
| Planner | 24.22.3 | 26.18.0 | 7.5.22 |
| To Do | 24.22.3 | 26.18.0 | 7.5.22 |
| Workspace | 24.22.3 | 26.18.0 | 7.5.22 |

All ten repositories have package manifest/lockfile root runtime metadata, .nvmrc, .node-version and dev-container Node images aligned within their own current main branches. This is a snapshot of standalone main, not an approval to change the Suite release baseline. Pages, Sheets and Decks use a manifest override for tar 8.0.4. The other seven still resolve tar 7.5.22. Suite main remains on Node.js 24.22.2, Electron 45.2.1, electron-builder 26.18.0 and Rust 1.99.1; Suite root lock resolves tar 7.5.21.

Pages, Sheets and Decks exact-head runs passed their product test/install and high-severity audit workflows and README freshness. Pages' lock verification also passed. Their platform installer matrix and publication jobs were skipped, so no installer outputs were verified. The Pages main commit also records the upgrade directly; its old open PR #141 is still an outdated Node 26.13.1 follow-on and is not a merge path for the already-updated main branch.

The current Suite audit gate fails on 7 high-severity tar advisories. The npm-suggested forced fix would downgrade electron-builder to 23.0.6; do not use it. Do not silence the gate or weaken tests. Source review confirms that stable node-gyp 12.4.0 and 13.1.0 still use the tar 7 stream-extraction interface and declare tar ^7.5.7, while tar 8 extract() returns Promise<void>. Stable app-builder-lib 26.18.1 also declares tar ^7.5.7 and uses the tar 7 internal options type path. Therefore do not apply a global tar 8.0.5 override. The next path is a supported stable upstream node-gyp/app-builder-lib migration or a separately reviewed compatibility patch, followed by exact Windows/macOS/Linux native installer tests. See docs/VERSION_COMPATIBILITY.md for details.


## Tar 8.x feasibility recheck — upstream API blocker — 2 December 2026

Do not apply a simple global tar 8.x override to Brightdesk Suite. Source review confirms the current native build chain is incompatible with tar 8's Promise-based extract API:

- Suite lock: @electron/rebuild 4.2.1 resolves node-gyp 12.4.0; node-gyp's install path pipes the response stream into tar.extract() as a Writable destination.
- Stable node-gyp 13.1.0 still declares tar ^7.5.7 and retains that pipeline pattern.
- Stable electron-builder/app-builder-lib 26.18.1 still declares tar ^7.5.7 and imports the tar 7 internal type path tar/dist/commonjs/options, which tar 8 does not expose.
- electron-builder 27.0.0-alpha.15 remains a prerelease and its app-builder-lib still declares tar ^7.5.7. It is not a stable solution.

Tar 8 extract(options) returns Promise<void> and expects the archive stream in its input option. A Promise is not a Writable stream; the node-gyp pipeline therefore cannot work with a global tar 8 override. A clean npm install, unit test and audit pass do not exercise this native header-extraction path.

Pages, Sheets and Decks currently have tar 8.0.4 overrides on main; their dependency install, product tests and npm audit passed, but installer matrix/publish jobs were skipped. Source review identifies an API mismatch between tar 8 and the stable node-gyp/app-builder-lib chain, so treat their native rebuild and installer readiness as at risk until the dependency path is migrated and tested.

Decision: keep approved Suite pins unchanged; do not force-downgrade electron-builder, suppress npm audit, or weaken tests. Wait for supported stable upstream node-gyp/app-builder-lib/@electron/rebuild compatibility, or prepare a separately reviewed patch that migrates node-gyp to tar 8's input API and preserves checksum streaming. Any such change must pass exact-head install, lock verification, full tests, audit, release preflight and Windows/macOS/Linux native installer builds. Track the implementation and acceptance checks in Suite issue #174: https://github.com/conz20/Brightdesk-suite/issues/174. Details and source refs are recorded in docs/VERSION_COMPATIBILITY.md.


## Supporting workflow runner audit — 2 December 2026

Read-only inspection of all accessible support-repository main workflows found self-hosted runner declarations in four supporting repositories:

- Brightdesk-AI: private audit/inventory, portfolio Rust validation, local Qwen embedding/live smoke tests, README freshness and Rust engine checks use self-hosted or self-hosted macOS ARM64 runners.
- Brightdesk-Developer-Tools: the manually triggered GitHub CLI auth smoke test uses self-hosted macOS ARM64; its regular quality workflow uses GitHub-hosted Ubuntu/Windows/macOS.
- Brightdesk-Printing: the macOS Bonjour native helper job uses a dedicated brightdesk-printing-ci self-hosted macOS ARM64 label; the Windows native helper job uses GitHub-hosted Windows.
- Brightdesk-Voice: the repository foundation/catalogue/model-pack/Rust validation workflow uses self-hosted macOS ARM64.

The other support workflows inspected in Fonts, Localization, Engine, Design System, Common-Libs, Common-Actions, Extensions, Wiki, Release-Tools, Services, Type-Preview and Assets use GitHub-hosted Ubuntu, Windows or macOS. Type-Preview's CoreText smoke workflow uses hosted macos-latest.

Brightdesk-Resource-Delivery's workflow directory returned not-found/insufficient-access from the connector in this pass, so its runner configuration is unverified. The runner labels do not identify physical host ownership; do not say they are the owner's MacBook or another personal device without evidence.

This is separate from the public 0.1.0 release rule: Suite and product artifacts must use GitHub-hosted matching-platform runners and GitHub/Cloudflare-hosted delivery within included no-cost capacity. These internal self-hosted support workflows need a separate capability/cost review before any migration; do not silently remove local Mac/Rust/Qwen/Bonjour coverage. Track the runner ownership/cost review in Suite issue #175: https://github.com/conz20/Brightdesk-suite/issues/175. Details are in docs/VERSION_COMPATIBILITY.md.
