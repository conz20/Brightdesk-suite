# Brightdesk version compatibility standard

## Controlling owner decision and latest stable upgrade target — 2 December 2026

The owner has explicitly authorised updating every Brightdesk toolchain and dependency to the newest official stable, non-prerelease release where applicable. This overrides earlier fixed approved-version holds and candidate-only restrictions. Do not seek separate approval for routine version selection. Do not use prerelease versions, downgrade dependencies, weaken tests or bypass compatibility checks. Keep each upgrade on a reviewable branch, align every affected manifest/lock/runtime selector/script/container/workflow/test/audit/document, and require evidence from the exact current commit before marking it verified.

The latest verified coordinated target is:

| Component | Latest stable target | Notes |
|---|---:|---|
| Node.js | **26.14.0 LTS** | Brightdesk development/build runtime |
| Rust | **1.100.1 stable** | Pinned compiler; individual crates may declare a lower MSRV floor |
| Electron | **45.6.0 stable** | Embeds Node.js **24.23.0**, distinct from the development runtime |
| electron-builder | **26.18.1 stable** | Use only in Electron packaging repositories |
| Python | **3.15.2 stable** | Required only where Python source/audit tooling is present |
| Ruby | **4.0.10 stable** | Required only where Ruby is used |
| Swift | **6.4.3 stable** | Required only where Swift is used |
| PowerShell | **7.7.0 stable** | Newest stable release; not the LTS servicing line |
| CMake | **4.5.1 stable** | Native source builds must record runner evidence |
| TypeScript | **7.0.2 stable** | As used by the Suite/tooling |
| Vite | **8.4.1 stable** | Suite branch manifest and lock have been aligned |
| Vitest | **5.1.2 stable** | As used by the Suite/tooling |
| jsdom | **31.0.1 stable** | As used by the Suite/tooling |
| docx | **9.16.2 stable** | As used by document export packages |
| electron-updater | **6.8.12 stable** | As used by Electron packages; verify its compatible major before updating |

GitHub Actions used by the Suite and product CI are also pinned to current stable releases by immutable commit SHA:

| Action | Stable release pin | Verified commit SHA |
|---|---:|---|
| actions/checkout | **v7.0.1** | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| actions/setup-node | **v7.2.0** | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` |
| actions/setup-python | **v7.1.0** | `6d4fd22b20465ccc0f7354476588e8df7c9ca0e0` |
| actions/upload-artifact | **v7.0.2** | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` |
| actions/download-artifact | **v8.0.2** | `9000827ccba6bdab643e8b6fd33ac0654aef8333` |
| softprops/action-gh-release | **v3.0.5** | `88b783939ccdbabad21b9a37510aed7fad5f2e60` |

Keep Action references pinned to immutable SHAs and annotate the matching release tag. Recheck official releases before each portfolio maintenance sweep.

Official source records for the compiler/runtime baselines are maintained in the canonical toolchain standards file in Brightdesk-Developer-Tools and the affected repository PRs. This target is under coordinated review; a target version is not evidence that every repository has merged it.

### Current exact-head implementation evidence

- Suite PR #171 uses Node.js 26.14.0, Rust 1.100.1, Electron 45.6.0, electron-builder 26.18.1, Vite 8.4.1, TypeScript 7.0.2, jsdom 31.0.1 and Vitest 5.1.2. The Vite manifest and committed lock metadata were aligned in this branch. Its current exact-head README, quality gate, Linux native/build/test and Linux build/typecheck/test workflows have passed; its Rust Node-API build and macOS universal installer workflow were still running at the last check. No release has been published.
- Pages PR #154, Sheets PR #64 and Decks PR #64 align Node.js 26.14.0, Electron 45.6.0, electron-builder 26.18.1 and electron-updater 6.8.12 with their committed lockfiles. Their current test/lock/quality results passed where recorded. Installer matrix and publishing jobs were skipped, so those results are not proof of installer artifacts.
- Workspace #34, To Do #36 and Planner #38 have current exact-head quality and README checks passing on the same Node.js/Rust/Electron stable target. Forms #55 and Database #55 have successful current package-quality/installer workflow results. Lists #34 and Notes #51 remain unverified because their latest jobs failed before steps/logs were available. Printing, Release Tools, Type Preview, Engine, Localization and Brightdesk-AI each have an open upgrade branch with exact-head verification still incomplete or unavailable.
- Developer Tools PR #19 carries the latest canonical toolchain standards. Its newest quality workflow was reported failed with no steps or retrievable logs. This is a runner/startup verification gap, not evidence that source tests failed.

Older audit tables and status reports below are dated historical snapshots. Where they describe Node.js 24.22.2, Electron 45.2.1, electron-builder 26.18.0 or Rust 1.99.1 as the approved current target, that status is superseded by this owner decision. Preserve those details only as historical evidence of what was tested at the time; do not use them to block the latest-stable upgrade.

### Security compatibility exception — tar / Electron native rebuild

