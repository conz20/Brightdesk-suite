# Local media and background work

> **Status:** Architecture baseline. This document describes intended Brightdesk-owned capabilities; it does not claim that the runtime implementation is complete.
>
> Portfolio ownership and recipient-specific hand-offs are indexed in the [repository hand-off map](https://github.com/conz20/Brightdesk-suite/blob/main/docs/architecture/REPOSITORY_HANDOFF_MAP.md).

## Product boundary

All processing remains on the user's device. The design must not add hosted services, remote AI, provider accounts, cookies, billing, telemetry, analytics, crash reporting, or customer-content uploads. Do not fetch user-selected URLs as part of import or preview. Preserve Brightdesk names, icons, visual identity and product-specific UX.

Shared code belongs in Brightdesk Common Libraries or Brightdesk Engine. Each product owns its records, persistence migration, user-visible progress and recovery decisions. A background-work record is not a replacement for a Planner or To Do task.

## Shared processing model

1. **Select locally.** Accept user-picked files or data already stored inside the product's managed workspace.
2. **Validate before decoding.** Check signature/magic bytes, declared and detected type, file size, structure depth, dimensions, decompression limits and supported formats. Do not trust file extensions alone.
3. **Process away from the UI.** Long imports, exports, previews and conversions must not block the renderer. Report bounded progress events to the product UI.
4. **Cache within a budget.** Cache derived previews, not authoritative documents. Enforce entry and byte limits, evict least-recently-used or stale entries, and dispose decoded resources on eviction.
5. **Persist recoverable work.** Store versioned metadata, stage/checkpoint, timestamps, attempt count and stable operation identity. Write state safely so an interrupted write cannot corrupt the previous state.
6. **Recover deliberately.** On restart, identify work left in a running state and either resume from a validated checkpoint or mark it interrupted for user-directed retry. Never silently repeat a non-idempotent operation.
7. **Keep the original safe.** Imports and edits are copy-on-write where possible. Failed work must not replace a good source file or committed product data.

## Responsibilities

| Repository | Owns |
|---|---|
| Brightdesk Common Libraries | Framework-neutral job and media metadata contracts, validation helpers and small browser-safe utilities |
| Brightdesk Engine | Native file inspection, bounded image decoding/resizing and other low-level CPU/file operations when required |
| Product repositories | Product-specific import/export rules, local storage, progress UI, cancellation, undo and recovery |
| Brightdesk Suite | Cross-product conventions, integration checks and architecture decisions |

## Product placement

| Product | Relevant local workflows |
|---|---|
| Pages | Inserted images, embedded attachments, document previews, large imports and exports |
| Sheets | Workbook and CSV import/export, large data operations, chart and embedded-image previews |
| Decks | Slide images, video/audio previews, thumbnail generation and presentation export |
| Notes | Embedded files, image previews, attachments and large note imports/exports |
| Database | Signature-checked file imports, bulk record validation, transactional import and export |
| Forms | Local response import, response validation, attachment inspection and batch export |
| Lists | CSV/table import, bulk edits, duplicate checks and export |
| Planner | Project/task import and export, large board operations and recovery |
| To Do | Local task import/export and recoverable bulk changes; user tasks remain a separate domain model |
| Workspace | Project attachments, local asset indexing, previews and project archive operations |

## Safety and portability

- Do not put absolute machine paths, usernames, device identifiers or local resolver keys into portable documents or exports.
- Store file bytes in product-controlled local storage; shared metadata should use opaque product-local keys.
- Validate image dimensions and decoded pixel count before allocating large buffers.
- Apply concurrency and memory limits. Cancellation must release temporary files, handles and cache entries.
- Error messages must be useful without exposing private paths or document contents.
- No new network transport is part of this architecture.

## Rollout gates

1. Define and test the shared contracts in Common Libraries.
2. Add native file inspection/preview capabilities only where the Rust Engine provides a clear benefit.
3. Integrate one product workflow at a time with migration, cancellation, failure recovery and accessibility tests.
4. Vendor reviewed shared source into each offline product and pin the exact upstream commit and blob SHA.
5. Verify each product independently on Windows, macOS and Linux before calling a feature complete.

## Current implementation status

This is a design baseline, not a feature-complete implementation. No external creative-service code, branding, logos, provider identifiers or third-party media assets are included by this document.