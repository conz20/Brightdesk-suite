# Local media and background work — repository hand-off map

> **Status:** Coordination guidance. This document records where the shared local-media/background-work architecture belongs across the approved 29-repository Brightdesk portfolio. It does not claim new runtime features have been implemented.

## Canonical documents

The shared design baseline is maintained in these repositories:

- [Suite architecture](LOCAL_MEDIA_AND_BACKGROUND_WORK.md) — portfolio rules, ownership and product placement.
- [Common-Libs contracts](https://github.com/conz20/Brightdesk-Common-Libs/blob/main/docs/LOCAL_MEDIA_AND_BACKGROUND_WORK_CONTRACTS.md) — framework-neutral job and media descriptors.
- [Engine processing boundary](https://github.com/conz20/Brightdesk-Engine/blob/main/docs/LOCAL_MEDIA_PROCESSING.md) — bounded local file inspection and image processing.

Every product-specific brief is stored in that product's own repository. These documents are implementation plans and contracts, not evidence that the runtime feature exists.

## Existing direct recipients

| Repository | Material already on main | Responsibility |
| --- | --- | --- |
| Brightdesk-suite | `docs/architecture/LOCAL_MEDIA_AND_BACKGROUND_WORK.md` | Cross-product architecture and integration gates |
| Brightdesk-Common-Libs | `docs/LOCAL_MEDIA_AND_BACKGROUND_WORK_CONTRACTS.md` | Framework-neutral metadata and state contracts |
| Brightdesk-Engine | `docs/LOCAL_MEDIA_PROCESSING.md` | Native, bounded local file/media processing |
| Brightdesk-Pages | `docs/LOCAL_DOCUMENT_MEDIA_WORKFLOW.md` | Document images, attachments, imports and exports |
| Brightdesk-Sheets | `docs/LOCAL_SPREADSHEET_IMPORT_AND_PREVIEW.md` | Workbook/CSV import and local previews |
| Brightdesk-Decks | `docs/LOCAL_PRESENTATION_MEDIA_WORKFLOW.md` | Slide media, thumbnails and presentation outputs |
| Brightdesk-Notes | `docs/LOCAL_NOTE_ATTACHMENTS_AND_MEDIA.md` | Note attachments and media previews |
| Brightdesk-Database | `docs/LOCAL_DATABASE_IMPORT_AND_EXPORT.md` | Validated local data import/export |
| Brightdesk-Forms | `docs/LOCAL_FORM_RESPONSE_IMPORT_AND_EXPORT.md` | Local response and attachment workflows |
| Brightdesk-Lists | `docs/LOCAL_LIST_BULK_OPERATIONS.md` | Bulk local record operations |
| Brightdesk-Planner | `docs/LOCAL_PLANNER_BACKGROUND_WORK.md` | Planner import/export and long-running local operations |
| Brightdesk-To-Do | `docs/LOCAL_TO_DO_REMINDER_AND_JOB_STATE.md` | Local task operations and separation from background-job state |
| Brightdesk-Workspace | `docs/LOCAL_WORKSPACE_ASSET_WORKFLOW.md` | Workspace assets, previews and project archive operations |

The Pages brief was merged through PR #291. The other listed briefs were verified on their respective `main` branches. None of these briefs means that the described runtime feature is complete.

## Supporting-repository hand-offs

| Repository | What it may share or receive | What must remain separate |
| --- | --- | --- |
| Brightdesk-Design-System | Accessible presentation for queued/running/progress/success/failure/cancelled/interrupted states; use the existing motion and reduced-motion foundation. | Job execution, persistence, cancellation logic and product-specific recovery. |
| Brightdesk-Voice | Align generic worker/progress/cancellation concepts with the common contract when useful. | Voice retains its own microphone capture, audio buffers, recognizer sessions and speech-worker lifecycle. No remote generation or provider workflow is adopted. |
| Brightdesk-Resource-Delivery | Respect the portfolio's local/offline boundary and coordinate only when a product explicitly needs an approved Brightdesk desktop package or resource payload. | Signed lists of desktop packages, signed resource manifests, approved-origin downloads and integrity checks, and the installation and removal of resources, remain this repository's responsibility. Installing and uninstalling an application remains the job of its own installer. User-selected files and media previews must not be routed through the resource downloader. |
| Brightdesk-Archives | Keep product operation checkpoints conceptually distinct from repository backup snapshots and owner-approved Safe/restore events. | Git object mirroring, Version History, Safe designation and source restore remain Archive/backup-controller responsibilities. |
| Brightdesk-Printing | Product export may hand an already prepared local output to the printing subsystem. | Printer discovery, OS queues, submission acceptance and physical-print status remain separate; a submitted print job is not proof that paper printed. |
| Brightdesk-Fonts | Retain its existing font source, licence, catalogue, package and integrity rules. | Font intake/package lifecycle is not a generic media-preview job and must not bypass licence admission or Resource Delivery. |
| Brightdesk-Localization | Retain locale, translation, dictionary, provenance and language-pack rules. | Dictionary/language-resource acquisition remains build-time plus the approved Brightdesk update channel, not direct third-party runtime downloads. |
| Brightdesk-Type-Preview | Retain local font-face resolution and OS font discovery; it may consume approved local font metadata. | It is not a hosted preview service and does not become a general media decoder. |
| Brightdesk-Assets | Retain ownership of original Brightdesk artwork, icons, screenshots and asset-governance records. | No Artcraft artwork, logos, fonts, sounds or third-party media are approved for copying. |
| Brightdesk-Release-Tools | Use its existing manifest and artifact integrity checks after product implementations are actually built. | It does not execute product background jobs or certify a feature merely because a planning document exists. |
| Brightdesk-AI | May use this map as engineering context for read-only repository analysis and owner-reviewed proposals. | AI remains private engineering infrastructure, not a customer product or runtime dependency. |
| Brightdesk-Common-Actions | May add generic, evidence-based quality checks only through its own separately reviewed change. | No new shared action or product adoption is implied by these documents. |
| Brightdesk-Developer-Tools | May inspect the new documentation as portfolio architecture evidence. | It does not own product data, local job persistence or product runtime execution. |
| Brightdesk-Extensions | No extension-runtime dependency is needed for this work. | Extension manifest/permission contracts remain separate; no loader or host integration is implied. |
| Brightdesk-Wiki | Customer help should describe only features after they are implemented and verified in a released product. | This internal architecture note is not customer-facing help or proof of a feature. |
| Brightdesk-Services | No transfer is required. | Services remains optional, owner-operated and never a required customer runtime dependency. |

## Verified cross-repository connection status — 14 December 2026

This section separates source implementation, a checked-in local copy, package publication, product adoption and release/runtime verification. A repository link, interface document or merged foundation PR does not by itself prove a product dependency is connected.

| Handoff | Verified on the reviewed default branches | Remaining boundary or acceptance gap |
| --- | --- | --- |
| Suite and the ten products | Each product has its own repository and the Suite also contains embedded product workspaces. The Suite release workflow builds the Suite and ten product installers from one exact Suite checkout. Its artifact provenance must therefore name conz20/Brightdesk-suite and that run's github.sha, not a standalone product repository tip. Suite PR [#179](https://github.com/conz20/Brightdesk-suite/pull/179) merged on 8 December 2026; the main workflow is owner-only workflow_dispatch on main, and publishing defaults to false. | The embedded product workspaces and standalone product repositories remain separate source trees. Their synchronization is not proof of feature parity. A real 11-target, 66-artifact release build and successful installation matrix have not been established by this hand-off map. |
| Common-Libs JSON/storage helper | The first shared helper is vendored locally and called by **nine of the ten** product main branches. The source is pinned to Common-Libs commit 5adecbc4d1e4236a1587bd295addeb706f1aab86, path src/browser/json-storage.js, blob c32eed522d283bcf24aeda25729c79f655b37497. See [consumer evidence](https://github.com/conz20/Brightdesk-Common-Libs/blob/main/docs/CONSUMER_EVIDENCE.md). | Lists is the one remaining product. Do not count a provenance file as adoption: its runtime must call the helper and its own tests must pass. This helper is JSON/storage functionality, not a product-to-product message bus. |
| Common-Libs background-work and media contracts | docs/LOCAL_MEDIA_AND_BACKGROUND_WORK_CONTRACTS.md describes a framework-neutral proposed contract. It has no runtime export by itself. | No shared job queue, cross-product exchange broker or media-preview service is implemented by that document. Each product still owns job persistence, UI, retry and recovery. |
| Design-System, Fonts and Type-Preview | Design-System PR [#13](https://github.com/conz20/Brightdesk-Design-System/pull/13) and Type-Preview PR [#5](https://github.com/conz20/Brightdesk-Type-Preview/pull/5) merged on 13 December. The canonical font catalogue and licence/provenance rules live in Brightdesk-Fonts. Eight approved seed families are bundled locally in eight product main branches. | No product currently imports the shared createFontPicker component. Pages, Sheets and Decks have product-owned typography controls; Notes PR [#38](https://github.com/conz20/Brightdesk-Notes/pull/38) and Lists PR [#21](https://github.com/conz20/Brightdesk-Lists/pull/21) remain open. The Type-Preview native collectors still need installer packaging and platform acceptance. See [font integration status](https://github.com/conz20/Brightdesk-Fonts/blob/main/docs/shared-font-integration-status.md). |
| Engine | The native Rust core includes safe local-file helpers and a MIME-to-canonical-extension mapping. These are low-level primitives; the MIME mapping is not a content sniffer. | Signature inspection, image decoding/resizing and a product-facing media adapter are not established as complete. No product consumer of brightdesk_engine_core was found in the reviewed product source search. Products must validate bytes in a trusted product-owned boundary before any native operation. |
| Localization | The shared translation schema, source-only English common catalogue and offline resolver are on main. The 92-entry dictionary catalogue and signed-resource foundation are also present. | No translated locale, approved production dictionary pack or ten-product localization integration is verified. All 92 dictionary entries remain not-built; packs are not distributable. Keep dictionaries, interface translations and document proofing languages separate. |
| Resource-Delivery | A tested shared foundation for signed-manifest verification, bounded download, integrity checks and ownership-aware install/update/uninstall of resources is on main. It can also list, download and check the 66 desktop packages of the Suite and the ten applications, and check saved ones offline. | The Suite has a connection for desktop packages (`src/product-delivery.js`, copied from commit `0329101cb1bc`), switched off until a release key is trusted. No customer product has a verified production consumer adapter. Signing keys, customer-accessible official release publication, durable product inventory and cross-process lock adapters, native filesystem qualification and security approval remain prerequisites. Font and language downloads through this service remain disabled. |
| Release-Tools | PR [#12](https://github.com/conz20/Brightdesk-Release-Tools/pull/12) merged on 10 December 2026 as 9c4ee0501516880953549472b04ae966deda4431. The manifest v1 schema, 11-target/six-format matrix, generator and read-only artifact integrity auditor are implemented. | The Suite's current build-release.yml collects platform artifacts but does not check out Release-Tools, invoke manifest:create or audit a real 66-file candidate bundle. No real bundle has passed the Release-Tools audit. Release-Tools is a release-evidence tool, not a builder, signer, installer test harness or publisher. |
| Archives | Pages PR [#257](https://github.com/conz20/Brightdesk-Pages/pull/257) and Archives PRs [#46](https://github.com/conz20/Brightdesk-Archives/pull/46) and [#47](https://github.com/conz20/Brightdesk-Archives/pull/47) merged on 10 December. The Pages-hosted controller is the designated primary mirror design. | No complete portfolio mirror, verified baseline, Safe checkpoint, recovery bundle or source restore is confirmed. Archives PR [#51](https://github.com/conz20/Brightdesk-Archives/pull/51) remains draft while its native private Actions checks are blocked before runner assignment. Archives is recovery infrastructure, never a customer runtime dependency or its own backup source. |
| Developer-Tools, Common-Actions and AI | These repositories provide owner-controlled engineering, CLI/CI and portfolio-inspection tooling. Developer-Tools is public but remains internal engineering only. Brightdesk-AI is private. | None is a customer application or required runtime dependency. AI-specific prompts, provider integrations and orchestration remain in Brightdesk-AI; no customer data or product runtime may depend on its availability. |
| Extensions, Wiki, Assets, Printing, Voice and Services | These retain their separate roles: extension contracts, separate Help site, original artwork, printing support, local voice support, and optional owner-operated service experiments. | Repository existence and documentation do not establish a product consumer. Services must remain optional and must never become a required customer runtime dependency. Keep original Brightdesk assets and all product-specific ownership boundaries. |

### Dependency guardrails

- A checked-in vendor snapshot is an offline source copy, not a network or package-registry dependency. Pin its exact source commit and blob SHA, and keep product-specific persistence and data models in the product.
- A shared component is not an app dependency until the product imports it, tests it, packages it and verifies the supported platform behavior.
- Do not make Fonts or Localization depend on Resource-Delivery being live. Already installed and bundled resources must remain usable offline.
- Do not use Services for product sync, job execution, file transfer or background processing.
- Do not route user-selected files, document media or preview bytes through Resource-Delivery; it handles only approved Brightdesk desktop packages and resource payloads.
- A release manifest is not a release. Verify real artifacts, signatures, platform installation, upgrade, repair and removal separately.
- An Archive manifest is not a backup. Only exact-ref/object read-back and a tested restore establish recovery evidence.

## Transfer rules

1. Treat the Suite, Common-Libs and Engine documents as the canonical shared baseline. Product briefs remain with their product owners.
2. Reuse concepts only: bounded asynchronous work, safe progress reporting, resource limits, validated checkpoints, idempotent retry protection and atomic output handling.
3. Do not copy Artcraft runtime code, UI, assets, fonts, provider integrations, service endpoints, credentials, cookies, job APIs or billing/account systems.
4. Do not introduce hosted queues, remote AI, user accounts, telemetry, cloud sync, customer-content uploads or automatic URL fetching.
5. Keep all ten customer products independently usable offline with already installed resources.
6. Add a consumer integration only after inspecting its current repository, pinning the exact shared commit/blob, adding product-owned tests and verifying Windows, macOS and Linux.
7. Keep implementation status honest: documentation and proposed contracts are not completed runtime capabilities.

## Scope

This map covers the approved Brightdesk 29-repository portfolio only. The separate Hide Gemini repository is not part of Brightdesk and is not a recipient.

The Suite plus the ten listed products remain the only customer-facing product line. Brightdesk-AI, Wiki, Services, Resource Delivery, Archives, Voice, Printing and the other shared/support repositories retain their documented non-product roles.
