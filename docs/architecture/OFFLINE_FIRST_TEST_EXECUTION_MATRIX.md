# Brightdesk Offline-First Test Execution Matrix

**Purpose:** Give Claude a repeatable, evidence-producing test procedure for the offline-first contract across all ten Brightdesk products.  
**Authority:** This matrix operationalises, and does not weaken, \`OFFLINE_FIRST_OPTIONAL_ONLINE_CONTRACT.md\`.  
**Evidence record:** \`OFFLINE_FIRST_IMPLEMENTATION_TRACKER.md\`.  
**Rule:** A test specification is not a test result. Do not mark a test or product verified until the working product has actually passed.

## 1. Scope and execution rules

Run this matrix separately for Brightdesk Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace.

Run the relevant acceptance cases on Windows, macOS and Linux for each product. Use the actual distributable or release-candidate build intended for customers, not only a development server or mocked UI. Test a clean install and first launch with networking disabled before testing reconnection.

Do not invent hostnames, server endpoints, data formats, product features or commands. Inspect the repository's actual implementation and approved Brightdesk update/resource configuration first. Use the real commands and repeatable procedures supported by that repository. If a required capability is missing, report it as a product gap; do not substitute a mock or mark it not applicable.

For every run, record: repository, branch, exact commit SHA, app version/build artifact, OS name/version/architecture, network isolation method, exact command or manual procedure, start/end result, logs/screenshots/report link, and any defect or blocker. Keep customer content out of logs and evidence artifacts.

## 2. Shared test cases

### OF-001 — Clean offline install and first launch

**Procedure**
1. Prepare a clean test machine or clean user environment with no existing Brightdesk app data.
2. Disable network access before installation and keep it disabled through first launch.
3. Install the actual product build and launch it from its own installed OS application entry, not through Brightdesk Suite.
4. Complete local first-run setup, open the main interface, navigate core screens and settings, and create its local data area.
5. Observe startup network attempts and verify no account, login, profile, activation or remote initialisation is required.

**Pass when:** Installation and first launch complete without internet; the app opens and navigates normally; local initialisation succeeds; no network wait or compulsory download occurs; the separately installed product works without Suite.

### OF-002 — Full local work lifecycle

**Procedure**
1. Keep network access disabled.
2. Create representative product data using the normal customer workflow.
3. Edit the data, save it, close the application fully, relaunch it directly and reopen the same data.
4. Check content, values, formatting, relationships and attachments that apply to the product.
5. Repeat with a second edit and restart to verify persistence is durable rather than an in-memory preview.

**Pass when:** All supported local work is saved and reopened correctly without internet, account access or a remote service.

### OF-003 — Product-domain offline workflows

Run the product's complete domain workflow with networking disabled. These minimum scenarios are mandatory:

| Product | Required scenario |
| --- | --- |
| Brightdesk Pages | Create a document; edit text and formatting; save, close, reopen and recover it; use installed fonts and spelling/language resources; run dictation using the bundled local speech model with networking disabled. |
| Brightdesk Sheets | Create a workbook; enter and edit values; calculate representative formulas; sort and filter data; use tables and charts; save and reopen; verify calculated results; run dictation using the bundled local speech model with networking disabled. |
| Brightdesk Decks | Create a presentation; add and edit slides, layouts and content; use locally available media; save, reopen and present locally; run dictation using the bundled local speech model with networking disabled. |
| Brightdesk Notes | Create notebooks, sections and pages; edit and organise notes; add/open local attachments; save, reopen and search locally; run dictation using the bundled local speech model with networking disabled. |
| Brightdesk Database | Create local tables, fields and records; query, sort, filter and search; edit and save records; close and reopen the database; run dictation using the bundled local speech model with networking disabled. |
| Brightdesk Forms | Build and edit a form; validate input locally; collect representative responses locally; view, manage, save and export responses; run dictation using the bundled local speech model with networking disabled. |
| Brightdesk Lists | Create lists, columns and records; edit, sort, filter and search; save, close and reopen the list; run dictation using the bundled local speech model with networking disabled. |
| Brightdesk Planner | Create and manage a project/plan/board; edit schedules, priorities and progress; close and reopen; verify state survives restart; run dictation using the bundled local speech model with networking disabled. |
| Brightdesk To Do | Create and organise tasks, due dates and priorities; save and reopen; verify supported local reminders do not require a server; run dictation using the bundled local speech model with networking disabled. |
| Brightdesk Workspace | Create and manage local project pages, notes, tasks, checklists and resources; search, save, close and reopen the workspace; run dictation using the bundled local speech model with networking disabled. |

**Pass when:** Every listed workflow that the product advertises is usable end to end with no network connection. Missing advertised functionality is a defect, not an automatic pass.

### OF-004 — Local search, import, processing and export

**Procedure**
1. Prepare representative local files and records supported by the product.
2. With networking disabled, import or open the local input, validate it, search the resulting local content, perform the product's local processing, and export where supported.
3. Reopen the exported result locally and verify its contents.
4. Confirm no customer data is sent to a remote search, conversion, indexing or processing service.

**Pass when:** All supported local operations complete using installed product capabilities and no customer content leaves the device.

### OF-005 — Interrupted save and recovery

**Procedure**
1. Create and save a known-good local document or dataset.
2. Use a deterministic test hook, fault-injection facility or repeatable interruption method at a write boundary; do not rely on an uncontrolled power cut as the only test.
3. Restart the app and invoke its normal recovery path.
4. Inspect the last committed state and any recoverable recent edits.
5. Repeat after a normal save to verify the prior known-good state is not corrupted.

**Pass when:** The data store remains readable, the last known-good saved state is intact, and the app restores any recovery state it claims to support. Any loss must be bounded to work not yet committed under the product's documented save semantics.

### OF-006 — Connectivity loss during normal work

**Procedure**
1. Launch the product online and open a local work item.
2. Begin editing and saving.
3. Disable networking while the work item remains open.
4. Continue editing, saving, searching and performing local domain operations.
5. Close and reopen local work while still offline.

**Pass when:** The interface remains responsive, local work continues, saves succeed, and no local content or pending work is discarded because connectivity changed.

### OF-007 — Failure of each permitted optional operation

**Procedure**
1. Identify the actual official Brightdesk update-check operation and approved official language-resource acquisition operation in the product.
2. Trigger each operation in its supported way, then deny or interrupt the relevant network request.
3. Observe timeout, cancellation, UI state, local work and stored data.
4. Verify a failed resource acquisition leaves the previously installed resource intact and does not leave a partial resource installed.
5. Verify that optional failure does not block startup, editing, saving or other local workflows.

**Pass when:** Only the affected optional operation reports unavailable; failure is bounded; there is no freeze, data loss, corruption, compulsory restart or endless retry.

### OF-008 — Reconnection without restart

**Procedure**
1. With the product open and local work intact, restore connectivity after OF-006/OF-007.
2. Do not restart the product.
3. Observe whether the approved optional operations become available again.
4. Verify an idempotent update check may safely resume according to product design.
5. Verify a language-resource download or installation is not repeated unless the customer initiates it again.

**Pass when:** Optional availability returns without restart; local work is unchanged; no non-idempotent download/install is silently repeated.

### OF-009 — Outbound destination allowlist

**Procedure**
1. Instrument outbound network activity at the process or system boundary, using a proxy, firewall log or equivalent test harness.
2. Exercise normal startup, local work, update check, customer-directed language-resource acquisition and a customer-chosen font download separately.
3. Record destination, timing, operation purpose and request metadata sufficient to classify the traffic, while redacting secrets and customer data.
4. Compare every runtime destination with the existing approved Brightdesk update/resource host configuration.
5. Deny all other destinations and repeat the everyday local workflows.

**Pass when:** Runtime traffic is limited to the three permitted purposes, the approved official Brightdesk destinations and, only after a customer chooses a font or asks for new ones, the addresses in the Brightdesk-Fonts catalogue. All everyday local workflows continue with every non-allowlisted destination blocked.

**Important:** Do not invent or broaden the allowlist to make a test pass. If an existing destination cannot be demonstrated to be an approved official Brightdesk endpoint, or a Brightdesk-Fonts catalogue address, for one of the three allowed purposes, treat it as unauthorised pending owner clarification.

### OF-010 — Customer-content non-egress and privacy boundary

**Procedure**
1. Use clearly synthetic test content with unique marker strings in documents, cells, slides, notes, records, responses, tasks and workspace content.
2. Instrument outbound requests during startup, local work, local search, save, recovery, update check and language-resource acquisition.
3. Inspect request destinations and payload metadata/body where available; ensure the synthetic marker strings, document contents, filenames, local paths, selections and records are not transmitted.
4. Verify no account, telemetry, analytics, advertising, crash upload, remote logging, cloud sync, collaboration, remote AI or server-side search request occurs.
5. Block non-allowlisted destinations and repeat core local workflows.

**Pass when:** No customer content or usage/diagnostic data is sent; no prohibited network service is contacted; local work still passes with non-allowlisted traffic blocked.

### OF-011 — Installed resources and offline fallback

**Procedure**
1. Install or bundle the baseline fonts, dictionaries, spelling data, locale data, language resources and any local speech models/runtime that the product claims to support.
2. Disable networking and verify the installed resources remain available in real workflows. For products with dictation or speech recognition, exercise the feature using its installed model and confirm the first use does not fetch model files.
3. For speech features, confirm microphone audio and recognised text remain on-device; no remote transcription or model endpoint is contacted.
4. Attempt to access an optional approved language resource that is not installed while offline.
5. Verify the product uses an installed fallback where available or shows a feature-specific explanation.
6. Where online acquisition is supported for an approved language resource, initiate it deliberately, interrupt it, and verify integrity checks and atomic installation preserve the prior resource.

**Pass when:** Installed fonts, dictionaries, language packs and supported local speech models keep working offline; speech processing remains on-device; a missing optional resource affects only its related feature; a failed approved resource download cannot corrupt or replace a working installed resource.

### OF-012 — Offline local migration and existing-data preservation

**Procedure**
1. Prepare a representative data store from the preceding supported app schema/version.
2. Disable networking before launching the new build.
3. Launch and allow the product's normal local migration process to run.
4. Verify records, content, references, attachments and settings remain valid.
5. Repeat with a controlled migration interruption if the migration process supports a deterministic interruption test.

**Pass when:** Migration runs locally with no server dependency, preserves customer data and leaves the store recoverable after an interrupted migration.

### OF-013 — Platform parity and evidence capture

Run OF-001 through OF-012 on Windows, macOS and Linux for each product. Do not infer another platform's result from a successful build or test on one OS.

**Pass when:** Each required case has a recorded result for each applicable OS and exact tested commit. Any failed, blocked or untested case remains visible and prevents the product from being marked Verified.

## 3. Evidence format

For every test run, capture one record with these fields:

| Field | Required value |
| --- | --- |
| Product and repository | Exact product and GitHub repository |
| Branch and tested commit | Full branch name and exact commit SHA |
| Build | App version and tested artifact name/checksum if applicable |
| Platform | Windows/macOS/Linux, OS version and architecture |
| Network setup | Disabled, restored, allowlisted, or instrumented; identify the method |
| Test ID | OF-001 through OF-013 |
| Procedure | Exact command or repeatable manual steps actually used |
| Result | Pass, Fail, Blocked or Not run |
| Observed outcome | Short factual result; no unsupported claims |
| Evidence | CI run, test report, logs or screenshots; redact secrets and user data |
| Defect/blocker | Link to implementation issue/PR or state none |

Use one result per product, platform and test ID. Do not combine three OS runs into a single unsupported "passed" statement.

## 4. Product verification rule

A product may be marked **Verified** in the portfolio tracker only after the required shared and product-domain cases have passed on Windows, macOS and Linux and the network/privacy evidence is recorded. Otherwise use **Not yet evidenced**, **In progress** or **Blocked**, and leave each missing platform/test as **Outstanding**.

A green README check, installer build, generic quality gate, unit-test suite, successful compilation, documentation PR or the presence of these test instructions is not offline-first runtime evidence.

## 5. Handoff to Claude

For each application repository:

1. Read the local \`AGENTS.md\`, \`CLAUDE.md\` and \`docs/OFFLINE_FIRST_OPTIONAL_ONLINE_REQUIREMENTS.md\`.
2. Read this matrix and the canonical contract before changing implementation.
3. Inspect the actual application and record the current startup, persistence, resource-loading and network-call baseline.
4. Implement the real product behaviour; do not stop at a plan, mock, prototype or documentation update.
5. Add automated tests and perform the manual/network-isolation checks required by this matrix.
6. Commit the implementation and test evidence; open/update the app PR with exact commit and test report links.
7. Update only that product's row in the central implementation tracker when evidence supports the change.

Keep the task strictly limited to offline-first and optional-online behaviour. Do not work on unrelated Brightdesk features, toolchains, repositories or project areas.
