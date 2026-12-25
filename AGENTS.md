# Brightdesk contributor instructions

## Runtime

Use exactly Node.js **26.14.0 LTS** for development, CI and release preparation, updating this version when a newer official stable LTS release becomes available. The project owner has explicitly authorized portfolio-wide stable-version updates without per-version approval. The current verified toolchain baseline on 23 December 2026 is Rust **1.100.1 stable**, Electron **45.8.2 stable** (bundled Node.js **24.24.0**) and electron-builder **26.18.1 stable**. Recheck official release sources before making changes and align package manifests, lockfiles, runtime selectors, bootstrap scripts, CI, regression tests and documentation together. Do not downgrade or weaken compatibility tests. Merging, release publication and paid-service use remain separate approval gates.


## Offline-first and optional-online contract

For any work affecting the ten customer products, their local data, resources, startup, or network access, read and follow `docs/architecture/OFFLINE_FIRST_OPTIONAL_ONLINE_CONTRACT.md`. It is mandatory, not advisory. Every everyday workflow must work offline; the only approved customer-runtime network purposes are official Brightdesk update checks, approved official language-resource acquisition, and free fonts a customer chooses from the Brightdesk-Fonts catalogue. Test clean offline launch, product-specific local workflows, connection loss, reconnection, privacy/network boundaries and installed resources. Do not broaden this task into unrelated product work. Product repositories must carry the same contract locally and expose it through their Claude instructions. Track implementation and platform evidence in `docs/architecture/OFFLINE_FIRST_IMPLEMENTATION_TRACKER.md`; never mark a product verified without recorded runtime evidence. Execute the repeatable procedures in `docs/architecture/OFFLINE_FIRST_TEST_EXECUTION_MATRIX.md` (OF-001 through OF-013) for each product and required platform; generic CI success is not offline-runtime evidence.

## Product scope

Keep the approved ten-app catalogue unchanged:
- Pages
- Sheets
- Decks
- Notes
- Database
- Forms
- Lists
- Planner
- To Do
- Workspace

Each of the ten is a separate program with its own installer, data and updates. The Suite is only the launcher: it opens, updates and uninstalls the separately installed programs, and never runs them inside itself (owner, 17 December 2026). Keep availability and implementation claims accurate.

### Owner-approved launcher and standalone-app direction (18 December 2026)

- **Preserve the existing Suite launcher.** The owner likes its current appearance and layout. Do not redesign, replace, rearrange or restyle the launcher, Home, Apps grid, navigation or product cards as part of the icon and standalone-launch work.
- The launcher is an optional way to open an application, not the only way. Every product must also be launchable directly from its own installed Windows shortcut, macOS application icon/Dock entry, or Linux desktop entry.
- Selecting **Open** in the Suite launches or focuses the separately installed native application. It must not embed the app, replace the Suite renderer or require the Suite to remain open after the product starts.
- Each product keeps its own native identity, process, window title, application/bundle ID and local document context. Direct launch and launcher launch must open the same installed product.
- Use that product's existing original canonical SVG icon consistently in its Home/Apps card, product navigation, native window/application identity, OS shortcuts, Dock/taskbar, Windows/macOS/Linux installers and README. Never fall back to Electron's generic icon or use the Suite mark as a substitute.
- Keep the launcher visual design unchanged while fixing only the app's native icon and launch integration. Verify both entry paths on Windows, macOS and Linux.
- Use the [Brightdesk visual and interaction standard](docs/BRIGHTDESK_VISUAL_STANDARD.md) and [Microsoft feature-parity audit](docs/requirements/MICROSOFT_FEATURE_PARITY_AUDIT.md) as the shared product requirements. Current Microsoft apps are functional benchmarks; do not copy their branding or proprietary assets. Storytold/Craft is an architecture and workflow reference only; review the applicable source and asset licence before adopting any code or artwork.


Do not add Outlook, OneDrive, Teams or any other unapproved app.

## Product identity

Brightdesk is an independent product. Use original names, source code, interface design and artwork. Do not claim Microsoft affiliation or copy proprietary Microsoft code or assets.

## Development quality

Read the README before each development stage and update it whenever implementation status, commands, requirements or release readiness changes. Add or update tests for behavioral changes. Run the repository's focused tests and full test suite whenever the available environment permits. Never claim tests or builds passed unless they were actually run successfully.

## Release safety and cost

Do not claim an installer is ready until its platform build, legal files, checksum verification and release tests have passed. Do not publish a GitHub Release unless the project owner explicitly selects the publish option. Keep development and CI workflows within free/no-cost limits; never request payment details or enable paid services.

## Mandatory Brightdesk portfolio isolation

This repository belongs only to the Brightdesk portfolio. The complete cross-repository allowlist is this exact set of 29 repositories owned by `conz20`:

- `conz20/Brightdesk-suite`
- `conz20/Brightdesk-Pages`
- `conz20/Brightdesk-Sheets`
- `conz20/Brightdesk-Decks`
- `conz20/Brightdesk-Notes`
- `conz20/Brightdesk-Database`
- `conz20/Brightdesk-Forms`
- `conz20/Brightdesk-AI`
- `conz20/Brightdesk-Lists`
- `conz20/Brightdesk-Planner`
- `conz20/Brightdesk-To-Do`
- `conz20/Brightdesk-Workspace`
- `conz20/Brightdesk-Fonts`
- `conz20/Brightdesk-Localization`
- `conz20/Brightdesk-Engine`
- `conz20/Brightdesk-Design-System`
- `conz20/Brightdesk-Common-Libs`
- `conz20/Brightdesk-Common-Actions`
- `conz20/Brightdesk-Developer-Tools`
- `conz20/Brightdesk-Extensions`
- `conz20/Brightdesk-Wiki`
- `conz20/Brightdesk-Release-Tools`
- `conz20/Brightdesk-Services`
- `conz20/Brightdesk-Type-Preview`
- `conz20/Brightdesk-Assets`
- `conz20/Brightdesk-Printing`
- `conz20/Brightdesk-Voice`
- `conz20/Brightdesk-Archives`
- `conz20/Brightdesk-Resource-Delivery`

Rules for every contributor, AI agent, workflow, scheduled job, event forwarder, audit, backup, restore, scan, report and Project #4 operation:

1. Treat the list above as a strict allowlist, not a naming convention. A `Brightdesk-` prefix, search result, installed-app entry or repository-owner match is not sufficient.
2. Validate the exact owner and full repository name against the allowlist before reading repository contents or processing issues, pull requests, branches, commits, workflow runs or metadata.
3. Never clone, fetch, inspect, back up, restore, scan, build, report on, dispatch events for, or track a repository outside this allowlist.
4. Project #4 may contain and reconcile work only from these 29 repositories. Never create a Project #4 card from an unapproved source or an unverified source marker.
5. Scope GitHub App tokens, checkouts, API calls and automation fan-out to the exact allowed repositories. Do not use owner-wide or prefix-based fallbacks.
6. If an inventory is incomplete or a source cannot be matched exactly, fail closed and make no board changes. Do not silently widen the scope.
7. Adding a repository to the allowlist requires a separate, explicit owner instruction and coordinated updates to the monitor, event receiver, token scopes, tests and repository instructions.

No unrelated repository or project is part of Brightdesk. Keep all Brightdesk work, automation, credentials, tracking, documentation and artifacts inside the allowlist above. Read this rule together with `.github/skills/brightdesk-portfolio-boundaries/SKILL.md` where that skill exists.
