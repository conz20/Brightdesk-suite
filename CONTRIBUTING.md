# Contributing to Brightdesk Suite

Thank you for taking the time to contribute. Brightdesk Suite is one part of a fixed 29-repository portfolio and integrates exactly ten customer applications. Read the [README](README.md) and the [Brightdesk Portfolio Charter](docs/architecture/BRIGHTDESK_PORTFOLIO_CHARTER.md) before proposing a change.

## Before starting

1. Identify the repository that owns the behaviour. The Suite owns Home, Apps, Files, product launching/focusing, Suite-wide settings and combined integration. Each product owns its own customer workflows and domain behaviour.
2. Check existing issues, pull requests, architecture notes and tests so the same work is not implemented twice.
3. Keep the approved customer lineup unchanged: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace. Brightdesk-AI is internal tooling, not a customer application.
4. Work in a small, reviewable batch. Avoid unrelated formatting or broad rewrites.

## Development environment

Use the Node.js version pinned in `.nvmrc` and `.node-version`, and the Rust toolchain pinned in `rust-toolchain.toml`. Do not independently change runtime versions, lockfiles or workflow pins. Toolchain updates must stay consistent across manifests, embedded workspaces, documentation, regression checks and GitHub Actions.

Install the exact dependency set with:

```sh
npm ci
```

Useful checks include:

```sh
npm test
npm run typecheck
npm run verify:licenses
npm run release:preflight
```

Run the focused tests for the area you change as well as the relevant full checks. Report any check that could not be run; do not imply it passed.

## Product, privacy and brand boundaries

- Preserve the original Brightdesk names, icons, fonts, artwork and interface identity.
- Do not add an unapproved customer product, hosted service dependency, customer account, subscription, telemetry, advertising, analytics, crash reporting, cloud sync, collaboration or remote processing of customer content.
- Keep customer documents and product data on the user's device.
- Limit network access to approved Brightdesk-controlled update and language-resource services.
- Review third-party code, fonts, dictionaries, artwork and other assets for provenance, licence, compatibility, attribution and redistribution rights before including them.
- Do not add Adobe integrations or use third-party logos, proprietary code or distinctive trade dress.
- Keep product windows, update behaviour and local data handling consistent with the Portfolio Charter and visual standard.

## Embedded product workspaces

The Suite repository contains embedded copies of the ten product workspaces for combined builds. A Suite change to an embedded product must be deliberate and traceable. Identify the affected standalone product repository, preserve source provenance, and record any required follow-up hand-off. Do not claim that an embedded change has been adopted by a standalone repository until that repository has actually received and tested it.

## Pull request expectations

A useful pull request should include:

- A concise description of the customer or engineering outcome.
- The owning area and affected product workspaces.
- The implementation approach and any architectural or privacy impact.
- Focused tests and the exact verification performed.
- Screenshots or other visual evidence when the user interface changes.
- Dependency, licence, migration and release implications where relevant.
- Known limitations and follow-up work.

Keep screenshot evidence bound to the exact source commit. Do not mark captured images as approved until they have been reviewed. Do not include customer documents, credentials, tokens, personal information or other sensitive data in screenshots or test fixtures.

## Review and merge

Changes require review and all applicable checks must pass on the current pull request head. A successful unit test does not by itself prove cross-platform installer readiness or owner acceptance.

Do not merge, publish a release, change repository visibility, introduce paid infrastructure or alter portfolio-wide scope without explicit approval from the project owner.

## Questions and conduct

For project participation expectations, read the [Code of Conduct](CODE_OF_CONDUCT.md). For security reports, follow [SECURITY.md](SECURITY.md) and do not disclose sensitive information publicly.
