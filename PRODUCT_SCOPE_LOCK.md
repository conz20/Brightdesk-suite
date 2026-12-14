# Brightdesk product scope lock

This repository-specific scope implements the portfolio-wide [Brightdesk Portfolio Charter](docs/architecture/BRIGHTDESK_PORTFOLIO_CHARTER.md) and does not extend its fixed ten-customer-product boundary.

The approved Brightdesk product scope contains exactly these ten apps:

1. Brightdesk Pages
2. Brightdesk Sheets
3. Brightdesk Decks
4. Brightdesk Notes
5. Brightdesk Database
6. Brightdesk Forms
7. Brightdesk Lists
8. Brightdesk Planner
9. Brightdesk To Do
10. Brightdesk Workspace

Brightdesk-AI is internal engineering tooling only and is not product #11. It must not appear as a customer product in the Suite catalogue or user-facing product lineup.

## First-release lineup

The first-release product lineup is all ten apps listed above. The catalogue and app manager must show every app, its original Brightdesk artwork, name, short explanation and honest availability status.

## Integrated implementation status

All ten approved app modules are now integrated into the main suite. The codebase contains dedicated feature modules, service/workspace modules where appropriate, and automated coverage for the integrated app shell and workspace DOM contracts.

Integration status must not be presented as final acceptance. Real user workflows, accessibility, local data persistence and recovery, upgrades, uninstall, legal packaging and each platform installer still require verification before release.

## Explicit exclusions

Outlook, OneDrive and Teams are not part of Brightdesk and must not be added.

## Change control

This scope can change only when the user explicitly instructs. Do not infer approval to add apps from a technical dependency, design reference or workflow comparison.

## Identity

Brightdesk is independent and is not affiliated with Microsoft. Use original code, product names, interface design and assets. Microsoft product names may be used only as internal comparisons to explain familiar workflows.
## Permanent free, privacy and network rules

- Brightdesk is **Free forever**. No subscriptions, trials, paid tiers or billing.
- No customer accounts, sign-in, passwords, profiles, activation codes, serial numbers or activation servers.
- No telemetry, analytics, advertising, crash reporting, cloud sync, collaboration or customer text uploads.
- No remote AI service or customer document uploads. Keep product data and spelling checks on the customer's device.
- Network access is limited to Brightdesk-controlled product-update and language-resource services.
- Third-party dictionary downloads are not permitted. Dictionary packs may be offered only after Brightdesk has built, reviewed their redistribution rights, integrity-checked and published approved resources through its official release channel.
- Do not add Adobe applications, services, runtime dependencies or integrations.
- Microsoft products may be used as internal workflow references only. Do not use Microsoft or Adobe logos, proprietary code or distinctive trade dress. Keep Brightdesk names, code, icons, fonts, interface and artwork original.

- Do not add PDF conversion features or workflows.
- Do not add usage quotas, credits, feature-gated tiers or metered AI minutes.
