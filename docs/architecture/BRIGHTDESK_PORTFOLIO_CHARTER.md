# Brightdesk Portfolio Charter

**Canonical portfolio contract for all 29 Brightdesk repositories.**  
**Owner:** Brightdesk portfolio maintainer  
**Applies to:** the Brightdesk Suite, all ten customer applications, and every shared, supporting, engineering and recovery repository listed below.

This charter defines what Brightdesk is, what each repository owns, how the repositories work together, and the rules every change must preserve. It is the shared portfolio-level source of truth. A repository may add stricter local rules, but it must not silently contradict this charter. Product-specific implementation details remain owned by the relevant repository.

## 1. What Brightdesk is

Brightdesk is an independent, original, local-first desktop productivity suite. It is one coherent product family made up of one Suite application and exactly ten separate customer applications. The applications are designed to work together through a consistent Brightdesk experience while remaining independently identifiable desktop applications.

Brightdesk exists to give people a capable, professional set of everyday productivity tools for writing, spreadsheets, presentations, notes, structured data, forms, lists, planning, personal tasks and project work. The Suite is the front door and product manager; the ten applications do the customers' actual work.

Brightdesk owns its product names, source code, visual identity, icons, artwork, interaction language, data model and release decisions. Familiar productivity products may be used as high-level workflow and usability references. Brightdesk must not copy private or proprietary source code, logos, screenshots, distinctive trade dress, or protected assets. Any third-party source or asset must be reviewed for origin, licence, compatibility, attribution and redistribution obligations before use.

Brightdesk is not a Microsoft, Adobe, ArtCraft or other vendor product. It must not imply endorsement, affiliation or compatibility that has not been implemented and tested.

## 2. The fixed 29-repository boundary

The portfolio contains exactly these 29 repositories. This list is authoritative for Brightdesk portfolio work.

### A. Suite and customer applications — 11 repositories

1. **Brightdesk-suite** — the main desktop Suite: Home, Apps, Files, product launching/focusing, product management, suite-wide settings and portfolio-level integration.
2. **Brightdesk-Pages** — documents, letters, reports and formatted writing.
3. **Brightdesk-Sheets** — spreadsheets, tables, formulas, calculations, charts and data.
4. **Brightdesk-Decks** — slide presentations, layouts, media and presenting.
5. **Brightdesk-Notes** — notes, pages, sections, notebooks, lists and ideas.
6. **Brightdesk-Database** — local structured tables, fields, records, queries and data management.
7. **Brightdesk-Forms** — forms, surveys, quizzes, response collection and response handling.
8. **Brightdesk-Lists** — structured lists, columns, records, filters, sorting and tracking.
9. **Brightdesk-Planner** — projects, plans, boards, schedules, priorities and progress.
10. **Brightdesk-To-Do** — personal tasks, due dates, reminders and daily priorities.
11. **Brightdesk-Workspace** — a combined workspace for project pages, notes, tasks, checklists and resources.

These are the only ten customer applications. Brightdesk-AI, Wiki, Services, Extensions and all other engineering repositories are not extra customer apps.

### B. Shared engineering repositories — 14 repositories

12. **Brightdesk-Fonts** — font sources, provenance, licences, catalogue metadata and approved font packaging.
13. **Brightdesk-Localization** — shared translations, spelling dictionaries, locale data and regional formatting.
14. **Brightdesk-Engine** — low-level native processing, safe file/resource primitives and language-processing foundations.
15. **Brightdesk-Design-System** — shared design tokens, product-window patterns, accessible components and motion guidance.
16. **Brightdesk-Common-Libs** — small framework-neutral libraries, versioned contracts and reusable non-UI utilities.
17. **Brightdesk-Common-Actions** — reusable GitHub Actions and shared, non-AI repository quality gates.
18. **Brightdesk-Developer-Tools** — developer diagnostics, repository inspection, audit and pull-request support tools.
19. **Brightdesk-Extensions** — extension manifest, permission and validation contracts; a schema is not proof that an extension runtime exists.
20. **Brightdesk-Wiki** — the separate customer help and documentation website; it is not a desktop product or a runtime dependency.
21. **Brightdesk-Release-Tools** — release manifests, installer-artifact validation, integrity checks and release evidence.
22. **Brightdesk-Services** — optional owner-operated local engineering experiments only; never a required customer runtime service.
23. **Brightdesk-Type-Preview** — local font-face resolution and typography preview contracts; no hosted preview service or remote preview API.
24. **Brightdesk-Assets** — original Brightdesk artwork, icons, diagrams and approved product assets; not a CDN or runtime asset server.
25. **Brightdesk-Resource-Delivery** — verified delivery of the desktop packages of the Suite and the ten applications, and verified delivery, installation, update and removal of approved Brightdesk resource payloads; not a customer-facing application and not a general customer-file downloader.

