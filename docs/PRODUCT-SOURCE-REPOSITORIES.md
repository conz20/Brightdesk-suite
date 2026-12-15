# Standalone product source repositories

The ten numbered directories at the repository root are Git submodules that pin the corresponding standalone product repositories. Their numeric prefixes make GitHub's alphabetical root listing follow the approved customer-product order; original remote repository names and URLs remain unchanged. The pins in this update point to the latest `main` commits verified on 15 December 2026.

## The ten linked applications

| Suite directory | Source repository |
| --- | --- |
| `01-Brightdesk-Pages` | [conz20/Brightdesk-Pages](https://github.com/conz20/Brightdesk-Pages) |
| `02-Brightdesk-Sheets` | [conz20/Brightdesk-Sheets](https://github.com/conz20/Brightdesk-Sheets) |
| `03-Brightdesk-Decks` | [conz20/Brightdesk-Decks](https://github.com/conz20/Brightdesk-Decks) |
| `04-Brightdesk-Notes` | [conz20/Brightdesk-Notes](https://github.com/conz20/Brightdesk-Notes) |
| `05-Brightdesk-Database` | [conz20/Brightdesk-Database](https://github.com/conz20/Brightdesk-Database) |
| `06-Brightdesk-Forms` | [conz20/Brightdesk-Forms](https://github.com/conz20/Brightdesk-Forms) |
| `07-Brightdesk-Lists` | [conz20/Brightdesk-Lists](https://github.com/conz20/Brightdesk-Lists) |
| `08-Brightdesk-Planner` | [conz20/Brightdesk-Planner](https://github.com/conz20/Brightdesk-Planner) |
| `09-Brightdesk-To-Do` | [conz20/Brightdesk-To-Do](https://github.com/conz20/Brightdesk-To-Do) |
| `10-Brightdesk-Workspace` | [conz20/Brightdesk-Workspace](https://github.com/conz20/Brightdesk-Workspace) |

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

Each numbered product directory contains its own complete `src/` renderer. When a customer opens a product from the Suite and no separately installed copy is registered, the Suite loads that product's own `src/index.html` rather than the older generic Suite workspace. Its relative styles, scripts, fonts, icons and product assets remain inside that product source directory.

The Suite shell supplies a shared, sandboxed preload bridge and selects the corresponding product file service. Pages also receives its scoped dictation permission, retained DOCX source model and local recovery APIs. Decks receives its presenter and audience windows for slide-show mode. Lists receives the Suite-owned desktop-installer link service. Other product windows use their own current renderer and file service with the shared Suite file and project dialogs.

The Suite installer packages all ten product renderer source folders. A single-app installer packages only its selected product renderer. The build workflow initialises all ten submodules, including the private Notes and Lists sources, before building installers. Local developers must initialise the submodules before building. If a source is unavailable in an ordinary checkout, the Suite retains the common renderer fallback rather than attempting to load an absent directory.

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
