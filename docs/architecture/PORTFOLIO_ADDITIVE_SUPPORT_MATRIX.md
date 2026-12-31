# Brightdesk portfolio additive support matrix

**Reviewed:** 31 December 2026  
**Status:** Repository-by-repository gap-closure plan. This is not a claim that proposed tools have been installed or workflows have passed.  
**Scope:** Exactly the 29 approved Brightdesk portfolio repositories. The separate Hide Gemini / AI-Feature-Hider repository is outside this portfolio. The private `Brightdesk-Archives-Copy` repository is only a secondary recovery destination; it is not a 30th portfolio repository.

## 1. Purpose and non-negotiable change rule

Brightdesk has 29 different repositories with different jobs. Each repository must receive support that fits its own purpose, source code, platform and risks. A capability may legitimately appear in several repositories when each needs it; shared implementation should be reused where appropriate, but duplication is not automatically wrong when a repository needs its own independent tests or protection.

This plan is additive-only:

- Preserve all existing code, architecture, user-facing behaviour, data, workflows, dependencies, tests and completed work.
- Do not rebuild a repository, replace a working implementation, perform unrelated refactors, delete existing safeguards, or change a stable interface just to introduce a new tool.
- Inspect the target repository and its current branch before every change. Check existing work, open PRs, vendored sources and current tests, not only file names.
- Add one capability at a time on a separate branch. Establish a baseline, add its tests/checks, run the focused and full relevant test suites, and verify supported platforms before proposing a merge.
- If an addition conflicts with existing work, stop that change and resolve the conflict without overwriting the work already there.
- Keep development tools out of customer installers and runtime. Customers should experience a reliable product, not the engineering machinery.
- Keep customer software local-first, private, offline-capable with installed resources, free of telemetry/ads/analytics/remote crash reporting/cloud sync/customer-content uploads/remote AI and paid runtime dependencies.
- No extra database server, hosted queue, container platform or always-on customer service. Rust and SQLite are supporting technologies, not replacements for the existing application code.
- Do not treat a document, dependency declaration, workflow file or successful CI configuration as proof that a feature works. Verify actual runtime behaviour and artifacts.

The existing application code remains the primary owner and orchestrator. Rust may handle suitable bounded processing; SQLite may handle suitable local records, indexes, transactions and recovery. Both must integrate through explicit, tested boundaries and must never silently take over existing responsibilities.

## 2. What the current default branches already show

A recursive file-tree scan was completed for all 29 repositories on 31 December 2026. It found substantial existing work that must be preserved:

- The Suite has Node tests, Vitest, product/runtime and release tests, a Rust workspace, screenshot evidence and separate CI/build/release workflows.
- The ten product repositories have product-owned tests. The inspected trees show offline-acceptance tests in the product set, installer/release verification and specialised application tests. Several also contain Rust workspaces or vendored Rust projects.
- Developer-Tools already has a three-operating-system quality matrix, Node regression tests, Python audit tests and read-only portfolio tooling.
- Engine, Voice and Archives have Rust workspaces and Rust-specific test suites. Printing and Type-Preview have native/platform-specific tests. Fonts, Localization, Design-System, Common-Libs, Common-Actions, Extensions, Wiki, Release-Tools, Services, Assets and Resource-Delivery each have repository-specific quality tests or workflows.
- Dependabot configuration is present in a number of product repositories and the Suite. Its presence must be checked per repository and not assumed portfolio-wide.

The following were not detected by the default-branch code/config searches performed for this review: Playwright configuration or a direct Playwright test dependency; cargo-audit, cargo-deny, cargo-nextest, cargo-machete, cargo-mutants, cargo-llvm-cov, OSV-Scanner, zizmor, Betterleaks, Syft, OpenSSF Scorecard, Fontspector, OpenType Sanitizer and axe-core. This is a search result, not proof that an unmerged branch, local worktree, transitive dependency or separately installed tool does not exist. Recheck before installation.

