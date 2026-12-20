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

<p align="center"><img src="assets/product-experience/brightdesk-home-window.svg" alt="Brightdesk Suite Home window with all ten products" width="100%"></p>

This is a vector drawing of the real Suite Home window as it was on 20 December 2026, running from source on Linux before any product is installed. It is not a verified screenshot of an installed copy.

### Design reference

<p align="center"><img src="assets/product-experience/brightdesk-home.svg" alt="Brightdesk Suite Home design showing a 76-pixel full-height vertical navigation rail with stacked Home, Apps and Files icons and labels beside all ten product cards" width="100%"></p>

The artwork above is the refreshed Home screen design reference. It shows the intended Brightdesk Suite appearance: a narrow, full-height navigation rail on the far left, ten original product cards, and Notifications and Settings controls.

The illustrated rail is **76 px wide** at the 1600 × 900 reference size and runs the full height of the screen. It contains only three vertically stacked navigation buttons: each has its original icon above its name — **Home**, **Apps** and **Files**. **Home** is selected. There are no secondary descriptions, extra sidebar heading, repeated Brightdesk logo or wordmark, divider, or footer in this artwork. The Files icon is an open folder with a visible document stack.

This is Brightdesk’s own design, using its original solid navy colour, icons and labels while taking compact far-left navigation-rail proportions as inspiration from Adobe Creative Cloud. The running Suite uses the same **76 px rail** on its Home, Apps and Files screens. Each destination is a real button, with its original icon above its name: **Home** opens the Home view, **Apps** opens product management, and **Files** opens local file access. The selected destination is highlighted. The rail has no secondary descriptions, extra heading, repeated Brightdesk logo or wordmark, divider, or footer. The Suite identity remains in the installed application identity and native application window.

When a product workspace is active in the Suite, the Suite-level Home/Apps/Files rail is replaced by the wider contextual **SWITCH PRODUCT** sidebar. It shows other installed products that are enabled for navigation, excluding the active product and products the user has hidden. This preserves readable product names and keeps the compact rail focused on the three Suite destinations.

The top bar reads **Your apps**. The product grid is headed **Your products** with the line **Ten focused tools, connected by one Brightdesk experience.** The redundant **MY APPS** label is hidden on Home so the section has one clear heading. The ten Home cards always appear left-to-right, top-to-bottom in this exact order: **Brightdesk Pages**, **Brightdesk Sheets**, **Brightdesk Decks**, **Brightdesk Notes**, **Brightdesk Database**, **Brightdesk Forms**, **Brightdesk Lists**, **Brightdesk Planner**, **Brightdesk To Do**, then **Brightdesk Workspace**. The Apps catalogue and Switch product navigation use the same order; saved installation order and filtering never reorder the remaining cards. Every Home card shows its full Brightdesk product name.

The live Home, Apps and Files screens now use the same **76 px solid-navy rail** shown in the artwork. Product workspaces retain the wider contextual Switch product sidebar. The artwork’s main area retains a 34 px Home heading, 38 px circular Notifications and Settings controls, and 240 px product cards with 16 px column and 18 px row gaps. The grid presents five cards per row at this size and adapts to fewer columns on narrower screens.

Home opens to the ten-product grid: five products across and two down, with fewer across in a smaller window. Apps uses the same grid for the installed apps only: those in use come first and are marked **In use**. Apps opens product management. Files provides local Open file and Save project actions. Product settings let users hide or restore an enabled product. Hiding a product removes it from the contextual navigation shown in the **Switch product** sidebar, but does not uninstall the product, remove local files or remove it from the Suite.

The Home artwork is the approved visual reference for the running Suite Home experience. Keep the live Home, Apps and Files rail aligned with this design.

## Independent application launching

When a standalone Brightdesk product is installed and registered with the operating system, choosing **Open** in the Suite launches that product as its own desktop application. If the product is not installed, the Suite says so and opens nothing else. It never runs a product inside itself.

Installing, hiding or closing a product remains separate from the local documents it owns.

The native launcher checks the registrations produced by both the Suite's combined product packaging and the individual product repositories. On Windows it recognises the Brightdesk Start Menu group and a product shortcut placed directly in Programs. On macOS it uses the product's `org.brightdesk.<app-id>` bundle identifier. On Linux it recognises the canonical `org.brightdesk.<app-id>.desktop` entry and the standalone package's executable-name fallback. This keeps the Suite's **Open** action connected when a product was installed from either approved packaging path.

