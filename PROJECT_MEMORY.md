# Brightdesk project memory

The current stable baseline is Node.js 26.15.1 LTS, Rust 1.101.0 stable, Electron 45.8.3 stable (bundled Node.js 24.24.0) and electron-builder 26.18.1 stable. The owner has granted standing permission to move Brightdesk to newer official stable, non-prerelease versions across the portfolio without version-by-version approval. Verify official release sources, then align manifests, lockfiles, runtime selectors, bootstrap scripts, CI, tests and documentation together.

The approved product scope is fixed at ten apps:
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

Each of the ten approved products is a separate program. The Suite opens, updates and uninstalls them, and never runs them inside itself (owner, 17 December 2026). That is not the same as final product acceptance: real user workflows, accessibility, persistence, upgrades, uninstall and platform installers still require verification.

Outlook, OneDrive and Teams are excluded. Do not add them.

Brightdesk is an independent desktop product with original branding and implementation. Keep installers native to their target operating systems. Keep work within free/no-cost tooling. Do not request payment details, enable paid services or publish a release without explicit owner approval.

Read README.md before each development stage and update it as work progresses. Do not claim tests or builds passed unless they were actually run successfully.
## Permanent README, licence and security separation — portfolio-wide

This is a standing rule for **all 29 Brightdesk repositories**. Keep the three root documents separate:

- `README.md`: Brightdesk/project/product identity, approved branding, purpose, scope, features, setup and verified status only. Never put licence grants, legal restrictions, licensing explanations, security policy, vulnerability-reporting instructions or security procedures in it.
- `LICENSE`: the complete operative software licence for only the material it actually covers. Keep third-party notices and item-level font/asset licences separate.
- `SECURITY.md`: vulnerability reporting and security policy only. Do not merge it with the README or licence.

Do not use a copyright mark as a substitute for the original Brightdesk Suite identity. Keep the original four-panel mark and wordmark unchanged.

## Owner-directed future licensing target — 29 November 2026

The owner has directed a **non-MIT Brightdesk Freeware Licence** as the future target for eligible Brightdesk-owned customer software: free of charge, personal and internal-business use, no subscriptions/trials/accounts/activation, and no resale, sublicensing, redistribution or modified proprietary copies without permission. This direction supersedes the previous recommendation to retain MIT as the future target.

This does **not** remove or narrow any existing MIT grants. The current Suite and ten customer-product repositories still contain MIT notices/package declarations, and third-party rights remain separate. Do not replace existing LICENSE files or claim the new licence is active until contributor/rights-holder clearance, written permissions where needed, file-level third-party review, clear version/file boundaries and qualified legal review are complete. The detailed decision and non-operative draft are held in the private Brightdesk-Archives repository.

## Where customers get Brightdesk — owner decision, 1 January 2027

- Brightdesk is never published in the Microsoft Store or the Apple App Store. Do not propose either again.
- It is a normal program: the customer downloads the installer, installs it and uses it. Do not publish instructions for getting past a security warning, and do not ask a customer to change a security setting.
- The owner does not want to pay for signing. Nothing has been bought.
- The free route for Windows is SignPath Foundation. It needs Brightdesk to stay open source, which the freeware licence above would end. The owner has not chosen between them yet, so nothing has been applied for. What is still needed is in `docs/CODE_SIGNING_POLICY.md`.