The Suite lockfile mentions Vitest's optional @vitest/browser-playwright peer, but that does not establish that Playwright itself is installed or configured. The main branches searched did not surface SQLite drivers or FTS5/SQLite integration. The owner's ongoing SQLite work may be on another branch or worktree; inspect and preserve that work before concluding it is absent or adding another driver.

This scan inventories files and configuration; it does not run the repositories' tests or establish that a CI workflow currently passes. The existing canonical architecture and hand-off documents remain authoritative for previously verified ownership and adoption boundaries:
- [Developer ecosystem architecture](DEVELOPER_ECOSYSTEM_ARCHITECTURE.md)
- [Repository hand-off map](REPOSITORY_HANDOFF_MAP.md)
- [Rust integration boundary](../RUST_ENGINE_INTEGRATION.md)

## 3. Shared capabilities and where they belong

| Capability | Primary home | Additional recipients | Placement rule |
|---|---|---|---|
| Playwright end-to-end testing | Developer-Tools for shared test orchestration/reporting; Suite for portfolio smoke-test coordination | Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace; Design-System and Wiki where browser testing applies | App-specific test cases stay with the app. Install as development-only tooling, never runtime. Pilot Electron automation first because Playwright documents Electron support as experimental. Retain native Electron, unit, integration, offline and installer tests. |
| GitHub Actions security linting | Common-Actions and Developer-Tools | All repositories with Actions workflows | Add zizmor and actionlint checks using pinned actions/tools, least-privilege permissions and existing workflow conventions. Do not replace working workflows. |
| Dependency vulnerability scanning | Developer-Tools policy/orchestration; repository-native CI | All repositories with supported lockfiles; Rust workspaces additionally use Rust-aware checks | Use OSV-Scanner for supported manifests/lockfiles. Keep npm audit and existing checks. Add cargo-audit and cargo-deny only to actual Cargo workspaces and vendored Rust sources that are built or shipped. |
| Secret scanning | Developer-Tools policy; repository-native security checks | All 29 repositories, including Git history where available | Use Betterleaks as an additional scanner. Do not enable credential validation, revocation or secret transmission. Preserve GitHub's own secret-scanning protections where available. |
| CodeQL static analysis | Repository-native CI where the code language and GitHub plan support it | Prioritise Engine, Common-Libs, Release-Tools and eligible public code repositories | Use only where supported and available without paid upgrades. Do not enable paid Code Security solely to obtain CodeQL; preserve existing language-native checks. |
| Electron runtime hardening | Suite and Release-Tools | Electron-based product repositories that package their own application | Evaluate Electron Fuses and runtime configuration checks against each app's current Electron packaging. Keep changes additive, test installers and verify no existing launch/update capability is disabled. |
| SBOM and release provenance | Release-Tools | Suite and package/resource repositories that supply release inputs | Use Syft to generate SPDX or CycloneDX evidence for a real candidate build. Keep manifest generation, artifact auditing, signing, building and publishing as distinct responsibilities. |
| OpenSSF Scorecard | Developer-Tools | Public repositories where the Scorecard service supports them | Report security posture and actionable findings; do not treat a score as proof of correctness or impose unsupported private-repo requirements. |
| Rust quality | Engine as reference implementation; each real Rust workspace owns its own checks | Voice, Archives, Suite and product/vendor Rust workspaces that are actually built | Evaluate cargo-audit, cargo-deny, cargo-machete and cargo-nextest. Use Proptest for invariants, Criterion for measured hot paths, cargo-llvm-cov for coverage, cargo-mutants on focused/scheduled runs, cargo-fuzz on suitable non-blocking runners, and Loom only for genuinely concurrent code. Do not add Rust-only tools to JavaScript, Ruby, Swift or asset-only repositories. |
| SQLite integrity and recovery | Common-Libs for reusable contracts only after an actual shared implementation exists; Archives for backup/restore verification | Only repositories that actually own or consume SQLite-backed local data | Test migrations, interrupted writes, reader/writer contention, backup/restore, PRAGMA integrity_check, foreign_key_check, disk-full and permission failures. Consider FTS5 only for a demonstrated local-search requirement. Configure WAL deliberately; never apply it as a blanket policy or use it for databases shared over network filesystems. Do not replace a product's file format or database engine. |
| Accessibility automation | Design-System | Wiki and product UIs consuming shared components | Add axe-core and keyboard/focus/reduced-motion checks to existing tests. Treat automated findings as a baseline, not a substitute for manual accessibility review. |
| Font quality and hostile-file handling | Fonts for catalogue/source admission; Type-Preview for OS/local font parsing | Products only through approved font packages and interfaces | Evaluate Fontspector for font-library quality and OpenType Sanitizer for untrusted/system font validation. Keep licence/provenance checks and offline font availability. |
| Recovery and integrity | Archives | Suite, Release-Tools and every source repository through existing archive workflows | Exercise clean-room restore and verify Git objects, LFS payloads, hashes and restored files. A backup upload or saved reference alone is not a successful recovery. |

