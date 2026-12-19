# Offline-First Implementation Tracker

**Authority:** [Offline-first and optional-online build contract](OFFLINE_FIRST_OPTIONAL_ONLINE_CONTRACT.md)  
**Purpose:** Track implementation and evidence for the ten Brightdesk applications.
**Test procedure:** [Offline-First Test Execution Matrix](OFFLINE_FIRST_TEST_EXECUTION_MATRIX.md) (OF-001 through OF-013).  
**Rule:** Documentation, a prototype, or a passing unit test alone does not count as completion. Do not mark a product complete without working-product evidence for every required platform.

## Portfolio status

No application is marked complete by this tracker. The requirements and Claude handoff instructions have been committed to the product branches; implementation and runtime acceptance evidence must be supplied by the application build work.

| Product | Repository | Handoff PR | Implementation status | Offline launch | Local workflow | Disconnect/reconnect | Network/privacy boundary | Windows | macOS | Linux |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Brightdesk Pages | [Brightdesk-Pages](https://github.com/conz20/Brightdesk-Pages) | [#335](https://github.com/conz20/Brightdesk-Pages/pull/335) | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Sheets | [Brightdesk-Sheets](https://github.com/conz20/Brightdesk-Sheets) | [#101](https://github.com/conz20/Brightdesk-Sheets/pull/101) | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Decks | [Brightdesk-Decks](https://github.com/conz20/Brightdesk-Decks) | [#106](https://github.com/conz20/Brightdesk-Decks/pull/106) | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Notes | [Brightdesk-Notes](https://github.com/conz20/Brightdesk-Notes) | [#128](https://github.com/conz20/Brightdesk-Notes/pull/128) | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Database | [Brightdesk-Database](https://github.com/conz20/Brightdesk-Database) | [#84](https://github.com/conz20/Brightdesk-Database/pull/84) | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Forms | [Brightdesk-Forms](https://github.com/conz20/Brightdesk-Forms) | [#82](https://github.com/conz20/Brightdesk-Forms/pull/82) | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Lists | [Brightdesk-Lists](https://github.com/conz20/Brightdesk-Lists) | [#60](https://github.com/conz20/Brightdesk-Lists/pull/60) | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Planner | [Brightdesk-Planner](https://github.com/conz20/Brightdesk-Planner) | [#69](https://github.com/conz20/Brightdesk-Planner/pull/69) | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk To Do | [Brightdesk-To-Do](https://github.com/conz20/Brightdesk-To-Do) | [#67](https://github.com/conz20/Brightdesk-To-Do/pull/67) | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Workspace | [Brightdesk-Workspace](https://github.com/conz20/Brightdesk-Workspace) | [#72](https://github.com/conz20/Brightdesk-Workspace/pull/72) | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |

## Code audit follow-up — update consent

A source review of the current application `main` branches on 19 December 2026 found that Pages, Sheets, Decks and Notes already configure the official updater with automatic download and automatic installation disabled. Lists, Database, Forms, Planner, To Do and Workspace were found to enable both behaviours without a separate customer download action.

Focused corrections have been prepared as separate, unmerged pull requests:

- [Brightdesk Lists #62](https://github.com/conz20/Brightdesk-Lists/pull/62)
- [Brightdesk Database #86](https://github.com/conz20/Brightdesk-Database/pull/86)
- [Brightdesk Forms #84](https://github.com/conz20/Brightdesk-Forms/pull/84)
- [Brightdesk Planner #71](https://github.com/conz20/Brightdesk-Planner/pull/71)
- [Brightdesk To Do #69](https://github.com/conz20/Brightdesk-To-Do/pull/69)
- [Brightdesk Workspace #76](https://github.com/conz20/Brightdesk-Workspace/pull/76)

These changes keep checking for official updates optional, require a customer action to download, and require a separate customer action to install. They include updater regression tests and user-facing README/translation updates. They are code-review findings and pending changes, not evidence that the products passed offline acceptance.

The Lists audit also found a separate desktop-installer download route that opened GitHub release URLs from the product UI. The pending [Lists PR #62](https://github.com/conz20/Brightdesk-Lists/pull/62) removes the UI control, preload bridge, main-process IPC handler, helper module and obsolete helper tests, and adds the same update-only network-boundary regression test used by the other apps. A separate source audit confirmed that all ten products include dictation test coverage for local speech processing, model integrity and prohibiting runtime network use; the shared matrix now explicitly tests dictation offline in all ten products. Keep all ten product statuses and platform evidence fields above unchanged until OF-001 through OF-013 and the required platform evidence are completed.

## Evidence required before changing a status

For each product, record:

- Repository and exact tested commit SHA.
- Platform and OS version.
- Exact test command or repeatable manual test procedure.
- Result for clean offline launch and first-run initialisation.
- Result for representative create, edit, save, close, reopen, search and recovery workflows.
- Result when connectivity is lost during an optional request.
- Result when connectivity returns without restarting the application.
- Captured or instrumented outbound destinations proving the strict online allowlist and absence of customer-content egress.
- Installed font, dictionary and language-resource offline results, plus bundled local speech-model execution and on-device audio/text handling wherever speech features are offered.
- Relevant CI run or test report reference.

Use only these status values: **Not yet evidenced**, **In progress**, **Blocked**, **Verified**. A platform remains **Outstanding** until its evidence is recorded. If any required test fails, keep the product unverified and record the failure without weakening the contract.

## Handoff

The product-specific AGENTS.md, CLAUDE.md and docs/OFFLINE_FIRST_OPTIONAL_ONLINE_REQUIREMENTS.md files in each application repository make the contract mandatory for its implementation agent. Each application PR links back here. Use the repository and PR links above to locate the implementation handoff. Update this tracker only from actual implementation and test evidence; never infer completion from the presence of those documents.