Opening an app starts the program already installed on that computer. Each card has one main button, **Open** or **Install**. **Update** and **Uninstall** are in the three dots menu of an installed app:

- **Install** and **Update** ask GitHub for the product's latest release and open its official page in the browser. The person downloads and runs the installer. The Suite never runs a downloaded file itself. No product has been released yet, so both currently say there is nothing to download.
- **Uninstall** asks first, then starts the program's own uninstaller on Windows, moves the program to the Trash on macOS, or removes its DEB package on Linux after the system asks for permission. Documents stay on the computer. An AppImage that was added by hand has to be removed by hand.

The **cogwheel** opens Language settings: the display language, the spelling language and the dictionaries. The sidebar and the bell stay on that page.

**Updates** are in the bell. Every time the Suite opens, in both modes, it asks GitHub for the latest releases of the Suite and of the installed apps. Nothing about the person or their documents is sent. Without a connection the Suite stays quiet.

1. A new version asks once, in a pop-up with **Update** and **Later**.
2. After **Later**, or once it has been seen in the bell, that version does not pop up again. The person stays on the current version, and the update waits in the bell. Clear all does not remove it.
3. When the update is installed, it leaves the bell and a short message names the new version. A still newer version asks again.

| Mode | The Suite itself | Installed apps |
| --- | --- | --- |
| Manual (starting choice) | Asks; the person chooses Update Suite | Asks; the person chooses Update |
| Automatic | Downloads by itself, speaks up when the update is ready, and installs when the Suite closes. After Later, that version is not installed by itself. Looks again every six hours | Asks; looks again every six hours; the person chooses Update |

Automatic updates of the Suite itself need a published release. Until then the Suite says that updates are not available for this build. A Suite installed from the DEB package is updated by installing the newer DEB.

The Suite reads what is installed from the operating system when it starts and whenever its window is used again (`src/product-manager.js`). It keeps no list of its own.

## Shared local JSON storage

The Suite renderer uses the Brightdesk Common-Libs JSON/storage helper locally from `src/vendor/brightdesk-common-libs/json-storage.js`. The checked-in source is pinned to `conz20/Brightdesk-Common-Libs` revision `5adecbc4d1e4236a1587bd295addeb706f1aab86`, source path `src/browser/json-storage.js`, Git blob `c32eed522d283bcf24aeda25729c79f655b37497`. The vendor metadata records this exact provenance.

Document data, legacy document migration and app-setup JSON use the shared `cloneJsonValue`, `readJsonValue` and `writeJsonValue` helpers. The existing `brightdesk-docs-v3`, `brightdesk-docs-v2`, per-product document keys and `brightdesk-app-setup-v1` keys are preserved. The helper is bundled locally; no network request, package registry access or cloud storage is added. Product-specific data models and recovery behavior remain owned by the Suite.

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

Customer-facing product names use the full Brightdesk name and follow this exact order: **Brightdesk Pages, Brightdesk Sheets, Brightdesk Decks, Brightdesk Notes, Brightdesk Database, Brightdesk Forms, Brightdesk Lists, Brightdesk Planner, Brightdesk To Do and Brightdesk Workspace**. Use shorter labels only when a control is genuinely space-constrained; keep the full Brightdesk name in product headings, Home cards, app titles and installer identity.

## Brand consistency

Brightdesk is written as one word with a capital **B** in normal text. Keep the four-panel Suite mark, wordmark, colour palette, product names and original product icons consistent wherever Brightdesk is presented.

Do not add products, alter approved product names, introduce unrelated visual marks, or place Suite branding inside the Home artwork. The Suite identity and the ten product identities work together as one original Brightdesk family.


## GitHub-only build and release automation

Brightdesk development, tests, installer builds, artifact verification and release preparation run on GitHub-hosted GitHub Actions runners. The Suite release pipeline uses GitHub-hosted Linux for preparation and collection, plus GitHub-hosted Linux, Windows and macOS runners for their matching platform builds. It does not require the owner's MacBook, another personal computer, WSL or a self-hosted runner.

The included GitHub Actions usage is the only approved compute budget. Do not enable paid usage, purchase runner minutes or fall back to a personal/self-hosted runner if capacity is unavailable. When GitHub-hosted capacity is exhausted or a job cannot be allocated, report the blocker and wait for included capacity to be available. Publishing remains a separate, explicit owner-approved action; the release workflow defaults to no publishing.