### C. Supporting repositories — 2 repositories

26. **Brightdesk-Printing** — common local printing contracts and operating-system printer discovery/submission for the ten products.
27. **Brightdesk-Voice** — shared on-device speech recognition and dictation infrastructure for the ten products.

### D. Private engineering and recovery repositories — 2 repositories

28. **Brightdesk-AI** — private engineering control plane for read-only portfolio inspection, code intelligence and bounded, owner-reviewed development proposals. It is not a customer application and must never be required at customer runtime.
29. **Brightdesk-Archives** — private, owner-controlled Git repository recovery, version history, safe-version designation and controlled source restore. Product document storage and operation checkpoints remain with the products.

No unrelated repository belongs to this 29-repository scope. In particular, the separate AI-Feature-Hider / Hide Gemini project is excluded.

## 3. Product and customer boundaries

The Suite and all ten applications are desktop software for Windows, macOS and Linux. Do not create mobile, iOS, Android, browser-app or SaaS editions unless the portfolio owner changes this boundary explicitly.

Brightdesk is intended to remain free forever. Do not add subscriptions, trials, paid tiers, billing, customer accounts, sign-in, activation servers, usage-based restrictions or paid-feature gates.

The default architecture is local-first and offline-capable. Customer documents, notes, spreadsheets, records, form responses, audio and other customer content remain on the user's device. Do not add telemetry, advertising, analytics, crash reporting, customer-content uploads, cloud storage, cloud sync or real-time collaboration.

Do not make a Brightdesk customer application depend on a hosted Brightdesk service, Brightdesk-AI, an external AI provider, a third-party account, a subscription, or an always-online connection. Optional owner-operated engineering experiments must stay outside the customer runtime.

Network access is restricted to explicitly approved Brightdesk-controlled software updates, official language-resource locations, and the catalogued address of a free font after a customer chooses it (approved by the project owner on 20 December 2026). Font downloads follow the Brightdesk-Fonts catalogue and its size and SHA-256 checks. Other resource downloads must use the approved Resource-Delivery trust and integrity process. A user-selected document, image, audio file or other customer asset must never be routed through Resource-Delivery or uploaded to a remote service.

Do not introduce PDF conversion as a product feature. Printing must use the host operating system's supported printing facilities and must report honestly what the operating system confirms; submission is not proof that a physical page printed.

## 4. Brand, design and accessibility contract

Every repository must preserve one recognisable Brightdesk identity while allowing each application its own original icon and restrained product accent.

Use original Brightdesk names, logos, icons, artwork, fonts and interface assets with documented provenance. The Suite mark is not a replacement for a product's own icon. Do not use emoji, generic glyphs or placeholder initials as shipped application icons.

Follow the canonical Brightdesk visual and interaction standard in the Suite repository. Keep layout, typography, spacing, focus, keyboard behaviour, contrast, status presentation and motion coherent across all ten applications. Respect reduced-motion preferences. Make progress, errors, cancellation and recovery understandable without relying on colour alone.

Design inspiration is not permission to copy protected material. Third-party code and assets require an explicit licence and security review before adoption.

## 5. How the repositories connect

The repositories cooperate through explicit, reviewable interfaces. They do not become one giant application and they must not create circular or hidden dependencies.

- The Suite discovers, launches or focuses each separately installed product. It must not silently replace the Suite renderer with a product renderer.
- Each product owns its customer-facing workflows, domain model, local persistence, migrations, permissions, progress UI, undo and recovery choices.
- Common-Libs owns small shared contracts and language-neutral utilities. Common-Actions owns repository automation. Neither owns product business logic.
- Engine owns low-level native work where a native implementation is justified. Products must not bypass safety checks by calling native code directly without the agreed contract.
- Design-System owns shared presentation rules, not product data or business behaviour.
- Fonts, Localization, Type-Preview and Assets provide governed local resources. Product builds bundle approved resources locally; they must not load essential UI, fonts or artwork from a remote server at runtime.
- Resource-Delivery handles only approved, integrity-checked Brightdesk packages: the desktop packages of the Suite and the ten applications, and Brightdesk resources. It lists, downloads and checks a desktop package, and can say which update is available. It does not run it: each package's own installer installs, updates and uninstalls the application. An application never needs the Suite or Resource-Delivery in order to run. Resource-Delivery does not process customer documents. (Desktop packages added at the project owner's direction on 23 December 2026.)
- Release-Tools validates release manifests and installer evidence. It does not certify a feature merely because a design document or checklist exists.
- Printing owns OS printer discovery and submission. Products own preparing the content and explaining the result to the user.
- Voice owns microphone capture, bounded audio buffers, local recognition sessions and worker cancellation. Products own their dictation controls, permission messaging and transcript insertion points.
- Wiki publishes customer help only for features that have actually been implemented and verified.
- Developer-Tools and Brightdesk-AI can inspect and report. Proposed code changes remain subject to normal repository ownership, review and tests.
- Services remains optional owner-operated engineering infrastructure. Customer software must continue working when Services is absent or unavailable.
- Archives protects repository source history. It is not a customer document store and does not replace product-level undo, autosave or document recovery.

