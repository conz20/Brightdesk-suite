# Standalone product source repositories

The ten `Brightdesk-*` directories at the repository root are Git submodules that pin the corresponding standalone product repository. The pins in this update point to the latest `main` commits verified on 15 December 2026.

## The ten linked applications

| Suite directory | Source repository |
| --- | --- |
| `Brightdesk-Pages` | [conz20/Brightdesk-Pages](https://github.com/conz20/Brightdesk-Pages) |
| `Brightdesk-Sheets` | [conz20/Brightdesk-Sheets](https://github.com/conz20/Brightdesk-Sheets) |
| `Brightdesk-Decks` | [conz20/Brightdesk-Decks](https://github.com/conz20/Brightdesk-Decks) |
| `Brightdesk-Notes` | [conz20/Brightdesk-Notes](https://github.com/conz20/Brightdesk-Notes) |
| `Brightdesk-Database` | [conz20/Brightdesk-Database](https://github.com/conz20/Brightdesk-Database) |
| `Brightdesk-Forms` | [conz20/Brightdesk-Forms](https://github.com/conz20/Brightdesk-Forms) |
| `Brightdesk-Lists` | [conz20/Brightdesk-Lists](https://github.com/conz20/Brightdesk-Lists) |
| `Brightdesk-Planner` | [conz20/Brightdesk-Planner](https://github.com/conz20/Brightdesk-Planner) |
| `Brightdesk-To-Do` | [conz20/Brightdesk-To-Do](https://github.com/conz20/Brightdesk-To-Do) |
| `Brightdesk-Workspace` | [conz20/Brightdesk-Workspace](https://github.com/conz20/Brightdesk-Workspace) |

## Getting the source

Clone the Suite and all product sources:

```sh
git clone --recurse-submodules https://github.com/conz20/Brightdesk-suite.git
```

For an existing checkout:

```sh
git submodule update --init --recursive
```

**Brightdesk Notes and Brightdesk Lists are private repositories.** A developer must already have GitHub access to those repositories to initialise those two submodules. Their source is not copied into or republished by the public Suite repository.

## Updating the ten pins

Run:

```sh
bash scripts/update-product-repositories.sh
```

The script fetches each configured `main` branch, updates only the ten submodule pointers, and stages those pointer changes. Review the resulting ten commit changes and commit them in the Suite repository. It does not write to any standalone product repository.

## Suite application integration

Each product directory contains its own complete `src/` renderer. When a customer opens a product from the Suite and no separately installed copy is registered, the Suite loads that product's own `src/index.html` rather than the older generic Suite workspace. Its relative styles, scripts, fonts, icons and product assets remain inside that product source directory.

The Suite shell supplies a shared, sandboxed preload bridge and selects the corresponding product file service. Pages also receives its scoped dictation permission, retained DOCX source model and local recovery APIs. Decks receives its presenter and audience windows for slide-show mode. Lists receives the Suite-owned desktop-installer link service. Other product windows use their own current renderer and file service with the shared Suite file and project dialogs.

The Suite installer packages all ten product renderer source folders. A single-app installer packages only its selected product renderer. The build workflow initialises all ten submodules, including the private Notes and Lists sources, before building installers. Local developers must initialise the submodules before building. If a source is unavailable in an ordinary checkout, the Suite retains the common renderer fallback rather than attempting to load an absent directory.

The npm workspaces under `apps/` also build from these same product sources. Each Vite configuration uses `scripts/product-vite-config.mjs` to set the build root to the matching `Brightdesk-*/src` directory and write the bundled renderer to that workspace's `dist/` directory. The old standalone demo pages have been removed; when a submodule is not initialised, the workspace shows a clear source-initialisation fallback. The root npm workspace list now contains all ten customer applications, including Workspace.

## Updating and verifying

Run:

```sh
bash scripts/update-product-repositories.sh
```

The script updates only the ten submodule pointers and stages those pointer changes in Brightdesk-suite. It does not write to the standalone repositories.

Before building installers, run:

```sh
node scripts/verify-product-sources.js
```

This verifies that each application source directory contains its required renderer, preload, main-process and style entry files. A successful Suite test run verifies the shared integration code; each product repository's own CI remains the authority for its product-specific code.

Updating a source pin does not itself rebuild or install an application. The approved installer workflow must build and verify the new Suite or product installer, and publishing remains a separate owner-approved release action.