The Suite lockfile also pins ExcelJS's nested archive reader to the patched `unzipper` **0.12.5** release. A regression test checks the exact production dependency entries; the release validation runs `npm audit --audit-level=high` before any platform build.

ExcelJS's archive writer (`archiver` → `archiver-utils`) is overridden to the patched `glob` **15.0.5** release for GHSA-c6wh-w8c3-cv3g instead of downgrading ExcelJS; `tests/archiver-utils-glob.test.js` checks that both `archiver-utils` copies resolve a patched `glob` and that file expansion still works. A production-only `npm audit` reports no advisories; the remaining moderate advisories are in build-time packaging tools only.


## Standalone product source repositories

The ten root product-source directories are numbered `01-Brightdesk-Pages` through `10-Brightdesk-Workspace` so GitHub's alphabetical repository listing follows the approved product order. Each numbered directory is a Git submodule pinned to its matching standalone application repository; the original GitHub repository names and URLs are unchanged. Each follows that repository's `main` branch; the current pins are recorded in Git. The 15 December 2026 source refresh advances Pages to `290e979` and Notes to `72d4692`; the other eight product pins already matched their current standalone `main` commits. Notes now declares the same Node.js 26.14.0 LTS development runtime as the Suite. This records source revisions, not a new desktop release. Clone the Suite with `git clone --recurse-submodules`, or initialise the links in an existing checkout with `git submodule update --init --recursive`.

The Suite window start-up was repaired on 16 December 2026. The product order is now applied after its helper is loaded, and the Export button, task count, welcome description and proofing-language status are back in the window. `tests/suite-startup.test.js` runs the real page and opens the Suite home plus all ten product workspaces, and fails on any script error. Focus mode in Pages also works again, and the Lists source link now points to its own start-up repair, `9be54cd`.

On 17 December 2026 the Database, Forms, Planner, To Do and Workspace source links moved to their start-up repairs: `e561f5b`, `6528cd2`, `8366dce`, `2f108fe` and `940bbb5`. In those apps the Forms, Planner, Database and Workspace modules never loaded, because shared page scripts clashed and part of the Forms page was missing. Each repository now has `tests/page-startup.test.js` to catch this. Later that day Pages (`7d2f3ee`), Sheets (`0dc903f`), Decks (`c4a6dfa`) and Notes (`7d778b1`) moved to their own start-up repairs, and Database (`44c2c90`) and Forms (`3453f93`) to their Windows packaging fix. The other nine links then moved to the commits that stop the spell checker's background downloads, and Pages moved to `fe939a2` with the same fix. All ten links match each repository's `main`. The Suite and all ten apps open in a real Electron window on Linux without errors; Windows, macOS and the installers have not been tested this way.

Brightdesk Notes and Brightdesk Lists remain private repositories, so developers need existing GitHub access to initialise those two source links. Their private source is not copied into or republished by the public Suite repository.

Run `bash scripts/update-product-repositories.sh` to refresh all ten submodule pointers together. The script refuses to update a product checkout containing local edits and stages only the Suite's gitlink changes. Review and record those changes in Brightdesk-suite; the script does not write to the standalone repositories.

Brightdesk Pages and Brightdesk Notes now point at their latest `main` revisions: Pages includes the shell-free installer build and the repaired maintenance workflow, and Notes now runs on Node.js **26.14.0** like every other Brightdesk product.

The Suite does not run these sources. They are checked out to build each product's own installer; the programs themselves are installed and started separately.

The Suite installer does not contain the ten products. Older copies of their screens remain in the Suite source, because the product installers built in this repository still use them; the Suite cannot open them. Each standalone app installer bundles only its own product renderer. The installer workflow checks out all ten submodules before building. Run `node scripts/verify-product-sources.js` before a local release build. Updating the submodule pins does not itself publish installers; releases still require successful artifact verification and the owner's separate approval.

## Renderer service isolation

The Suite loads its browser renderer files as classic scripts in a defined order. Database, Forms, Planner and Workspace service modules use private function scopes so their internal declarations cannot collide with other renderer scripts. Each module attaches only its named `Brightdesk…Service` API to the renderer window and retains its CommonJS export for tests and tooling.

