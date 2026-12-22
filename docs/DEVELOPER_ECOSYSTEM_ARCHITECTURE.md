# Brightdesk Developer Ecosystem

**Reviewed:** 14 December 2026  
**Status:** Current portfolio architecture and verified hand-off summary. Implementation status is reported separately for each shared foundation.  
**Canonical dependency map:** [Repository hand-off map](architecture/REPOSITORY_HANDOFF_MAP.md)

## Portfolio boundary

The approved Brightdesk portfolio contains exactly **29 repositories**:

- **1 Suite repository:** Brightdesk-suite.
- **10 customer applications:** Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace.
- **1 private internal engineering repository:** Brightdesk-AI.
- **17 engineering and supporting repositories:** the shared libraries, design/font/language foundations, release/developer tools, optional services, local preview, assets, printing, voice, help and archive infrastructure.

The live GitHub metadata check on 14 December 2026 confirmed **14 public and 15 private repositories overall**. The 28 working repositories are 14 public and 14 private; Brightdesk-Archives is the separate private recovery repository. All 29 use main as their default branch, and none is archived. The separate account repository AI-Feature-Hider is outside Brightdesk and must not be included in this inventory or Project #4.

## 1. Customer product repositories

Each customer product has its own repository and owns its product-specific implementation, tests, documentation and standalone release evidence.

