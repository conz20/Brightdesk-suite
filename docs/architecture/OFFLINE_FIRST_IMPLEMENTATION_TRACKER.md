# Offline-First Implementation Tracker

**Authority:** [Offline-first and optional-online build contract](OFFLINE_FIRST_OPTIONAL_ONLINE_CONTRACT.md)  
**Purpose:** Track implementation and evidence for the ten Brightdesk applications.  
**Rule:** Documentation, a prototype, or a passing unit test alone does not count as completion. Do not mark a product complete without working-product evidence for every required platform.

## Portfolio status

No application is marked complete by this tracker. The requirements and Claude handoff instructions have been committed to the product branches; implementation and runtime acceptance evidence must be supplied by the application build work.

| Product | Implementation status | Offline launch | Local workflow | Disconnect/reconnect | Network/privacy boundary | Windows | macOS | Linux |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Brightdesk Pages | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Sheets | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Decks | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Notes | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Database | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Forms | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Lists | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Planner | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk To Do | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |
| Brightdesk Workspace | Not yet evidenced | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding | Outstanding |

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
- Installed font, dictionary and language-resource offline results.
- Relevant CI run or test report reference.

Use only these status values: **Not yet evidenced**, **In progress**, **Blocked**, **Verified**. A platform remains **Outstanding** until its evidence is recorded. If any required test fails, keep the product unverified and record the failure without weakening the contract.

## Handoff

The product-specific AGENTS.md, CLAUDE.md and docs/OFFLINE_FIRST_OPTIONAL_ONLINE_REQUIREMENTS.md files in each application repository make the contract mandatory for its implementation agent. Update this tracker only from actual implementation and test evidence; never infer completion from the presence of those documents.
