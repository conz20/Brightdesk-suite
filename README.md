# Brightdesk Suite

> **Portfolio contract:** This repository follows the [Brightdesk Portfolio Charter](https://github.com/conz20/Brightdesk-suite/blob/main/docs/architecture/BRIGHTDESK_PORTFOLIO_CHARTER.md) alongside its repository-specific requirements.


**Ten focused desktop products. One consistent Brightdesk experience.**

Brightdesk is an independent, local-first desktop productivity suite. It uses original product names, code, interface design and artwork. It is not affiliated with Microsoft, Adobe or ArtCraft.

## Brightdesk identity

Brightdesk has its own original visual identity: a geometric four-panel mark, a distinctive wordmark, a deep-navy foundation and a cyan-to-violet accent gradient. The identity is recognisable across the Suite and all ten products.

<p align="center"><img src="assets/brand/brightdesk-logo.svg" alt="Brightdesk Office Suite logo: the original four-panel mark and Brightdesk wordmark" width="420"></p>

The full logo combines the four-panel symbol with the **brightdesk** wordmark and **OFFICE SUITE** lettering. The standalone application mark is the four-panel symbol without the wordmark. View the [full Brightdesk logo SVG](assets/brand/brightdesk-logo.svg) or the [standalone Suite mark SVG](src/assets/brand/brightdesk-suite-mark.svg).

The Suite's identity belongs in the installed application identity and native application window, not repeated inside the Home artwork. The Home design stays focused on the customer's products and work.

## The Brightdesk Suite experience

<p align="center"><img src="assets/product-experience/brightdesk-home.svg" alt="Brightdesk Suite Home design showing a 76-pixel full-height vertical navigation rail with stacked Home, Apps and Files icons and labels beside all ten product cards" width="100%"></p>

The artwork above is the refreshed Home screen design reference. It shows the intended Brightdesk Suite appearance: a narrow, full-height navigation rail on the far left, ten original product cards, and Notifications and Settings controls.

The illustrated rail is **76 px wide** at the 1600 × 900 reference size and runs the full height of the screen. It contains only three vertically stacked navigation buttons: each has its original icon above its name — **Home**, **Apps** and **Files**. **Home** is selected. There are no secondary descriptions, extra sidebar heading, repeated Brightdesk logo or wordmark, divider, or footer in this artwork. The Files icon is an open folder with a visible document stack.

This is Brightdesk’s own design, using its original solid navy colour, icons and labels while taking compact far-left navigation-rail proportions as inspiration from Adobe Creative Cloud. The running Suite uses the same **76 px rail** on its Home, Apps and Files screens. Each destination is a real button, with its original icon above its name: **Home** opens the Home view, **Apps** opens product management, and **Files** opens local file access. The selected destination is highlighted. The rail has no secondary descriptions, extra heading, repeated Brightdesk logo or wordmark, divider, or footer. The Suite identity remains in the installed application identity and native application window.

When a product workspace is active in the Suite, the Suite-level Home/Apps/Files rail is replaced by the wider contextual **SWITCH PRODUCT** sidebar. It shows other installed products that are enabled for navigation, excluding the active product and products the user has hidden. This preserves readable product names and keeps the compact rail focused on the three Suite destinations.

The top bar reads **Your apps**. The product grid is headed **Your products** with the line **Ten focused tools, connected by one Brightdesk experience.** The redundant **MY APPS** label is hidden on Home so the section has one clear heading.

The live Home, Apps and Files screens now use the same **76 px solid-navy rail** shown in the artwork. Product workspaces retain the wider contextual Switch product sidebar. The artwork’s main area retains a 34 px Home heading, 38 px circular Notifications and Settings controls, and 240 px product cards with 16 px column and 18 px row gaps. The grid presents five cards per row at this size and adapts to fewer columns on narrower screens.

Home opens to the ten-product grid. Apps opens product management. Files provides local Open file and Save project actions. Product settings let users hide or restore an enabled product. Hiding a product removes it from the contextual navigation shown in the **Switch product** sidebar, but does not uninstall the product, remove local files or remove it from the Suite.

The Home artwork is the approved visual reference for the running Suite Home experience. Keep the live Home, Apps and Files rail aligned with this design.

## Independent application launching

When a standalone Brightdesk product is installed and registered with the operating system, choosing **Open** in the Suite launches that product as its own desktop application. It uses that product repository's installed build, rather than rendering the Suite's embedded workspace. If the standalone product is not installed, the Suite opens its bundled workspace instead. A genuine launch error is reported rather than silently switching to a different implementation.

The Suite keeps one window per product when using its bundled fallback, focuses an already-open product window, and lets each product window close independently. Installing, hiding or closing a product remains separate from the local documents it owns.

The native launcher checks the registrations produced by both the Suite's combined product packaging and the individual product repositories. On Windows it recognises the Brightdesk Start Menu group and a product shortcut placed directly in Programs. On macOS it uses the product's `org.brightdesk.<app-id>` bundle identifier. On Linux it recognises the canonical `org.brightdesk.<app-id>.desktop` entry and the standalone package's executable-name fallback. This keeps the Suite's **Open** action connected when a product was installed from either approved packaging path.

Opening a registered app is a launch operation, not an update or installation operation: the Suite starts the standalone build already installed on that device. An updated product installer must be delivered through the approved Brightdesk release process before the installed app itself changes.

## The ten Brightdesk products

These are the only products in the approved suite. The ten-product lineup is complete.

| Product | Original icon | Purpose |
| --- | :---: | --- |
| **Brightdesk Pages** | <img src="assets/icons/pages.svg" alt="Pages icon" width="48"> | Create and format documents, letters and reports. |
| **Brightdesk Sheets** | <img src="assets/icons/sheets.svg" alt="Sheets icon" width="48"> | Work with spreadsheets, formulas, calculations and data. |
| **Brightdesk Decks** | <img src="assets/icons/decks.svg" alt="Decks icon" width="48"> | Create, edit and present slide presentations. |
| **Brightdesk Notes** | <img src="assets/icons/notes.svg" alt="Notes icon" width="48"> | Capture and organise quick notes and ideas. |
| **Brightdesk Database** | <img src="assets/icons/database.svg" alt="Database icon" width="48"> | Build local tables, define fields and manage records. |
| **Brightdesk Forms** | <img src="assets/icons/forms.svg" alt="Forms icon" width="48"> | Create forms, preview questions and collect responses locally. |
| **Brightdesk Lists** | <img src="assets/icons/lists.svg" alt="Lists icon" width="48"> | Organise records with custom columns, search, filters and sorting. |
| **Brightdesk Planner** | <img src="assets/icons/planner.svg" alt="Planner icon" width="48"> | Organise plans, buckets, tasks, priorities and progress. |
| **Brightdesk To Do** | <img src="assets/icons/to-do.svg" alt="To Do icon" width="48"> | Manage personal tasks, due dates and daily priorities. |
| **Brightdesk Workspace** | <img src="assets/icons/workspace.svg" alt="Workspace icon" width="48"> | Bring project pages, notes, checklists and information together. |

Brightdesk-AI is internal development tooling, not an eleventh customer product. Brightdesk-Wiki is the separate online help resource, not a product inside the Suite. Outlook, OneDrive, Teams and other unapproved products are not part of Brightdesk.

## Visual language

The Brightdesk visual language is professional, clear, calm and recognisable across the Suite and all ten products.

### Core colours

| Colour | Hex value | Use |
| --- | --- | --- |
| Deep navy | `#101B35` | Primary identity background and navigation |
| Bright cyan | `#53C8E8` | Primary gradient highlight |
| Violet | `#7868E8` | Primary gradient finish |
| Soft violet | `#8C7CF0` | Supporting identity accent |
| Teal | `#43B9A7` | Supporting identity accent |
| Blue | `#4B8DE8` | Supporting identity accent |
| Ink | `#17233D` | Primary wordmark and heading colour |
| Slate | `#63718B` | Secondary text |

### Typography and layout

- Use a clear sans-serif typeface with strong readability.
- Keep the Brightdesk wordmark visually distinct from product names.
- Use consistent spacing, alignment, corner radii and restrained shadows.
- Give each product its own recognisable accent colour and original icon.
- Keep layouts focused and uncluttered, with clear headings and readable controls.
- Use the same approved visual system across Windows, macOS and Linux; adapt only operating-system conventions where needed.

### Product identity

Use each product's original SVG icon consistently in the Suite Home cards, product navigation, application windows and product artwork. Do not substitute emoji, generic symbols or another product's icon.

Product names must remain exactly: **Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace**.

## Brand consistency

Brightdesk is written as one word with a capital **B** in normal text. Keep the four-panel Suite mark, wordmark, colour palette, product names and original product icons consistent wherever Brightdesk is presented.

Do not add products, alter approved product names, introduce unrelated visual marks, or place Suite branding inside the Home artwork. The Suite identity and the ten product identities work together as one original Brightdesk family.


## GitHub-only build and release automation

Brightdesk development, tests, installer builds, artifact verification and release preparation run on GitHub-hosted GitHub Actions runners. The Suite release pipeline uses GitHub-hosted Linux for preparation and collection, plus GitHub-hosted Linux, Windows and macOS runners for their matching platform builds. It does not require the owner's MacBook, another personal computer, WSL or a self-hosted runner.

The included GitHub Actions usage is the only approved compute budget. Do not enable paid usage, purchase runner minutes or fall back to a personal/self-hosted runner if capacity is unavailable. When GitHub-hosted capacity is exhausted or a job cannot be allocated, report the blocker and wait for included capacity to be available. Publishing remains a separate, explicit owner-approved action; the release workflow defaults to no publishing.

The Suite lockfile also pins ExcelJS's nested archive reader to the patched `unzipper` **0.12.5** release. A regression test checks the exact production dependency entries; the release validation runs `npm audit --audit-level=high` before any platform build.

ExcelJS's archive writer (`archiver` → `archiver-utils`) is overridden to the patched `glob` **15.0.5** release for GHSA-c6wh-w8c3-cv3g instead of downgrading ExcelJS; `tests/archiver-utils-glob.test.js` checks that both `archiver-utils` copies resolve a patched `glob` and that file expansion still works. A production-only `npm audit` reports no advisories; the remaining moderate advisories are in build-time packaging tools only.


## Canonical product repository and download links

The ten embedded product workspaces keep their repository references aligned with the separately maintained Brightdesk product repositories. Product documentation, repository seed templates, test fixtures and standalone download URL generation use the current canonical `conz20` GitHub owner. Standalone product download links resolve to the matching asset path in the Brightdesk Suite release repository; a link does not mean an installer has been published or passed release verification. Keep each embedded copy and its independent product repository in sync when changing release URLs or product metadata.

## Renderer service isolation

The Suite loads its browser renderer files as classic scripts in a defined order. Database, Forms, Planner and Workspace service modules use private function scopes so their internal declarations cannot collide with other renderer scripts. Each module attaches only its named `Brightdesk…Service` API to the renderer window and retains its CommonJS export for tests and tooling.

The renderer integration regression test evaluates the real script order in one browser realm and exercises the fictional screenshot-data setup for the complete ten-product Suite. Keep this test current whenever a renderer script is added, moved or renamed.

The regression must remain part of the normal Node test suite; do not convert the renderer services back to unscoped classic-script declarations.


## Build toolchains

The Suite and its embedded product workspaces use the exact Node.js **26.14.0 LTS** development runtime and Electron **45.6.1 stable** (bundled Node.js **24.23.0**) for the desktop shell. Installer builds use electron-builder **26.18.1 stable**. Rust builds use the exact Rust **1.100.1** toolchain; the Suite engine and all ten embedded product Rust workspaces declare Rust **1.88** as their minimum supported version. These versions are pinned or checked across package manifests, lockfiles, local runtime selectors, developer containers, contributor instructions and hosted workflows. The dedicated Rust workflow checks formatting, Clippy, tests and release builds across all eleven embedded workspaces, then builds and tests the Suite Node-API addon. The ten embedded product repositories also use these same toolchains in their developer bootstrap scripts and repository-generation instructions. Cargo dependencies are included in the weekly Dependabot review alongside npm and GitHub Actions. When a newer official stable version is released, update every corresponding embedded copy, lockfile and regression test together; the owner has authorized these stable-version updates without per-version approval.

The Suite's Node-API module is generated from the root `rust/` workspace by `scripts/build-native.js` and written to `native/brightdesk_engine.node`. For macOS, the build combines the ARM64 and x64 Rust outputs into the universal module used by the Suite installer. Architecture-labelled `.node` copies inside the ten embedded product snapshots are generated outputs, not product source or Suite installer inputs. Keep the Rust source, Cargo manifests and lockfiles in version control, and regenerate native modules on the GitHub-hosted build runner rather than storing nested binary outputs in Git.

`npm run check:node` (`scripts/check-node24.js`) reads the required Node.js version only from `package.json` `engines.node`, so a runtime update never needs a second edit there; a missing value is reported as an error. `scripts/build-app.js` starts electron-builder's own CLI with the running Node.js binary instead of `npx` through a shell, so standalone app builds on Windows work from project folders whose paths contain spaces or shell characters. `tests/check-node-runtime.test.js` and `tests/build-app-invocation.test.js` cover both.

The automated screenshot capture and screenshot-evidence helpers remain in `src/` for GitHub CI and regression tests. They load only when the explicit screenshot-test environment flag is enabled and are excluded from customer installer packages.

## Shared typography source hand-off

The Suite contains a pinned, offline source snapshot of the Brightdesk Type Preview system-font metadata contract, secure native-helper adapters and the original Linux Fontconfig, macOS Core Text and Windows DirectWrite collector source under `vendor/brightdesk-type-preview/`. Exact upstream revisions and source blob identifiers are recorded in [the vendor provenance note](vendor/brightdesk-type-preview/VENDOR.md). The Electron main process exposes a read-only discovery method to registered Brightdesk windows through preload. The `native:build` release command compiles the operating-system collector and stages it beneath `native/system-font-discovery`; Electron Builder copies the verified helper into the app's external Resources directory, outside ASAR, while the pinned JavaScript contract is included in ASAR. The public [three-platform native collector workflow](.github/workflows/native-system-font-discovery.yml) builds, stages and launches each collector through the actual trusted adapter. The universal Mac installer workflow verifies the helper inside the packaged `.app`, including executable permission and both `arm64`/`x86_64` slices. The release matrix also contains a gate to verify the helper in all eleven Suite and standalone app bundles before installer artifact verification. A source checkout without a staged helper returns an unavailable status rather than launching an arbitrary executable. Aptos remains local-system-only; no Aptos font binaries are included or redistributed.

## Microsoft open-source reuse

Brightdesk's portfolio-wide record of selected Microsoft-published source, product destinations, source provenance, runtime-integration boundaries and screened alternatives is maintained in [the Microsoft open-source reuse register](docs/MICROSOFT_OPEN_SOURCE_REUSE_REGISTER.md). Product-local source maps record the actual files preserved in each product. A source snapshot is not a completed or verified runtime feature.
