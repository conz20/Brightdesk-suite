# Open pull request report — 15 December 2026

Task 1 of `CHECKPOINT.md`. Made by Claude in an unattended cloud session using only the GitHub
REST API (read-only). **No PR was closed, merged, labelled or edited.** Closing anything needs
owner approval (checkpoint owner item 5).

## Coverage

**Verified:** 16 of the 29 repositories, 267 open PRs: suite, Notes, AI, Lists, Fonts,
Localization, Engine, Common-Libs, Common-Actions, Release-Tools, Services, Type-Preview,
Printing, Voice, Archives, Resource-Delivery.

**Blocked — not covered:** Pages, Sheets, Decks, Database, Forms, Planner, To-Do, Workspace,
Design-System, Developer-Tools, Extensions, Wiki, Assets. The scheduled task's GitHub access
does not include these 13 repositories (HTTP 403 "not enabled for this session"). The owner
can fix this by recreating the scheduled task from a claude.ai chat that has all 29 attached.

## Method

`tools/fetch_open_prs.sh` downloads each open PR and `compare/<base>...<head>` (commits ahead
and behind, changed files, full diff). `tools/classify_open_prs.py` then applies, in order:

1. **superseded** — the head has no commits beyond `main`, the title says superseded / do not
   merge, or it is an older Dependabot bump of a package with a newer bump open.
2. **duplicate** — a candidate pair (same branch family ignoring dates, or near-identical
   title with overlapping files) whose *added lines* are ≥ 60 % identical. The copy that is
   fewest commits behind `main` is kept.
3. **overlap** — same intent (same branch family or near-identical title) but materially
   different diffs. A person must pick one; the report does not guess.
4. **still-useful** — no duplicate evidence found. This is *not* a quality verdict; notes
   flag PRs more than 50 commits behind `main` or older than 30 days.