| Product | Repository |
| --- | --- |
| Pages | [Brightdesk-Pages](https://github.com/conz20/Brightdesk-Pages) |
| Sheets | [Brightdesk-Sheets](https://github.com/conz20/Brightdesk-Sheets) |
| Decks | [Brightdesk-Decks](https://github.com/conz20/Brightdesk-Decks) |
| Notes | [Brightdesk-Notes](https://github.com/conz20/Brightdesk-Notes) |
| Database | [Brightdesk-Database](https://github.com/conz20/Brightdesk-Database) |
| Forms | [Brightdesk-Forms](https://github.com/conz20/Brightdesk-Forms) |
| Lists | [Brightdesk-Lists](https://github.com/conz20/Brightdesk-Lists) |
| Planner | [Brightdesk-Planner](https://github.com/conz20/Brightdesk-Planner) |
| To Do | [Brightdesk-To-Do](https://github.com/conz20/Brightdesk-To-Do) |
| Workspace | [Brightdesk-Workspace](https://github.com/conz20/Brightdesk-Workspace) |

The Suite also contains embedded product workspaces used to build the Suite-plus-ten installer bundle. The exact Suite checkout SHA is therefore the build source for those embedded installers; a standalone product repository's latest commit must not be substituted as their provenance. Keep embedded workspaces and standalone product repositories reconciled, but do not claim they are byte-identical without exact-source comparison.

## 2. Suite and AI responsibilities

- [Brightdesk-suite](https://github.com/conz20/Brightdesk-suite) owns the customer desktop shell, product catalogue, navigation, first-run experience, integrated product windows, Suite packaging and combined installer orchestration. It coordinates the ten products without replacing their product-specific ownership.
- [Brightdesk-AI](https://github.com/conz20/Brightdesk-AI) is private internal engineering infrastructure for bounded repository inspection, code intelligence, evaluation and owner-reviewed development proposals. It is not shipped to customers and is never required for an application to install, launch, update or operate.

Suite PR [#179](https://github.com/conz20/Brightdesk-suite/pull/179) merged on 8 December 2026. The current installer workflow is owner-only, runs from main through an explicit workflow dispatch, and leaves GitHub Release publication disabled by default. A configured workflow or artifact matrix is not proof that a real release bundle has been built or accepted.

AI implementation, prompts, provider adapters, agent workflows, AI-specific tests and AI credentials belong in Brightdesk-AI. Product repositories may expose a small documented integration boundary only where a product feature explicitly requires it. Customer software must continue working if Brightdesk-AI is unavailable.

## 3. Engineering and supporting repositories

The following 17 repositories complete the non-customer engineering and support layer. Their roles are intentionally distinct; the detailed current implementation and consumer status is maintained in the [canonical repository hand-off map](architecture/REPOSITORY_HANDOFF_MAP.md).

| Repository | Visibility | Ownership |
| --- | --- | --- |
| [Brightdesk-Design-System](https://github.com/conz20/Brightdesk-Design-System) | Public | Original design tokens, reusable UI components, typography controls and accessibility presentation |
| [Brightdesk-Fonts](https://github.com/conz20/Brightdesk-Fonts) | Private | Canonical font catalogue, source provenance, font binaries and licence records |
| [Brightdesk-Localization](https://github.com/conz20/Brightdesk-Localization) | Private | Translation catalogues, locale metadata, spelling dictionaries and language-resource governance |
| [Brightdesk-Engine](https://github.com/conz20/Brightdesk-Engine) | Private | Shared native Rust primitives and stable native interfaces where justified |
| [Brightdesk-Common-Libs](https://github.com/conz20/Brightdesk-Common-Libs) | Private | Small framework-neutral shared helpers and versioned contracts |
| [Brightdesk-Common-Actions](https://github.com/conz20/Brightdesk-Common-Actions) | Private | Reusable non-AI GitHub Actions and CI quality checks |
| [Brightdesk-Developer-Tools](https://github.com/conz20/Brightdesk-Developer-Tools) | Public | Internal CLI, diagnostics, portfolio inventory and developer utilities; not a customer product |
| [Brightdesk-Extensions](https://github.com/conz20/Brightdesk-Extensions) | Public | Extension manifest, permission and lifecycle contracts; no general runtime/marketplace is implied |
| [Brightdesk-Wiki](https://github.com/conz20/Brightdesk-Wiki) | Public | Separate static customer Help website and maintained support content |
| [Brightdesk-Release-Tools](https://github.com/conz20/Brightdesk-Release-Tools) | Private | Release manifest generation and read-only artifact integrity auditing |
| [Brightdesk-Services](https://github.com/conz20/Brightdesk-Services) | Private | Optional owner-operated local experiments; never required customer infrastructure |
| [Brightdesk-Type-Preview](https://github.com/conz20/Brightdesk-Type-Preview) | Private | Local font-face resolution and operating-system font discovery |
| [Brightdesk-Assets](https://github.com/conz20/Brightdesk-Assets) | Public | Original Brightdesk artwork, icons, diagrams, screenshot candidates and validation harnesses |
| [Brightdesk-Printing](https://github.com/conz20/Brightdesk-Printing) | Private | Shared local printing interfaces and OS printer support |
| [Brightdesk-Voice](https://github.com/conz20/Brightdesk-Voice) | Private | Shared local voice, dictation and speech-model foundations |
| [Brightdesk-Archives](https://github.com/conz20/Brightdesk-Archives) | Private | Portfolio backup, Version History, Safe designations and controlled recovery |
| [Brightdesk-Resource-Delivery](https://github.com/conz20/Brightdesk-Resource-Delivery) | Private | Signed list, download and offline check of the desktop packages of the Suite and the ten applications; signed Brightdesk resource payload verification, download, installation, update and removal foundation |

## 4. Verified dependency and connection rules

- The Suite launches and packages the ten products; the product repositories remain the owners of product-specific source and behaviour.
- Products consume shared functionality only through reviewed, documented interfaces. A shared repository must not depend on a product repository.
- Common-Libs' JSON/storage helper is locally vendored and used by nine product main branches. Lists remains the one outstanding consumer. This is a small storage helper, not a product-to-product exchange transport.
- Design-System and Type-Preview typography foundations have merged, and font files are bundled locally in several products. The shared font picker is not yet imported by product repositories; Notes and Lists font rollouts remain open.
- Common-Libs' background-work/media contract is proposed documentation only. There is no shared job service or cross-product exchange broker.
- Engine currently provides low-level native helpers; image signature inspection, decoding/resizing and product-facing media integration must not be claimed without separate tests and consumer adoption.
- Localization has catalogue and resolver foundations, but no approved translated locale or distributable dictionary pack is currently verified.
- Resource-Delivery can list, download and check the 66 desktop packages, but no Brightdesk release exists and no product uses it yet.
- Resource-Delivery has a shared lifecycle foundation for resources, but no production signing, published customer resource channel or verified product inventory/lock adapter. Resource acquisition remains disabled for customer apps until those gates pass.
- Release-Tools has a merged manifest generator and artifact auditor, but the Suite release workflow has not yet adopted them and no real 66-artifact bundle has passed the audit.
- Archives is backup infrastructure, not application runtime storage. No complete portfolio baseline, Safe checkpoint or restore is verified.
- AI is private development tooling, not a customer runtime. Services remains optional and owner-operated, not a product sync or job service.

## 5. Programming languages and native engine

Preserve the programming languages already present in each repository. Do not remove, replace or rewrite an existing language merely to standardise the ecosystem. Rust remains a supported implementation language and part of the native foundations.

The approved current portfolio toolchain targets include Node.js 26.14.0 LTS and Rust 1.100.1. Each repository's actual pin remains authoritative for that repository until an accepted change updates its manifests, lockfiles, workflows and tests. Do not describe a proposed version as adopted by main.

Native interfaces must have explicit compatibility tests, bounded resource use and safe fallback behaviour where supported. Product UI, product records, persistence migrations and user-facing recovery remain product-owned.

## 6. Safe integration sequence

1. Inspect the owning repository's current source, README, manifests, licences and tests before proposing a connection.
2. Define a stable shared API and its ownership, compatibility and versioning rules.
3. Pin the exact shared commit and source blob in the consumer; never depend on a moving branch or runtime GitHub download.
4. Add consumer contract tests that verify provenance, runtime use, offline loading and expected behaviour.
5. Keep product-specific data models, persistence migrations, UI, progress, cancellation and recovery in the product repository.
6. Verify Windows, macOS and Linux behaviour for native or packaging-sensitive integrations.
7. Report source implementation, local vendoring, package publication, consumer adoption and runtime verification as separate states.

## 7. Safety, security and release gates

- Work in feature branches and submit pull requests; do not push integration work directly to main.
- Never delete or rewrite existing product source during extraction until the replacement is integrated and independently verified.
- Keep private repositories private and use least-privilege credentials; never commit tokens or secrets.
- Review third-party licences and notices before reusing code, fonts or assets.
- Do not introduce paid services, paid runners, metered APIs, customer accounts, cloud sync, telemetry, advertising or customer-content uploads.
- Do not use Services as a required dependency or introduce remote AI into product workflows.
- Do not automatically merge, publish installers or create public releases. Owner approval remains required.
- A queued, cancelled, skipped, stale, zero-step or inaccessible check is not a passing check.
- A design brief is not implementation evidence; a package is not a consumer; a manifest is not a release; an Archive inventory is not a verified backup.

## 8. Evidence and limitations

The repository inventory is verified against live GitHub owner metadata on 14 December 2026. Source-level dependency findings are linked from the hand-off map and each foundation's consumer-evidence document. The portfolio check does not constitute a full audit of every source file, open pull request, installer or runtime behavior.

This architecture records ownership and verified connections without implying that every repository is already integrated, every shared package has been published, or every product has passed cross-platform release testing.
