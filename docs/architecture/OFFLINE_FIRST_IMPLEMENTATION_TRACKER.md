# Offline-First Implementation Tracker

**Authority:** [Offline-first and optional-online build contract](OFFLINE_FIRST_OPTIONAL_ONLINE_CONTRACT.md)  
**Purpose:** Track implementation and evidence for the ten Brightdesk applications.
**Test procedure:** [Offline-First Test Execution Matrix](OFFLINE_FIRST_TEST_EXECUTION_MATRIX.md) (OF-001 through OF-013).  
**Rule:** Documentation, a prototype, or a passing unit test alone does not count as completion. Do not mark a product complete without working-product evidence for every required platform.

## Portfolio status

No application is marked complete by this tracker. The canonical contract, test matrix and tracker are merged into Suite `main`. Product-specific offline-first requirements and Claude instructions are merged into all ten application `main` branches (Lists' came in after its handoff PR #60 was closed). This establishes the implementation handoff only; product runtime implementation and platform acceptance evidence remain outstanding.

| Product | Repository | Handoff PR | Implementation status | Offline launch | Local workflow | Disconnect/reconnect | Network/privacy boundary | Windows | macOS | Linux |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Brightdesk Pages | [Brightdesk-Pages](https://github.com/conz20/Brightdesk-Pages) | [#335](https://github.com/conz20/Brightdesk-Pages/pull/335) | In progress | Passed from source and installed build | Passed from source and installed build | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/50826285314/job/156861605345); [installed build passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/51255724690/job/158441207495) | [Source run passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/50826285314/job/156861604497); [installed build passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/51255724690/job/158441205227) | [Source run passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/50826285314/job/156861605129); [installed build passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/51255724690/job/158441301307) |
| Brightdesk Sheets | [Brightdesk-Sheets](https://github.com/conz20/Brightdesk-Sheets) | [#101](https://github.com/conz20/Brightdesk-Sheets/pull/101) | In progress | Passed from source and installed build | Passed from source and installed build | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/50846512578/job/156932116756); [installed build passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/51177981412/job/158071189296) | [Source run passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/50846512578/job/156932116840); [installed build passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/51177981412/job/158071189228) | [Source run passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/50846512578/job/156932116351); [installed build passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/51177981412/job/158071189327) |
| Brightdesk Decks | [Brightdesk-Decks](https://github.com/conz20/Brightdesk-Decks) | [#106](https://github.com/conz20/Brightdesk-Decks/pull/106) | In progress | Passed from source and installed build | Passed from source and installed build | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/50857177498/job/156969105429); [installed build passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/51076205804/job/157770069232) | [Source run passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/50857177498/job/156969105295); [installed build passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/51076205804/job/157770069282) | [Source run passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/50857177498/job/156969104992); [installed build passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/51076205804/job/157770069145) |
| Brightdesk Notes | [Brightdesk-Notes](https://github.com/conz20/Brightdesk-Notes) | [#128](https://github.com/conz20/Brightdesk-Notes/pull/128) | In progress | Passed from source and installed build | Passed from source and installed build | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/50790140119/job/156738013300); [installed build passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/51015621757/job/157544993323) | [Source run passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/50790140119/job/156738013619); [installed build passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/51015621757/job/157544993286) | [Source run passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/50790140119/job/156738013872); [installed build passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/51015621757/job/157544993408) |
| Brightdesk Database | [Brightdesk-Database](https://github.com/conz20/Brightdesk-Database) | [#84](https://github.com/conz20/Brightdesk-Database/pull/84) | In progress | Passed from source and installed build | Passed from source and installed build | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Database/actions/runs/50866734046/job/157002688981); [installed build passed](https://github.com/conz20/Brightdesk-Database/actions/runs/51177988114/job/158069355614) | [Source run passed](https://github.com/conz20/Brightdesk-Database/actions/runs/50866734046/job/157002688970); [installed build passed](https://github.com/conz20/Brightdesk-Database/actions/runs/51177988114/job/158069355635) | [Source run passed](https://github.com/conz20/Brightdesk-Database/actions/runs/50866734046/job/157002688668); [installed build passed](https://github.com/conz20/Brightdesk-Database/actions/runs/51177988114/job/158069355663) |
| Brightdesk Forms | [Brightdesk-Forms](https://github.com/conz20/Brightdesk-Forms) | [#82](https://github.com/conz20/Brightdesk-Forms/pull/82) | In progress | Passed from source and installed build | Passed from source and installed build, including collecting, viewing and deleting responses ([30 December](#offline-cases-on-the-installed-programs--30-december-2026)) | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/50875663830/job/157033760204); [installed build passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/51076214614/job/157994159979) | [Source run passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/50875663830/job/157033760178); [installed build passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/51076214614/job/157994156893) | [Source run passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/50875663830/job/157033759625); [installed build passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/51076214614/job/157994255749) |
| Brightdesk Lists | [Brightdesk-Lists](https://github.com/conz20/Brightdesk-Lists) | [#60](https://github.com/conz20/Brightdesk-Lists/pull/60) | In progress | Passed from source and installed build | Passed from source and installed build, including an Excel import and the CSV text ([30 December](#offline-cases-on-the-installed-programs--30-december-2026)); writing the export file needs the Save window and is not run | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/50933569504/job/157254097907); [installed build passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/50982474431/job/157396251644) | [Source run passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/50933569504/job/157254098392); [installed build passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/50982474431/job/157396251827) | [Source run passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/50933569504/job/157254098470); [installed build passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/50982474431/job/157396251654) |
| Brightdesk Planner | [Brightdesk-Planner](https://github.com/conz20/Brightdesk-Planner) | [#69](https://github.com/conz20/Brightdesk-Planner/pull/69) | In progress | Passed from source and installed build | Passed from source and installed build, including the schedule, timeline and charts ([30 December](#offline-cases-on-the-installed-programs--30-december-2026)) | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/50942487088/job/157298005411); [installed build passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/51191521529/job/158237936674) | [Source run passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/50942487088/job/157298005908); [installed build passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/51191521529/job/158237870318) | [Source run passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/50942487088/job/157298005952); [installed build passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/51191521529/job/158237873466) |
| Brightdesk To Do | [Brightdesk-To-Do](https://github.com/conz20/Brightdesk-To-Do) | [#67](https://github.com/conz20/Brightdesk-To-Do/pull/67) | In progress | Passed from source and installed build | Passed from source and installed build, including a reminder from the open window ([30 December](#offline-cases-on-the-installed-programs--30-december-2026)); reminders while To Do is closed are not run | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/50970862650/job/157386595098); [installed build passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/51191524668/job/158112357881) | [Source run passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/50970862650/job/157386510870); [installed build passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/51191524668/job/158112357724) | [Source run passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/50970862650/job/157386513048); [installed build passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/51191524668/job/158112357723) |
| Brightdesk Workspace | [Brightdesk-Workspace](https://github.com/conz20/Brightdesk-Workspace) | [#72](https://github.com/conz20/Brightdesk-Workspace/pull/72) | In progress | Passed from source and installed build | Passed from source and installed build, including a Business workspace, a checklist and a backup read back ([30 December](#offline-cases-on-the-installed-programs--30-december-2026)) | Passed from source; real update feed outstanding | Passed from source (0 attempts) | [Source run passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50971097990/job/157356424852); [installed build passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/51191529101/job/158237949654) | [Source run passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50971097990/job/157424341748); [installed build passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/51191529101/job/158237886273) | [Source run passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50971097990/job/157356424832); [installed build passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/51191529101/job/158237938108) |

## Offline cases on the installed programs — 30 December 2026

Each installer build now runs `scripts/verify-installed-acceptance.js` against the installed program: the Windows installer, the Linux `.deb` and the Linux AppImage. It works in the product's own window with a stand-in for the internet that records every request. No case failed and none is recorded as a gap.

| Product | Pull request | Tested commit | Windows installer | Linux `.deb` and AppImage | macOS |
| --- | --- | --- | --- | --- | --- |
| Brightdesk Pages | [#455](https://github.com/conz20/Brightdesk-Pages/pull/455) | `c6d8f65d` | [Passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/52538871009/job/162586035026) | [Passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/52538871009/job/162586035013) | [Passed from source](https://github.com/conz20/Brightdesk-Pages/actions/runs/52539049191/job/162551775684) |
| Brightdesk Sheets | [#199](https://github.com/conz20/Brightdesk-Sheets/pull/199) | `b8964718` | [Passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/52560885212/job/162642814001) | [Passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/52560885212/job/162642813946) | [Passed from source](https://github.com/conz20/Brightdesk-Sheets/actions/runs/52571947540/job/162666082271) |
| Brightdesk Decks | [#207](https://github.com/conz20/Brightdesk-Decks/pull/207) | `38f8f7c4` | [Passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/52538894232/job/162578604031) | [Passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/52538894232/job/162578604011) | [Passed from source](https://github.com/conz20/Brightdesk-Decks/actions/runs/52563624157/job/162660267736) |
| Brightdesk Notes | [#211](https://github.com/conz20/Brightdesk-Notes/pull/211) | `cfc3035c` | [Passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/52538908063/job/162664581097) | [Passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/52538908063/job/162664581015) | [Passed from source](https://github.com/conz20/Brightdesk-Notes/actions/runs/52539040147/job/162719950135) |
| Brightdesk Database | [#167](https://github.com/conz20/Brightdesk-Database/pull/167) | `cca9400f` | [Passed](https://github.com/conz20/Brightdesk-Database/actions/runs/52538921900/job/162579231842) | [Passed](https://github.com/conz20/Brightdesk-Database/actions/runs/52538921900/job/162579231744) | [Passed from source](https://github.com/conz20/Brightdesk-Database/actions/runs/52577191842/job/162684399962) |
| Brightdesk Forms | [#163](https://github.com/conz20/Brightdesk-Forms/pull/163) | `794ebdbb` | [Passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/52538931883/job/162586390709) | [Passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/52538931883/job/162586390430) | [Passed from source](https://github.com/conz20/Brightdesk-Forms/actions/runs/52539044550/job/162551761273) |
| Brightdesk Lists | [#135](https://github.com/conz20/Brightdesk-Lists/pull/135) | `32bf2ab2` | [Passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/52577659060/job/162689993687) | [Passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/52577659060/job/162689993775) | [Passed from source](https://github.com/conz20/Brightdesk-Lists/actions/runs/52577785901/job/162686466145) |
| Brightdesk Planner | [#150](https://github.com/conz20/Brightdesk-Planner/pull/150) | `9867b592` | [Passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/52538959467/job/162597677345) | [Passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/52538959467/job/162597677525) | [Passed from source](https://github.com/conz20/Brightdesk-Planner/actions/runs/52569654849/job/162694268574) |
| Brightdesk To Do | [#150](https://github.com/conz20/Brightdesk-To-Do/pull/150) | `0d4bd09a` | [Passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/52538967868/job/162601011847) | [Passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/52538967868/job/162601011948) | [Passed from source](https://github.com/conz20/Brightdesk-To-Do/actions/runs/52569651488/job/162736399322) |
| Brightdesk Workspace | [#160](https://github.com/conz20/Brightdesk-Workspace/pull/160) | `a25fa0c1` | [Passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/52538981898/job/162638211780) | [Passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/52538981898/job/162638211831) | [Passed from source](https://github.com/conz20/Brightdesk-Workspace/actions/runs/52561014178/job/162719963720) |

Windows was Windows Server 2025 (x64) and Linux was Ubuntu (x64), both on GitHub's computers. The commits are the pull request heads, which GitHub tested together with `main` of that moment.

Covered on Windows and Linux for every product: OF-002, OF-003, OF-004, OF-005, OF-007, OF-008, OF-010 and OF-011, and OF-012 where the list below does not say otherwise.

**English spelling (OF-011)** used to be a gap on Windows and Linux. Pages now checks English with Harper, which it already used for grammar. The other nine come with the English word lists Electron publishes, and use Windows' own list where there is one. macOS uses its own checker in those nine; it checks all languages of the computer at once, so a mistake that is a word in another language is not marked.

Recorded as **not run**, with the reason the check gives:

- Database, OF-012: Brightdesk Database keeps one storage format (brightdesk-database-v1); there is no earlier format to move from, so there is no migration to test.
- Forms, OF-012 migration: Forms keeps one storage format and has no migration code, so there is no earlier schema to move or interrupt.
- Planner, parts of OF-004, OF-007 and OF-012: writing an export file, opening a Project `.mpp` file, an update check against a real feed, downloading a language resource, and a migration that is interrupted.

**OF-004 through the system's Save and Open windows.** These installed-program cases answer the real Save and Open windows inside the program's main process (reached with `--inspect`; nothing in the product is changed for the test) and check the file on disk or on screen. Each passed on the Linux deb package, the Linux AppImage and the Windows installer on GitHub's computers (Windows Server 2025 x64, Ubuntu x64):

- Forms [#170](https://github.com/conz20/Brightdesk-Forms/pull/170) (`a7fe8638`): a Word file brought in through the Open window becomes a form, and responses are written as CSV through the Save window. [Windows](https://github.com/conz20/Brightdesk-Forms/actions/runs/52737369135/job/163293162066), [Linux](https://github.com/conz20/Brightdesk-Forms/actions/runs/52737369135/job/163293161931).
- Workspace [#169](https://github.com/conz20/Brightdesk-Workspace/pull/169) (`2c08be5e`): a backup is written through the Save window and restored on another profile through the Open window. [Windows](https://github.com/conz20/Brightdesk-Workspace/actions/runs/52738438312/job/163296521387), [Linux](https://github.com/conz20/Brightdesk-Workspace/actions/runs/52738438312/job/163296521466).
- Database [#177](https://github.com/conz20/Brightdesk-Database/pull/177) (`2125a87a`): a CSV file brought in through External Data and the Open window becomes a new table with all its records. [Windows](https://github.com/conz20/Brightdesk-Database/actions/runs/52955697378/job/163960348069), [Linux](https://github.com/conz20/Brightdesk-Database/actions/runs/52955697378/job/163960347962).
- Database [#189](https://github.com/conz20/Brightdesk-Database/pull/189) (`e1bc8118`): an Excel workbook and an Access file brought in through the Open window each become a new table with the right number of records. [Windows](https://github.com/conz20/Brightdesk-Database/actions/runs/52967149889/job/164071116175), [Linux](https://github.com/conz20/Brightdesk-Database/actions/runs/52967149889/job/164071116214).
- Decks [#215](https://github.com/conz20/Brightdesk-Decks/pull/215) (`82b6e314`): File > Export > PowerPoint file writes a presentation through the Save window, and the file is read back by Decks' own import code. [Windows](https://github.com/conz20/Brightdesk-Decks/actions/runs/52729111746/job/163277823297), [Linux](https://github.com/conz20/Brightdesk-Decks/actions/runs/52729111746/job/163277823490).
- Lists [#142](https://github.com/conz20/Brightdesk-Lists/pull/142) (`bef5412c`): the Export button writes the list's CSV through the Save window and it is read back from disk, and the Import button reads an Excel file through the Open window. [Windows](https://github.com/conz20/Brightdesk-Lists/actions/runs/52740411031/job/163318557151), [Linux](https://github.com/conz20/Brightdesk-Lists/actions/runs/52740411031/job/163318557239).
- Pages [#475](https://github.com/conz20/Brightdesk-Pages/pull/475) (`05fae0e6`): OpenDocument text, Rich Text, LaTeX, Markdown, plain text, PDF and a Brightdesk project file written through the Save window, each read back from disk, and a Word file opened again through File > Open > This computer and the Open window. [Windows](https://github.com/conz20/Brightdesk-Pages/actions/runs/52963972600/job/164070804791), [Linux](https://github.com/conz20/Brightdesk-Pages/actions/runs/52963972600/job/164070804780).

On macOS they run in the nightly installer builds (next section), where the tested commit already had them. A person using a real computer with the network switched off is still outstanding for these cases, and no product status changes here.

### The same cases on the installed macOS programs — 31 December 2026

The nightly installer build also installs each product on a Mac, from the disk image and from the package, and runs the same cases on both. "Passed" means that no case failed on either, English spelling (OF-011) included. Apple silicon was macOS 26 and Intel was macOS 15, both on GitHub's computers.

| Product | Tested commit | Apple silicon | Intel |
| --- | --- | --- | --- |
| Brightdesk Sheets | `675ab8df` | [Passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/53040242285/job/164348084881) | [Passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/53040242285/job/164371086823) |
| Brightdesk Decks | `c295f9cf` | [Passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/53040568280/job/164406272831) | [Passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/53040568280/job/164406239847) |
| Brightdesk Notes | `aa050326` | [Passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/53040902914/job/164348102668) | [Passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/53040902914/job/164388558721) |
| Brightdesk Database | `b7feab57` | [Passed](https://github.com/conz20/Brightdesk-Database/actions/runs/53040964636/job/164291063369) | [Passed](https://github.com/conz20/Brightdesk-Database/actions/runs/53040964636/job/164342430195) |
| Brightdesk Forms | `54a9483a` | [Passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/53041097715/job/164348108481) | [Passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/53041097715/job/164348107274) |
| Brightdesk Lists | `f972b332` | [Passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/53041214452/job/164293769788) | [Passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/53041214452/job/164343096489) |
| Brightdesk Planner | `cd53fb20` | [Passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/53041396933/job/164348110830) | [Passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/53041396933/job/164376478330) |
| Brightdesk To Do | `92377ec7` | [Passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/53041715893/job/164348123912) | [Passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/53041715893/job/164348122399) |
| Brightdesk Workspace | `d98d97be` | [Passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/53041769763/job/164277514378) | [Passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/53041769763/job/164325968215) |

- **Not finished** when this was written: Pages on Apple silicon; Pages on Intel. The Pages build stopped at its source tests, before any installer was made.
- Recorded as **not run**, because there is no earlier storage format to move from: Database: OF-012; Forms: OF-012 migration.
- **To Do, spelling on Intel:** the first try of this commit failed, because a right click on a misspelled word offered no corrections for the whole session. The repeat in the table passed. The same happened with `35e559cd` the night before. The cause is not known; [To Do #186](https://github.com/conz20/Brightdesk-To-Do/pull/186) makes the check record more when it happens.
- **Decks on Intel:** the first try of this commit failed in "OF-004 Save and Open windows", most likely because the check read the status line after AutoSave had replaced Find's answer. The repeat in the table passed, and [Decks #244](https://github.com/conz20/Brightdesk-Decks/pull/244) has since fixed the check.

Still outstanding for every product:

- these cases on the installed macOS versions that the table above lists as not finished;
- a person using the installed programs on their own computer, with the network switched off;
- dictation with a real microphone, and files written or opened through the system's Save and Open windows;
- the real update feed, once an official release exists;
- "add to dictionary", and word lists for languages other than English.

No product is **Verified** on this evidence.

## Installed offline acceptance cases on every product — merged 29 December 2026

Each product's installer check now runs the offline-first matrix cases on the **installed** program (`scripts/verify-installed-acceptance.js`, called by `scripts/verify-installer.js` after each install): OF-002/OF-003 reopen, OF-003 product work and dictation start, OF-004 import, OF-005 interrupted save, OF-007 optional downloads and update check offline, OF-008 reconnect, OF-010 content-marker non-egress, OF-011 installed fonts and language packs, OF-012 earlier-format files. The work was merged on 29 December 2026 through the pull requests below, which brought the original pull requests up to date with `main`. Results come from the job logs, read line by line; every listed job ended with "No offline acceptance case failed".

| Product | Merged pull request | Merge commit on `main` | Tested commit | Windows | Linux (deb and AppImage) | macOS arm64 (disk image and package) | macOS Intel | Gaps and cases not run |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Brightdesk Notes | [#210](https://github.com/conz20/Brightdesk-Notes/pull/210) (work from #179) | `735e5a103c77e95bf9aca8be0e8a8c218f41b024` | `2daeb66c09b8c5aef48a4b0f63d45ad8ad7f5794` | [Passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/52465644717/job/162308262832) | [Passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/52465644717/job/162308262871) | Outstanding: no Mac run on this code yet | Outstanding: no Mac run on this code yet | OF-011 spelling: Gap on Windows and Linux (no dictionary in this build). Dictation report wording claimed words from synthetic sound; corrected in [#212](https://github.com/conz20/Brightdesk-Notes/pull/212) (open). |
| Brightdesk Pages | [#454](https://github.com/conz20/Brightdesk-Pages/pull/454) (work from #429) | `a761f862f30228b19e7d5c6f6bddb1c1270ed6e6` | `131152721f95459b8f1270030dd24d34be8f66ae` | [Passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/52465663962/job/162308452075) | [Passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/52465663962/job/162308452116) | [Passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/52465663962/job/162308452001) | [Passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/52465663962/job/162339485102) | OF-011 spelling: Gap on Windows and Linux (no dictionary in this build); Not run on macOS. |
| Brightdesk Sheets | [#198](https://github.com/conz20/Brightdesk-Sheets/pull/198) (work from #177) | `4c19babe7a99cadfda582d4b7de817938c974c0b` | `cf04c6a43651600ab0cbc21b3b1b216410bc83ac` | [Passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/52465634695/job/162307074536) | [Passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/52465634695/job/162307074567) | [Passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/52099969351/job/161154406020) (on `1b2b8eeaf605`, #177) | [Passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/52099969351/job/161552045252) (on `1b2b8eeaf605`, #177) | OF-011 spelling: Gap on Windows and Linux (no dictionary in this build); Not run on macOS. |
| Brightdesk Decks | [#206](https://github.com/conz20/Brightdesk-Decks/pull/206) (work from #185) | `c677caa742a9e55ccb14271163594ce971eba80b` | `9d596e6ec272e20d7eb7980ed2332a1e48e9369d` | [Passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/52465639339/job/162306262085) | [Passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/52465639339/job/162306262179) | Outstanding: no Mac run on this code yet | Outstanding: no Mac run on this code yet | OF-011 spelling: Gap on Windows and Linux (no dictionary in this build). |
| Brightdesk Database | [#166](https://github.com/conz20/Brightdesk-Database/pull/166) (work from #145) | `53e491948c9ea0a3b79d18a177cf035b5bb7a15b` | `64ce5f54b1ece98c8e9576eaecea6eef7a7d7587` | [Passed](https://github.com/conz20/Brightdesk-Database/actions/runs/52465648865/job/162308969901) | [Passed](https://github.com/conz20/Brightdesk-Database/actions/runs/52465648865/job/162308969873) | Outstanding: no Mac run on this code yet | Outstanding: no Mac run on this code yet | OF-011 spelling: Gap on Windows and Linux (no dictionary in this build). OF-012 Not run. |
| Brightdesk Forms | [#162](https://github.com/conz20/Brightdesk-Forms/pull/162) (work from #140) | `bbf8509cb65c6be5e38e104e49291bb69c7e7069` | `2dfd83b14bbbc292c4380ace5cb14e78e08a20c1` | [Passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/52465652869/job/162307126519) | [Passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/52465652869/job/162307126538) | Outstanding: no Mac run on this code yet | Outstanding: no Mac run on this code yet | OF-011 spelling: Gap on Windows and Linux (no dictionary in this build). OF-012 migration Not run. |
| Brightdesk Lists | [#134](https://github.com/conz20/Brightdesk-Lists/pull/134) (work from #119) | `48020fcf469e1d301895282ea18a2fa85b575fc1` | `3bb39a707790f3c07faa8e7d556f58a3d8b1487c` | [Passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/52465659968/job/162305945047) | [Passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/52465659968/job/162305945057) | [Passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/52099972860/job/161154889098) (on `eba49ec67593`, #119) | [Passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/52099972860/job/161333052270) (on `eba49ec67593`, #119) | OF-011 spelling: Gap on Windows and Linux (no dictionary in this build); Not run on macOS. OF-004 export Not run. |
| Brightdesk Planner | [#149](https://github.com/conz20/Brightdesk-Planner/pull/149) (work from #127) | `1a09c1b986e1208c171d25c93006bc273a2fd116` | `fc73cc47586134dfefb9f710dfd48add7f373bdf` | [Passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/52465662054/job/162306327518) | [Passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/52465662054/job/162306327587) | Outstanding: no Mac run on this code yet | Outstanding: no Mac run on this code yet | OF-011 spelling: Gap on Windows and Linux (no dictionary in this build). OF-004 export file and Project .mpp file, OF-007 real update feed and language-resource download, OF-012 interrupted migration, and dictation with a real microphone: Not run. |
| Brightdesk To Do | [#149](https://github.com/conz20/Brightdesk-To-Do/pull/149) (work from #126) | `e4f85b3991df977c254d33d56ec040f4d41d6571` | `46c30af6fe739826a2bf831d700339db776406f5` | [Passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/52465666411/job/162306217686) | [Passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/52465666411/job/162306217660) | [Passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/52099989304/job/161155284405) (on `a52cb321f5c3`, #126) | [Passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/52099989304/job/161468678640) (on `a52cb321f5c3`, #126) | OF-011 spelling: Gap on Windows and Linux (no dictionary in this build); Not run on macOS. |
| Brightdesk Workspace | [#159](https://github.com/conz20/Brightdesk-Workspace/pull/159) (work from #136) | `7d7735877e38a24032f2090cf0358fb28b57dadc` | `0c23f05b753a8edef71b88baa515b16bdb5dfac7` | [Passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/52465671140/job/162306352943) | [Passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/52465671140/job/162306352810) | Outstanding: no Mac run on this code yet | Outstanding: no Mac run on this code yet | OF-011 spelling: Gap on Windows and Linux (no dictionary in this build). |

Systems used:

| Platform | System reported by the job | Runner image |
| --- | --- | --- |
| Windows | Windows Server 2025 Datacenter 10.0.26100, x64 | windows-2025-vs2026 |
| Linux | Ubuntu, kernel 7.0.0-1024-azure or 7.0.0-1021-aws, x64 | ubuntu-26.04, version 20261214.36.1 |
| macOS arm64 | Darwin 25.6.0, arm64 | macos-26-arm64, version 20261215.0569.1 |
| macOS Intel | Darwin 24.6.0, x64 | macos-15, version 20261215.0925.1 |

What this does not show, for every product: Mac runs on the merged commits (Mac now runs once a day on `main`; the last daily runs were before these merges, and for six products no Mac run of this check has passed yet), a desktop edition of Windows, a physically disconnected network (a local stand-in refuses and records every connection), writing export files through the system Save window, a real update feed, and recognising real speech (the test computers have no microphone and play made-up sound). Each product stays **In progress**.

## Installed-build offline check for all ten products — 23 December 2026

Each product's desktop installer workflow (`product-installers.yml`, or `desktop-installers.yml` for Pages) built the installers from `main` with publishing off, then ran the step "Install it, use it without internet, install it again and uninstall it" (`scripts/verify-installer.js`, which runs `scripts/verify-offline-work.js` against the installed program). On each platform it:

- installs the real installer as a customer would (Windows NSIS installer for the current user; macOS disk image and macOS package into `/Applications`; Linux `.deb`, started from its applications-menu entry, and AppImage);
- opens the installed program with a fresh profile behind a local stand-in for the internet that refuses every connection and records every request, so any destination other than an official update check fails the run;
- makes work through the product's own window, ends the program at once with no chance to save, reopens it and checks the work is still there;
- asks for new fonts while offline (only that request fails and the work stays), then reconnects and asks again in the same running program without a restart;
- installs again over the top and checks the work is kept, then uninstalls and checks the program is removed while the customer's data folder is left in place.

This is partial evidence for OF-001, OF-002, OF-006, OF-008 and OF-009 on the installed builds. The network is cut with a recording stand-in on GitHub-hosted computers, not by switching off a physical network, and Windows ran on Windows Server 2025 rather than a desktop edition. It does not cover the full product-domain workflows (OF-003), import and export (OF-004), deterministic interrupted-save recovery (OF-005), the update feed and language-resource failures (OF-007), content-marker non-egress checks (OF-010), installed fonts, dictionaries and dictation (OF-011) or migration (OF-012). No product's status changes: all ten remain **In progress**.

| Product | Tested commit | Run | Windows | macOS | Linux |
| --- | --- | --- | --- | --- | --- |
| Brightdesk Pages | `7cc9b49d334b16a5b6e3c3dd7daa22844eca0be0` | [51255724690](https://github.com/conz20/Brightdesk-Pages/actions/runs/51255724690) | [Passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/51255724690/job/158441207495) | [Passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/51255724690/job/158441205227) | [Passed](https://github.com/conz20/Brightdesk-Pages/actions/runs/51255724690/job/158441301307) |
| Brightdesk Sheets | `4c6114e2af3f976cc01bbbcfcf3fc38590e2538f` | [51177981412](https://github.com/conz20/Brightdesk-Sheets/actions/runs/51177981412) | [Passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/51177981412/job/158071189296) | [Passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/51177981412/job/158071189228) | [Passed](https://github.com/conz20/Brightdesk-Sheets/actions/runs/51177981412/job/158071189327) |
| Brightdesk Decks | `0cf85ce8c46f547a246befb3a84f30448a5b039d` | [51076205804](https://github.com/conz20/Brightdesk-Decks/actions/runs/51076205804) | [Passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/51076205804/job/157770069232) | [Passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/51076205804/job/157770069282) | [Passed](https://github.com/conz20/Brightdesk-Decks/actions/runs/51076205804/job/157770069145) |
| Brightdesk Notes | `84ba3faf7a426fe785c9fe964d29998bb95f5b06` | [51015621757](https://github.com/conz20/Brightdesk-Notes/actions/runs/51015621757) | [Passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/51015621757/job/157544993323) | [Passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/51015621757/job/157544993286) | [Passed](https://github.com/conz20/Brightdesk-Notes/actions/runs/51015621757/job/157544993408) |
| Brightdesk Database | `682270e0c56ad3c64439c49336da2f950b098717` | [51177988114](https://github.com/conz20/Brightdesk-Database/actions/runs/51177988114) | [Passed](https://github.com/conz20/Brightdesk-Database/actions/runs/51177988114/job/158069355614) | [Passed](https://github.com/conz20/Brightdesk-Database/actions/runs/51177988114/job/158069355635) | [Passed](https://github.com/conz20/Brightdesk-Database/actions/runs/51177988114/job/158069355663) |
| Brightdesk Forms | `c334a66a169fe26dca609e983932217a21623202` | [51076214614](https://github.com/conz20/Brightdesk-Forms/actions/runs/51076214614) | [Passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/51076214614/job/157994159979) | [Passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/51076214614/job/157994156893) | [Passed](https://github.com/conz20/Brightdesk-Forms/actions/runs/51076214614/job/157994255749) |
| Brightdesk Lists | `2f3b9daeea12ad42c506e4bc2fa6a1c851c1432a` | [50982474431](https://github.com/conz20/Brightdesk-Lists/actions/runs/50982474431) | [Passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/50982474431/job/157396251644) | [Passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/50982474431/job/157396251827) | [Passed](https://github.com/conz20/Brightdesk-Lists/actions/runs/50982474431/job/157396251654) |
| Brightdesk Planner | `6e3e860c97468996f0642094be5846b52f2ff33a` | [51191521529](https://github.com/conz20/Brightdesk-Planner/actions/runs/51191521529) | [Passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/51191521529/job/158237936674) | [Passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/51191521529/job/158237870318) | [Passed](https://github.com/conz20/Brightdesk-Planner/actions/runs/51191521529/job/158237873466) |
| Brightdesk To Do | `026cb9c1a2722f85a29489c5557fea00df13bb9a` | [51191524668](https://github.com/conz20/Brightdesk-To-Do/actions/runs/51191524668) | [Passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/51191524668/job/158112357881) | [Passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/51191524668/job/158112357724) | [Passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/51191524668/job/158112357723) |
| Brightdesk Workspace | `87b09cbd215ae182111c0fab6f77060b2cc13332` | [51191529101](https://github.com/conz20/Brightdesk-Workspace/actions/runs/51191529101) | [Passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/51191529101/job/158237949654) | [Passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/51191529101/job/158237886273) | [Passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/51191529101/job/158237938108) |

Operating systems used for every run above:

| Platform | OS version | Runner image |
| --- | --- | --- |
| Windows | Microsoft Windows Server 2025 10.0.26100 | windows-latest (version not printed in the job log) |
| macOS | macOS 26.7.3 | image macos-26-arm64, version 20261215.0569.1 |
| Linux | Ubuntu 26.04.1 | image ubuntu-26.04, version 20261214.36.1 |

Still outstanding for every product: the checks above on a real desktop computer with the network switched off. The OF-003, OF-004, OF-005, OF-007, OF-010, OF-011 and OF-012 cases have since run on the installed Windows and Linux builds; see [Offline cases on the installed programs — 30 December 2026](#offline-cases-on-the-installed-programs--30-december-2026).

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
| macOS | macOS 26.7.3 (image macos-26-arm64) | [Passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50971097990/job/157424341748) |
| Linux | Ubuntu 26.04.1 (image ubuntu-26.04) | [Passed](https://github.com/conz20/Brightdesk-Workspace/actions/runs/50971097990/job/157356424832) |

Still outstanding before Workspace can be **Verified**:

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
| macOS | macOS 26.7.3 (image macos-26-arm64) | [Passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/50970862650/job/157386510870) |
| Linux | Ubuntu 26.04.1 (image ubuntu-26.04) | [Passed](https://github.com/conz20/Brightdesk-To-Do/actions/runs/50970862650/job/157386513048) |

Still outstanding before To Do can be **Verified**:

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
- interrupted-save recovery (OF-005) on a real computer. On 30 December 2026 [Brightdesk-Pages #458](https://github.com/conz20/Brightdesk-Pages/pull/458) (merged as `5a6bf47c`) made every save and export to a file replace the old file only with a complete, flushed new one; `tests/interrupted-save.test.js` stops a save at four points and passed on Linux here and in CI;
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