### Playwright adoption gate

The current official Playwright package release checked for this review is 1.66.1; do not use the 1.67 alpha. Electron's documentation and Playwright's API both describe Electron automation as experimental. Use the official [Playwright Electron API](https://playwright.dev/docs/api/class-electron), [Electron automated-testing guide](https://www.electronjs.org/docs/latest/tutorial/automated-testing) and [Playwright package versions](https://www.npmjs.com/package/@playwright/test) as the reference.

Start with a contained proof in the Suite and one representative application. Verify launch, clean disposable profile, window selection, accessible controls, save/reopen, failure diagnostics and process cleanup on supported GitHub-hosted runners. If it is reliable, add app-specific specs and dev-only dependencies to the remaining products. If Electron automation is unreliable on a platform, keep that platform's established test route; do not weaken acceptance or make Playwright a release dependency. For Design-System/Wiki browser content, use Playwright's ordinary browser support where it fits.

Use synthetic local fixtures only. On failure retain a short-lived trace/screenshot/log artifact with no customer content, credentials, cookies or personal data. Test offline paths without enabling network access.

## 4. Repository-by-repository placement

### 1. Brightdesk-suite — product shell and portfolio coordinator
**Keep:** Existing launcher, product catalogue, navigation, first-run experience, embedded product workspaces, Node/Vitest tests, Rust integration, screenshot/startup checks and release workflows.

**Add or strengthen:** Coordinate Playwright smoke flows across the Suite and the ten standalone applications once the Electron pilot passes. Add portfolio-level checks for launch/focus, app boundaries, version/source identity, local persistence and clean exit. Connect the existing Release-Tools manifest generator and read-only artifact auditor to the actual candidate build so the 11-target / 66-artifact matrix is checked from real outputs. Add repository-wide OSV/secret/Actions security policy checks without weakening current CI. Keep the Suite's own code and orchestration separate from product-owned business logic.

**Ongoing proof:** PR/push checks for relevant code; scheduled portfolio dependency/security review; manual owner-controlled release candidate build and exact-source evidence. Never publish a release automatically.

### 2. Brightdesk-Pages — document editor
**Keep:** Wordcraft-informed document engine, DOCX/package safety, pagination/layout, offline acceptance, language/font/printing integration and existing product test suite.

**Add or strengthen:** Playwright flows for create/edit/format/save/reopen, import/export, navigation and print-preview hand-off. Add malformed DOCX/ZIP/XML and interrupted document-transaction tests; use property-based tests for document transformations where they expose invariants. Add Rust dependency checks only for vendored Rust components that are actually built or shipped. Preserve file compatibility and the no-PDF-conversion boundary.

**Ongoing proof:** Existing offline and installer tests plus focused GUI, document round-trip, hostile-file and cross-platform checks.

### 3. Brightdesk-Sheets — spreadsheet
**Keep:** Formula/calculation engine, Rust/native integration, workbook/CSV support, offline workflows, benchmarks and current product tests.

**Add or strengthen:** Playwright flows for cell edit, formula entry/recalculation, fill, sort/filter, chart, import/export and save/reopen. Add property-based tests for formula parsing/evaluation and table transformations; fuzz CSV/XLSX boundaries and malformed workbook inputs. Measure calculation and large-workbook performance with Criterion or the existing benchmark harness before adding competing benchmarks. Apply Rust workspace dependency/coverage checks.

**Ongoing proof:** Formula invariants, workbook round trips, offline import/export, performance regression baselines and platform installers.

### 4. Brightdesk-Decks — presentations
**Keep:** DeckCraft source/adapter boundaries, presentation model, PPTX handling, native tests, layouts, themes, media and printing.

**Add or strengthen:** Playwright flows for creating slides, changing layouts/themes, adding objects/notes, presenting, saving/reopening and exporting. Add property/fuzz tests for hostile PPTX/ZIP/XML packages, object geometry and slide-model transformations. Apply Rust security/dependency checks to the native adapter and shipped vendored Rust crates only.

**Ongoing proof:** Presentation round trips, large-deck performance, media/package safety, offline workflows and OS-specific installer/print tests.

### 5. Brightdesk-Notes — notebook and note-taking
**Keep:** NoteCraft/OneNote import/export boundaries, page hierarchy, attachments, diagrams/equations, offline operation and existing test fixtures.

**Add or strengthen:** Playwright flows for notebook/section/page creation, editing, moving/reordering, search, attachments, import/export and reopen. Strengthen hostile attachment and path-traversal tests, malformed import fixtures, interrupted writes and large-note/search performance. Do not add cloud sync or a remote content service.

**Ongoing proof:** Import/export round trips, attachment integrity, offline search/persistence and platform-specific file handling.

### 6. Brightdesk-Database — database application
**Keep:** User-facing database/table/query model and existing native, data-import and product tests. The application's purpose as a database tool is distinct from Brightdesk's own internal storage.

**Add or strengthen:** Playwright flows for database/file creation, schema/table design, record editing, query/filter, relationships, forms, import/export and reopen. Add transaction rollback, schema migration, interrupted-write and malformed-data tests for Brightdesk-owned local state. If that state uses SQLite, add SQLite migration, integrity and backup/restore checks there; do not impose SQLite on user database files or replace their formats.

**Ongoing proof:** Data round trips, transaction integrity, query correctness, local/offline behaviour and recovery from interrupted operations.

### 7. Brightdesk-Forms — form builder and responses
**Keep:** Question types, sections/branching, validation, themes, offline response workflows and native build/test system.

**Add or strengthen:** Playwright flows for creating/editing forms, branching logic, preview, validation, local response capture, save/reopen and export. Add property tests for conditional paths and validation combinations; test malformed imports and interrupted response writes. Preserve local-only operation.

**Ongoing proof:** Form-definition round trips, response integrity, offline acceptance and supported-platform packaging.

### 8. Brightdesk-AI — private engineering control plane
**Keep:** Internal repository inspection, code intelligence, bounded proposals and existing provider/embedding/evaluation tests. Never include it in customer installers or make products depend on it.

**Add or strengthen:** Read-only permission and action-boundary tests; verify that repository analysis cannot silently write, merge, publish or access customer documents. Add prompt-injection/untrusted-repository-content tests, deterministic evaluation fixtures, local/offline test paths, dependency/secret scanning and audit evidence. Keep provider credentials out of files, logs and test outputs.

**Ongoing proof:** Safe-mode regression suite, permissions review and explicit approval boundaries for any write-capable workflow.

### 9. Brightdesk-Lists — structured lists
**Keep:** List columns/views, calculated fields, templates/import, local search benchmarks, Rust/native integration and offline/installer tests.

**Add or strengthen:** Playwright flows for create/edit, column types, sort/filter/group, views, templates, bulk operations, import/export and persistence. Add property tests for sorting/filtering/calculated fields and large-list performance. Complete the Common-Libs storage-helper consumer hand-off only after importing the exact pinned helper, testing it and verifying behaviour; do not claim adoption from a provenance file alone.

**Ongoing proof:** Large-list benchmarks, data round trips, offline search, migration/recovery and installer verification.

### 10. Brightdesk-Planner — project planning
**Keep:** Planner-specific board/task/timeline logic, large-plan tests, local work and existing Rust/native support.

**Add or strengthen:** Playwright flows for boards, buckets, tasks, dates, dependencies, views, progress, save/reopen and export. Add property-based schedule/date/dependency tests, timezone and daylight-saving boundary tests, cycle detection and large-plan benchmarks. Use fake clocks and synthetic data for deterministic tests.

**Ongoing proof:** Schedule invariants, large-plan responsiveness, offline persistence and platform reminder behaviour where implemented.

### 11. Brightdesk-To-Do — personal task manager
**Keep:** Existing task model, recurring/reminder behaviour, local persistence, Rust/native checks and installer tests.

**Add or strengthen:** Playwright flows for create/edit/complete/reopen, recurring tasks, priorities, filters and daily/weekly views. Add deterministic fake-clock tests for recurrence, timezone/DST transitions, missed reminders and restart recovery. Test OS notifications separately on each platform; a browser/Electron click test does not prove a native notification was delivered.

**Ongoing proof:** Recurrence invariants, offline storage, restart/upgrade persistence and OS-specific notification checks.

### 12. Brightdesk-Workspace — connected workspaces
**Keep:** Workspace pages/editor, local assets, shared product navigation and current app-owned data model.

**Add or strengthen:** Playwright flows for workspace/page navigation, linked content, resource insertion, editing, save/reopen, export and direct application launch. Add link/reference integrity checks, asset-path security, interrupted-write recovery and large-workspace performance tests. Keep it local and single-owner; do not introduce collaboration, cloud sync or a service dependency.

**Ongoing proof:** Workspace graph consistency, local asset integrity, offline navigation and independent launch.

### 13. Brightdesk-Fonts — canonical font library
**Keep:** Font catalogue, source/licence records, import scripts, package manifests and existing catalogue/library/release tests.

**Add or strengthen:** Evaluate Fontspector as an additional quality gate for admitted font files and OpenType Sanitizer as a safe validation/sanitization step for untrusted font inputs. Extend fixtures for malformed fonts, variable-font tables, metadata/embedding restrictions and duplicate/incorrect hashes. Keep source provenance, licence approval and catalogue integrity as separate gates; do not admit a font merely because a validator accepts it.

**Ongoing proof:** Deterministic catalogue checks, file hashes, licence/source verification and reproducible package contents.

### 14. Brightdesk-Localization — language resources
**Keep:** Catalogue schemas, locale metadata, English source catalogue, dictionary candidate tooling, provenance and signed-resource rules.

**Add or strengthen:** Schema/property/fuzz tests for malformed catalogues and dictionary inputs; Unicode normalization, locale fallback, plural/formatting and script-direction tests; deterministic package/hash verification. Keep interface translation, spelling dictionaries and document proofing languages separate. No direct third-party runtime downloads; approved packs must use the official Brightdesk resource/update path and remain available offline after installation.

**Ongoing proof:** Catalogue validation, reproducible pack builds, licence evidence, signature verification and offline resolver tests.

### 15. Brightdesk-Engine — shared Rust native primitives
**Keep:** Native core, small bounded primitives, Node-API contract, current cross-platform build/test workflows and documented limits.

**Add or strengthen:** Make this the reference Rust-quality workspace: cargo-audit, cargo-deny, cargo-machete and cargo-nextest; Proptest for input/algorithm invariants; Criterion for measured hot paths; cargo-llvm-cov for coverage; cargo-mutants on focused/scheduled runs; cargo-fuzz on a suitable non-blocking runner; Loom only for real shared-state/concurrency code. Add input/size/resource-bound tests, native-addon ABI/load tests and Windows/macOS/Linux qualification. Extend the engine only when a real consumer and measurable workload justify it.

**Ongoing proof:** Locked stable toolchain, dependency policy, fuzz corpus, benchmark history, coverage evidence and native load tests on all supported platforms.

### 16. Brightdesk-Design-System — shared UI foundation
**Keep:** Existing tokens, components, typography, motion/reduced-motion foundations and component tests.

**Add or strengthen:** axe-core checks for reusable components, forms, labels, error states and keyboard navigation. Add explicit tests for focus visibility, keyboard-only operation, reduced motion, contrast tokens and layout/resizing. Use Playwright browser tests for rendered component interaction where the current test harness cannot validate real browser behaviour. Fix the shared component at its source rather than introducing app-by-app CSS patches.

**Ongoing proof:** Component regression suite, accessibility checks and documented manual review for issues automation cannot decide.

### 17. Brightdesk-Common-Libs — small reusable libraries/contracts
**Keep:** Framework-neutral small helpers, JSON/storage, audio, geometry, motion, keyboard and coordination contracts. Do not turn this repository into a runtime framework or message broker.

**Add or strengthen:** Consumer contract/compatibility tests and versioned API checks for each exported helper. Add SQLite helpers only where a real Brightdesk-owned SQLite implementation is established and at least two consumers need the same stable contract; do not add an abstract database framework speculatively. If appropriate, expose carefully scoped migration/integrity/backup utilities or FTS5 query contracts with tests. Keep product persistence and business rules in each product.

**Ongoing proof:** Contract tests, consumer evidence, backward compatibility and tests against real consumer fixtures.

### 18. Brightdesk-Common-Actions — reusable GitHub Actions
**Keep:** Existing composite actions, their contracts and quality tests.

**Add or strengthen:** Harden reusable workflow/action inputs, output validation, pinned action SHAs, minimal token permissions, credential persistence and safe checkout defaults. Add zizmor and actionlint validation for Actions sources; test each reusable action's failure handling, missing inputs, permissions and output contract. Publish only capabilities adopted by consumers through reviewed PRs.

**Ongoing proof:** Action contract tests, workflow security linting and a consumer inventory showing which repositories use each action.

### 19. Brightdesk-Developer-Tools — internal engineering toolkit
**Keep:** Existing read-only portfolio audit, doctor, package/toolchain review, PR evidence tools, Python audit tests and three-OS quality matrix.

**Add or strengthen:** Make this the central inventory/reporting point for Betterleaks, OSV-Scanner, zizmor/actionlint, dependency and licence summaries, OpenSSF Scorecard for eligible public repositories, and Playwright result aggregation. Add SBOM support only as a Release-Tools integration, not as a competing release publisher. The Playwright harness may share launch/report conventions, but product-specific test cases and fixtures remain with their owners. Keep scans read-only unless a separately approved repository change is proposed.

**Ongoing proof:** 29-repo allowlist/inventory tests, scheduled portfolio scans, clear findings with repository/path evidence, and no automatic writes or merges.

### 20. Brightdesk-Extensions — extension contracts
**Keep:** Extension manifest schemas, examples, permissions and lifecycle boundaries. Repository presence does not imply a runtime loader or marketplace.

**Add or strengthen:** Property/fuzz tests for manifest parsing, permission combinations, version compatibility, archive path traversal and network-policy violations. Add a dependency inventory and secret/workflow scans. Keep any future extension runtime or customer permissions as a separate approved scope; do not add a marketplace or remote extension execution.

**Ongoing proof:** Schema compatibility, permission-denial cases, hostile package tests and network-boundary regression checks.

### 21. Brightdesk-Wiki — customer Help website
**Keep:** Static-site build, link checking, content/structure tests and accessibility checks.

**Add or strengthen:** axe-core checks against the built site, keyboard/navigation tests, broken-anchor checks and link/redirect validation. Use Playwright browser tests for the most important help journeys and responsive rendering. Documentation must describe only features that have actually been implemented and verified in a product; keep internal architecture and unreleased plans out of customer help.

**Ongoing proof:** Site build, links, accessibility, navigation and content/product accuracy.

### 22. Brightdesk-Release-Tools — release manifest and integrity audit
**Keep:** Manifest schema/generator and read-only artifact auditing. It is not the product builder, production signer, installer test harness or publisher.

**Add or strengthen:** Integrate Syft to generate SPDX/CycloneDX SBOMs from actual release candidates; bind each SBOM and manifest to exact source commit, platform, architecture, version, file hash and build provenance. Extend audits to check missing/duplicate/wrong-platform files, signatures, package contents and licence evidence. Connect the audited manifest to the Suite's real build outputs.

**Ongoing proof:** Reproducible manifest, SBOM, checksums, provenance and read-back audit for the full candidate matrix before any owner-approved publication.

### 23. Brightdesk-Services — optional owner-operated experiments
**Keep:** Optional service boundary and tests for access/state permissions. Services must never be a customer runtime prerequisite.

**Add or strengthen:** Test process lifecycle, least-privilege file access, local endpoint binding, input validation, restart/failure behaviour and explicit shutdown. Add service-boundary security and secret scanning. Avoid turning it into a general job queue, data sync, update service or cloud dependency.

**Ongoing proof:** Local-only operation, permission tests, clean stop/restart and confirmation that products work when Services is absent.

### 24. Brightdesk-Type-Preview — local font resolution and preview
**Keep:** Native Windows/macOS/Linux font discovery, browser preview tests and local font-face resolution.

**Add or strengthen:** Use OpenType Sanitizer where appropriate before parsing/previewing untrusted system or imported fonts. Add corrupted/hostile-font fuzz fixtures, parser time/memory limits, variable-font and fallback tests, and native collector packaging/acceptance for each OS. Fontspector's catalogue admission belongs primarily in Fonts; Type-Preview should validate the files it actually consumes.

**Ongoing proof:** Native collector tests on all three platforms, offline preview, parser safety and package/installer verification.

### 25. Brightdesk-Assets — original Brightdesk assets and validation
**Keep:** Original artwork, icons, screenshot/template validation and existing portfolio-specific audit workflows.

**Add or strengthen:** Betterleaks/history scanning, asset provenance/licence metadata, duplicate/stale asset reporting, hash/size/dimension checks and SVG sanitization/security validation. Verify that assets shipped in installers match the approved source and are not stale. Do not delete or replace assets without confirming every consumer and licence.

**Ongoing proof:** Asset manifest/hashes, rights/provenance checks, validation tests and cross-repository consumer checks.

### 26. Brightdesk-Printing — shared local printing
**Keep:** Shared print contracts, Electron adapter, OS discovery/native helpers, virtual-printer tests and existing print acceptance boundary.

**Add or strengthen:** Failure-injection for spooler unavailable, printer removed, permissions denied, queue full, interrupted submission and cancellation. Verify real native adapters and printer capability mapping on Windows/macOS/Linux. Separate "accepted by OS queue" from "physically printed"; preserve application-specific pagination/layout and the no-PDF-conversion boundary.

**Ongoing proof:** Virtual printer tests on every platform, native adapter qualification and product-to-printing contract tests.

### 27. Brightdesk-Voice — local audio and speech foundations
**Keep:** Rust audio/core/native-host layers, local model and recognizer boundaries, language inventory, recovery and platform validation tests.

**Add or strengthen:** cargo-audit/deny/machete/nextest for Rust workspaces; Proptest/fuzzing for audio parsing and buffer/rate conversion; Loom only for shared buffers/worker synchronization where a real race is possible. Add concurrency, cancellation, device disconnect/reconnect, overrun/underrun, bounded CPU/memory and latency regression tests. Keep microphone capture, recognizer sessions and speech worker lifecycle specific to Voice; no remote speech or user-content upload.

**Ongoing proof:** Native host qualification on all supported OSes, local/offline recognition tests, resource-limit and failure-recovery evidence.

### 28. Brightdesk-Archives — private backup and recovery
**Keep:** Archive manifests, recovery engine, Version History/Safe designation boundaries and existing recovery runbooks and tests.

**Add or strengthen:** Make clean-room restore drills a required recurring test, including Git object verification, Git LFS payload retrieval/read-back, SHA-256 integrity, interrupted/corrupt archive cases and exact source ref/commit checks. Add git fsck and the recovery engine's own checks; use SQLite Backup API/integrity checks only for SQLite data that the archive actually owns. Exercise failure injection, disk-full and permission errors. Archives must not back itself up and must never become customer runtime storage.

**Ongoing proof:** A usable backup is proven only by successful read-back and restore into a fresh location. Keep the absence of a verified complete portfolio mirror/Safe checkpoint/recovery bundle visible until the full drill passes.

### 29. Brightdesk-Resource-Delivery — signed package/resource delivery
**Keep:** Signed-manifest/resource lifecycle code, bounded downloads, offline checks, path/integrity tests and explicit product-package ownership boundaries.

**Add or strengthen:** Resolve the documented production-key gap before any customer release: owner-created offline production and spare Ed25519 keys, public-key trust material in products, key-loss/revocation/rotation/emergency recovery procedures, Windows/macOS/Linux acceptance and signed-list publication location. Private keys and passwords remain owner-controlled and offline, never in GitHub Actions, repositories or chat. Add cross-process lock/atomic replacement and interrupted-install/uninstall tests; validate file hashes and resource ownership. Add OSV/secret/Actions security scanning. Do not route user documents/media through this downloader and do not make resource delivery a required app runtime service.

**Ongoing proof:** Practice-to-production separation, key trust tests, signed-list read-back, offline verification, safe update/rollback and install/remove lifecycle checks. No customer channel or production readiness claim until the key and product-consumer gates pass.

## 5. Explicitly not to introduce

Do not introduce PostgreSQL, MySQL, MongoDB, Redis, Docker, Kubernetes, a hosted/background service collection, Sentry, Datadog, New Relic, telemetry, remote crash reporting, a second updater, another JS test runner without a demonstrated gap, paid dependency-scanning subscriptions, customer accounts, cloud sync, collaboration, remote AI, Adobe dependencies or PDF conversion.

Do not duplicate a capability simply to make the repository look more sophisticated. A duplicate is appropriate only when the repository needs an independent local test, security boundary or platform adapter.

## 6. Completion and ongoing-care gates

A repository-level addition is complete only when all applicable checks below have evidence:

1. Baseline: current main/target branch, open work, existing code, ownership and current tests recorded.
2. Need: a real missing capability and repository-specific reason documented.
3. Additive change: isolated branch/PR; no replacement or unrelated refactor.
4. Quality: focused tests first, then full repository tests; no hidden skips or silently weakened assertions.
5. Security: dependency, licence, permission, input and failure boundaries checked where relevant.
6. Platform: Windows, macOS and Linux checked where that repository supports those platforms; otherwise document the precise platform boundary.
7. Integration: any shared interface is pinned, adopted, tested and consumed; documentation alone is not integration.
8. Performance/reliability: baselines, resource limits, interruption, recovery and diagnostics tested where applicable.
9. Customer isolation: no engineering tool or service leaks into runtime/installers; no telemetry or customer-content transfer.
10. Maintenance: ongoing PR/push checks and appropriately paced scheduled audits, with readable reports and owner-controlled release actions.

## 7. Execution order

1. Protect the existing state: confirm backups/recovery evidence and baseline current branch tests before touching source.
2. Close release trust gaps: Resource-Delivery production-key design/owner setup and Archives restore proof; do not publish while unresolved.
3. Wire actual release evidence: connect Release-Tools manifest/SBOM/audit to Suite candidate artifacts.
4. Add workflow security: zizmor/actionlint, OSV and secret scanning using each repository's actual workflow and lockfile types; add Rust tools only to real Rust workspaces.
5. Pilot Playwright: Suite plus one representative Electron app; prove it on hosted runners before rolling app-specific tests across the ten.
6. Add specialised repository tests: accessibility, font validation, file-format fuzzing, formula/schedule invariants, audio concurrency, printing failure injection and asset provenance.
7. Verify all consumers and platforms; keep every result visible as pass, fail, blocked or not yet attempted.

**Definition of success:** every one of the 29 repositories receives the specific support it needs, every addition works with its existing code, and the entire portfolio becomes safer and more dependable without customers seeing or having to manage the supporting machinery.