The official npm package page currently identifies **tar 8.0.4** as the latest stable release (not 8.0.5). The Suite upgrade branch includes a tar 8.0.4 override to remediate tar 7 advisories, and its current high-severity audit step passed. However, tar 8 changes the extraction API. The installed node-gyp/app-builder-lib dependency chain still uses the tar 7 streamed Writable extraction interface and tar 7 internal type path. A clean npm install, test suite and npm audit are not sufficient proof that Electron header downloads, checksum verification, native rebuilds or installer packaging work with tar 8.

Do not blindly bump tar or apply a major-version override beyond the latest verified release. Track and complete a reviewed compatibility migration for node-gyp, app-builder-lib and @electron/rebuild, preserve streamed checksum verification, and exercise the real Electron header download/extraction path. Then pass exact-head locked install, lock verification, full tests, native Node-API build, high-severity audit, release preflight and native Windows/macOS/Linux installer builds. Suite issue #174 tracks this remaining work. The current Pages/Sheets/Decks tar 8 override branches also need genuine native rebuild/installer proof; their skipped installer jobs do not meet acceptance.

---

**Status:** Current approved Suite release baseline plus a read-only record of observed repository drift. Check this file before adding, upgrading, migrating or reusing code that depends on a runtime, framework, SDK, build tool or external API.

## Approved toolchain baseline

| Toolchain | Approved Suite baseline | Where it applies |
|---|---:|---|
| Node.js | **24.22.2** | Suite root and all ten embedded product workspaces |
| Electron | **45.2.1** | Suite and product workspaces that package Electron |
| electron-builder | **26.18.0** | Suite and product workspaces that build installers |
| Rust | **1.99.1** | Suite root Rust workspace and its verified native-addon build |

The table records the **approved Suite release baseline**, not a claim that every repository already matches it. Suite `main` and all ten embedded product package manifests match these values as checked on 2 December 2026. Standalone product repositories and supporting repositories have observed differences listed below. Those differences are unresolved drift, not approved exceptions. Do not silently promote or downgrade a repository merely to make the portfolio look uniform.

## Required consistency

