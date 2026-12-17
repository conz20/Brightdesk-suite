# Brightdesk contributor instructions

## Runtime

Use exactly Node.js **26.14.0 LTS** for development, CI and release preparation, updating this version when a newer official stable LTS release becomes available. The project owner has explicitly authorized portfolio-wide stable-version updates without per-version approval. The current verified toolchain baseline on 17 December 2026 is Rust **1.100.1 stable**, Electron **45.8.0 stable** (bundled Node.js **24.24.0**) and electron-builder **26.18.1 stable**. Recheck official release sources before making changes and align package manifests, lockfiles, runtime selectors, bootstrap scripts, CI, regression tests and documentation together. Do not downgrade or weaken compatibility tests. Merging, release publication and paid-service use remain separate approval gates.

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

Do not add Outlook, OneDrive, Teams or any other unapproved app.

## Product identity

Brightdesk is an independent product. Use original names, source code, interface design and artwork. Do not claim Microsoft affiliation or copy proprietary Microsoft code or assets.

## Development quality

Read the README before each development stage and update it whenever implementation status, commands, requirements or release readiness changes. Add or update tests for behavioral changes. Run the repository's focused tests and full test suite whenever the available environment permits. Never claim tests or builds passed unless they were actually run successfully.

## Release safety and cost

Do not claim an installer is ready until its platform build, legal files, checksum verification and release tests have passed. Do not publish a GitHub Release unless the project owner explicitly selects the publish option. Keep development and CI workflows within free/no-cost limits; never request payment details or enable paid services.