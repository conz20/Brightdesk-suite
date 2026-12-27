# Brightdesk Suite technical notes

How the Suite is built, tested and packaged. This page is for people working on the code. For a short introduction, see the [README](../README.md).

## GitHub-only build and release automation

Brightdesk development, tests, installer builds, artifact verification and release preparation run on GitHub-hosted GitHub Actions runners. The Suite release pipeline uses GitHub-hosted Linux for preparation and collection, plus GitHub-hosted Linux, Windows and macOS runners for their matching platform builds. It does not require the owner's MacBook, another personal computer, WSL or a self-hosted runner. The full build of the Suite and all ten products reads the public product repositories directly; the `BRIGHTDESK_PROJECT_TOKEN` Actions secret is needed only if one of them becomes private. Its platform steps all run in Bash, so a failed check stops the Windows build too. A product installer packs that product's `src` folder, plus any folder beside it that its window loads files from; Brightdesk Notes is the only product with one, `vendor-notecraft`. The product source check accepts files from that folder for Notes only. Each platform build may run for up to two hours, because the macOS build of all eleven installers takes about 50 minutes before its upload.

The included GitHub Actions usage is the only approved compute budget. Do not enable paid usage, purchase runner minutes or fall back to a personal/self-hosted runner if capacity is unavailable. When GitHub-hosted capacity is exhausted or a job cannot be allocated, report the blocker and wait for included capacity to be available. Publishing remains a separate, explicit owner-approved action; the release workflow defaults to no publishing.

The Suite lockfile also pins ExcelJS's nested archive reader to the patched `unzipper` **0.12.5** release. A regression test checks the exact production dependency entries; the release validation runs `npm audit --audit-level=high` before any platform build.

ExcelJS's archive writer (`archiver` → `archiver-utils`) is overridden to the patched `glob` **15.0.5** release for GHSA-c6wh-w8c3-cv3g instead of downgrading ExcelJS; `tests/archiver-utils-glob.test.js` checks that both `archiver-utils` copies resolve a patched `glob` and that file expansion still works. A production-only `npm audit` reports no advisories; the remaining moderate advisories are in build-time packaging tools only.

## Standalone product source repositories

The ten root product-source directories are numbered `01-Brightdesk-Pages` through `10-Brightdesk-Workspace` so GitHub's alphabetical repository listing follows the approved product order. Each numbered directory is a Git submodule pinned to its matching standalone application repository; the original GitHub repository names and URLs are unchanged. Each follows that repository's `main` branch; the current pins are recorded in Git. The 15 December 2026 source refresh advances Pages to `290e979` and Notes to `72d4692`; the other eight product pins already matched their current standalone `main` commits. Notes now declares the same Node.js 26.14.0 LTS development runtime as the Suite. This records source revisions, not a new desktop release. Clone the Suite with `git clone --recurse-submodules`, or initialise the links in an existing checkout with `git submodule update --init --recursive`.

The Suite window start-up was repaired on 16 December 2026. The product order is now applied after its helper is loaded, and the Export button, task count, welcome description and proofing-language status are back in the window. `tests/suite-startup.test.js` runs the real page and opens the Suite home plus all ten product workspaces, and fails on any script error. Focus mode in Pages also works again, and the Lists source link now points to its own start-up repair, `9be54cd`.

On 17 December 2026 the Database, Forms, Planner, To Do and Workspace source links moved to their start-up repairs: `e561f5b`, `6528cd2`, `8366dce`, `2f108fe` and `940bbb5`. In those apps the Forms, Planner, Database and Workspace modules never loaded, because shared page scripts clashed and part of the Forms page was missing. Each repository now has `tests/page-startup.test.js` to catch this. Later that day Pages (`7d2f3ee`), Sheets (`0dc903f`), Decks (`c4a6dfa`) and Notes (`7d778b1`) moved to their own start-up repairs, and Database (`44c2c90`) and Forms (`3453f93`) to their Windows packaging fix. The other nine links then moved to the commits that stop the spell checker's background downloads, and Pages moved to `fe939a2` with the same fix. All ten links match each repository's `main`. The Suite and all ten apps open in a real Electron window on Linux without errors; Windows, macOS and the installers have not been tested this way.

All ten product repositories are public, so anyone can initialise every source link.

Run `bash scripts/update-product-repositories.sh` to refresh all ten submodule pointers together. The script refuses to update a product checkout containing local edits and stages only the Suite's gitlink changes. Review and record those changes in Brightdesk-suite; the script does not write to the standalone repositories.

Brightdesk Pages and Brightdesk Notes now point at their latest `main` revisions: Pages includes the shell-free installer build and the repaired maintenance workflow, and Notes now runs on Node.js **26.14.0** like every other Brightdesk product.

The Suite does not run these sources. They are checked out to build each product's own installer; the programs themselves are installed and started separately.