The renderer integration regression test evaluates the real script order in one browser realm and exercises the fictional screenshot-data setup for the complete ten-product Suite. Keep this test current whenever a renderer script is added, moved or renamed.

The regression must remain part of the normal Node test suite; do not convert the renderer services back to unscoped classic-script declarations.


## Build toolchains

The integrated Suite uses Node.js **26.14.0 LTS**, Electron **45.8.0 stable** (bundled Node.js **24.24.0**) and electron-builder **26.18.1 stable**. The Suite Rust engine uses Rust **1.100.1**. These root toolchains are pinned or checked across the Suite package manifest, lockfile, local runtime selectors, developer container, contributor instructions and hosted workflows. The root Rust workflow validates the Suite engine and native Node-API addon. Each linked standalone product repository owns its own package manifest, lockfile, runtime pins, native implementation and CI results; a successful Suite check does not certify all ten independent product builds. Review the exact source repository's own checks before treating an app revision as release-ready.

The Suite and the ten linked products all use Electron 45.8.0. The Linux `.deb` package names the same maintainer as the products.

The Suite's Node-API module is generated from the root `rust/` workspace by `scripts/build-native.js` and written to `native/brightdesk_engine.node`. For macOS, the build combines the ARM64 and x64 Rust outputs into the universal module used by the Suite installer. Keep the Suite Rust source, Cargo manifests and lockfiles in version control, and regenerate native modules on the GitHub-hosted build runner rather than storing generated binaries in Git. Native engines in the independent product repositories are maintained and verified separately.

`npm run check:node` (`scripts/check-node24.js`) reads the required Node.js version only from `package.json` `engines.node`, so a runtime update never needs a second edit there; a missing value is reported as an error. `scripts/build-app.js` starts electron-builder's own CLI with the running Node.js binary instead of `npx` through a shell, so standalone app builds on Windows work from project folders whose paths contain spaces or shell characters. `tests/check-node-runtime.test.js` and `tests/build-app-invocation.test.js` cover both.

The automated screenshot capture and screenshot-evidence helpers remain in `src/` for GitHub CI and regression tests. They load only when the explicit screenshot-test environment flag is enabled and are excluded from customer installer packages.

## Microsoft open-source reuse

Brightdesk's portfolio-wide record of selected Microsoft-published source, product destinations, source provenance, runtime-integration boundaries and screened alternatives is maintained in [the Microsoft open-source reuse register](docs/MICROSOFT_OPEN_SOURCE_REUSE_REGISTER.md). Product-local source maps record the actual files preserved in each product. A source snapshot is not a completed or verified runtime feature.

### Spelling dictionaries and the network

On Windows and Linux, Electron's built-in spell checker used to download dictionaries from a Google server when the program opened. `src/spellcheck-network.js` stops that. The automatic red underlines therefore no longer appear there. Spelling can be checked only with a dictionary installed through Brightdesk, and no Brightdesk dictionary pack has been released yet. macOS keeps its own spell checker.

### Saved work after a sudden stop

`src/storage-durability.js` writes saved work to disk every second. Before this, work shown as saved could be lost if the program was forced to stop within a few seconds. Changes from the last second or so can still be lost.

### Language files after an update

The program used to refuse to start when the language file on the computer differed from its own, which every update with new wording would have caused. `src/language-pack-store.js` now replaces that file with the copy inside the program. A changed file is never used.


## Local voice conversion

Brightdesk Office Suite includes a dedicated Voice conversion entry in its launcher. It opens the same shared Brightdesk Voice manager used by the ten standalone apps. Compatible VFRM model bundles are imported locally, with model licence and source-voice permission confirmations recorded on this device. Microphone capture, voice conversion and speaker output stay in the native process; the renderer only receives control and status events. Dictation remains a separate speech-to-text feature.

The Suite installer builds and packages the pinned CPU RVC native host with its matching oneDNN THREADPOOL runtime and legal notices. No voice weights are bundled. The standalone applications have their own manager entry and installer integration. See [Brightdesk Voice PR #68](https://github.com/conz20/Brightdesk-Voice/pull/68).

**Rollout status:** part of the current source, not yet in a released installer. Automated checks build the installers with the Voice engine inside on Windows x64, macOS universal and Linux x64. Converting a real voice with a licensed model, microphone and speakers has not been tested yet.
