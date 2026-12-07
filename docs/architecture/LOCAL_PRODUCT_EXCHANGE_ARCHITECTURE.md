# Brightdesk local product exchange architecture

**Reviewed:** 7 December 2026  
**Status:** Proposed architecture; design only. No shared exchange runtime is claimed to exist.  
**Scope:** Local, user-initiated transfer of selected information between the ten approved Brightdesk products.

## 1. Decision summary

Brightdesk products should exchange selected content through one shared, versioned contract. They must not read or edit another product's private storage directly, and they must not communicate through a cloud service.

The recommended first implementation is:

1. **Common-Libs** owns the transport-neutral request, response and content schemas, plus shared validation and contract fixtures.
2. **Brightdesk Suite** owns orchestration, the approved product registry and the trusted main-process boundary.
3. **Each product** owns its own provider and consumer adapters. A provider reads only the source data the user selected; a consumer imports only the representation it supports.
4. **Suite-integrated windows** may be coordinated by the existing Suite main process. They remain separate top-level product windows.
5. **Standalone product applications** use a short-lived, per-user local file hand-off in the Brightdesk application-data area. The hand-off is a request/response exchange, not a continuously running server, network socket or cloud service.

Both runtime modes use the same exchange envelope and validation rules. This keeps product behaviour consistent without forcing every product into the same process.

The first milestone is **copy a selected snapshot**. Local links and manual refresh are a later milestone, after the snapshot contract and source adapters have passed acceptance.

## 2. Verified starting point and limits

The existing source provides useful foundations, but it does not yet implement the exchange described here:

- The Suite has an approved ten-product manifest and an `apps:open` main-process operation.
- When products are opened inside the Suite, the Suite creates distinct top-level Electron windows and tracks them through a product-window manager. Those windows currently share the Suite Electron main process.
- When a product is running as its separately installed application, the Suite uses platform application registration to launch it. This is a separate application process, not a Suite-managed product window.
- The Suite validates its own window senders before accepting the existing application IPC operations. This is a useful security boundary to extend, not a data-exchange API.
- Common-Libs currently provides JSON storage helpers. Its implemented API is not a message bus, request broker or cross-product data API.
- Pages has a written integration contract for the other nine products, but that contract is currently a design specification. It does not mean the providers, transport or Pages picker already work.

These distinctions must remain visible in documentation and release notes. Product launch is not the same thing as product-to-product data exchange.

## 3. Customer experience

The customer should not need to know what a transport, provider or schema is. The interaction should feel like a normal document command.

### 3.1 Insert content from another Brightdesk product

1. In Pages, choose **Insert > Brightdesk**.
2. Choose the source product and the type of content (for example, a Sheets range, a Decks slide, or a Notes section).
3. Brightdesk opens or focuses the source product. If it is not open, the Suite uses its existing approved product-launch path.
4. The source product shows a small, clearly labelled request such as **Send selected content to Pages**.
5. The user chooses the exact range, records, slides, note or blocks and any permitted fields.
6. The source product shows a preview and explains what will be sent.
7. The user confirms. The selected content is sent as a local snapshot.
8. Pages shows an import preview. The user chooses **Insert** or **Cancel**.
9. Pages inserts native document content where supported and records source attribution where appropriate.

The source product remains the owner of its original data. Pages receives a copy; it does not silently change the source.

### 3.2 Create a Mailings data source

1. In Pages, choose **Mailings > Select Recipients**.
2. Choose Brightdesk Lists, Brightdesk Database, a supported local CSV file, or a supported local workbook range.
3. Choose the view, query result, range and fields explicitly.
4. Review the sample rows and field mapping.
5. Confirm the local snapshot for the merge.
6. Preview the merge before creating or printing the output.

The default is to use the selected snapshot. Pages must not fetch every row or every field from a database or workspace just because a merge was started.

### 3.3 What a customer sees when something goes wrong

Pages must give a useful message when a source product is not installed, closed unexpectedly, busy, using an incompatible contract version, unable to find the selected item, or unable to return the requested content. A canceled request is normal and must not be reported as a failure.

The original source data and the Pages document remain unchanged unless the user confirms an import or save.

## 4. Responsibilities and boundaries

| Component | Owns | Must not do |
| --- | --- | --- |
| Common-Libs | Versioned schemas, safe data validation, size limits, shared test fixtures and compatibility rules | Depend on Electron, import product code, launch apps, read product databases or make network requests |
| Brightdesk Suite | Product registry, integrated-window orchestration, trusted main-process routing, local hand-off lifecycle and capability discovery | Become the source of truth for product records or expose arbitrary filesystem access to renderers |
| Source product | Its own data model, query/range picker, field allow-list, preview and approved export representation | Return the entire database/workspace by default or permit a receiving app to modify source records |
| Receiving product | Import validation, preview, native content conversion, attribution and local link metadata | Execute imported content, silently overwrite the document or accept unknown formats |
| Brightdesk Pages | Word-style Insert and Mailings workflows; conversion into Pages document content | Become a product launcher or directly read another product's private storage |