Known limits: title-only near-matches across different products (e.g. "Build the first
dedicated … workspace") are deliberately not treated as duplicates; overlap between PRs with
different titles and different branch names is not detected.

## Summary

| Repo | Open | Duplicate | Superseded | Overlap | Still-useful |
|---|---|---|---|---|---|
| suite | 68 | 0 | 2 | 2 | 64 |
| Notes | 56 | 1 | 0 | 0 | 55 |
| Lists | 31 | 2 | 0 | 0 | 29 |
| AI | 26 | 0 | 0 | 2 | 24 |
| Common-Libs | 16 | 0 | 0 | 2 | 14 |
| Engine | 13 | 0 | 0 | 0 | 13 |
| Voice | 10 | 1 | 0 | 0 | 9 |
| Release-Tools | 9 | 0 | 0 | 0 | 9 |
| Type-Preview | 8 | 0 | 0 | 0 | 8 |
| Fonts | 7 | 0 | 0 | 0 | 7 |
| Localization | 6 | 0 | 0 | 0 | 6 |
| Common-Actions | 5 | 0 | 0 | 0 | 5 |
| Services | 4 | 0 | 0 | 0 | 4 |
| Archives | 3 | 0 | 0 | 0 | 3 |
| Printing | 3 | 0 | 1 | 0 | 2 |
| Resource-Delivery | 2 | 0 | 0 | 0 | 2 |
| **Total** | **267** | **4** | **3** | **6** | **254** |

104 of the 267 open PRs are more than 30 days old (suite 41, Notes 19, Lists 16, AI 12).

## Owner decisions this report prepares (no action taken)

Close candidates for the owner to approve — each is mostly or wholly the same change as a PR that stays open:

| Repo | Close | Because |
|---|---|---|
| Lists | #21 | 70 % identical added lines with #47 (keep #47: 1 behind main vs 8 ahead) |
| Lists | #14 | same diff as #15 (84 % identical added lines) |
| Notes | #10 | same diff as #13 (69 %) |
| Voice | #44 | same diff as #47 (85 %) |
| Printing | #2 | title: "[Superseded by PR #6]" |
| suite | #156 | Electron 45.5.0 bump; #197 is the newer Electron bump |
| suite | #128 | title: "superseded … do not merge" |

Pairs that need a choice (queued as checkpoint tasks 3 and 4, plus one new item):

- **Common-Libs #31 / #32** — same one-file parser patch; #32 additionally adds a regression
  test, API docs and a THIRD_PARTY_NOTICES entry. Both 0 commits behind main.
- **suite #200 / #201** — same title. #200 is 22 commits ahead / 2 behind and touches 19
  suite files. #201 is 189 commits ahead and touches ~120 files, including all ten
  `Brightdesk-*/` product folders, so it carries far more than the Suite Home change.
- **AI #73 / #77** — two versions of the Project #4 event forwarder.

## Portfolio-wide PR families (same branch family open in 3+ repos)

These are one decision each, not dozens:

| Branch family | Open PRs | Where |
|---|---|---|
| `automation/project4-event-forwarder` | 17 | AI#73, AI#77, Archives#50, Common-Actions#17, Common-Libs#22, Engine#23, Fonts#15, Lists#40, Localization#18, Notes#60, Printing#13, Release-Tools#15, Resource-Delivery#10, Services#13, Type-Preview#14, Voice#50, suite#184 |
| `chore/portfolio-isolation-boundary` | 16 | AI#75, Archives#49, Common-Actions#16, Common-Libs#21, Engine#22, Fonts#14, Lists#39, Localization#17, Notes#59, Printing#12, Release-Tools#14, Resource-Delivery#9, Services#12, Type-Preview#13, Voice#46, suite#183 |
| `docs/portfolio-standard-sync` | 10 | AI#37, Common-Actions#7, Common-Libs#7, Engine#9, Lists#20, Localization#9, Notes#31, Release-Tools#3, Services#5, Type-Preview#3 |
| `security/brightdesk-policy-refresh` | 7 | Common-Actions#8, Common-Libs#9, Engine#12, Localization#10, Release-Tools#5, Services#6, Type-Preview#6 |
| `docs/separate-readme-security-policy` | 4 | AI#39, Common-Actions#9, Release-Tools#6, Type-Preview#7 |
| `feat/customer-help-link` | 3 | Lists#18, Notes#29, suite#111 |
| `docs/engineering-release-standard` | 3 | Lists#6, Notes#17, suite#77 |
| `feature/rust-foundation-adoption` | 3 | AI#16, Notes#9, suite#36 |
| `feature/rust-integration-foundation` | 3 | AI#15, Notes#8, suite#35 |

The `project4-event-forwarder` family (17 PRs) depends on owner item 3 (Project #4 token).

## Per-repository detail

### Brightdesk-AI — 26 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #77 | ci(project4): forward repository activity to the central monitor | **overlap** | same intent as #73 but different diff — pick one | 4/3 |
| #73 | ci(project4): forward repository activity to Project #4 | **overlap** | same intent as #77 but different diff — pick one | 2/4 |
| #81 | ci(ai): move routine validation to GitHub-hosted runners | **still-useful** | current | 15/3 |
| #79 | Clarify Project #4 deferred-item reporting | **still-useful** | current | 1/3 |
| #78 | docs(ai): add cross-repository release integrity guidance | **still-useful** | current | 19/3 |
| #75 | Enforce Brightdesk-only repository scope | **still-useful** | current | 1/4 |
| #74 | Enforce exact Brightdesk portfolio allowlist in Project #4 | **still-useful** | current | 22/4 |
| #72 | feat(project4): fill missing Priority values automatically | **still-useful** | current | 8/4 |
| #71 | docs: refresh Brightdesk-AI README and security status | **still-useful** | current | 12/4 |
| #67 | feat(project4): safely link public issues and pull requests | **still-useful** | current | 11/0 |
| #64 | feat: extend Project #4 with portfolio activity evidence | **still-useful** | current | 14/24 |
| #41 | chore: update stable toolchains and move CI to GitHub-hosted runners | **still-useful** | 76 commits behind main — needs rebase | 20/76 |
| #40 | feat: add GitHub-hosted portfolio and Project #4 monitor | **still-useful** | 81 commits behind main — needs rebase | 9/81 |
| #39 | fix: update the 29-repository auditor and protect AI documentation | **still-useful** | current | 509/24 |
| #37 | docs: add portfolio-aligned contributor instructions | **still-useful** | 84 commits behind main — needs rebase; 31 days old | 4/84 |
| #36 | ci: mint a short-lived read-only ecosystem audit token | **still-useful** | 31 days old | 15/29 |
| #35 | test: verify live Qwen embedding ranking through Rust | **still-useful** | 84 commits behind main — needs rebase; 38 days old | 13/84 |
| #33 | fix: audit the complete Brightdesk repository portfolio | **still-useful** | 84 commits behind main — needs rebase; 38 days old | 135/84 |
| #31 | Centralize private AI validation in Brightdesk-AI | **still-useful** | 84 commits behind main — needs rebase; 38 days old | 12/84 |
| #28 | feat: add safe cross-repository development proposal worker | **still-useful** | 84 commits behind main — needs rebase; 39 days old | 240/84 |
| #27 | fix(ai): refresh repository inventory and document code languages | **still-useful** | 84 commits behind main — needs rebase; 39 days old | 55/84 |
| #26 | docs: mirror approved Brightdesk design contract and correct parity audit | **still-useful** | 89 commits behind main — needs rebase; 40 days old | 12/89 |
| #25 | Teach private Brightdesk-AI the approved product design contract | **still-useful** | 95 commits behind main — needs rebase; 40 days old | 116/95 |
| #24 | Validate the current ten-app Rust integration revisions | **still-useful** | 95 commits behind main — needs rebase; 41 days old | 101/95 |
| #16 | Add isolated Rust foundation for private audit tooling | **still-useful** | 367 commits behind main — needs rebase; 42 days old | 5/367 |
| #15 | Document shared Rust integration foundation | **still-useful** | 367 commits behind main — needs rebase; 42 days old | 5/367 |

### Brightdesk-Archives — 3 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #51 | chore(inventory): reconcile 29-repository visibility snapshot | **still-useful** | current | 17/1 |
| #50 | ci(project4): forward repository activity to the central monitor | **still-useful** | current | 4/3 |
| #49 | Add Brightdesk-only repository scope instructions | **still-useful** | current | 1/3 |

### Brightdesk-Common-Actions — 5 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #17 | ci(project4): forward repository activity to the central monitor | **still-useful** | current | 4/2 |
| #16 | Add Brightdesk-only repository scope instructions | **still-useful** | current | 1/2 |
| #9 | docs: keep README separate from licensing and security | **still-useful** | current | 2/29 |
| #8 | security: refresh Brightdesk Common Actions security policy | **still-useful** | current | 5/29 |
| #7 | docs: add portfolio-aligned contributor instructions | **still-useful** | 31 days old | 3/32 |

### Brightdesk-Common-Libs — 16 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #32 | Fix conic gradients with angle colour-stop positions | **overlap** | same intent as #31 but different diff — pick one | 1/0 |
| #31 | Fix conic gradients with angle colour stops | **overlap** | same intent as #32 but different diff — pick one | 1/0 |
| #30 | Add portable safe filename helpers | **still-useful** | current | 7/1 |
| #29 | Add shared selection rectangle geometry helpers | **still-useful** | current | 7/1 |
| #28 | Add reusable audio gain and waveform display mappings | **still-useful** | current | 9/1 |
| #27 | Refresh bounded command history against current main | **still-useful** | current | 7/1 |
| #26 | Add shared RGB and HSV colour conversion helpers | **still-useful** | current | 9/1 |
| #25 | Add framework-neutral debounce helper | **still-useful** | current | 7/1 |
| #23 | feat(release): add Ed25519 signed-manifest verification contract | **still-useful** | current | 11/23 |
| #22 | ci(project4): forward repository activity to the central monitor | **still-useful** | current | 4/23 |
| #21 | Add Brightdesk-only repository scope instructions | **still-useful** | current | 1/23 |
| #14 | feat(common-libs): add desktop preferred-language detection | **still-useful** | current | 8/50 |
| #9 | security: refresh Brightdesk Common Libraries security policy | **still-useful** | 53 commits behind main — needs rebase | 5/53 |
| #8 | Add release-gated GitHub Packages npm distribution | **still-useful** | 56 commits behind main — needs rebase | 20/56 |
| #7 | docs: add portfolio-aligned contributor instructions | **still-useful** | 56 commits behind main — needs rebase; 31 days old | 3/56 |
| #5 | feat(common-libs): add native spelling compatibility adapter | **still-useful** | 56 commits behind main — needs rebase; 33 days old | 16/56 |

### Brightdesk-Engine — 13 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #27 | Add Brightdesk spreadsheet calculation engine adapter | **still-useful** | current | 67/1 |
| #26 | Refresh bounded aspect-fit planning against current main | **still-useful** | current | 5/1 |
| #23 | ci(project4): forward repository activity to the central monitor | **still-useful** | current | 4/7 |
| #22 | Add Brightdesk-only repository scope instructions | **still-useful** | current | 1/7 |
| #14 | docs: keep README separate from licensing and security | **still-useful** | current | 2/24 |
| #13 | docs(engine): correct current lockfile and licence gate | **still-useful** | current | 3/24 |
| #12 | security: refresh Brightdesk Engine security policy | **still-useful** | current | 8/24 |
| #11 | Update Engine toolchains to current stable releases | **still-useful** | current | 7/27 |
| #9 | docs: add portfolio-aligned contributor instructions | **still-useful** | 31 days old | 4/27 |
| #8 | fix(language-engine): accept uppercase dictionary extensions | **still-useful** | 31 days old | 5/27 |
| #7 | test(language-engine): cover world writing systems | **still-useful** | 32 days old | 1/27 |
| #6 | docs(engine): refresh merged spelling engine status and licence gate | **still-useful** | 33 days old | 6/27 |
| #3 | Add a shared Brightdesk audio core foundation | **still-useful** | 33 days old | 13/28 |

### Brightdesk-Fonts — 7 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #21 | Update the font catalogue test for Archivo, Geist Mono and Carter One | **still-useful** | current | 1/0 |
| #20 | docs(fonts): define online and offline font browsing | **still-useful** | current | 6/1 |
| #19 | docs(fonts): reconcile Aptos integration across all Brightdesk apps | **still-useful** | current | 62/1 |
| #18 | feat(fonts): preserve canonical family categories and collections | **still-useful** | current | 14/3 |
| #16 | docs: correct merged font-library PR status | **still-useful** | current | 1/34 |
| #15 | ci(project4): forward repository activity to the central monitor | **still-useful** | current | 5/1 |
| #14 | Enforce Brightdesk-only repository scope | **still-useful** | current | 1/34 |

### Brightdesk-Lists — 31 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #21 | Add shared offline font assets and licence notices | **duplicate** | same work as #47 (keep #47: fewest commits behind main) | 8/1 |
| #14 | refactor: adopt shared Brightdesk JSON storage | **duplicate** | same work as #15 (keep #15: fewest commits behind main) | 6/64 |
| #48 | Fix npm ci: sync package-lock.json with Electron 45.6.1 | **still-useful** | current | 1/0 |
| #47 | feat(lists): combine offline font library and saved font preferences | **still-useful** | current | 16/1 |
| #46 | feat(lists): adopt shared Common-Libs local JSON storage | **still-useful** | current | 5/1 |
| #45 | feat(lists): save list-wide font family preference | **still-useful** | current | 5/1 |
| #41 | fix(linux): synchronise canonical Brightdesk desktop identity | **still-useful** | current | 3/6 |
| #40 | ci(project4): forward repository activity to the central monitor | **still-useful** | current | 5/1 |
| #39 | Enforce Brightdesk-only repository scope | **still-useful** | current | 1/6 |
| #36 | docs: add Codex skill discovery for Brightdesk | **still-useful** | 56 commits behind main — needs rebase | 16/56 |
| #33 | docs: refresh canonical GitHub owner links | **still-useful** | 58 commits behind main — needs rebase | 1/58 |
| #32 | feat(lists): add local Brightdesk placeholder preview fallback | **still-useful** | 58 commits behind main — needs rebase | 2/58 |
| #31 | fix(branding): show the local Brightdesk mark and favicon | **still-useful** | 58 commits behind main — needs rebase | 33/58 |
| #29 | security: restrict dictionary installs to official Brightdesk packs | **still-useful** | 58 commits behind main — needs rebase | 5/58 |
| #28 | chore: align Lists with Node.js 26.14.0 and Rust 1.100.1 | **still-useful** | 58 commits behind main — needs rebase | 62/58 |
| #22 | ci: check for latest stable dependencies weekly | **still-useful** | 64 commits behind main — needs rebase | 1/64 |
| #20 | docs: align contributor instructions with Brightdesk portfolio standard | **still-useful** | 64 commits behind main — needs rebase; 31 days old | 9/64 |
| #19 | fix: align Lists filters with Active and Done options | **still-useful** | 64 commits behind main — needs rebase; 31 days old | 26/64 |
| #18 | feat: add customer Help link to Brightdesk Lists | **still-useful** | 64 commits behind main — needs rebase; 32 days old | 13/64 |
| #17 | Add shared local-first printing to Brightdesk Lists | **still-useful** | 64 commits behind main — needs rebase; 33 days old | 110/64 |
| #15 | feat: use pinned offline Common-Libs JSON storage | **still-useful** | 64 commits behind main — needs rebase; 33 days old | 6/64 |
| #11 | fix: make cross-platform installer smoke tests safer | **still-useful** | 66 commits behind main — needs rebase; 34 days old | 10/66 |
| #10 | Keep Lists navigation slim and fully labelled | **still-useful** | 66 commits behind main — needs rebase; 37 days old | 12/66 |
| #9 | Give Brightdesk Lists its own focused workspace | **still-useful** | 66 commits behind main — needs rebase; 37 days old | 33/66 |
| #8 | fix: restrict product internet access to official updates | **still-useful** | 38 days old | 47/1 |
| #7 | ci: move product quality checks to GitHub-hosted Ubuntu | **still-useful** | 58 commits behind main — needs rebase; 39 days old | 4/58 |
| #6 | docs: add Lists engineering and release standard | **still-useful** | 66 commits behind main — needs rebase; 39 days old | 2/66 |
| #5 | style: align product shell with approved Brightdesk design | **still-useful** | 67 commits behind main — needs rebase; 40 days old | 8/67 |
| #4 | chore: classify Rust in GitHub language statistics | **still-useful** | 73 commits behind main — needs rebase; 40 days old | 1/73 |
| #3 | Align Brightdesk Lists UI with the approved design contract | **still-useful** | 73 commits behind main — needs rebase; 40 days old | 14/73 |
| #2 | Fix Rust workflow validation and product-specific AppImage naming | **still-useful** | 85 commits behind main — needs rebase; 41 days old | 3/85 |

### Brightdesk-Localization — 6 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #18 | ci(project4): forward repository activity to the central monitor | **still-useful** | current | 4/3 |
| #17 | Add Brightdesk-only repository scope instructions | **still-useful** | current | 1/3 |
| #11 | docs: keep README separate from licensing and security | **still-useful** | current | 2/15 |
| #10 | security: refresh Brightdesk Localization policy and pack controls | **still-useful** | current | 5/15 |
| #9 | docs: add portfolio-aligned contributor instructions | **still-useful** | 31 days old | 5/18 |
| #1 | docs: define Brightdesk-Localization scope and ecosystem links | **still-useful** | 38 days old | 1/25 |

### Brightdesk-Notes — 56 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #10 | Integrate Brightdesk Rust engine through Node-API | **duplicate** | same work as #13 (keep #13: fewest commits behind main) | 32/72 |
| #91 | Move Notes to electron-builder 26.18.1 (portfolio baseline) | **still-useful** | current | 1/0 |
| #90 | Fix the always-failing Notes page-tree test | **still-useful** | current | 1/0 |
| #89 | Align Notes with the portfolio Node.js 26.14.0 baseline | **still-useful** | current | 1/0 |
| #88 | feat(notes): filter pages by tag | **still-useful** | current | 15/0 |
| #87 | feat(notes): add pinned-page quick access | **still-useful** | current | 15/0 |
| #86 | feat(notes): reorder notebooks and sections | **still-useful** | 561 commits behind main — needs rebase | 17/561 |
| #85 | feat(notes): add local ink restyling foundation | **still-useful** | current | 6/0 |
| #84 | feat(notes): add dashed flowchart connectors | **still-useful** | current | 9/0 |
| #83 | fix(notes): search attachments on matching pages | **still-useful** | current | 2/0 |
| #82 | feat(notes): add manual-operation flowchart nodes | **still-useful** | current | 14/0 |
| #81 | fix(notes): align flowchart connectors to node shapes | **still-useful** | current | 3/0 |
| #80 | feat(notes): add hexagonal flowchart preparation nodes | **still-useful** | current | 5/0 |
| #79 | fix(ci): correct README freshness workflow YAML | **still-useful** | current | 1/1 |
| #78 | feat(notes): add D-shaped flowchart delay nodes | **still-useful** | current | 4/0 |
| #77 | feat(notes): add flowchart predefined process nodes | **still-useful** | current | 4/0 |
| #76 | feat(notes): add flowchart database storage nodes | **still-useful** | current | 4/0 |
| #75 | feat(notes): add flowchart document nodes | **still-useful** | current | 3/0 |
| #74 | feat(notes): add flowchart input and output nodes | **still-useful** | current | 4/0 |
| #73 | feat(notes): add flowchart start and end nodes | **still-useful** | current | 3/0 |
| #72 | feat(notes): add diamond flowchart decision nodes | **still-useful** | current | 7/0 |
| #71 | feat(notes): add labelled flowchart connections | **still-useful** | current | 3/45 |
| #70 | feat(notes): add offline interactive checklists | **still-useful** | current | 26/14 |
| #69 | Draft: Add local Recently deleted recovery | **still-useful** | 524 commits behind main — needs rebase | 87/524 |
| #68 | build(deps-dev): bump electron from 45.6.1 to 45.7.0 | **still-useful** | current | 1/3 |
| #67 | build(deps): bump mammoth from 1.12.2 to 1.13.1 | **still-useful** | current | 1/3 |
| #66 | Source intake: preserve portable Noteriv note utilities | **still-useful** | current | 13/11 |
| #63 | Add rich-text writing and notebook tools to Brightdesk Notes | **still-useful** | current | 120/12 |
| #62 | feat(notes): add offline notebooks, drawing, attachments and version history | **still-useful** | current | 1558/1 |
| #60 | ci(project4): forward repository activity to the central monitor | **still-useful** | current | 5/1 |
| #59 | Enforce Brightdesk-only repository scope | **still-useful** | current | 1/12 |
| #53 | docs: add Codex skill discovery for Brightdesk | **still-useful** | current | 15/26 |
| #51 | chore: update Notes to latest stable toolchains | **still-useful** | current | 75/27 |
| #48 | feat(notes): add local Brightdesk placeholder preview fallback | **still-useful** | current | 2/27 |
| #47 | fix: consolidate Notes branding, navigation and hosted CI | **still-useful** | current | 58/27 |
| #44 | docs: separate product README from licence and security policy | **still-useful** | current | 2/27 |
| #38 | Add shared offline fonts and local Aptos compatibility | **still-useful** | current | 107/0 |
| #34 | build(deps): bump fast-xml-parser from 5.11.2 to 5.12.1 | **still-useful** | current | 1/12 |
| #31 | docs: align contributor instructions with Brightdesk portfolio standard | **still-useful** | 31 days old | 10/33 |
| #30 | test: run all discovered regression tests | **still-useful** | 32 days old | 2/37 |
| #29 | feat: add customer Help link to Brightdesk Notes | **still-useful** | 32 days old | 9/37 |
| #28 | Add shared local-first printing to Brightdesk Notes | **still-useful** | 33 days old | 102/33 |
| #20 | Give Brightdesk Notes its own focused workspace | **still-useful** | 37 days old | 38/41 |
| #17 | docs: add Notes engineering and release standard | **still-useful** | 39 days old | 2/41 |
| #16 | style: align product shell with approved Brightdesk design | **still-useful** | 40 days old | 8/45 |
| #15 | feat: extract dedicated Notes content service | **still-useful** | 52 commits behind main — needs rebase; 40 days old | 14/52 |
| #14 | Align Brightdesk Notes UI with the approved design contract | **still-useful** | 52 commits behind main — needs rebase; 40 days old | 10/52 |
| #13 | feat: integrate Brightdesk Rust Node-API engine | **still-useful** | 40 days old | 10/27 |
| #11 | Disable implicit release publishing in product packages | **still-useful** | 72 commits behind main — needs rebase; 42 days old | 5/72 |
| #9 | Add additive Rust foundation | **still-useful** | 72 commits behind main — needs rebase; 42 days old | 6/72 |
| #8 | Document shared Rust integration foundation | **still-useful** | 72 commits behind main — needs rebase; 42 days old | 2/72 |
| #5 | build(deps): bump actions/upload-artifact from 4.6.2 to 7.0.2 | **still-useful** | 73 commits behind main — needs rebase; 43 days old | 1/73 |
| #4 | build(deps): bump softprops/action-gh-release from 2.6.2 to 3.0.3 | **still-useful** | 73 commits behind main — needs rebase; 43 days old | 1/73 |
| #3 | build(deps): bump actions/checkout from 4 to 7 | **still-useful** | 43 days old | 1/40 |
| #2 | build(deps): bump actions/setup-node from 4.4.0 to 7.1.0 | **still-useful** | 43 days old | 1/40 |
| #1 | build(deps): bump actions/download-artifact from 4.3.0 to 8.0.2 | **still-useful** | 73 commits behind main — needs rebase; 43 days old | 1/73 |

### Brightdesk-Printing — 3 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #2 | [Superseded by PR #6] Universal macOS printer helper and Windows discovery hardening | **superseded** | title marks it superseded / do-not-merge | 215/89 |
| #13 | ci(project4): forward repository activity to the central monitor | **still-useful** | current | 4/3 |
| #12 | Enforce Brightdesk-only repository scope | **still-useful** | current | 1/3 |

### Brightdesk-Release-Tools — 9 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #17 | Require signed minimum OS versions in release manifests | **still-useful** | current | 4/3 |
| #16 | feat(release): sign verified release manifests with Ed25519 | **still-useful** | current | 57/3 |
| #15 | ci(project4): forward repository activity to the central monitor | **still-useful** | current | 4/3 |
| #14 | Add Brightdesk-only repository scope instructions | **still-useful** | current | 1/3 |
| #10 | chore: upgrade Release Tools to Node.js 26.14.0 LTS | **still-useful** | current | 5/48 |
| #6 | docs: keep README separate from licensing and security | **still-useful** | 52 commits behind main — needs rebase | 2/52 |
| #5 | security: refresh Brightdesk Release Tools security policy | **still-useful** | 52 commits behind main — needs rebase | 6/52 |
| #4 | docs: refresh release-tools README evidence and branch policy | **still-useful** | 55 commits behind main — needs rebase | 3/55 |
| #3 | docs: add portfolio-aligned contributor instructions | **still-useful** | 55 commits behind main — needs rebase; 31 days old | 4/55 |

### Brightdesk-Resource-Delivery — 2 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #10 | ci(project4): forward repository activity to the central monitor | **still-useful** | current | 4/3 |
| #9 | Add Brightdesk-only repository scope instructions | **still-useful** | current | 1/3 |

### Brightdesk-Services — 4 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #13 | ci(project4): forward repository activity to the central monitor | **still-useful** | current | 4/2 |
| #12 | Add Brightdesk-only repository scope instructions | **still-useful** | current | 1/2 |
| #6 | security: define Brightdesk Services experimental security boundary | **still-useful** | current | 5/9 |
| #5 | docs: add portfolio-aligned contributor instructions | **still-useful** | 31 days old | 4/12 |

### Brightdesk-Type-Preview — 8 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #16 | fix(type-preview): classify installed Aptos families as system fonts | **still-useful** | current | 12/1 |
| #15 | feat(type-preview): preserve font category and collection metadata | **still-useful** | current | 11/1 |
| #14 | ci(project4): forward repository activity to the central monitor | **still-useful** | current | 4/8 |
| #13 | Add Brightdesk-only repository scope instructions | **still-useful** | current | 1/8 |
| #7 | docs: keep README separate from licensing and security | **still-useful** | current | 4/24 |
| #6 | security: protect Brightdesk Type Preview local-only boundary | **still-useful** | current | 6/24 |
| #4 | Verify Inter font catalogue handoff in Type Preview | **still-useful** | current | 2/27 |
| #3 | docs: add portfolio-aligned contributor instructions | **still-useful** | 31 days old | 4/27 |

### Brightdesk-Voice — 10 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #44 | feat(voice): connect single dictation button to session lifecycle | **duplicate** | same work as #47 (keep #47: fewest commits behind main) | 132/21 |
| #50 | ci(project4): forward repository activity to the central monitor | **still-useful** | current | 4/3 |
| #49 | docs(voice): specify spoken-language detection and per-product settings | **still-useful** | current | 3/0 |
| #47 | feat(voice): restack one-button dictation session and noise prototype | **still-useful** | current | 44/0 |
| #46 | Enforce Brightdesk-only repository scope | **still-useful** | current | 1/3 |
| #42 | feat(audio): integrate CPAL microphone adapter and callback safeguards | **still-useful** | current | 149/3 |
| #40 | feat(voice): consolidate language selection and model-pack security | **still-useful** | current | 242/3 |
| #37 | feat(language): consolidate first-install language selection and inventory | **still-useful** | current | 97/14 |
| #30 | feat(audio): add CPAL 0.18.2 microphone capture adapter | **still-useful** | 31 days old | 118/14 |
| #28 | fix(security): consolidate portable model-pack and numeric validation | **still-useful** | 32 days old | 42/14 |

### Brightdesk-suite — 68 open

| PR | Title | Class | Evidence | Ahead/behind main |
|---|---|---|---|---|
| #156 | chore(deps-dev): bump electron from 45.2.1 to 45.5.0 | **superseded** | older bump of `electron`; newer #197 open | 2/84 |
| #128 | docs: superseded 28-repository inventory snapshot — do not merge | **superseded** | title marks it superseded / do-not-merge | 1/131 |
| #201 | design: align Suite Home with approved 238 px layout | **overlap** | same intent as #200 but different diff — pick one | 189/0 |
| #200 | fix: align Suite Home with approved 238 px layout | **overlap** | same intent as #201 but different diff — pick one | 22/2 |
| #205 | docs(ops): autonomous operations record (assessment, runbook, checkpoint) | **still-useful** | current | 1/0 |
| #203 | security: backport glob 7 absolute-ignore fix | **still-useful** | current | 26/2 |
| #199 | feat(suite): vendor pinned Type Preview system-font contract | **still-useful** | current | 76/2 |
| #197 | build(deps-dev): bump electron in / | **still-useful** | 53 commits behind main — needs rebase | 1/53 |
| #196 | build(deps-dev): bump vite in / | **still-useful** | 53 commits behind main — needs rebase | 1/53 |
| #195 | build(deps-dev): bump jsdom in / | **still-useful** | 53 commits behind main — needs rebase | 1/53 |
| #194 | build(deps): bump mammoth in / | **still-useful** | 53 commits behind main — needs rebase | 1/53 |
| #193 | build(deps): bump napi-derive in /Brightdesk-Database/rust | **still-useful** | 53 commits behind main — needs rebase | 1/53 |
| #192 | build(deps): bump napi in /Brightdesk-Database/rust | **still-useful** | 53 commits behind main — needs rebase | 1/53 |
| #191 | build(deps): bump dtolnay/rust-toolchain from 683b588c487a69d01f6c6ddf40f036ff682cc2c8 to  | **still-useful** | 53 commits behind main — needs rebase | 1/53 |
| #190 | Document reusable Microsoft and open-source sources for all ten Brightdesk products | **still-useful** | 56 commits behind main — needs rebase | 3/56 |
| #185 | feat(release): add trusted Ed25519 release manifest validation | **still-useful** | 56 commits behind main — needs rebase | 329/56 |
| #184 | ci(project4): forward repository activity to the central monitor | **still-useful** | current | 5/2 |
| #183 | Enforce Brightdesk-only repository scope | **still-useful** | 56 commits behind main — needs rebase | 1/56 |
| #173 | feat(suite): add shared first-run dictation language preferences | **still-useful** | current | 37/0 |
| #172 | feat(suite): expose OS language preferences for dictation setup | **still-useful** | 78 commits behind main — needs rebase | 7/78 |
| #169 | chore: refresh third-party licence notices | **still-useful** | 81 commits behind main — needs rebase | 1/81 |
| #167 | chore: update all Brightdesk products to current Node.js, Rust and Electron releases | **still-useful** | 82 commits behind main — needs rebase | 43/82 |
| #162 | test: validate HTML entry points for all ten products | **still-useful** | 82 commits behind main — needs rebase | 2/82 |
| #161 | chore(rust): group pinned napi-rs dependency updates | **still-useful** | 82 commits behind main — needs rebase | 4/82 |
| #154 | chore(deps): bump fast-xml-parser from 5.11.2 to 5.12.1 | **still-useful** | 84 commits behind main — needs rebase | 1/84 |
| #123 | security: disable third-party dictionary downloads in Suite runtime | **still-useful** | 134 commits behind main — needs rebase | 16/134 |
| #121 | Integrate shared offline fonts across Brightdesk applications | **still-useful** | 134 commits behind main — needs rebase | 40/134 |
| #118 | Validate complete screenshot evidence provenance | **still-useful** | 134 commits behind main — needs rebase; 31 days old | 8/134 |
| #117 | fix(ci): include Voice in private macOS runner setup | **still-useful** | 134 commits behind main — needs rebase; 31 days old | 6/134 |
| #115 | fix: align Suite Lists filters with Active and Done options | **still-useful** | 142 commits behind main — needs rebase; 31 days old | 3/142 |
| #114 | feat: capture real Suite and product workspace screenshots | **still-useful** | 142 commits behind main — needs rebase; 31 days old | 29/142 |
| #113 | chore: add safe macOS setup for ten product CI runners | **still-useful** | 142 commits behind main — needs rebase; 32 days old | 66/142 |
| #112 | fix: include verified product installers in platform bundles | **still-useful** | 142 commits behind main — needs rebase; 32 days old | 19/142 |
| #111 | feat: add customer Help link to Brightdesk Office Suite | **still-useful** | 142 commits behind main — needs rebase; 32 days old | 19/142 |
| #110 | Connect the shared Brightdesk Printing foundation to all ten products | **still-useful** | 142 commits behind main — needs rebase; 33 days old | 234/142 |
| #107 | Define Microsoft product parity and independent application launching | **still-useful** | 299 commits behind main — needs rebase; 33 days old | 2/299 |
| #104 | build(deps-dev): bump typescript from 5.9.3 to 7.0.2 | **still-useful** | 303 commits behind main — needs rebase; 37 days old | 1/303 |
| #97 | design: compact readable Suite navigation | **still-useful** | 303 commits behind main — needs rebase; 37 days old | 50/303 |
| #96 | fix: preserve Brightdesk user data during uninstall | **still-useful** | 303 commits behind main — needs rebase; 38 days old | 1/303 |
| #95 | fix: keep dictionary catalogue installs offline | **still-useful** | 303 commits behind main — needs rebase; 38 days old | 14/303 |
| #94 | docs: add planned Brightdesk Services workstream | **still-useful** | 303 commits behind main — needs rebase; 38 days old | 15/303 |
| #82 | fix(suite): distinguish workspace selection from native uninstall | **still-useful** | 308 commits behind main — needs rebase; 39 days old | 15/308 |
| #80 | test(updates): verify all ten products in Suite update settings | **still-useful** | 308 commits behind main — needs rebase; 39 days old | 3/308 |
| #78 | build: verify Suite and ten product installers across platforms | **still-useful** | 303 commits behind main — needs rebase; 39 days old | 87/303 |
| #77 | docs: establish engineering, release and version compatibility standard | **still-useful** | 78 commits behind main — needs rebase; 39 days old | 27/78 |
| #71 | docs: add unified three-reference suite design board | **still-useful** | 479 commits behind main — needs rebase; 39 days old | 4/479 |
| #65 | chore: classify Rust in GitHub language statistics | **still-useful** | 523 commits behind main — needs rebase; 40 days old | 1/523 |
| #60 | Draft: integrate all ten Brightdesk products and align suite experience | **still-useful** | 479 commits behind main — needs rebase; 40 days old | 152/479 |
| #59 | docs: define real-time collaboration architecture and Rust rollout for all ten products | **still-useful** | 523 commits behind main — needs rebase; 40 days old | 3/523 |
| #56 | Polish the top-right Settings cogwheel | **still-useful** | 302 commits behind main — needs rebase; 40 days old | 6/302 |
| #50 | Consolidate Suite PR checks on the self-hosted quality gate | **still-useful** | 547 commits behind main — needs rebase; 41 days old | 1/547 |
| #48 | Document concept preview and remove misleading legacy mockup | **still-useful** | 547 commits behind main — needs rebase; 41 days old | 1/547 |
| #44 | fix(pages): guard Focus Mode against an out-of-scope reference | **still-useful** | 702 commits behind main — needs rebase; 41 days old | 3/702 |
| #43 | Fix Focus Mode and restore product repository generation | **still-useful** | 721 commits behind main — needs rebase; 41 days old | 60/721 |
| #41 | feat(ai): connect local Qwen to the shared provider contract | **still-useful** | 41 days old | 14/0 |
| #39 | Consolidate the Suite PR quality gate | **still-useful** | 790 commits behind main — needs rebase; 42 days old | 5/790 |
| #36 | Add additive Rust foundation | **still-useful** | 790 commits behind main — needs rebase; 42 days old | 27/790 |
| #35 | Document shared Rust integration foundation | **still-useful** | 790 commits behind main — needs rebase; 42 days old | 2/790 |
| #25 | Add Brightdesk AI maintenance foundation | **still-useful** | 882 commits behind main — needs rebase; 42 days old | 30/882 |
| #22 | Refine Brightdesk app centre, update flow and product experience research | **still-useful** | 42 days old | 135/0 |
| #21 | Build a complete selective-install Brightdesk suite launcher | **still-useful** | 42 days old | 102/1 |
| #19 | Add clean-room launcher, installer and Rust engineering foundations | **still-useful** | 889 commits behind main — needs rebase; 43 days old | 40/889 |
| #15 | Prepare Brightdesk desktop installers and downloads for all ten products | **still-useful** | 889 commits behind main — needs rebase; 44 days old | 260/889 |
| #10 | Build the first dedicated Brightdesk Workspace app | **still-useful** | 894 commits behind main — needs rebase; 44 days old | 17/894 |
| #9 | Build the first dedicated Brightdesk Database workspace | **still-useful** | 894 commits behind main — needs rebase; 44 days old | 11/894 |
| #8 | Build the first dedicated Brightdesk Planner workspace | **still-useful** | 894 commits behind main — needs rebase; 44 days old | 12/894 |
| #7 | Build the first dedicated Brightdesk Forms workspace | **still-useful** | 894 commits behind main — needs rebase; 44 days old | 15/894 |
| #6 | Build the first dedicated Brightdesk Lists workspace | **still-useful** | 61 commits behind main — needs rebase; 44 days old | 10/61 |

