# Offline-First Implementation Tracker

**Authority:** [Offline-first and optional-online build contract](OFFLINE_FIRST_OPTIONAL_ONLINE_CONTRACT.md)  
**Purpose:** Track implementation and evidence for the ten Brightdesk applications.
**Test procedure:** [Offline-First Test Execution Matrix](OFFLINE_FIRST_TEST_EXECUTION_MATRIX.md) (OF-001 through OF-013).  
**Rule:** Documentation, a prototype, or a passing unit test alone does not count as completion. Do not mark a product complete without working-product evidence for every required platform.

## Portfolio status

No application is marked complete by this tracker. The canonical contract, test matrix and tracker are merged into Suite `main`. Product-specific offline-first requirements and Claude instructions are merged into nine of the ten application `main` branches. Lists remains the only outstanding handoff because its PR checks fail. This establishes the implementation handoff only; product runtime implementation and platform acceptance evidence remain outstanding.

| Product | Repository | Handoff PR | Implementation status | Offline launch | Local workflow | Disconnect/reconnect | Network/privacy boundary | Windows | macOS | Linux |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Brightdesk Pages | [Brightdesk-Pages](https://github.com/conz20/Brightdesk-Pages) | [#335](https://github.com/conz20/Brightdesk-Pages/pull/335) | In progress | Passed from source; installed build outstanding | Passed from source; installed build outstanding | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/50826285314/job/156861605345); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/50826285314/job/156861604497); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/50826285314/job/156861605129); installed build outstanding |
| Brightdesk Sheets | [Brightdesk-Sheets](https://github.com/conz20/Brightdesk-Sheets) | [#101](https://github.com/conz20/Brightdesk-Sheets/pull/101) | In progress | Passed from source; installed build outstanding | Passed from source; installed build outstanding | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/50846512578/job/156932116756); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/50846512578/job/156932116840); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/50846512578/job/156932116351); installed build outstanding |
| Brightdesk Decks | [Brightdesk-Decks](https://github.com/conz20/Brightdesk-Decks) | [#106](https://github.com/conz20/Brightdesk-Decks/pull/106) | In progress | Passed from source; installed build outstanding | Passed from source; installed build outstanding | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/50857177498/job/156969105429); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/50857177498/job/156969105295); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/50857177498/job/156969104992); installed build outstanding |
| Brightdesk Notes | [Brightdesk-Notes](https://github.com/conz20/Brightdesk-Notes) | [#128](https://github.com/conz20/Brightdesk-Notes/pull/128) | In progress | Passed from source; installed build outstanding | Passed from source; installed build outstanding | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/50790140119/job/156738013300); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/50790140119/job/156738013619); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/50790140119/job/156738013872); installed build outstanding |
| Brightdesk Database | [Brightdesk-Database](https://github.com/conz20/Brightdesk-Database) | [#84](https://github.com/conz20/Brightdesk-Database/pull/84) | In progress | Passed from source; installed build outstanding | Passed from source; installed build outstanding | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Database/actions/runs/50866734046/job/157002688981); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Database/actions/runs/50866734046/job/157002688970); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Database/actions/runs/50866734046/job/157002688668); installed build outstanding |
| Brightdesk Forms | [Brightdesk-Forms](https://github.com/conz20/Brightdesk-Forms) | [#82](https://github.com/conz20/Brightdesk-Forms/pull/82) | In progress | Passed from source; installed build outstanding | Passed from source; installed build outstanding; responses outstanding | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/50875663830/job/157033760204); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/50875663830/job/157033760178); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/50875663830/job/157033759625); installed build outstanding |
| Brightdesk Lists | [Brightdesk-Lists](https://github.com/conz20/Brightdesk-Lists) | [#60](https://github.com/conz20/Brightdesk-Lists/pull/60) | In progress | Passed from source; installed build outstanding | Passed from source; import and export outstanding | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/50933569504/job/157254097907); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/50933569504/job/157254098392); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/50933569504/job/157254098470); installed build outstanding |
| Brightdesk Planner | [Brightdesk-Planner](https://github.com/conz20/Brightdesk-Planner) | [#69](https://github.com/conz20/Brightdesk-Planner/pull/69) | In progress | Passed from source; installed build outstanding | Passed from source; schedules and charts outstanding | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/50942487088/job/157298005411); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/50942487088/job/157298005908); installed build outstanding | [Source run passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/50942487088/job/157298005952); installed build outstanding |
| Brightdesk To Do | [Brightdesk-To-Do](https://github.com/conz20/Brightdesk-To-Do) | [#67](https://github.com/conz20/Brightdesk-To-Do/pull/67) | In progress | Passed from source; installed build outstanding | Passed from source; reminders outstanding | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/50970862650/job/157386595098); installed build outstanding | Outstanding: [source run](https://github.com/conz20/Brightdesk-To-Do/actions/runs/50970862650/job/157386510870) had not run when merged | [Source run passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/50970862650/job/157386513048); installed build outstanding |
| Brightdesk Workspace | [Brightdesk-Workspace](https://github.com/conz20/Brightdesk-Workspace) | [#72](https://github.com/conz20/Brightdesk-Workspace/pull/72) | In progress | Passed from source; installed build outstanding | Passed from source; business workspaces, checklists and backup outstanding | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50971097990/job/157356424852); installed build outstanding | Outstanding: [source run](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50971097990/job/157356424503) had not run when merged | [Source run passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50971097990/job/157356424832); installed build outstanding |

## Brightdesk Workspace offline acceptance evidence — 22 December 2026

Automated test [Brightdesk-Workspace #99](https://github.com/conz20/Brightdesk-Workspace/pull/99), merged as `55dc072575d3d6209d04647b638eaa79b907d748`. Tested commit: `a00ed83` (the pull request head). Command: `BRIGHTDESK_OFFLINE_E2E=1 npm run test:offline` (`xvfb-run -a` on Linux), workflow `offline-acceptance.yml`. It uses the shared recorder, with Workspace's own steps in `tests/offline/product-steps.js`: opening My workspace from the home view, adding text blocks to its first page, and searching the pages.

It covers OF-001 to OF-004 and OF-006 to OF-011:

- the first-start agreement, opening a page, new blocks and installing a bundled language pack (fr-FR) all work offline;
- work keeps saving while an update check fails, and the check answers again without a restart;
- after reopening, the blocks are kept and page search finds them;
- no request carries customer workspace content, and no destination outside the update allowlist is attempted. Recorded attempts: 0.

To check that the test can fail, the product was temporarily made to post its saved work online, and the test flagged the requests carrying customer content in all three phases. Page search is checked through the sidebar page list, after first confirming that words on no page empty the list.

| Platform | OS version | Result |
| --- | --- | --- |
| Windows | Microsoft Windows Server 2025 10.0.26100 (image windows-2025-vs2026) | [Passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50971097990/job/157356424852) |
| macOS | Not yet run | [Waiting for a runner when merged](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50971097990/job/157356424503) |
| Linux | Ubuntu 26.04.1 (image ubuntu-26.04) | [Passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50971097990/job/157356424832) |

Still outstanding before Workspace can be **Verified**:

- the macOS source run, which was still waiting for a GitHub runner when the test was merged;
- business workspaces, checklists, and backup and restore offline;
- the same checks on the installed Windows, macOS and Linux builds;
- the real update feed, once an official release exists;
- interrupted-save recovery (OF-005);
- migration of existing work (OF-012);
- the installed fonts and dictionaries.

## Brightdesk To Do offline acceptance evidence — 22 December 2026

Automated test [Brightdesk-To-Do #92](https://github.com/conz20/Brightdesk-To-Do/pull/92), merged as `40869af7496bf06c06a5ec9db84ba2f43ed358c3`. Tested commit: `e7ae544` (the pull request head). Command: `BRIGHTDESK_OFFLINE_E2E=1 npm run test:offline` (`xvfb-run -a` on Linux), workflow `offline-acceptance.yml`. It uses the shared recorder, with To Do's own steps in `tests/offline/product-steps.js`: adding tasks to My Day through the Add a task box, and searching the tasks.

It covers OF-001 to OF-004 and OF-006 to OF-011:

- the first-start agreement, new tasks and installing a bundled language pack (fr-FR) all work offline;
- work keeps saving while an update check fails, and the check answers again without a restart;
- after reopening, the tasks are kept and search finds them;
- no request carries customer tasks, and no destination outside the update allowlist is attempted. Recorded attempts: 0.

To check that the test can fail, the product was temporarily made to post its saved work online, and the test flagged the requests carrying customer content in all three phases.

| Platform | OS version | Result |
| --- | --- | --- |
| Windows | Microsoft Windows Server 2025 10.0.26100 (image windows-2025-vs2026) | [Passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/50970862650/job/157386595098) |
| macOS | Not yet run | [Waiting for a runner when merged](https://github.com/conz20/Brightdesk-To-Do/actions/runs/50970862650/job/157386510870) |
| Linux | Ubuntu 26.04.1 (image ubuntu-26.04) | [Passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/50970862650/job/157386513048) |

Still outstanding before To Do can be **Verified**:

- the macOS source run, which was still waiting for a GitHub runner when the test was merged;
- local reminders, including while To Do is closed;
- the same checks on the installed Windows, macOS and Linux builds;
- the real update feed, once an official release exists;
- interrupted-save recovery (OF-005);
- migration of existing work (OF-012);
- the installed fonts and dictionaries.

## Brightdesk Planner offline acceptance evidence — 22 December 2026

Automated test [Brightdesk-Planner #92](https://github.com/conz20/Brightdesk-Planner/pull/92), merged as `67f0169f6d62ec7da5857c76e791ba8bd35d99bd`. Tested commit: `92fdaad` (the pull request head). Command: `BRIGHTDESK_OFFLINE_E2E=1 npm run test:offline` (`xvfb-run -a` on Linux), workflow `offline-acceptance.yml`. It uses the shared recorder, with Planner's own steps in `tests/offline/product-steps.js`: making a plan, adding tasks through the New task form, and searching the board.

It covers OF-001 to OF-004 and OF-006 to OF-011:

- the first-start agreement, a new plan, new tasks and installing a bundled language pack (fr-FR) all work offline;
- work keeps saving while an update check fails, and the check answers again without a restart;
- after reopening, the tasks are kept and search finds them;
- no request carries customer plans, and no destination outside the update allowlist is attempted. Recorded attempts: 0.

To check that the test can fail, the product was temporarily made to post its saved work online, and the test flagged the requests carrying customer content in all three phases.

| Platform | OS version | Result |
| --- | --- | --- |
| Windows | Microsoft Windows Server 2025 10.0.26100 (image windows-2025-vs2026) | [Passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/50942487088/job/157298005411) |
| macOS | macOS 26.7.3 (image macos-26-arm64) | [Passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/50942487088/job/157298005908) |
| Linux | Ubuntu 26.04.1 (image ubuntu-26.04) | [Passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/50942487088/job/157298005952) |

Still outstanding before Planner can be **Verified**:

- schedules, timelines and charts offline;
- the same checks on the installed Windows, macOS and Linux builds;
- the real update feed, once an official release exists;
- interrupted-save recovery (OF-005);
- migration of existing work (OF-012);
- the installed fonts and dictionaries.

## Brightdesk Lists offline acceptance evidence — 22 December 2026

Automated test [Brightdesk-Lists #84](https://github.com/conz20/Brightdesk-Lists/pull/84), merged as `365c57bca8fdc4e5b978d383f536811dfa6ce814`. Tested commit: `197d0e0` (the pull request head). Command: `BRIGHTDESK_OFFLINE_E2E=1 npm run test:offline` (`xvfb-run -a` on Linux), workflow `offline-acceptance.yml`. It uses the shared recorder, with Lists's own steps in `tests/offline/product-steps.js`: making a list, adding items through Add new item, and searching the list.

It covers OF-001 to OF-004 and OF-006 to OF-011:

- the first-start agreement, a new list, new items and installing a bundled language pack (fr-FR) all work offline;
- work keeps saving while an update check fails, and the check answers again without a restart;
- after reopening, the items are kept and search finds them;
- no request carries customer lists, and no destination outside the update allowlist is attempted. Recorded attempts: 0.

To check that the test can fail, the product was temporarily made to post its saved work online, and the test flagged the requests carrying customer content in all three phases. The first Windows run failed because the test clicked Add new item before Lists had drawn the reopened list. The test now waits for it, as a person would.

| Platform | OS version | Result |
| --- | --- | --- |
| Windows | Microsoft Windows Server 2025 10.0.26100 (image windows-2025-vs2026) | [Passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/50933569504/job/157254097907) |
| macOS | macOS 26.7.3 (image macos-26-arm64) | [Passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/50933569504/job/157254098392) |
| Linux | Ubuntu 26.04.1 (image ubuntu-26.04) | [Passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/50933569504/job/157254098470) |

Still outstanding before Lists can be **Verified**:

- import and export of lists offline;
- the same checks on the installed Windows, macOS and Linux builds;
- the real update feed, once an official release exists;
- interrupted-save recovery (OF-005);
- migration of existing work (OF-012);
- the installed fonts and dictionaries.

## Brightdesk Forms offline acceptance evidence — 22 December 2026

Automated test [Brightdesk-Forms #105](https://github.com/conz20/Brightdesk-Forms/pull/105), merged as `26e39b5e9621006b79b3f2df7771623613236ec4`. Tested commit: `ce36b64` (the pull request head). Command: `BRIGHTDESK_OFFLINE_E2E=1 npm run test:offline` (`xvfb-run -a` on Linux), workflow `offline-acceptance.yml`. It uses the shared recorder, with Forms' own steps in `tests/offline/product-steps.js`: creating a form, editing its description, and checking that the reopened form shows both.

It covers OF-001 to OF-004 and OF-006 to OF-011:

- the first-start agreement, a new form and installing a bundled language pack (fr-FR) all work offline;
- editing keeps saving while an update check fails, and the check answers again without a restart;
- after reopening, the form and its details are kept;
- no request carries customer forms, and no destination outside the update allowlist is attempted. Recorded attempts: 0.

To check that the test can fail, Forms was temporarily made to post its saved forms online, and the test flagged the requests carrying customer content. The first Windows and Linux runs failed because the test edited the form before Forms had opened it again. The test now opens the saved form first, as a person would.

| Platform | OS version | Result |
| --- | --- | --- |
| Windows | Windows Server 2025 Datacenter 10.0.26100 (image windows-2025-vs2026) | [Passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/50875663830/job/157033760204) |
| macOS | macOS 26.7.3 (25G342), arm64 (image macos-26-arm64) | [Passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/50875663830/job/157033760178) |
| Linux | Ubuntu 26.04.1 LTS (image ubuntu-26.04) | [Passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/50875663830/job/157033759625) |

Still outstanding before Forms can be **Verified**:

- collecting, viewing and exporting responses offline (Forms has no search box, so there is no search check);
- the same checks on the installed Windows, macOS and Linux builds;
- the real update feed, once an official release exists;
- interrupted-save recovery (OF-005);
- migration of existing forms (OF-012);
- offline dictation;
- the installed fonts and dictionaries.

## Brightdesk Database offline acceptance evidence — 22 December 2026

Automated test [Brightdesk-Database #114](https://github.com/conz20/Brightdesk-Database/pull/114), merged as `5b5462828fa9a8e9ff4c3b7f9914c727fe11d9b2`. Tested commit: `f5756e5` (the pull request head). Command: `BRIGHTDESK_OFFLINE_E2E=1 npm run test:offline` (`xvfb-run -a` on Linux), workflow `offline-acceptance.yml`. It uses the shared recorder, with Database's own steps in `tests/offline/product-steps.js`: adding a Note field to the first table, adding records through New record, and searching the records.

It covers OF-001 to OF-004 and OF-006 to OF-011:

- the first-start agreement, a new field, a new record and installing a bundled language pack (fr-FR) all work offline;
- adding records keeps saving while an update check fails, and the check answers again without a restart;
- after reopening, all records are kept and search finds them;
- no request carries customer records, and no destination outside the update allowlist is attempted. Recorded attempts: 0.

The test was shown to fail when Database was temporarily made to post its saved records online; it flagged 3 requests carrying customer content.

| Platform | OS version | Result |
| --- | --- | --- |
| Windows | Windows Server 2025 Datacenter 10.0.26100 (image windows-2025-vs2026) | [Passed](https://github.com/conz20/Brightdesk-Database/actions/runs/50866734046/job/157002688981) |
| macOS | macOS 26.7.3 (25G342), arm64 (image macos-26-arm64) | [Passed](https://github.com/conz20/Brightdesk-Database/actions/runs/50866734046/job/157002688970) |
| Linux | Ubuntu 26.04.1 LTS (image ubuntu-26.04) | [Passed](https://github.com/conz20/Brightdesk-Database/actions/runs/50866734046/job/157002688668) |

Still outstanding before Database can be **Verified**: the same checks on the installed Windows, macOS and Linux builds, the real update feed once an official release exists, interrupted-save recovery (OF-005), migration of existing databases (OF-012), offline queries, sorting and filtering as their own checks, offline dictation, and the installed fonts and dictionaries.
## Brightdesk Decks offline acceptance evidence — 22 December 2026

Automated test [Brightdesk-Decks #140](https://github.com/conz20/Brightdesk-Decks/pull/140), merged as `e4e5b94475e10d9dde0b8c6efa113dea50821b65`. Tested commit: `e27c8c8` (the pull request head). Command: `BRIGHTDESK_OFFLINE_E2E=1 npm run test:offline` (`xvfb-run -a` on Linux), workflow `offline-acceptance.yml`. It uses the shared recorder, with Decks' own steps in `tests/offline/product-steps.js`: typing on the current slide, and Find.

It covers OF-001 to OF-004 and OF-006 to OF-011:

- the first-start agreement, slide text and installing a bundled language pack (fr-FR) all work offline;
- typing keeps saving while an update check fails, and the check answers again without a restart;
- after reopening, all slide text is kept and Find locates it;
- no request carries customer presentation contents, and no destination outside the update allowlist is attempted. Recorded attempts: 0.

The test was shown to fail when Decks was temporarily made to post its saved presentation online; it flagged 3 requests carrying customer content. The first Windows and Linux runs failed because the test looked for the Find button before the ribbon was drawn; the test now waits for it, and presses Ctrl+F if it never appears.

| Platform | OS version | Result |
| --- | --- | --- |
| Windows | Windows Server 2025 Datacenter 10.0.26100 (image windows-2025-vs2026) | [Passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/50857177498/job/156969105429) |
| macOS | macOS 26.7.3 (25G342), arm64 (image macos-26-arm64) | [Passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/50857177498/job/156969105295) |
| Linux | Ubuntu 26.04.1 LTS (image ubuntu-26.04) | [Passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/50857177498/job/156969104992) |

Still outstanding before Decks can be **Verified**: the same checks on the installed Windows, macOS and Linux builds, the real update feed once an official release exists, interrupted-save recovery (OF-005), migration of existing presentations (OF-012), changing layouts, local media and presenting as their own checks, offline dictation, and the installed fonts and dictionaries.

## Brightdesk Sheets offline acceptance evidence — 22 December 2026

Automated test [Brightdesk-Sheets #135](https://github.com/conz20/Brightdesk-Sheets/pull/135), merged as `d8e04c301b0de6fbbaa6cd861fe0038b163a9f53`. Tested commit: `035dc57` (the pull request head). Command: `BRIGHTDESK_OFFLINE_E2E=1 npm run test:offline` (`xvfb-run -a` on Linux), workflow `offline-acceptance.yml`. It uses the shared recorder, with Sheets' own steps in `tests/offline/product-steps.js`: typing into the next empty cell, and Find and replace.

It covers OF-001 to OF-004 and OF-006 to OF-011:

- the first-start agreement, typing a cell value and installing a bundled language pack (fr-FR) all work offline;
- typing keeps saving while an update check fails, and the check answers again without a restart;
- after reopening, all values are kept and Find and replace locates them;
- no request carries customer workbook contents, and no destination outside the update allowlist is attempted. Recorded attempts: 0.

The test was shown to fail when Sheets was temporarily made to post its saved workbook online; it flagged 3 requests carrying customer content. The first Windows run failed because the test typed before the grid was drawn, and the test now waits for the grid. The macOS native voice runtime build was cancelled twice while waiting for a machine and never ran; this change does not touch it.

| Platform | OS version | Result |
| --- | --- | --- |
| Windows | Windows Server 2025 Datacenter 10.0.26100 (image windows-2025-vs2026) | [Passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/50846512578/job/156932116756) |
| macOS | macOS 26.7.3 (25G342), arm64 (image macos-26-arm64) | [Passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/50846512578/job/156932116840) |
| Linux | Ubuntu 26.04.1 LTS (image ubuntu-26.04) | [Passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/50846512578/job/156932116351) |

Still outstanding before Sheets can be **Verified**: the same checks on the installed Windows, macOS and Linux builds, the real update feed once an official release exists, interrupted-save recovery (OF-005), migration of existing workbooks (OF-012), offline formula calculation, sorting, filtering and charts as their own checks, offline dictation, and the installed fonts and dictionaries.

## Brightdesk Pages offline acceptance evidence — 22 December 2026

Automated test [Brightdesk-Pages #374](https://github.com/conz20/Brightdesk-Pages/pull/374), merged as `1ef9c9f7279102b35ea6b1940c2fd3b8b04b53da`. Tested commit: `6e9d06d` (the pull request head). Command: `BRIGHTDESK_OFFLINE_E2E=1 npm run test:offline` (`xvfb-run -a` on Linux), workflow `offline-acceptance.yml`. It uses the same recorder as Notes, with Pages' own steps in `tests/offline/product-steps.js`.

It covers OF-001 to OF-004 and OF-006 to OF-011:

- the first-start agreement, typing a new document and installing a bundled language pack (fr-FR) all work offline;
- typing keeps saving while an update check fails, and the check answers again without a restart;
- after reopening, all words are kept and Find locates them;
- no request carries customer document text, and no destination outside the update allowlist is attempted. Recorded attempts: 0.

To prove the test can fail, Pages was temporarily made to post its saved documents online. The test failed, and flagged 3 requests as carrying customer content.

| Platform | OS version | Result |
| --- | --- | --- |
| Windows | Windows Server 2025 Datacenter 10.0.26100 (image windows-2025-vs2026) | [Passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/50826285314/job/156861605345) |
| macOS | macOS 26.7.3 (25G342), arm64 (image macos-26-arm64) | [Passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/50826285314/job/156861604497) |
| Linux | Ubuntu 26.04.1 LTS (image ubuntu-26.04) | [Passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/50826285314/job/156861605129) |

Pages cannot be marked **Verified** until these are also tested:

- the same checks on the installed Windows, macOS and Linux builds;
- the real update feed, once an official release exists;
- interrupted-save recovery (OF-005);
- migration of existing documents (OF-012);
- offline dictation with the bundled speech model;
- the installed font and dictionary resources.

## Brightdesk Notes offline acceptance evidence — 21 December 2026

Automated test [Brightdesk-Notes #154](https://github.com/conz20/Brightdesk-Notes/pull/154), merged as `53f4b051315dbac9b75dc8e91bf754ac93be668e`. Tested commit: `2b9c59e` (the pull request head). Command: `BRIGHTDESK_OFFLINE_E2E=1 npm run test:offline` (`xvfb-run -a` on Linux), workflow `offline-acceptance.yml`.

The test opens Notes from source three times with a new profile while every main-process connection, name lookup and Chromium request is blocked and recorded. It covers OF-001 to OF-004 and OF-006 to OF-011:

- the first-start agreement, a new page and installing a bundled language pack (fr-FR) all work offline;
- typing keeps saving while an update check fails, and the check answers again without a restart;
- after reopening, all work is kept and local search finds it;
- no request carries customer notes, and no destination outside the update allowlist is attempted. Recorded attempts: 0.

The test was shown to fail when Notes was temporarily made to contact a website from Node.js, and when it posted its saved notes through Chromium; the second was flagged as carrying customer content.

| Platform | OS version | Result |
| --- | --- | --- |
| Windows | Windows Server 2025 Datacenter 10.0.26100 (image windows-2025-vs2026) | [Passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/50790140119/job/156738013300) |
| macOS | macOS 26.7.3 (25G342), arm64 (image macos-26-arm64) | [Passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/50790140119/job/156738013619) |
| Linux | Ubuntu 26.04.1 LTS (image ubuntu-26.04) | [Passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/50790140119/job/156738013872) |

Still outstanding before Notes can be **Verified**: the same checks on the installed Windows, macOS and Linux builds (OF-001 from the installed desktop entry), the real update feed once an official release exists (OF-007/OF-008 against a live check), interrupted-save recovery (OF-005), migration of existing data (OF-012), and offline dictation with the bundled speech model.

## Application handoff integration status

Nine of ten application handoff PRs have been merged into the corresponding product `main` branches:

- Pages [#335](https://github.com/conz20/Brightdesk-Pages/pull/335) — merged as `19b4830fa6a43dba0253417755001c13fdaabee2`; Windows, macOS and Linux native-engine checks, product validation and README check passed.
- Sheets [#101](https://github.com/conz20/Brightdesk-Sheets/pull/101) — merged as `f1dbd3d4ffce40ddb74f9419abdb5d812e6da745`.
- Decks [#106](https://github.com/conz20/Brightdesk-Decks/pull/106) — merged as `ba4db1250c3b275e128538ada86ee76df8982719`.
- Notes [#128](https://github.com/conz20/Brightdesk-Notes/pull/128) — merged as `788b5a0ca8689224d387f3bfb1346a94d5e9378d`.
- Database [#84](https://github.com/conz20/Brightdesk-Database/pull/84) — merged as `0fdb1d0adb32771d5f1d2234fba95f282253f0d2`.
- Forms [#82](https://github.com/conz20/Brightdesk-Forms/pull/82) — merged as `283c9245fb349e87c0b56849ac9683403382e3b3`.
- Planner [#69](https://github.com/conz20/Brightdesk-Planner/pull/69) — merged as `2477a1e61329557d5cb7b560884a54bb75b123db`.
- To Do [#67](https://github.com/conz20/Brightdesk-To-Do/pull/67) — merged as `0a09a35d20d0f696b65af2b79062928797cb39bb`.
- Workspace [#72](https://github.com/conz20/Brightdesk-Workspace/pull/72) — merged as `0fd1dae8484be60cca9e50592fcaaa4ef7adbc1d`.

Lists [#60](https://github.com/conz20/Brightdesk-Lists/pull/60) is the tenth and only unmerged handoff; it remains open because its validation and README checks fail. Lists' functional offline-first correction is tracked in [PR #62](https://github.com/conz20/Brightdesk-Lists/pull/62), which also remains open for the same unresolved validation blocker. A successful handoff merge records the requirements only; it does not change the product's **Not yet evidenced** implementation status.

## Code audit follow-up — update consent

A source review of the application `main` branches on 19 December 2026 found that Pages, Sheets, Decks and Notes already configured the official updater with automatic download and automatic installation disabled. Database, Forms, Planner, To Do and Workspace initially enabled both behaviours without a separate customer download action; those five corrections are now merged and read-back verified on `main`. Lists was also corrected in PR #62, but that PR remains unmerged pending validation.

The customer-controlled updater corrections are now merged into five application `main` branches:

- [Brightdesk Database #86](https://github.com/conz20/Brightdesk-Database/pull/86) — merged; `ba2f4ceddc9db0efedf76cfb4fc6666d06b11716`.
- [Brightdesk Forms #84](https://github.com/conz20/Brightdesk-Forms/pull/84) — merged; `ffe072546f535c0a4077f538f07fa7159f6343a0`.
- [Brightdesk Planner #71](https://github.com/conz20/Brightdesk-Planner/pull/71) — merged; `5935e1e4c311301cb51794530a3ac15e6f2cbbe2`.
- [Brightdesk To Do #69](https://github.com/conz20/Brightdesk-To-Do/pull/69) — merged; `5e9d396bbc1a955e6890fc27b12011aac3ee8f2a`.
- [Brightdesk Workspace #76](https://github.com/conz20/Brightdesk-Workspace/pull/76) — merged; `86d1b7d0c5fda810a5255526a9c144dfa8422aa3`.

Each merged change disables automatic update downloads and automatic installation on quit, keeps official update checks optional, adds separate customer actions for download and installation, and adds regression tests and translations. App test/validation and README checks passed for these five PRs. Their CI results are not end-to-end offline acceptance evidence.

[Brightdesk Lists #62](https://github.com/conz20/Brightdesk-Lists/pull/62) remains open and unmerged. It contains the same updater correction plus removal of the separate desktop-installer download path, including the UI control, preload bridge, main-process IPC handler, helper module and obsolete helper tests. A new update-only network-boundary regression test is included. Its current validation and README checks are failing, and GitHub is not exposing job steps or logs, so the cause is unresolved. Do not mark Lists verified or merge this PR until the validation failure is understood and cleared. A separate source audit confirmed that all ten products include dictation test coverage for local speech processing, model integrity and prohibiting runtime network use; the shared matrix now explicitly tests dictation offline in all ten products. Keep all ten product statuses and platform evidence fields above unchanged until OF-001 through OF-013 and the required platform evidence are completed.

## Official update-feed prerequisite

Checked 20 December 2026. The `build.publish` array is empty in the Suite and each of the ten application `package.json` manifests. The GitHub `releases/latest` endpoint currently returns 404 for all eleven Brightdesk repositories. The application updater guard therefore reports that automatic updates are not configured for this build, rather than contacting an unconfigured feed.

This is a pre-release configuration prerequisite, not a reason to enable an unverified host. Before the first official release, configure each product's intended official Brightdesk repository in both its packaged update metadata and runtime manifest, publish the corresponding update metadata/artifacts, and verify that checks, customer-initiated downloads and separate installation work end-to-end. Keep automatic download and automatic installation disabled. Until a real official release exists, mark update-feed verification as outstanding; do not claim the online update path has passed.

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