The Suite owns orchestration, not the ten products' internal data. Each product remains independently buildable and useful offline.

## 5. Exchange envelope

Common-Libs should define a JSON-compatible, versioned envelope. The following is an illustrative shape, not a published API:

```json
{
  "protocol": "brightdesk.product-exchange",
  "schemaVersion": 1,
  "requestId": "random-one-time-id",
  "createdAt": "2026-12-07T00:00:00.000Z",
  "expiresAt": "2026-12-07T00:05:00.000Z",
  "sourceProductId": "sheets",
  "targetProductId": "pages",
  "operation": "export-selection",
  "representation": "table.snapshot",
  "constraints": {
    "maxBytes": 1048576,
    "allowedFields": ["value", "displayText", "numberFormat"]
  }
}
```

A response uses the same protocol and request ID, declares the source product's contract version and source revision where available, and contains only the selected representation.

The exact field names, limits and supported content types must be finalised in Common-Libs with schema tests before any product treats this example as an API.

### Required validation

- Accept only the ten approved product IDs and explicitly supported operations.
- Require a supported schema version and reject unknown required fields.
- Use a random, one-time request ID; bind every response to the expected source and target products.
- Set a short request expiry and a documented maximum payload size for each representation.
- Validate field names, record counts, row counts, dimensions, nesting depth and string lengths.
- Reject malformed JSON, unsupported types, duplicate identifiers and oversized content.
- Do not accept scripts, macros, executable payloads, remote resource URLs or unbounded embedded files.
- Treat imported HTML and rich text as untrusted; convert only the approved safe subset.
- Never include machine usernames, absolute local paths, device identifiers, printer data or secrets in the exchange payload.
- Do not write document text, record values, local paths or exchange payloads into normal logs.

## 6. Local hand-off for standalone applications

For separately installed apps, the proposed first transport is a short-lived file hand-off under a shared per-user Brightdesk application-data directory. The platform-specific directory must be resolved through the native application runtime; no developer path or fixed home-directory assumption is allowed.

A request is written to a temporary file, flushed, and atomically renamed into the pending area. A source product watches or checks for requests addressed to its product ID. It presents the request to the user and writes a validated response through the same atomic-write pattern. The receiving product accepts only the response matching its outstanding request ID.

Illustrative directory layout:

```text
Brightdesk/
  Exchange/
    v1/
      pending/
      responses/
      consumed/
```

The folder and files must use restrictive per-user permissions. Windows access-control behaviour must be verified separately; POSIX file modes alone are not evidence of Windows isolation. The source app must never be asked to open an arbitrary path supplied by another product.

The hand-off lifecycle is:

```text
Pages creates a request
        |
        v
Local pending request is written atomically
        |
        v
The selected source product is opened or focused
        |
        v
Source product finds its pending request
        |
        v
User selects content, fields and confirms
        |
        v
A bounded response snapshot is written atomically
        |
        v
Pages validates request ID, products, schema, expiry and size
        |
        v
Pages previews the content -> user inserts or cancels
        |
        v
Request and response are marked consumed and cleaned up
```

Expired, canceled and abandoned requests are cleaned up safely. A crash must not leave a half-written response that can be mistaken for a completed transfer. The implementation must prove that two concurrent requests cannot be mixed up.

This design avoids a permanent background service, remote endpoint, cloud account or open network port. The exchange folder is a transport location, not a second source of truth.

## 7. Integrated Suite windows

In the Suite-integrated mode, product windows already have a trusted main process and a sender-validation boundary. The Suite may route the same request/response contract through its main process instead of waiting for a standalone app hand-off.

The renderer in one product must never call or obtain another product renderer directly. The main process validates the sender, product IDs, operation, payload size and schema, then delivers the narrow request to the approved source window. If the source window is not open, the Suite opens it through the existing product-window manager.

The shared envelope must be the same in both runtime modes. A transfer must not behave differently merely because the user opened Pages from the Suite Home screen or as its own installed application.

## 8. Product-specific first representations

| Source product | First useful Pages operation | First representation |
| --- | --- | --- |
| Sheets | Insert a selected range or table; use selected fields as a Mailings source | Table snapshot; selected chart as a static image with accessible alternative text |
| Decks | Insert selected slides into a report or appendix | Static slide image with alternative text and source label |
| Notes | Insert a selected note, section or block | Sanitised rich-text or plain-text snapshot |
| Database | Use a selected query result for Mailings or a data appendix | Read-only result snapshot containing selected fields only |
| Forms | Insert a supported form definition or summary | Reviewed field-definition snapshot; response data is excluded unless separately selected and approved |
| Lists | Use a selected view as a Mailings source or insert chosen rows | Read-only table snapshot with selected columns |
| Planner | Insert selected plan or task summaries into a report | Static formatted summary with source label |
| To Do | Insert selected task summaries or a list | Static summary with completion state captured at transfer time |
| Workspace | Insert selected page or block content | Copied supported blocks with source attribution |

