# Brightdesk agent checkpoint

## Latest run: 30 December 2026, late night Sydney (scheduled cloud run, from 11:17 UTC)

**Result: one new draft pull request; nothing merged.** GitHub Actions had started almost nothing for over an hour: every check on `main` of all ten apps and the Suite was still queued (Decks had 45 runs waiting).

- **Own pull requests, not merged, not rerun** (all checks still queued, none failed or cancelled): Decks [#215](https://github.com/conz20/Brightdesk-Decks/pull/215) (head `82b6e31`), Forms [#171](https://github.com/conz20/Brightdesk-Forms/pull/171) (head `4a530fe`). Suite [#283](https://github.com/conz20/Brightdesk-suite/pull/283) now conflicts with `main` (this file moved on) and was being changed by another run at 11:16 UTC, so it was left alone; what it records is in this file and issue #207.
- **New: Lists [#142](https://github.com/conz20/Brightdesk-Lists/pull/142)** (draft, head `20c8036`): the installed check answers the Save window in the main process (`--inspect`, as in Decks #215 and Planner #158), and the new case **OF-004 export file** writes the list's CSV through the Export button and reads it back from disk. No product code changed. Tests here (Linux x64, Node 22.24.0, Electron 45.8.2 from `node_modules`, `xvfb-run`): `npm test` before 523 run / 498 pass / 0 fail / 25 skipped, after 527 / 502 / 0 / 25. Whole check from source: all cases passed except dictation (this copy has no speech files); with the CSV emptied in `src/frame/frame-window.js`, both OF-004 export cases failed, as they should. Its checks will not start before 1 January 2027 (Lists' free Actions minutes are used up).
- **Covered by others, so not taken:** Workspace OF-004 is [Workspace #169](https://github.com/conz20/Brightdesk-Workspace/pull/169) (opened 11:15 UTC); Sheets #209, Notes #222, To Do #157/#158, Planner #158/#159.
- **Owner's extra run (9:53 pm Sydney), new: To Do [#159](https://github.com/conz20/Brightdesk-To-Do/pull/159)** (draft, head `891fd656`): the installed check turns on "Also remind me when To Do is closed", closes the window, and requires To Do to keep running, show the reminder (moved to "shown" in `reminders.json`, no request) and mark it as reminded in the window that opens when To Do is started again; then it turns the setting off and, on Linux, checks the sign-in entry is gone. No product code changed. `npm test` 553 → 554 run, 0 fail; the whole check from source passed (reminder 119 s after closing); with `staysOpen` made false it failed. To Do #157/#158 (another chat) change the same script elsewhere.
- **Owner's extra run (9:59 pm Sydney), closed as a duplicate:** Sheets [#212](https://github.com/conz20/Brightdesk-Sheets/pull/212) passed `writeFileSafely` to the Print page's Save as PDF (`npm test` 889 → 892 run, 0 fail; its new stopped-save test failed without the change). It was closed once [Printing #20](https://github.com/conz20/Brightdesk-Printing/pull/20) turned up: that pull request does the same in the shared print code for all ten apps. Its branch `fix/print-pdf-safe-save-2026-12-30` is kept. Check the shared repositories (Printing, Common-Libs) for open pull requests before changing a copied `src/frame` or `src/vendor` file.
- **Owner decision, still open:** `chore/node-26.15.1` (Suite #280 and every app) changes the Node pin.

### Next tasks (in order)
1. Merge Decks #215 and Forms #171 once every check on their newest commit passes; record Decks and Forms OF-004 in `docs/architecture/OFFLINE_FIRST_IMPLEMENTATION_TRACKER.md`. Close nothing of another chat's.
2. Merge To Do #159 once every check passes; record "reminders while closed" in the tracker (To Do's outstanding list).
3. After 1 January 2027: Lists #142 (merge when green), then Voice #61; Lists #141 (seed copy) belongs to another chat.
4. After Planner #158 is merged: add the PDF through File > Export to its Save-window case (locally built earlier as `7051630`, never pushed; rebuild on `main`).
5. Merge Printing [#20](https://github.com/conz20/Brightdesk-Printing/pull/20) (safe Save as PDF) once its check passes; then sync the Print page into all ten apps (`node scripts/sync-to-product.mjs <app>` from Printing), one pull request per app, which adds `desktop/safe-save.js`.
6. Then failing checks on `main`, and the other open items in the tracker.

## 30 December 2026, evening Sydney: Sheets safe save and Printing (scheduled run and the owner's 8:42 pm extra run)

- **Sheets [#202](https://github.com/conz20/Brightdesk-Sheets/pull/202):** every save and export to a file goes through `writeFileSafely`, as in Pages #458. New `tests/interrupted-save.test.js` (10 tests; 9 fail against the old code). Tests 879 / 866 / 0 / 13 before, 889 / 876 / 0 / 13 after. All of the pull request's own checks passed. **Merged** as `8370c2ce` (confirmed on remote `main`). A hand-started offline-acceptance run by someone else (52725559475) still had its macOS job waiting; not a check of the pull request, so not waited for.
- **Printing [#20](https://github.com/conz20/Brightdesk-Printing/pull/20)** (open, mine): Save as PDF on the Print page wrote straight over the old file in all ten apps. New `desktop/safe-save.js`, used by default in `print-service.js` and copied by `sync-to-product.mjs`. New `test/safe-pdf-save.test.mjs` (8 tests; the Save as PDF one fails against the old code). Tests 172 / 172 before, 180 / 180 after. Its check was queued at the end of the run (Actions backlog). Pushed about 55 minutes after Printing `main` last moved.
- **Suite #283:** this entry. Its first checks were cancelled after an hour with no steps run and rerun once (runs 52730183406, 52730183390); then `main` was merged into it to clear the conflict.
- **Not verified:** Windows and macOS by hand, a real power cut.

## 30 December 2026, night Sydney (scheduled cloud run, 10:20 to 11:20 UTC)

- Nothing merged: all checks queued; every app's `main` moved between 10:14 and 10:41 UTC, so no new work was started. Planner OF-004 export (CSV and PDF) was built locally (`7051630`, not pushed) because another chat opened Planner #158 with the CSV part.
- Extra run (owner, 9:21 pm Sydney): Forms and Workspace Save and Open windows were already covered by Forms #170 and Workspace #169 (another chat); the Workspace version built here (`99b9eb7`, tests 628 → 630, 0 fail) was not pushed. Lesson: two chats do the same OF-004 items at once, so list open pull requests again right before pushing.
- Brightdesk-Assets' "Project 4 10-minute monitor" failed 27 to 29 December; its 30 December run passed. Needs the owner's tokens.

## 30 December 2026, evening Sydney (scheduled cloud run, plus an extra run the owner asked for)

- Safe save in the other nine apps was already open from another chat (`fix/safe-save-2026-12-30`); the owner's extra request for Decks and Notes was covered by Decks #211 and Notes #216, so no copy was made.
- Opened **Decks [#215](https://github.com/conz20/Brightdesk-Decks/pull/215)** (draft, head `82b6e31`): the installed-program check answers the system's Save and Open windows in the main process (`--inspect`), saves a PowerPoint file and a PDF through File > Export and opens the file again. No product code changed. Tests 805 / 796 / 0 / 9 (before 802 / 793 / 0 / 9).
- Seen, not acted on: Suite #280 and `chore/node-26.15.1` in every app (another chat) change the Node pin; owner decision.

## 30 December 2026, morning Sydney (scheduled cloud run)

**Task:** own pull request first (Planner #147), then OF-005 interrupted-save recovery in Pages (the first product in the offline-first tracker's open items). `main` of all ten apps and the Suite was green except Mac jobs GitHub never started ("The job was not acquired by Runner", Suite runs 52592673451 and 52584209651); not rerun, not started by this run.

- **Planner [#147](https://github.com/conz20/Brightdesk-Planner/pull/147)** (installer `npm ci` fix, opened 28 December). Its Mac build had been cancelled for want of a machine. Instead of re-running that job, `main` was merged into the branch (head `bb3ff038`), so it follows the daily-Mac rule now on `main`. Tests here: 534 run / 514 pass / 0 fail / 20 skipped. Every check on that commit passed (Windows and Linux installers, tests, fonts, README; Mac and release jobs skipped by design). **Merged** as `2e158a42` (confirmed on remote `main`).
- **Pages [#458](https://github.com/conz20/Brightdesk-Pages/pull/458)** (head `26ce7007`): every save and export to a file goes through one safe save (`writeFileSafely` in `src/file-service.js`): new file beside the old one, flushed, then renamed. Web page, CSV, text and PDF exports used to write straight over the old file; the other saves renamed an unflushed file under a fixed temporary name. New `tests/interrupted-save.test.js` stops a save at open, half-way write, flush and rename. With the old direct writes put back, 6 of its 10 tests fail. Tests here (Linux x64, Node 22.24.0, `npm ci --engine-strict=false`): before 1143 run / 1131 pass / 0 fail / 12 skipped; after 1153 / 1141 / 0 / 12. Every check on that commit passed (14 passed, 3 skipped by design, including offline acceptance on Windows and Linux and the Windows and Linux installers). **Merged** as `5a6bf47c` (confirmed on remote `main`).
- **Not verified:** Windows and macOS by hand, a real power cut, `check:node` (needs Node 26.14.0). The other nine apps have the same `put` helper in `src/file-service.js` and probably the same direct writes; not checked or changed.
- **This file** was condensed from 501 to about 130 lines: entries before 19 December are now one short section; the full text is in git history.
- **Issue #207:** commented with this entry.

### Next tasks then (superseded)
1. The same safe save in the other nine apps (`src/file-service.js` `put`, and direct `fs.writeFile` for exports and PDF), one app per pull request, Sheets first.
2. Lists after 1 January 2027 (free Actions minutes): the seed-copy fix (Sheets #197) and Voice #61.
3. Then failing checks on `main`, and the open items in `docs/architecture/OFFLINE_FIRST_IMPLEMENTATION_TRACKER.md`.

### 29 December 2026 (condensed)
- Sheets `main` test job timed out because the product-folder tests copied `rust/target` (about 270 MB) ten times. Fixed by Sheets [#197](https://github.com/conz20/Brightdesk-Sheets/pull/197) (`79ddd442`), then in Database #168, Forms #164, Planner #151, To Do #151 and Workspace #162 (all merged). Lists waits for 1 January.
- Another chat owns the installer `npm ci` fix in Workspace [#157](https://github.com/conz20/Brightdesk-Workspace/pull/157), To Do [#147](https://github.com/conz20/Brightdesk-To-Do/pull/147) and Lists [#132](https://github.com/conz20/Brightdesk-Lists/pull/132).
- `REPOSITORY_FACTS.md` was brought up to date with `main` in Suite #272.
- **For agents:** `.npmrc` has `engine-strict`; with Node 22 here use `npm ci --engine-strict=false`. `RUSTUP_TOOLCHAIN=stable` gives 1.100.1 without changing the pin. Running the tests rewrites `THIRD_PARTY_NOTICES.md`; revert it before committing.


## Launch blockers — 28 and 29 December 2026 (interactive cloud session)

The owner asked for what is holding the launch back to be finished.

- **Suite release** ([#268](https://github.com/conz20/Brightdesk-suite/pull/268)): the app links were at 17 December commits, and the release would have published incomplete copies of the ten apps built from the Suite's own package list (no `sherpa-onnx`, for example). The links now point at current `main`, and the Suite release contains only the Suite. Apps are released from their own repositories.
- **Mac checks:** the owner approved running them once a day (14:00 to 17:00 UTC) and in every run started by hand, instead of on every change. In `main` of all ten apps. `tests/mac-daily-checks.test.js` guards it. The Suite is unchanged and still checks Mac on every change.
- **Checked installers only:** checksums, and a publish job that waits for the Intel Mac check, are in `main` of all ten apps.
- **Signing:** SignPath Foundation signs open-source Windows apps free, but its conditions ask for an existing release, so 0.1.0 would go out unsigned. `docs/INSTALLATION.md` explains the warnings.
- **Suite release workflow:** built and checked the Suite's own installers for Windows, macOS and Linux on 29 December with publishing off ([run](https://github.com/conz20/Brightdesk-suite/actions/runs/52430031040)). Nothing was published.
- **Daily Mac checks:** the first runs started about 9 hours late, on 28 December at 23:35 UTC. By 06:00 UTC, 41 Mac jobs had passed and 6 never got a machine ("not acquired by Runner"). The one failure was in Pages.
- **Pages** ([#453](https://github.com/conz20/Brightdesk-Pages/pull/453)): the grammar check could stop Pages from answering, and the next copy then closed it, so unsaved words could be lost. It also did not start on Windows or in a folder with a space in its name. Both are fixed, and its offline checks pass on Windows, macOS and Linux.
- **App links:** Pages, Notes and To Do moved to their `main` of 29 December, 06:20 UTC. The other seven were already current.
- **Installed programs, 30 December:** the offline cases pass on the installed Windows and Linux versions of all ten apps, with no failure and no gap. Results and links are in the [tracker](../architecture/OFFLINE_FIRST_IMPLEMENTATION_TRACKER.md#offline-cases-on-the-installed-programs--30-december-2026).
- **English spelling, 30 December:** in `main` of all ten apps, with corrections on a right click. Before this there was none on Windows and Linux.
- **App links, 30 December:** all ten moved to their `main` of that morning, and again in the afternoon after the two fixes below.
- **Lost words in Pages, 30 December:** words typed the moment a Word document opened could be missing from the saved Word file, without a warning. Fixed in [Pages #460](https://github.com/conz20/Brightdesk-Pages/pull/460), with a test that types at that moment.
- **`tar` 8.1.6, 30 December:** new security notices stopped the daily installer builds of 29 December in nine apps. All ten apps and the Suite now use the fixed version. The next daily run has to show that the installers build again.
- **Test word:** use "recieved", not "sentense". macOS takes "sentense" for a word of another language.
- **Not done:** no person has tried the installers on their own computer; OF-001 to OF-013 are not signed off.
- **For agents:** open pull requests made before this change still wait for Macs. Bring `main` into them to stop that.

## Suite languages — 20 December 2026 (interactive cloud session)

The owner wants Brightdesk to cater for people who speak many languages.

- **Done:** the Suite's own screens are complete in 16 languages (12 new). It starts in the computer's language the first time. Arabic is laid out from right to left.
- **How:** `SUITE_TRANSLATION_KEYS` in `src/language-service.js` lists every word. New words go there, in all 16 files and in `src/i18n.js`.
- **Next:** native speakers to read the translations, more languages, then the screens of the ten apps.
- **Not checked:** Windows and macOS by hand.

## Suite launcher finish — 20 December 2026 (interactive cloud session)

The owner asked for a more professional Suite with the same layout, and approved the work.

- **Look:** `src/suite-shell.css` finishes Home, Apps, Files and Settings, in light and dark. `src/styles.css` still serves the older product screens.
- **Files:** lists recent work. This was built on 18 December on `feat/files-recent-work` and never merged; that branch is now superseded. Pages does not write a recent work list yet. Lists was not checked.
- **Start-up check:** it expected the window title "Brightdesk" and always failed. It now expects the real title.
- **Window:** remembers its size and place, and opens without a white flash. macOS gets its standard menu, so Copy, Paste and Quit work from the keyboard.
- **Checked:** the real Suite on Linux, in light and dark, from 980 to 1920 px wide.
- **Not checked:** Windows and macOS by hand, and an installed copy.

## Local voice conversion — 20 December 2026

The shared engine and adapter are in Brightdesk-Voice `main` ([#68](https://github.com/conz20/Brightdesk-Voice/pull/68)). Every product pins Voice `d4e5837`. How it works: [Voice adapter](https://github.com/conz20/Brightdesk-Voice/blob/main/docs/VOICE-ADAPTER.md).

- **In `main`:** Suite, Pages, Sheets, Decks, Notes, Database, Forms, Planner, To Do and Workspace. Each passed its tests and built its installers with the engine inside on Windows x64, macOS universal and Linux x64.
- **Lists [#61](https://github.com/conz20/Brightdesk-Lists/pull/61), open:** private repository whose free GitHub Actions allowance for December is used up, so GitHub starts none of its checks until it resets on 1 January 2027. Its 333 tests pass on Linux in the cloud session. Run the checks then, and merge if they pass.
- **Not tested:** converting a real voice (needs a licensed model, microphone and speakers), an Intel Mac, and signed macOS builds. Dictation is separate and unchanged.

## Ten app windows — 19 December 2026 (interactive cloud session)

The owner set the look and behaviour of all ten app windows. Read [The ten app windows](../BRIGHTDESK_VISUAL_STANDARD.md#the-ten-app-windows-owner-direction-18-december-2026) before changing any app's interface. The Suite launcher stays as it is.

Every window, with AutoSave, email and dictation, is on `main`.

| Product | `main` | Added on 19 December | Test installers (publishing off) |
| --- | --- | --- | --- |
| Pages | `0343e1de` ([#326](https://github.com/conz20/Brightdesk-Pages/pull/326), [#327](https://github.com/conz20/Brightdesk-Pages/pull/327), [#328](https://github.com/conz20/Brightdesk-Pages/pull/328), [#329](https://github.com/conz20/Brightdesk-Pages/pull/329), [#330](https://github.com/conz20/Brightdesk-Pages/pull/330)) | File area, Print, comments, track changes, bottom bar choices | Windows, macOS and Linux built from `0343e1de` ([run](https://github.com/conz20/Brightdesk-Pages/actions/runs/50443437487)) |
| Sheets | `088aa49c` ([#94](https://github.com/conz20/Brightdesk-Sheets/pull/94), [#95](https://github.com/conz20/Brightdesk-Sheets/pull/95), [#96](https://github.com/conz20/Brightdesk-Sheets/pull/96)) | File area, Print, sheet tab menu, hidden and coloured tabs, bottom bar choices | Windows, macOS and Linux built from `088aa49c` ([run](https://github.com/conz20/Brightdesk-Sheets/actions/runs/50438722085)) |
| Decks | `7f87d486` ([#97](https://github.com/conz20/Brightdesk-Decks/pull/97), [#98](https://github.com/conz20/Brightdesk-Decks/pull/98), [#99](https://github.com/conz20/Brightdesk-Decks/pull/99), [#100](https://github.com/conz20/Brightdesk-Decks/pull/100)) | File area, Print, handouts, text formatting, rulers, bottom bar choices | Windows, macOS and Linux built from `7f87d486` ([run](https://github.com/conz20/Brightdesk-Decks/actions/runs/50438865731)) |
| Notes | `fc90f099` ([#120](https://github.com/conz20/Brightdesk-Notes/pull/120), [#121](https://github.com/conz20/Brightdesk-Notes/pull/121), [#122](https://github.com/conz20/Brightdesk-Notes/pull/122), [#123](https://github.com/conz20/Brightdesk-Notes/pull/123)) | File area, Print, section tabs, right-click menus, delete and restore sections and notebooks | Not run: GitHub billing |
| Database | `00e24a9e` ([#75](https://github.com/conz20/Brightdesk-Database/pull/75), [#76](https://github.com/conz20/Brightdesk-Database/pull/76), [#77](https://github.com/conz20/Brightdesk-Database/pull/77), [#78](https://github.com/conz20/Brightdesk-Database/pull/78)) | File area, Print, design view, total row, record bar, column menus | Windows, macOS and Linux built from `00e24a9e` ([run](https://github.com/conz20/Brightdesk-Database/actions/runs/50438723780)) |
| Forms | `fe60127f` ([#74](https://github.com/conz20/Brightdesk-Forms/pull/74), [#75](https://github.com/conz20/Brightdesk-Forms/pull/75), [#76](https://github.com/conz20/Brightdesk-Forms/pull/76)) | File area, Print, star ratings, copy and move questions, response summary | Windows, macOS and Linux built from `fe60127f` ([run](https://github.com/conz20/Brightdesk-Forms/actions/runs/50438725699)) |
| Lists | `6b4c0c87` ([#52](https://github.com/conz20/Brightdesk-Lists/pull/52), [#53](https://github.com/conz20/Brightdesk-Lists/pull/53), [#54](https://github.com/conz20/Brightdesk-Lists/pull/54)) | File area, Print, calendar, gallery, grouping, grid editing | Not run: GitHub billing |
| Planner | `60283d7a` ([#59](https://github.com/conz20/Brightdesk-Planner/pull/59), [#60](https://github.com/conz20/Brightdesk-Planner/pull/60), [#61](https://github.com/conz20/Brightdesk-Planner/pull/61)) | File area, Print, charts and schedule | Windows, macOS and Linux built from `60283d7a` ([run](https://github.com/conz20/Brightdesk-Planner/actions/runs/50438727467)) |
| To Do | `d9ec8d57` ([#57](https://github.com/conz20/Brightdesk-To-Do/pull/57), [#58](https://github.com/conz20/Brightdesk-To-Do/pull/58), [#59](https://github.com/conz20/Brightdesk-To-Do/pull/59)) | File area, Print, steps, repeating tasks, reminders, own lists, shortcuts | Windows, macOS and Linux built from `d9ec8d57` ([run](https://github.com/conz20/Brightdesk-To-Do/actions/runs/50438729063)) |
| Workspace | `6ee5f43c` ([#65](https://github.com/conz20/Brightdesk-Workspace/pull/65), [#66](https://github.com/conz20/Brightdesk-Workspace/pull/66), [#67](https://github.com/conz20/Brightdesk-Workspace/pull/67)) | File area, Print, slash menu, tables, numbered lists, quotes | Windows, macOS and Linux built from `6ee5f43c` ([run](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50438730866)) |

**Notes and Lists:** private repositories. GitHub will not start their checks or installers because of an account payment or spending-limit problem. The owner asked for finished work to be saved to `main`, so their pull requests were merged without those checks. Their tests pass on Linux in the cloud session (Notes 782, Lists 256, none failing). Run the checks and build the installers once billing is fixed.

**Checked:** each product's main tasks, Undo and Redo, AutoSave off, email, PDF, light and dark, and a small window, in the real program on Linux.

**Not checked:** a real printer, Windows and macOS by hand, installing from the test installers, a real microphone, and Australian accents. Nothing has been published. The speech files add about 140 MB to each installer; the owner asked for dictation after being told that size, but did not separately approve the model by name.

**Not done:** Pages: Draw, reading comments and tracked changes from a Word file, tracking of paragraphs, formatting, pictures and tables, and Word export of pictures, colours, alignment and spacing. Sheets: page layout and page break views, and protecting a sheet. Decks: reading text styles from a PowerPoint file. To Do: reminders while the program is closed, and file attachments. Forms: ranking, Likert and branching. Lists: number, person and yes or no columns, and saved views. Workspace: comments and mentions. Database: queries, forms, reports and relationships.

**File and Print:** `src/frame/file-area.js`, `print-settings.js`, `print-service.js` and `document-shelf.js` are the same in all ten products. Change all ten together. `src/frame/pdfjs/` is PDF.js 6.5.438 unchanged, and a test checks it.

**For agents:** window styles for new features are kept in each feature's own script (`adoptedStyleSheets`), not in the CSS files.

## Before 19 December 2026 (condensed)

The full entries are in the git history of this file (before 30 December 2026).

- **Launcher (owner, 18 December):** keep the Suite launcher's look and layout. Every app opens from its own shortcut and from the Suite, as a separate program with its own icon. See `AGENTS.md`.
- **Native icons:** all ten apps set their own SVG for Windows, macOS and Linux in `package.json`, guarded by `tests/native-icon-config.test.js`.
- **Electron 45.8.0, then 45.8.2,** went to `main` in all ten apps with the owner's approval; the pinned versions on `main` are the baseline. Do not change them.
- **Working rules (15 December):** only the 29 Brightdesk repositories; no `--no-verify`, force-push or history rewrites; confirm every commit on remote `main` before recording it.
- **Owner decisions still open:** licence (MIT or Brightdesk Freeware), "Save as PDF", where NoteCraft lives. Do not change them.
- **Accepted npm advisory:** glob up to 14.0.5 (GHSA-c6wh-w8c3-cv3g) inside electron-builder 26.18.1 (`@electron/asar`, `rimraf`). Not reachable (no `ignore` option is passed), no patched 7.x exists, and npm's fix is a downgrade. Revisit with electron-builder 27 stable; do not chase with overrides.
- **Toolchain notes:** Node 26.14.0 cannot be downloaded in cloud runs, so its checks are left to GitHub Actions. Any push that changes non-`.md` files must also change the root `README.md`. Semgrep CE is free (`pip install --break-system-packages semgrep`); never install Semgrep Guardian or another paid scanner.


## Keyboard shortcuts and one colour per product (19 December 2026)

Every product has Microsoft-style shortcuts, the list of them under F1, and a logo painted in its window colour. Sheets can insert and delete rows and columns, Decks has the full slide show keys, and Pages has endnotes.

| Product | Pull request | On main | Installer test (nothing published) |
| --- | --- | --- | --- |
| Pages | #332 | `b3ec649d` | 50450141917 |
| Sheets | #98 | `e540b223` | 50449805301 |
| Decks | #103 | `d01996ec` | 50449807098 |
| Notes | #125 | `9d8c0f33` | Not built: GitHub billing |
| Database | #81 | `0b4e230e` | 50449808852 |
| Forms | #79 | `4d0e28f3` | 50449810714 |
| Lists | #57 | `c9bd54fa` | Not built: GitHub billing |
| Planner | #66 | `06ec0565` | 50449812377 |
| To Do | #62 | `5edb9d5d` | 50449814007 |
| Workspace | #69 | `d67d7566` | 50449815963 |

Still to build: Database queries, forms and reports; Forms branching, ranking and Likert questions; Sheets page layout, protected sheets and whole-workbook print; Pages drawing, page-bottom footnotes and reading comments from Word files; more column types in Lists; To Do reminders while closed.