- In the Suite root and its ten embedded product workspaces, keep `package.json` `engines.node`, `.node-version`, `.nvmrc`, dev-container settings, setup scripts, container image tags and GitHub Actions `setup-node` configuration aligned to the approved Node.js baseline above.
- In standalone product and supporting repositories, record the exact selected runtime for that repository and align its manifests, lockfiles, runtime selectors, setup scripts, containers and CI. Do not treat a difference observed on `main` as an approval; reconcile it deliberately under the rolling update policy.
- Desktop application manifests and lockfiles must pin Electron and electron-builder consistently to the selected, tested versions. The approved Suite baseline remains the values in the table until a coordinated promotion is proven.
- Pin each Rust repository to its selected compiler in `rust-toolchain.toml` (or the repository's approved equivalent) and align Rust CI actions. The Suite baseline is Rust 1.99.1; observed standalone/supporting Rust pins that differ are unresolved drift, not automatic approvals. Run Cargo formatting, Clippy, tests and builds with the selected compiler.
- Use the repository's current lockfile and package manager. Do not generate a lockfile with a different runtime/package-manager version and commit it without verifying the exact resulting install.
- When a repository does not use Electron, electron-builder or Rust, do not add those tools merely to make its manifest look like another repository. Apply only the relevant parts of this policy.

## Working with older code and documentation

- Do not copy an older implementation into a newer Brightdesk project and assume it is compatible.
- Before reusing code, a sample, a command or API guidance, check which major/minor version it was written for and compare it with the approved baseline and the actual dependency lock.
- When useful work exists only in an older version, **port it forward** to the currently approved API and implementation. Update imports, method signatures, configuration, build scripts, tests and docs together.
- Prefer documentation and examples for the exact package/runtime version in use. Treat older docs and old examples as migration references only.
- Do not mix old and new major-version APIs in the same application or silently fall back to an older runtime to get a test passing.
- Preserve existing user data and file formats during migrations. Add tests for migration, compatibility and regression behaviour.
- A deliberate `rust-version` value in Cargo metadata expresses a minimum compiler compatibility floor; it is not the selected compiler. The selected compiler is pinned by `rust-toolchain.toml` and CI. Do not confuse the two or lower the selected toolchain to satisfy an old metadata value.

## Updating selected version pins

Routine compatible runtime, framework, toolchain and dependency updates follow the owner-approved latest-stable-first policy below and do not require a separate approval for every patch release. Do not promote a candidate until the required compatibility evidence exists.

A candidate PR may update a working branch for testing, but it must not be described as the approved release baseline while validation is incomplete. Keep existing pin-enforcement tests intact during evaluation. Change their expected version only as part of a coordinated baseline-promotion change after the relevant exact-head checks pass; never edit or weaken a pin test merely to make an unapproved candidate green.

Before updating selected pins:

1. Verify the newest stable candidate and supported APIs against authoritative upstream release documentation and current security advisories.
2. Check compatibility across the Suite, all ten products, shared Rust/native components and relevant engineering repositories.
3. Update every applicable manifest, lockfile, runtime selector, dev container, CI workflow, build script, installer configuration and version-sensitive documentation consistently.
4. Port old code to the new APIs; do not leave mixed implementations or stale examples.
5. Run focused and full tests, type checks, builds, native-addon checks and applicable platform installer/smoke tests on the exact candidate and commit.
6. If one component fails, retain or restore only its previous stable compatible version, record the failure evidence and retry condition, and continue unrelated updates.

A major runtime migration must be treated as a separate compatibility trial. Do not silently replace a working major version merely because a newer major release exists.

## Enforcement

Use Brightdesk Developer Tools:

```sh
node /path/to/Brightdesk-Developer-Tools/bin/brightdesk-dev.mjs doctor --root /path/to/repository
node /path/to/Brightdesk-Developer-Tools/bin/brightdesk-dev.mjs doctor --root /path/to/repository --json
```

The doctor is read-only. It verifies relevant exact pins and reports mismatches; it does not install, upgrade or rewrite project files. A passing doctor report does not replace the repository's tests, native build, installer verification or real application checks.


## Rolling latest-stable update policy — owner-approved 28 November 2026

The exact pins above describe the currently recorded baseline; they are not a permanent ceiling and must not be treated as proof that a version is still current. Before every planned update, check the upstream project's official release source for the newest stable release and compare it with the version actually installed in the manifest, lockfile, runtime selector, CI and build environment.

- Prefer the newest **stable** version that is compatible with Brightdesk's supported operating systems, Electron runtime, native modules, APIs and release targets. Do not adopt alpha, beta, nightly or release-candidate builds as production defaults.
- Check current security advisories and upstream support status as part of the version review. A package being present in a lockfile does not mean it is current or supported.
- Upgrade in small, attributable groups. Keep manifests, lockfiles, runtime selectors, CI, build scripts, installer configuration and version-sensitive documentation consistent.
- Prove compatibility with the repository's focused tests, full tests, type checks, builds, native-addon checks and relevant platform installer/smoke tests. Record the exact candidate version and exact tested commit.
- If a candidate is incompatible or causes a regression, revert **only the affected component** to its previous stable compatible version. Keep unrelated successful upgrades and continue the rest of the maintenance work; do not roll back the whole toolchain or freeze the portfolio because one component failed.
- Record each exception: candidate version, previous stable version retained, reproducible failure/evidence, affected repositories/platforms and the condition for trying again. Recheck the candidate on later maintenance cycles.
- Once a candidate passes in the Suite, roll the same approved version through every applicable product and supporting repository, with repository-specific tests. Do not assume one repository's pass proves every other repository is compatible.
- Keep older versions in archive history and explicit compatibility exceptions when required. Do not silently make an old version the new standard just because it is familiar.
- Continue maintenance after 0.1.0. Post-release defects are expected to be corrected in subsequent stable updates; release does not end development.

This rolling policy supersedes the earlier instruction that the listed exact pins could change only after a separate approval. The owner has explicitly authorised this latest-stable-first maintenance approach. The current exact pins remain in force until their replacements have passed the required checks; candidate availability alone does not promote a version.


## Toolchain candidate review — 2 December 2026

This review replaces the 28 November toolchain snapshot. It records current upstream candidates only; it does **not** promote or approve a new Brightdesk release pin. The approved baseline above remains in force until compatible exact-head evidence is complete across all affected repositories.

| Component | Current approved Suite baseline | Stable candidate checked on 2 December | Required next step |
|---|---:|---:|---|
| Node.js 24 LTS line | 24.22.2 | **24.23.0 LTS** (30 November 2026) | Same-major LTS candidate. Test the exact runtime, npm lockfiles, scripts, native modules and CI across the Suite and all ten standalone products. Node.js 24.22.3 was an earlier security release, but 24.23.0 is now the newer 24.x LTS release. |
| Node.js 26 LTS line | Not approved for the Suite baseline | **26.14.0 LTS** (30 November 2026) | Separate major-runtime migration trial. It must not be silently substituted for the current Node.js 24 baseline. |
| Rust | 1.99.1 | **1.100.1 stable** (27 November 2026) | New stable point-release candidate. Verify every active Rust repository, native addon, CI workflow and supported platform before changing the central pin. |
| Electron | 45.2.1 | **45.5.0 Stable** (24 November 2026) | Candidate on the current Electron 45 line. Electron 45.5.0 embeds Node.js 24.22.3; that embedded Electron runtime is separate from Brightdesk's Node.js development/build pin. Do not move to prerelease Electron 46. |
| electron-builder | 26.18.0 | **26.18.1** (26 October 2026) | Candidate on the current 26.x line. Its release updates builder components to `builder-util-runtime` 9.7.1. During the earlier Suite PR #171 candidate trial, `electron-updater` 6.8.11 required `builder-util-runtime` 9.7.0 while the newer builder packages used 9.7.1. An exact-head CI run failed because the candidate lockfile did not retain the required 9.7.0 nested resolution. This records a historical candidate-branch blocker; it does not claim that the current `main` lockfile is broken. Before retrying, re-check the actual dependency graph and regenerate/verify the lockfiles with the selected pinned npm toolchain. |

The Node.js 24.23.0 and 26.14.0 releases were both published on 30 November 2026. The 24.23.0 candidate is the next same-major LTS update; 26.14.0 is a separate major-LTS migration. Electron 45.5.0 was released on 24 November and reports Node.js 24.22.3 as its embedded runtime. Rust 1.100.1 was released on 27 November. The electron-builder 26.18.1 release notes document the 9.7.1 builder-runtime update.

## Observed main-branch toolchain drift — 2 December 2026

This is a read-only comparison of the Suite `main` branch, its ten embedded product manifests, the ten standalone product `main` manifests, and the 17 supporting working repositories' root manifests and Rust toolchain files. The Brightdesk portfolio contains 29 repositories in total: these 28 working repositories plus Brightdesk-Archives, which is excluded from this snapshot. It records what is present; it does not grant approval to keep or promote a deviation.

### Suite and embedded product copies

- Suite `main` and all ten embedded product `package.json` files use Node.js **24.22.2**, Electron **45.2.1** and electron-builder **26.18.0**.
- Suite `rust-toolchain.toml` uses Rust **1.99.1**.

These are the current Suite release baseline and the values that the embedded product snapshots must match.

### Ten standalone product repositories

| Observed `main` value | Repositories |
|---|---|
| Node.js **24.22.3** | Pages, Sheets, Decks, Database, Forms, Planner, To Do, Workspace |
| Node.js **24.22.2** | Notes, Lists |
| Electron **45.2.1** and electron-builder **26.18.0** | All ten standalone product repositories |
| Rust **1.100.1** | Planner, To Do, Workspace |
| Rust **1.99.1** | Lists |
| No root `rust-toolchain.toml` found | Pages, Sheets, Decks, Notes, Database, Forms |

The missing root Rust toolchain file is not proof that a repository contains no Rust source or has no Rust workflow; it means this audit did not find a root toolchain pin in that repository.

### Selected supporting repositories

The following values are the root `package.json` Node.js engine declarations observed on `main`, where a package manifest exists:

| Observed Node.js version | Supporting repositories |
|---|---|
| **24.22.2** | Printing, Voice, Brightdesk-AI, Developer Tools |
| **26.13.1** | Localization, Common Actions, Release Tools, Type Preview |
| **26.14.0** | Assets, Fonts, Common Libraries, Design System, Extensions, Services, Wiki |
| No root `package.json` found | Engine, Resource Delivery |

Root Rust toolchain files observed in supporting repositories: Engine uses **1.100.1**; Voice and Brightdesk-AI use **1.99.1**. Brightdesk-Archives is the 29th repository and is excluded from this working-repository snapshot.

### Reconciliation rules

1. Do not mass-upgrade or mass-downgrade repositories simply to make the version table look consistent.
2. Keep the approved Suite baseline unchanged until the candidate review and cross-repository compatibility work is complete.
3. Treat every observed standalone or supporting-repository mismatch above as an unresolved drift item, not as an approved exception.
4. Reconcile each affected repository on a dedicated current-main branch. Align its package manifest, lockfile, runtime selectors, setup/bootstrap scripts, development containers, CI workflows, Rust toolchain and documentation as applicable.
5. Run the repository's focused and full tests, native build and relevant installer checks on the exact resulting commit. A pass in one repository does not prove another repository compatible.
6. Update the central approved baseline and pin-enforcement tests only when the coordinated promotion is supported by exact-head evidence. Do not weaken existing tests to accommodate an unapproved candidate.

**Audit limitation:** This inventory checked root package manifests and root Rust toolchain declarations. It did not verify every lockfile, `.nvmrc`, `.node-version`, Dockerfile, workflow, setup script, other branch, open pull-request branch or release build. Those are required follow-up checks before declaring the 29-repository portfolio reconciled.

## Previous JavaScript dependency candidates — 28 November 2026

These rows are preserved from the earlier dependency review. They were not refreshed as part of the 2 December runtime/toolchain check and must be re-verified against current upstream releases before action.

| Component | Previously checked lock | Candidate recorded on 28 November | Historical next step |
|---|---:|---:|---|
| Vite | 6.4.5 | 8.4.0 | Recheck the current stable release, then test as a separate major upgrade. The prior PR #100 was stale and its tests still expected 6.4.5; that failure did not prove incompatibility. |
| Vitest | 5.1.0 | 5.1.2 | Recheck the current stable patch and Vite peer compatibility. |
| TypeScript | 5.9.3 | 7.0.2 | Recheck the current stable release and treat the major upgrade as a separate compatibility trial. |

**Historical npm distribution-tag note:** the 28 November review recorded electron-builder 26.18.1 under the `v26` dist-tag while `latest` pointed to 26.18.0. Recheck the current tag before using any generic `@latest` install command.

Official sources checked on 2 December 2026: [Node.js 24.23.0 release](https://nodejs.org/en/blog/release/v24.23.0), [Node.js 26.14.0 release](https://nodejs.org/en/blog/release/v26.14.0), [Electron 45.5.0 stable release](https://releases.electronjs.org/release/v45.5.0), [Electron stable channel](https://releases.electronjs.org/?channel=stable), [Rust 1.100.1 release](https://blog.rust-lang.org/2026/11/27/Rust-1.100.1/) and [electron-builder releases](https://github.com/electron-userland/electron-builder/releases).

### Security priority

Node.js 24.22.3 was a security release on 11 November 2026, but Node.js 24.23.0 was released on 30 November and is now the newer 24.x LTS candidate. Test 24.23.0 as the same-major update against the approved baseline. Electron 45.5.0 embeds Node.js 24.22.3, so the Electron upgrade and the Brightdesk development/build Node.js update must be validated as separate components. Node.js 26.14.0 is a separate major-LTS trial and must not be silently substituted for the current Node.js 24 baseline.


## Extended standalone product and workflow audit — 2 December 2026

A second read-only pass checked all ten standalone product main branches more deeply. For each product, the root package.json engine, root package-lock.json engine metadata, .nvmrc, .node-version and .devcontainer/Dockerfile Node image were compared.

| Product | Node.js on main |
|---|---:|
| Pages | **24.22.3** |
| Sheets | **24.22.3** |
| Decks | **24.22.3** |
| Notes | **24.22.2** |
| Database | **24.22.3** |
| Forms | **24.22.3** |
| Lists | **24.22.2** |
| Planner | **24.22.3** |
| To Do | **24.22.3** |
| Workspace | **24.22.3** |

For all ten, those five Node declarations agree within each repository. This confirms that the observed 24.22.3 values are internally consistent on those standalone main branches; they are still different from the approved Suite baseline of 24.22.2 and are not automatically approved. Node.js 24.23.0 is the current same-major LTS candidate and has not yet been proven across all ten standalone products.

All ten standalone manifests and lockfiles also resolve Electron **45.2.1**, electron-builder **26.18.0**, and electron-updater **6.8.11**. In the ten current lockfiles, electron-updater's builder-util-runtime dependency and the hoisted package both resolve to **9.7.0**. No mismatch was found in these ten current lockfiles. This does not resolve the historical 26.18.1 candidate-branch lockfile issue recorded above.

### Rust and workflow observations

- Lists has a root Rust toolchain pin of **1.99.1**.
- Planner, To Do and Workspace have root Rust toolchain pins of **1.100.1**.
- Pages, Sheets, Decks, Notes, Database and Forms have no root rust-toolchain.toml in the checked main branch. Treat that as “no root pin found”, not proof that no nested Rust code or workflow exists.
- Notes main still has self-hosted Mac runner labels on its product-test job and README-freshness job. Notes PR **#47** replaces these with GitHub-hosted runners and SHA-pinned Actions. Its current exact head passed both the product quality workflow and README freshness workflow. Its installer-build and release-publish jobs were skipped. PR #47 remains a draft; its Node.js 24.22.3 changes still need to be restored to the approved 24.22.2 baseline, and its separate asset-bundling and product-shell review items remain open.
- Lists main still uses mutable Action references (actions/checkout@v4, actions/setup-node@v4, dtolnay/rust-toolchain@stable, and Swatinem/rust-cache@v2) in its quality workflow. The open candidate/toolchain branches update some of those references, but the current main workflow remains a pinning follow-up.
- The selected Pages, Sheets, Decks, Database and Forms product-installer workflows inspected in this pass use GitHub-hosted runners. Planner, To Do and Workspace quality workflows inspected in this pass also use GitHub-hosted runners.

### Exact-head PR validation snapshot

The following are observations from the latest PR heads checked on 2 December 2026. “Passed” means the named GitHub Actions workflows completed successfully on that exact head; it does not mean installer or release verification passed.

| Repository / PR | Branch purpose | Exact-head workflow result |
|---|---|---|
| Notes #47 | Hosted-runner and broader Notes work | Product quality and README freshness **passed**; installer and publish jobs skipped. Draft; unresolved owner review items remain. |
| Notes #51 | Node.js 26.14.0 trial | Product workflow and README freshness **failed before any job steps executed**. Current head is unverified. |
| Lists #34 | Node.js 26.14.0 / Rust 1.100.1 candidate | Quality and README workflows **failed before any job steps executed**. Current head is unverified. Its PR description says 26.13.1 while its current diff specifies 26.14.0; correct the description before relying on it. |
| Lists #28 | Earlier Node/Rust candidate | Quality and README workflows **failed before any job steps executed** on the checked head. Current head is unverified. |
| Planner #39 | Restore Node.js 24.22.2 / Rust 1.99.1 | Quality and README freshness **passed**. |
| Planner #38 | Node.js 26.14.0 / Rust 1.100.1 / Electron 45.5.0 trial | Quality and README freshness **passed**. |
| To Do #37 | Restore Node.js 24.22.2 / Rust 1.99.1 | Quality and README freshness **passed**. |
| To Do #36 | Node.js 26.14.0 / Rust 1.100.1 / Electron 45.5.0 trial | Quality and README freshness **passed**. |
| Workspace #35 | Restore Node.js 24.22.2 / Rust 1.99.1 | Quality and README freshness **passed**. |
| Workspace #34 | Node.js 26.14.0 / Rust 1.100.1 / Electron 45.5.0 trial | Quality and README freshness **passed**. |
| Database #55 | Node.js 26.14.0 trial | Product quality and README freshness **passed**. |
| Forms #55 | Node.js 26.14.0 trial | Product quality and README freshness **passed**. |
| Pages #141 | Stacked Node 26 runtime manifest/CI correction | README freshness **passed**; no product quality result was returned for this head. The branch is stacked and is not independently mergeable. |

The candidate PR descriptions in Planner #38, To Do #36 and Workspace #34 say Node.js 26.13.1, but their checked current diffs set Node.js **26.14.0**. Treat the checked diff and exact-head workflow result as the observed branch state; refresh stale titles and descriptions before any review or merge decision.

These PR outcomes are not a portfolio-wide promotion decision. All candidate branches remain separate trials. Keep the approved Suite pins at Node.js 24.22.2, Rust 1.99.1, Electron 45.2.1 and electron-builder 26.18.0 until the owner-approved coordinated promotion standard is met. None of the workflow results above is proof that all 66 platform installer artifacts have been built, installed, launched, upgraded, uninstalled and verified.


## Live main-branch recheck and packaging dependency security — 2 December 2026

This later live recheck supersedes the earlier ten-product snapshot above for the current state of Pages, Sheets and Decks. Those three repositories were updated directly on `main` after that first read-only pass.

| Standalone product | Node.js | electron-builder | Resolved tar | Manifest override |
|---|---:|---:|---:|---|
| Pages | **26.14.0** | **26.18.1** | **8.0.4** | `tar: 8.0.4` |
| Sheets | **26.14.0** | **26.18.1** | **8.0.4** | `tar: 8.0.4` |
| Decks | **26.14.0** | **26.18.1** | **8.0.4** | `tar: 8.0.4` |
| Notes | **24.22.2** | **26.18.0** | **7.5.22** | none |
| Database | **24.22.3** | **26.18.0** | **7.5.22** | none |
| Forms | **24.22.3** | **26.18.0** | **7.5.22** | none |
| Lists | **24.22.2** | **26.18.0** | **7.5.22** | none |
| Planner | **24.22.3** | **26.18.0** | **7.5.22** | none |
| To Do | **24.22.3** | **26.18.0** | **7.5.22** | none |
| Workspace | **24.22.3** | **26.18.0** | **7.5.22** | none |

For all ten current product `main` branches, `package.json`, package-lock root engine metadata, `.nvmrc`, `.node-version` and the dev-container Node image agree within the repository. The three Node.js 26.14.0 repositories also have their Rust root toolchain files absent; this means no root pin was found, not that no nested Rust code exists. Rust pins remain Lists 1.99.1 and Planner/To Do/Workspace 1.100.1.

### Exact-head evidence for Pages, Sheets and Decks

- **Pages** main commit `f659732e09defb43d2c0611315d4f612df8c4774` records the Node.js 26.14.0 update. Its product test workflow passed `npm ci` and `npm test`; the separate lock verification passed the locked install and `npm audit --audit-level=high`; README freshness also passed. The platform installer matrix and release publishing were skipped, so no installer artifact is verified by these runs.
- **Sheets** main commit `5314edddc01f3792928fdd69f165168c779b4624` records the same runtime and packaging update. Its test workflow passed lock verification, `npm ci`, licence verification, tests, release preflight and `npm audit --audit-level=high`; README freshness passed. Installer matrix and release publishing were skipped.
- **Decks** main toolchain commit `624242be444d704d538d5ace8e9efa86206d49b2` records the same update; a following README alignment commit is now the current main head. The product test workflow passed lock verification, `npm ci`, licence verification, tests, release preflight and `npm audit --audit-level=high`; README freshness passed. Installer matrix and release publishing were skipped.

These three exact-head results support their current test, lockfile and audit state. They do not prove native platform installer output or a release. Their use of Node.js 26.14.0 and electron-builder 26.18.1 is a standalone repository state; it does not replace the owner-approved Suite baseline. The three repositories currently pin tar 8.0.4. tar 8.0.5 was published on 2 December 2026 and has no known direct advisories in the current package security listing, but tar 8.x is not yet compatible with the current Brightdesk native rebuild chain. Do not advance the 8.0.5 candidate until node-gyp and app-builder-lib have a supported stable API migration.

### Current Suite high-severity dependency-audit blocker

The Suite root remains on the approved Node.js 24.22.2 / Electron 45.2.1 / electron-builder 26.18.0 baseline. Its current root lockfile resolves `tar` **7.5.21**, pulled through `app-builder-lib` 26.18.0 (which declares `tar: ^7.5.7`) and `node-gyp` 12.4.0 (which declares `tar: ^7.5.4`).

On Suite PR #77 current head `0bea9a8af5d4c6e5f0e025529acd4c0df1ddcac1`, the quality workflow's regular test and type-check steps passed, but `npm audit --audit-level=high` failed with **7 high-severity vulnerabilities** in the resolved tar dependency tree. npm's suggested `npm audit fix --force` would downgrade electron-builder to **23.0.6**; this is a breaking downgrade and must not be applied. It also conflicts with the approved Suite packaging baseline.

The new node-tar advisories published on 1 December affect versions below **8.0.0** and identify 8.0.0 as the fix for the symlink-containment and PAX parsing issues. The Suite's 7.5.21 and the seven standalone products' 7.5.22 are within those affected ranges. The Pages, Sheets and Decks overrides to 8.0.4 are why their exact-head npm audit checks passed.

A normal electron-builder patch update does not by itself solve this: upstream `app-builder-lib` 26.18.1 still declares `tar: ^7.5.7`. The 8.x override therefore crosses the dependency's declared major range. It has passed dependency install, product tests and audit in Pages, Sheets and Decks, but the platform installer jobs were skipped; it is not yet a portfolio-wide packaging compatibility approval.

**Required resolution:** keep the approved Suite toolchain pins. Do not force-downgrade electron-builder, silence the audit, weaken the quality gate, or add a global tar 8.x override. Track stable upstream node-gyp and app-builder-lib changes that explicitly support the tar 8 API. Any Brightdesk compatibility patch must migrate node-gyp's streamed extraction to the tar 8 input API while preserving checksum verification, align app-builder-lib's public tar type usage, and then pass install, lock verification, full tests, release preflight, high-severity audit, and real Windows/macOS/Linux packaging checks.


## Tar 8.x compatibility feasibility — confirmed upstream blocker — 2 December 2026

This section supersedes the earlier suggestion that a simple global `tar: 8.0.5` override could be trialled safely in the Suite. **Do not add that override to the Suite or treat the Pages/Sheets/Decks audit passes as packaging compatibility proof.** The upstream consumers in the current Electron build chain still use the tar 7 API.

### Confirmed upstream API mismatch

- node-tar **8.0.5** requires Node.js `>=22`, which is compatible with the Suite's Node.js 24.22.2 baseline. However, its `extract(options)` implementation returns `Promise<void>` and accepts the archive stream through the `input` option. It is not a writable Node stream. Its migration guide documents the version-7-to-8 API changes.
- The Suite's current lock resolves `node-gyp` **12.4.0** through `@electron/rebuild` **4.2.1**. node-gyp 12.4.0's `lib/install.js` pipes a downloaded response and checksum Transform into `tar.extract({...})` as the final writable destination. A global tar 8 override changes that final argument to a Promise, which is incompatible with Node's `stream.pipeline` contract.
- The latest stable node-gyp checked, **13.1.0**, still declares `tar: ^7.5.7` and retains the same stream-pipeline extraction pattern. Updating to node-gyp 13.1.0 alone therefore does not solve the problem; it is also outside the current `@electron/rebuild 4.2.1` node-gyp `^12.2.0` dependency range.
- electron-builder **26.18.1** / app-builder-lib **26.18.1** still declares `tar: ^7.5.7`. Its source imports `TarOptionsWithAliasesAsync` from the tar 7 internal path `tar/dist/commonjs/options`. tar 8's package export map does not expose that subpath and its server entry point does not export that old type name.
- The latest published electron-builder v27 build observed in this check is **27.0.0-alpha.15**, which is a prerelease, not an approved stable upgrade. Its app-builder-lib still declares `tar: ^7.5.7`; it has not completed the tar 8 migration either.

These are source-level compatibility conflicts, not merely a concern about missing tests. A clean `npm ci` and a clean `npm audit` do not exercise the node-gyp stream extraction path or prove a native Electron rebuild works.

### Impact on current product branches

Pages, Sheets and Decks currently have a global `tar: 8.0.4` override on their standalone `main` branches. Their product tests, dependency installs and high-severity audit steps passed, but the installer matrix and publishing jobs were skipped. Because the transitive node-gyp extraction path is incompatible with tar 8's Promise-based API, those results do **not** establish native rebuild or installer readiness. Track these three branches as requiring real Electron rebuild and installer verification before relying on their current dependency state.

### Decision and safe next step

1. Keep the approved Suite pins unchanged. Do not globally override tar to 8.x while node-gyp 12/13 and app-builder-lib 26 remain on the version-7 API.
2. Do not apply `npm audit fix --force`, downgrade electron-builder, silence npm audit, or weaken the quality gate.
3. Track the upstream dependencies for stable releases that explicitly support tar 8: node-gyp must replace its stream destination with the tar 8 `input` API and preserve streaming checksum verification; app-builder-lib must use public tar 8 type exports; and the compatible `@electron/rebuild` dependency range must include the updated node-gyp.
4. If Brightdesk later maintains a reviewed compatibility patch, test it against the exact native rebuild/download path (including streamed headers), then run lock verification, full tests, high-severity audit, release preflight, and native installer builds on Windows, macOS and Linux. Do not promote a local patch until these exact-head results pass.

The immediate task is therefore an upstream compatibility watch and an exact reproduction/patch proposal, not a simple Suite lockfile override. The high-severity tar findings remain a release blocker until a supported, fully tested path is available. Track implementation and acceptance evidence in [Suite issue #174](https://github.com/conz20/Brightdesk-suite/issues/174).


## Supporting-repository runner inventory — 2 December 2026

A read-only inspection checked the current `.github/workflows/` directory and every workflow runner declaration on `main` in the 17 supporting repositories. This supplements the ten-product and Suite workflow checks above. It records runner labels from workflow YAML; it does not identify the physical host or prove a workflow has recently run.

### Supporting repositories with self-hosted runner declarations

| Repository | Workflow(s) | Runner declaration | Workflow purpose |
|---|---|---|---|
| Brightdesk-AI | `brightdesk-audit.yml` | `self-hosted` | Private auditor unit tests and read-only portfolio inventory |
| Brightdesk-AI | `portfolio-rust-validation.yml` | `[self-hosted, macOS, ARM64]` | Portfolio Rust checks and universal macOS Node-API builds |
| Brightdesk-AI | `qwen-embedding-smoke.yml` | `[self-hosted, macOS, ARM64]` | Local Qwen embedding model smoke test |
| Brightdesk-AI | `qwen-live-smoke.yml` | `[self-hosted, macOS, ARM64]` | Local Qwen provider/coordinator smoke test |
| Brightdesk-AI | `readme-freshness.yml` | `[self-hosted, macOS, ARM64]` | README freshness check |
| Brightdesk-AI | `rust-engine.yml` | `[self-hosted, macOS, ARM64]` | AI Rust Node-API engine checks |
| Brightdesk-Developer-Tools | `github-cli-auth-smoke.yml` | `[self-hosted, macOS, ARM64]` | Manually triggered GitHub CLI identity and portfolio read-access smoke test |
| Brightdesk-Printing | `quality.yml` | `[self-hosted, macOS, ARM64, brightdesk-printing-ci]` | macOS native Bonjour discovery helper build and tests; the same workflow also has a GitHub-hosted Windows job |
| Brightdesk-Voice | `repository-foundation.yml` | `[self-hosted, macOS, ARM64]` | Language/model catalogue, local-data and Rust validation |

These are supporting/internal workflow declarations, not evidence that public Suite or product installers depend on a private Mac. The label alone does not identify whether the runner is a dedicated machine, a personal computer or another owner-controlled host. Do not claim a physical-host audit was completed.

### Supporting repositories inspected with GitHub-hosted runners

The inspected workflows in Brightdesk-Fonts, Brightdesk-Localization, Brightdesk-Engine, Brightdesk-Design-System, Brightdesk-Common-Libs, Brightdesk-Common-Actions, Brightdesk-Developer-Tools (quality workflow), Brightdesk-Extensions, Brightdesk-Wiki, Brightdesk-Release-Tools, Brightdesk-Services, Brightdesk-Type-Preview, Brightdesk-Assets and Brightdesk-Printing (Windows job) use GitHub-hosted Ubuntu, Windows or macOS labels. Brightdesk-Type-Preview's CoreText smoke workflow uses `macos-latest`, which is GitHub-hosted rather than self-hosted.

### Access and policy boundary

The Brightdesk-Resource-Delivery workflow directory could not be read through the connected GitHub integration in this pass (API returned not found/insufficient access). Its runner configuration is **unverified**, not assumed to be empty or hosted. Brightdesk-Archives is an archive repository, not one of the 17 working support repositories in this scan.

For customer 0.1.0 release artifacts, the existing hard rule remains: use GitHub-hosted matching-platform runners and GitHub/Cloudflare-hosted delivery within included no-cost capacity; no personal MacBook, self-hosted or paid runner fallback. The self-hosted support workflows listed above should be reviewed as a separate internal CI/workstation-dependency workstream. Do not silently replace them: some tasks explicitly exercise local macOS Rust addons, local model services or native Bonjour discovery. Any migration must first establish whether the test can run on an included hosted runner without removing the coverage or consuming paid capacity.

This audit does not make a statement about actual runner registration, utilisation, physical ownership, Actions billing or job history. It records only the current workflow declarations on the default branches checked on 2 December 2026. Track the physical-host/cost review and migration decision in [Suite issue #175](https://github.com/conz20/Brightdesk-suite/issues/175).