This table defines the first useful exchange, not a claim that every listed provider is already implemented. Each representation needs a source adapter, receiving adapter, tests and end-to-end acceptance.

## 9. Copy first; local links later

### First milestone: copy

A normal transfer inserts a snapshot. Pages stores the content in its own document. The source app does not retain a write connection to the Pages document, and Pages does not modify the source record.

### Later milestone: explicit local link

A later version may let the user keep a local link to a source object where the source product can provide a stable local identifier and a tested refresh operation.

- The user must deliberately choose **Keep linked to source**.
- The link reference and last imported revision are stored in Pages' private local metadata, not in a portable DOCX path.
- The user refreshes manually. No background refresh occurs when Pages opens or while a document is edited.
- A refresh shows what changed and asks before replacing the cached snapshot.
- Missing, moved, deleted or incompatible source objects are shown as unavailable or stale; Pages keeps the last valid snapshot.
- The user can break the link without deleting the inserted content.
- The source product remains read-only from Pages. Updating a source task, record, form or plan requires opening and editing it in its owning product.

For DOCX or other portable exports, the visible cached snapshot is included. Private machine-specific resolver keys, usernames, device IDs and absolute file paths are never written into the exported file.

## 10. Security, privacy and reliability

- All requests are initiated by a user action and have a visible source, destination and purpose.
- All file access and hand-off operations run in the product's trusted main process.
- Context-isolated preload APIs expose only narrow operations; no renderer receives Node access, raw IPC or another product's internal storage.
- Files are private to the current operating-system user. The implementation must verify directory permissions, symlink handling, atomic rename, cleanup and concurrent access on all three operating systems.
- Validate the source and target product ID against the ten-product manifest. Never accept an arbitrary executable, command, path or URL from an exchange request.
- Use per-request IDs and expiry to prevent accidental replay or mix-ups. Reject a response from the wrong product or for a completed request.
- No cloud sync, collaboration, live multi-user editing, remote AI, telemetry or customer-document upload is part of this architecture.
- The system must function without an internet connection and without Brightdesk-AI.
- A provider being unavailable must not prevent ordinary document editing or opening a previously saved document.

## 11. Implementation sequence and acceptance gates

1. **Common-Libs contract:** write the versioned JSON schemas, validators, safe content types, error codes, size limits and reusable test fixtures. Keep the library free of Electron and product dependencies.
2. **Suite hand-off proof:** demonstrate same-user local request/response, atomic file writes, expiry, concurrent requests and secure cleanup on Windows, macOS and Linux. Confirm the app-data location and filesystem permissions in packaged applications.
3. **Integrated-window adapter:** route the same envelope through the Suite main process using existing sender validation and product registration.
4. **Product adapters:** build and test one source provider and one receiving adapter at a time. Start with Sheets-to-Pages table snapshots and Lists/Database as Mailings sources, then add the other providers in the product matrix.
5. **Pages workflows:** build the Word-style Insert picker, source-selection experience, Mailings source picker, field mapping, import preview, confirmation and accessible status/error messages.
6. **Local links:** only after snapshot exchange is stable, implement optional local references, explicit refresh, stale-state handling, relink and break-link.
7. **Packaged acceptance:** run end-to-end transfer tests using real packaged Suite and standalone apps on Windows, macOS and Linux, with the source app open, closed, unavailable, older-versioned and interrupted.

A transfer is not complete because a unit test or UI mock passes. Acceptance requires exact-head automated tests, packaged application checks, keyboard and screen-reader coverage, large-data and malicious-input tests, and proof that no network request is made.

## 12. Explicit exclusions

This architecture does not introduce:
- cloud documents, shared editing, collaboration, accounts or presence;
- a background network service, server, socket exposed to the network or remote broker;
- direct cross-product database access or silent source modification;
- customer-content upload, remote AI, telemetry or analytics;
- a new customer product or a change to the fixed ten-product lineup.

## 13. Related work

- Pages' product-specific integration contract and user journeys: [Brightdesk Pages PR #184](https://github.com/conz20/Brightdesk-Pages/pull/184).
- Pages' shared transport follow-up: [Brightdesk Pages issue #214](https://github.com/conz20/Brightdesk-Pages/issues/214).
- Suite's product lifecycle and multi-app requirements: [Brightdesk Suite PR #107](https://github.com/conz20/Brightdesk-suite/pull/107) and [issue #108](https://github.com/conz20/Brightdesk-suite/issues/108).
- The Suite's integrated launcher lifecycle proposal: [Brightdesk Suite PR #143](https://github.com/conz20/Brightdesk-suite/pull/143).

This document is a proposed architecture for review. It does not add a runtime transport, change application storage, or claim that cross-product exchange is currently working.
