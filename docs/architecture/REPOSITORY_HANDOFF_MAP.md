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
| Brightdesk-Resource-Delivery | Respect the portfolio's local/offline boundary and coordinate only when a product explicitly needs an approved Brightdesk resource payload. | Signed resource manifests, approved-origin downloads, installation and removal remain this repository's responsibility. User-selected files and media previews must not be routed through the resource downloader. |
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
| Brightdesk-Archives | Recovery repository only; it is not an application feature recipient. | It remains separate from the 28 working-source repositories and must never mirror itself. |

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
