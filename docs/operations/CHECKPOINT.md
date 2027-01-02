# Brightdesk agent checkpoint

## 3 January 2027, just after midnight Sydney (chat with the owner)

**Result: 27 pull requests open in the ten products, none failed.** They wait for macOS runners; about 185 runs were queued across the ten. The owner allows this chat to merge its own pull requests once every check on them has passed. Pull requests of other chats stay untouched.

- **In `main` of all ten:** the old Suite copy inside each product is gone.
- **In `main` of nine:** the message that offers a restart when the window stops. Pages waits: [Pages #490](https://github.com/conz20/Brightdesk-Pages/pull/490).
- **In `main` of six** (Forms, Workspace, Database, To Do, Planner, Lists): each product holds only its own screens. Waiting: [Notes #259](https://github.com/conz20/Brightdesk-Notes/pull/259), [Sheets #254](https://github.com/conz20/Brightdesk-Sheets/pull/254), [Decks #267](https://github.com/conz20/Brightdesk-Decks/pull/267), [Pages #527](https://github.com/conz20/Brightdesk-Pages/pull/527).
- **Waiting, all ten: saved work that does not load is never written over, and the customer is told.** [Workspace #204](https://github.com/conz20/Brightdesk-Workspace/pull/204), [Forms #205](https://github.com/conz20/Brightdesk-Forms/pull/205), [To Do #197](https://github.com/conz20/Brightdesk-To-Do/pull/197), [Lists #179](https://github.com/conz20/Brightdesk-Lists/pull/179), [Planner #201](https://github.com/conz20/Brightdesk-Planner/pull/201), [Notes #257](https://github.com/conz20/Brightdesk-Notes/pull/257), [Database #217](https://github.com/conz20/Brightdesk-Database/pull/217), [Sheets #252](https://github.com/conz20/Brightdesk-Sheets/pull/252), [Decks #264](https://github.com/conz20/Brightdesk-Decks/pull/264), [Pages #529](https://github.com/conz20/Brightdesk-Pages/pull/529). Pages #529 includes #490, so merge #490 first.
- **Waiting, all ten: the installer check records which saved files were on disk.** [Workspace #206](https://github.com/conz20/Brightdesk-Workspace/pull/206), [Forms #206](https://github.com/conz20/Brightdesk-Forms/pull/206), [To Do #199](https://github.com/conz20/Brightdesk-To-Do/pull/199), [Lists #180](https://github.com/conz20/Brightdesk-Lists/pull/180), [Planner #202](https://github.com/conz20/Brightdesk-Planner/pull/202), [Notes #258](https://github.com/conz20/Brightdesk-Notes/pull/258), [Database #218](https://github.com/conz20/Brightdesk-Database/pull/218), [Sheets #253](https://github.com/conz20/Brightdesk-Sheets/pull/253), [Decks #265](https://github.com/conz20/Brightdesk-Decks/pull/265), [Pages #526](https://github.com/conz20/Brightdesk-Pages/pull/526).
- **Waiting:** [Workspace #205](https://github.com/conz20/Brightdesk-Workspace/pull/205) (the first letters typed in a new window were lost) and [Pages #528](https://github.com/conz20/Brightdesk-Pages/pull/528) (long documents open quickly).
- **Tests here (Linux x64):** each of these passes its product's full suite and its real-window tests.
- **Open problem:** in two Intel Mac installer checks (Workspace #201, and a Notes branch of another chat) saved work did not show at the third opening. Cause unknown; 28 of 28 rounds on Linux kept the work. When it next fails, read the new record of saved files in that check.
- **Pages, "Project #4 event forwarding":** only one run may wait at a time, and a newer one cancels it. Restart one run only, just before merging. Restarting several cancels them in turn.
- **Not proven:** macOS by hand, Windows beyond GitHub's checks, and the translations by people who speak them.

### Next tasks (in order)
1. Merge the pull requests above as their checks pass, each retested with the newest `main` first.
2. Find the cause of the Mac problem from the new record.
3. The supporting repositories (Stage 1 of the owner's road map) are already listed in the draft [Suite #284](https://github.com/conz20/Brightdesk-suite/pull/284), so do not list them again. It was made from their files; their tests were not run. SQLite in Database comes after 0.1.0.

## 1 January 2027, early morning Sydney (chat with the owner)

- **Merged by the owner's account, before its checks ran:** Suite #295 (try out the Suite's installers). Its checks have since passed on Windows and Linux. The Mac is not proven: the Intel job was skipped.
- **Pull requests open, waiting for their checks:** Sheets #231, Decks #243 (after Decks #237), Notes #239, Database #197, Forms #187, Lists #159, Planner #178, To Do #177, Workspace #186, Pages #504, Suite #297. All eleven: Mac install window with the product's own icon (the owner approved the background) and details for Linux software centres. Sheets and Decks also open files by double-click. Lists is now linked to its own Linux menu entry.
- **Notes #240** (after Notes #233): File > Open replaced every notebook without a question. A text file is now a new page, and a project is opened only after a backup.
- **Download page** for the Suite and the ten products in `website/download/`. Not online; it can go online once 0.1.0 is released.
- **Tests here (Linux x64, Node 26.15.1):** full suites without failures in every repository except Pages, where `tests/english-variants.test.js` also fails on `main`; Pages #497 fixes that. The finished Sheets installers, with the voice engine, passed `scripts/verify-installer.js linux`.
- **Double-click in the other eight:** To Do, Lists, Planner, Forms and Workspace have no Open command, so there is nothing to switch on. Pages and Database put open work aside first. Pages already opens its own files by double-click. Database and Notes do not have it.
- **Still open:** the look of the Mac window on a real Mac, and everything on Windows and macOS.
- **Found and fixed in the same pull requests (afternoon):** the update library sent a lasting number for each computer with every update check, in all eleven programs. Every computer now sends the same word. The steps for getting past a security warning are gone from the Mac windows, the installers' last screens and the customer guides; only the testers' guide keeps them.
- **Decks #255:** PowerPoint sections and some slide titles were lost in installed copies, because of the Rust helper the source tests run without.
- **Signing:** `docs/CODE_SIGNING_POLICY.md` and `docs/PRIVACY.md` are ready for SignPath Foundation. Nothing has been applied for.

## Latest run: 30 December 2026, late night Sydney (scheduled cloud run, from 11:17 UTC)

**Result: one new draft pull request; nothing merged.** GitHub Actions had started almost nothing for over an hour: every check on `main` of all ten apps and the Suite was still queued (Decks had 45 runs waiting).

- **Own pull requests, not merged, not rerun** (all checks still queued, none failed or cancelled): Decks [#215](https://github.com/conz20/Brightdesk-Decks/pull/215) (head `82b6e31`), Forms [#171](https://github.com/conz20/Brightdesk-Forms/pull/171) (head `4a530fe`). Suite [#283](https://github.com/conz20/Brightdesk-suite/pull/283) now conflicts with `main` (this file moved on) and was being changed by another run at 11:16 UTC, so it was left alone; what it records is in this file and issue #207.
- **New: Lists [#142](https://github.com/conz20/Brightdesk-Lists/pull/142)** (draft, head `20c8036`): the installed check answers the Save window in the main process (`--inspect`, as in Decks #215 and Planner #158), and the new case **OF-004 export file** writes the list's CSV through the Export button and reads it back from disk. No product code changed. Tests here (Linux x64, Node 22.24.0, Electron 45.8.2 from `node_modules`, `xvfb-run`): `npm test` before 523 run / 498 pass / 0 fail / 25 skipped, after 527 / 502 / 0 / 25. Whole check from source: all cases passed except dictation (this copy has no speech files); with the CSV emptied in `src/frame/frame-window.js`, both OF-004 export cases failed, as they should. Its checks will not start before 1 January 2027 (Lists' free Actions minutes are used up).
- **Extra run (owner, about 10:15 pm Sydney):** every item on the list above had an open pull request or was waiting, so the Lists Open-window gap was added to this run's own Lists #142 (new head `bef5412`): the Import button reads a real Excel file through the system's Open window, answered in the main process. Tests here: `npm test` 529 run / 504 pass / 0 fail / 25 skipped; whole check from source passed every case except dictation (no speech files here); with the Open-window answer ignored in `src/main.js`, the new case failed. Suite #283 (other run's checkpoint) still had every check queued.
- **Covered by others, so not taken:** Workspace OF-004 is [Workspace #169](https://github.com/conz20/Brightdesk-Workspace/pull/169) (opened 11:15 UTC); Sheets #209, Notes #222, To Do #157/#158, Planner #158/#159.
- **Owner decision, still open:** `chore/node-26.15.1` (Suite #280 and every app) changes the Node pin.

### Next tasks (in order)
1. Done: Decks #215 merged and is in the tracker. Forms #171 was closed unmerged; the same Save and Open window checks came in through Forms #170, which is in the tracker.
2. Done: Lists #142 merged and is in the tracker; Voice #61 merged. Lists #141 (seed copy) belongs to another chat.
3. Done on 1 January 2027: [Planner #185](https://github.com/conz20/Brightdesk-Planner/pull/185), merged as `26b3afd1`, adds "OF-004 export PDF" (File > Export > PDF document through the Save window). It passed on the Linux program built from the branch (Linux x64, `xvfb-run`), and it failed as it should when Planner was made to write an empty PDF. Still owed: the Windows and Linux installer jobs on GitHub. A push to `main` only runs the tests; the installers and the installed-program check are built by the nightly scheduled run (cron `37 15 * * *`, 15:37 UTC), which never publishes. Record Planner OF-004 export in the tracker when that run passes.
4. Then failing checks on `main`, and the other open items in the tracker.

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
- **App links, 1 January 2027:** all ten moved to their `main` of that morning. All ten now have the fix for the plain Save button in Save as.
- **Lost words in Pages, 30 December:** words typed the moment a Word document opened could be missing from the saved Word file, without a warning. Fixed in [Pages #460](https://github.com/conz20/Brightdesk-Pages/pull/460), with a test that types at that moment.
- **`tar` 8.1.6, 30 December:** new security notices stopped the daily installer builds of 29 December in nine apps. All ten apps and the Suite now use the fixed version. The next daily run has to show that the installers build again.
- **Test word:** use "recieved", not "sentense". macOS takes "sentense" for a word of another language.
- **Not done:** no person has tried the installers on their own computer; OF-001 to OF-013 are not signed off.
- **For agents:** open pull requests made before this change still wait for Macs. Bring `main` into them to stop that.

## Checked downloads — 30 December 2026 (interactive cloud session)

The owner approved connecting the Suite to Resource Delivery, switched off.

- **Done:** `src/product-delivery.js` fetches the sealed list and one installer and checks both. The card shows a bar, the percentage and Cancel, then Open installer, which checks the file again and opens it. `RELEASE_KEYS` in it is empty, so Install and Update still open the browser.
- **Added 1 January 2027, still switched off:** a queue and a free-space check. One app is fetched at a time; the others wait in order, and Cancel stops only its own app. Every finished installer waits with its own Open installer. An installer that was opened keeps its file until the next start of the Suite, because it may still be running. Too little space is found before the download, and a disk that fills up halfway is explained in the same way.
- **ArtCraft Launcher** (`storytold/craft-launcher`, `bfa84a3`, MIT or Apache-2.0) was compared with this on 1 January 2027, as the owner asked. Its installer queue and its disk check were the idea for these two; no code, words or artwork were copied. Not used: its egui windows, its signing keys and its macOS checks, which refuse apps that Apple has not approved.
- **Also added 1 January 2027, still switched off:** after a lost connection, Try again goes on where the download stopped. The work is done by `resume` in Brightdesk-Resource-Delivery. The first part stays until the next start of the Suite; Cancel removes it at once.
- **Do not** put a key in `RELEASE_KEYS` without the owner. The real keys come shortly before the first release.
- **To change `src/resource-delivery/`:** change Brightdesk-Resource-Delivery, copy the files again and update `SOURCE.json`. A test compares them.
- **How it looks:** the owner was shown six designs on 30 December 2026 and let the recommended one go ahead: the bar under the button. Do not restyle it without asking.
- **Checked on Linux:** the real window with a practice key and a slow practice download, in light and dark: progress, Cancel, a dropped connection, Try again and Open installer.
- **Merged, 1 January 2027:** [#281](https://github.com/conz20/Brightdesk-suite/pull/281), with #277 in it.
- **Window check, 1 January 2027:** `tests/window/download-window.cjs` presses the buttons of the real window. The *Suite download window* workflow runs it on Windows, macOS and Linux and keeps the pictures. Read its run for the result on each system.
- **Not verified:** a real list and real installers, because none has been published; the window by hand on Windows and macOS; the eleven new sentences by people who speak the 51 other languages.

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
