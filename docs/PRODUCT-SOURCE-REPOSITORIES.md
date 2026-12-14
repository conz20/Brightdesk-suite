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

## Build boundary

These submodules are source links for the independently maintained product repositories. They do not change the Suite's executable source tree or its installer build inputs. The integrated Suite runtime and the Suite's ten product installer targets continue to be built from the approved shared Suite source. Product submodule updates are therefore source-repository updates, not a claim that new desktop installers have been built, installed on a device, or released.