The Suite installer does not contain the ten products. Older copies of their screens remain in the Suite source, because the product installers built in this repository still use them; the Suite cannot open them. Each standalone app installer bundles only its own product renderer. The installer workflow checks out all ten submodules before building. Run `node scripts/verify-product-sources.js` before a local release build. Updating the submodule pins does not itself publish installers; releases still require successful artifact verification and the owner's separate approval.

## Renderer service isolation

The Suite loads its browser renderer files as classic scripts in a defined order. Database, Forms, Planner and Workspace service modules use private function scopes so their internal declarations cannot collide with other renderer scripts. Each module attaches only its named `Brightdesk…Service` API to the renderer window and retains its CommonJS export for tests and tooling.

The renderer integration regression test evaluates the real script order in one browser realm and exercises the fictional screenshot-data setup for the complete ten-product Suite. Keep this test current whenever a renderer script is added, moved or renamed.

The regression must remain part of the normal Node test suite; do not convert the renderer services back to unscoped classic-script declarations.

## Build toolchains

The integrated Suite uses Node.js **26.14.0 LTS**, Electron **45.8.2 stable** (bundled Node.js **24.24.0**) and electron-builder **26.18.1 stable**. The Suite Rust engine uses Rust **1.100.1**. These root toolchains are pinned or checked across the Suite package manifest, lockfile, local runtime selectors, developer container, contributor instructions and hosted workflows. The root Rust workflow validates the Suite engine and native Node-API addon. Each linked standalone product repository owns its own package manifest, lockfile, runtime pins, native implementation and CI results; a successful Suite check does not certify all ten independent product builds. Review the exact source repository's own checks before treating an app revision as release-ready.

The Suite and the ten linked products all use Electron 45.8.2. The Linux `.deb` package names the same maintainer as the products.

The Suite's Node-API module is generated from the root `rust/` workspace by `scripts/build-native.js` and written to `native/brightdesk_engine.node`. For macOS, the build combines the ARM64 and x64 Rust outputs into the universal module used by the Suite installer. Keep the Suite Rust source, Cargo manifests and lockfiles in version control, and regenerate native modules on the GitHub-hosted build runner rather than storing generated binaries in Git. Native engines in the independent product repositories are maintained and verified separately.

`npm run check:node` (`scripts/check-node24.js`) reads the required Node.js version only from `package.json` `engines.node`, so a runtime update never needs a second edit there; a missing value is reported as an error. `scripts/build-app.js` starts electron-builder's own CLI with the running Node.js binary instead of `npx` through a shell, so standalone app builds on Windows work from project folders whose paths contain spaces or shell characters. `tests/check-node-runtime.test.js` and `tests/build-app-invocation.test.js` cover both.

The build tools depend on `semver` 7 and `plist`. `package.json` overrides pin them to the patched `semver` **7.8.6** and `plist` **5.2.2**, so `npm audit --audit-level=high` passes. Older `semver` 5 and 6 copies used by other build tools are left as they are. ExcelJS keeps the patched `unzipper` **0.12.5**; `tests/dependency-security.test.js` checks the copy ExcelJS actually loads, whether npm nests it or shares the top-level one.

The automated screenshot capture and screenshot-evidence helpers remain in `src/` for GitHub CI and regression tests. They load only when the explicit screenshot-test environment flag is enabled and are excluded from customer installer packages.

## Microsoft open-source reuse

Brightdesk's portfolio-wide record of selected Microsoft-published source, product destinations, source provenance, runtime-integration boundaries and screened alternatives is maintained in [the Microsoft open-source reuse register](MICROSOFT_OPEN_SOURCE_REUSE_REGISTER.md). Product-local source maps record the actual files preserved in each product. A source snapshot is not a completed or verified runtime feature.

### Spelling dictionaries and the network

On Windows and Linux, Electron's built-in spell checker used to download dictionaries from a Google server when the program opened. `src/spellcheck-network.js` stops that. The automatic red underlines therefore no longer appear there. Spelling can be checked only with a dictionary installed through Brightdesk, and no Brightdesk dictionary pack has been released yet. macOS keeps its own spell checker.

### Saved work after a sudden stop

`src/storage-durability.js` writes saved work to disk every second. Before this, work shown as saved could be lost if the program was forced to stop within a few seconds. Changes from the last second or so can still be lost.

### Language files after an update

The program used to refuse to start when the language file on the computer differed from its own, which every update with new wording would have caused. `src/language-pack-store.js` now replaces that file with the copy inside the program. A changed file is never used.


### Mac microphone permission

A signed Mac build blocks the microphone unless the installer declares it. `installer/entitlements.mac.plist` now does, so dictation and local voice conversion can ask for permission once the installers are signed. This has not been tested in a signed build, because signing credentials are not set up yet.