## 6. Shared-code and dependency rules

A shared repository is the source of truth for code and contracts it owns. Product repositories consume shared work only through an explicit, reviewed hand-off.

When shared code is copied or vendored into an offline product, record the exact upstream repository, commit, file or blob identity, applicable licence and local modifications. Pin the version. Do not silently copy an unreviewed moving branch or let one product drift from the shared contract.

Use semantic, versioned contracts where a change can affect multiple products. Identify all consumers before changing a contract. Update and test consumers deliberately, one product at a time. Avoid unnecessary abstractions, hidden network calls, global mutable state and dependencies that make a product impossible to build or run independently.

A shared change is not complete when it is merged into its source repository. It is complete only when every intended consumer has adopted it, compatibility is tested, and the relevant integration evidence is recorded. Conversely, do not claim that all ten products use a shared feature until each product's actual source and tests prove it.

## 7. Repository work and completion rules

Work in small, controlled batches. Start by identifying the repository that owns the requirement. Read its current README, contributing rules, relevant code, tests and existing decisions before editing.

For each task:

1. State the customer or engineering outcome and the owning repository.
2. Define the contract, dependencies, privacy impact and acceptance checks before broad implementation.
3. Make the smallest coherent change in the owning repository.
4. Run focused tests, the repository's full relevant quality checks, and build/package checks where applicable.
5. Open or update a pull request with the exact evidence, affected files, risks and consumer list.
6. Update each affected consumer in its own repository and verify it there. Do not assume a source-repository test proves consumer integration.
7. Update the owning README, implementation status and hand-off documentation. Separate implemented, tested, integrated, production-approved and still-planned work.
8. Merge only after review and required checks. Preserve existing user work; do not overwrite unrelated changes or force-push over an unknown head.

A design mock-up, architecture document, passing unit test, CI run or merged source library is not by itself proof that the customer-facing feature works. Claims must identify the repository, branch or commit, test run, platform and scope actually verified.

Project #4 is the portfolio tracker for these 29 repositories only. Do not include the separate AI-Feature-Hider / Hide Gemini repository or unrelated repositories. Preserve owner-controlled Ready and Done states. The board is a tracking surface; repository source, pull requests, tests and release evidence remain the implementation record.

## 8. Release and platform acceptance

The release family consists of the Suite plus the ten individual products. Each target must be built, installed, launched, upgraded, uninstalled and checked independently on Windows, macOS and Linux.

The expected release matrix is six artifacts per target: Windows NSIS; macOS DMG, PKG and ZIP; Linux AppImage and DEB. Across eleven targets this is 66 expected artifacts. A missing artifact, failed installer, broken upgrade, incomplete uninstaller or untested operating system must be reported as outstanding, not silently waived.

Use the approved stable toolchain recorded by the portfolio owner and repository release documentation. Do not introduce prereleases, downgrade approved tools or independently drift tool versions between repositories. Record exact versions and lockfile evidence in the relevant repository.

A release is complete only when its artifacts, signatures/integrity checks, installation and uninstall evidence, supported-platform checks, upgrade path and customer-facing release notes have been verified.

## 9. Status language

Use these terms accurately:

- **Planned** — specified but not implemented.
- **Implemented** — code exists in the named repository.
- **Tested** — the named tests passed on the stated revision.
- **Integrated** — the intended consumer repository actually uses the shared feature and its integration checks pass.
- **Production-approved** — all required security, accessibility, compatibility, installer and release gates have passed.
- **Blocked** — a named dependency, permission, environment or evidence gap prevents progress.

Never describe a planned design as a working feature, a local test as cross-platform validation, a downloaded package as approved, or a successful submission as successful real-world delivery.

## 10. The shared commitment

All 29 repositories serve one Brightdesk product family. Each repository must stay within its assigned responsibility, protect the customer's local data, preserve the original Brightdesk identity, respect the product boundaries and make its interfaces understandable to the other repositories.

The goal is not 29 disconnected projects or 29 copies of the same code. The goal is one coherent Brightdesk Suite, ten capable independent desktop applications, and a small set of well-governed shared foundations that connect them safely and consistently.

When in doubt: preserve customer data, preserve the approved scope, prefer a local and testable solution, check the owning repository's evidence, and ask the portfolio owner before changing a portfolio-wide boundary.
