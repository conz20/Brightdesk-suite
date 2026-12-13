# Brightdesk Evaluation Brief: Artcraft v0.41.1

> **Status:** Living evaluation — selected ArtCraft v0.41.1 source files, licence notices and Brightdesk destinations have been inspected through the repository-wide reuse pass and follow-up code review. This is not a claim that every file in the upstream tree has been audited. Current per-repository upload and review status is tracked in [the transfer ledger](artcraft-v0.41.1-transfer-ledger.md).
>
> **Target:** `conz20/Brightdesk-suite`
>
> **Path:** `docs/brightdesk/artcraft-v0.41.1-evaluation.md`
>
> **Branch:** `main`
>
> This document is a living evaluation record. It separates facts verified from the supplied archive inventory, facts verified from Brightdesk's current repository, owner-supplied Brightdesk requirements, and Artcraft implementation details that remain unverified.

## 1. Purpose and ground-truth rules

This document evaluates whether selected ideas, patterns, schemas, UI components, or code from `artcraft-artcraft-v0.41.1.zip` can help Brightdesk's own products.

The archive material currently supplied describes directory paths and byte sizes. It does **not** include the contents of Artcraft's individual source files. Therefore:

- The archive metadata and listed paths below are recorded as supplied.
- File names and directory names are evidence that those entries were present in the listing; they do not prove how the code works.
- Do not claim to have inspected Artcraft implementation, runtime behavior, endpoint URLs/contracts, SQL schema, authentication/cookie handling, dependency compatibility, licence obligations, or provider terms until the relevant file has been read.
- Keep unverified claims marked **[UNVERIFIED — inspect file]**.
- Do not copy code, assets, fonts, schemas, or workflows into Brightdesk until provenance, licence obligations, dependencies, security, platform compatibility, and product fit have been assessed.
- Never describe an Artcraft feature as a Brightdesk feature merely because a similarly named file or subsystem exists.

## 2. Archive snapshot

| Item | Supplied value |
| --- | --- |
| Archive | `artcraft-artcraft-v0.41.1.zip` |
| Compressed size | 38,559,847 bytes (~38.56 MB) |
| Uncompressed size | 53,746,540 bytes (~53.75 MB) |
| Total entries | 7,321 (directories and files combined) |
| Top-level directory | `artcraft-artcraft-v0.41.1/` |
| Material currently available | Directory/file listing and entry byte sizes only |

**Archive-content status:** [UNVERIFIED — inspect file] The source files, archive Git history (if any), build environment, runtime behavior, and full legal contents have not been inspected in this evaluation.

## 3. Structural inventory supplied for Artcraft v0.41.1

The following inventory preserves the paths and classifications in the supplied listing. Descriptive comments such as “likely lint configuration” are hypotheses, not verified findings.

### A. Workspace root, build configuration, SQL, documentation and legal files

**Rust workspace and build configuration**
- `Cargo.toml` (5,444 bytes)
- `Cargo.lock` (283,390 bytes)
- `Cranky.toml` (2,726 bytes) — purpose [UNVERIFIED — inspect file]
- `.config/hakari.toml` (266 bytes) — purpose [UNVERIFIED — inspect file]
- `.gitattributes` (349 bytes)
- `.gitignore` (2,061 bytes)

**SQLx cache and database migrations**
- `.sqlx/` containing cached SQLx query JSON files, including examples beginning `query-13d435d8f681b73e4080748dcef0579e246e41049af67e1bd79ffc06aa6ba974.json` and `query-f83018ec5493982659a56576296914f937bb4e75db3a522eb4bda486d5caa402.json`
- `_database/sql/artcraft_migrations/20250708000000_create_tasks_table.sql` (4,511 bytes)

**Documentation and agent guidance**
- `README.md` (15,295 bytes)
- `ROADMAP.md` (1,423 bytes)
- `AGENTS.md` (6,934 bytes)
- `CLAUDE.md` (11 bytes)
- `_docs/artcraft_omni_api.md` (24,378 bytes)
- `_docs/dev_setup.md` (4,240 bytes)

**Licensing and notices**
- `LICENSE-APACHE` (10,174 bytes)
- `LICENSE-MIT` (1,100 bytes)
- `NOTICE` (2,996 bytes)

### B. Coding rules, analysis and CI/CD

**Agent and engineering rules**
- `.claude/rules/api-conventions.md` (3,108 bytes)
- `.claude/rules/code-style.md` (4,991 bytes)
- `.claude/rules/testing.md` (3,631 bytes)
- `.coderabbit.yaml` (229 bytes)

**GitHub Actions workflows**
- `.github/workflows/artcraft-linux-publish.yml` (7,996 bytes)
- `.github/workflows/artcraft-macos-publish.yml` (10,905 bytes)
- `.github/workflows/artcraft-windows-publish.yml` (3,453 bytes)
- `.github/workflows/freebsd.yml` (986 bytes)
- `.github/workflows/house-rules.yml` (508 bytes)
- `.github/workflows/packaging-lint.yml` (772 bytes)
- `.github/workflows/sonarcloud.yml` (572 bytes)

Workflow behavior, permissions, secrets, build targets and publication destinations: [UNVERIFIED — inspect file].

### C. Native desktop application: `artcraft-native/`

**Crate, documentation and core modules**
- `artcraft-native/Cargo.toml` (1,868 bytes)
- `artcraft-native/README.md` (8,464 bytes)
- `artcraft-native/src/main.rs` (1,466 bytes)
- `artcraft-native/src/app.rs` (39,243 bytes)
- `artcraft-native/src/models.rs` (32,579 bytes)
- `artcraft-native/src/shell.rs` (18,206 bytes)
- `artcraft-native/src/theme.rs` (8,299 bytes)

**Bundled fonts and accompanying OFL files**
- `artcraft-native/assets/fonts/Archivo-Variable.ttf` (658,596 bytes)
- `artcraft-native/assets/fonts/OFL-Archivo.txt` (4,388 bytes)
- `artcraft-native/assets/fonts/GeistMono-Variable.ttf` (171,948 bytes)
- `artcraft-native/assets/fonts/OFL-GeistMono.txt` (4,387 bytes)
- `artcraft-native/assets/fonts/Inter-Variable.ttf` (876,576 bytes)
- `artcraft-native/assets/fonts/OFL-Inter.txt` (4,380 bytes)

Font licence terms and redistribution obligations: [UNVERIFIED — inspect file].

**Backend and provider-related modules**
- `artcraft-native/src/backend/mod.rs` (40,493 bytes)
- `artcraft-native/src/backend/audio.rs` (11,909 bytes)
- `artcraft-native/src/backend/media_cache.rs` (8,864 bytes)
- `artcraft-native/src/backend/session.rs` (4,805 bytes)
- `artcraft-native/src/backend/video.rs` (16,406 bytes)
- `artcraft-native/src/backend/wire.rs` (10,441 bytes)
- `artcraft-native/src/backend/providers/mod.rs` (4,286 bytes)
- `artcraft-native/src/backend/providers/accounts.rs` (3,521 bytes)
- `artcraft-native/src/backend/providers/jobs.rs` (4,416 bytes)
- `artcraft-native/src/backend/providers/submit.rs` (11,858 bytes)
- `artcraft-native/src/backend/providers/worker.rs` (15,152 bytes)

**UI layers**
- `feed/`: `grid.rs` (31,012 bytes), `mod.rs` (44 bytes), `store.rs` (17,441 bytes), `types.rs` (3,660 bytes)
- `overlays/`: `account.rs` (9,640 bytes), `characters.rs` (17,754 bytes), `library_picker.rs` (8,326 bytes), `lightbox.rs` (14,700 bytes), `mod.rs` (98 bytes), `providers.rs` (10,870 bytes)
- `pages/`: `common.rs` (15,772 bytes), `create_audio.rs` (38,252 bytes), `create_image.rs` (14,619 bytes), `create_video.rs` (29,291 bytes), `mod.rs` (114 bytes), `other.rs` (7,035 bytes), `toolbar.rs` (2,805 bytes)
- `prompt_box/`: `deck.rs` (23,227 bytes), `editor.rs` (18,701 bytes), `mod.rs` (16,400 bytes), `model_selector.rs` (11,429 bytes), `pickers.rs` (5,237 bytes), `refs.rs` (5,401 bytes), `ui_tests.rs` (5,581 bytes)
- `ui/`: `creator_icons.rs` (3,363 bytes), `icons.rs` (15,453 bytes), `mod.rs` (104 bytes), `toast.rs` (3,988 bytes), `waveform.rs` (8,944 bytes), `widgets.rs` (16,783 bytes), `window.rs` (6,333 bytes)

UI behavior, framework details, accessibility, and suitability for Brightdesk: [UNVERIFIED — inspect file].

### D. API schema crate: `crates/api_clients/artcraft/artcraft_api_defs/`

**Crate files**
- `AGENTS.md` (787 bytes)
- `Cargo.toml` (532 bytes)
- `src/lib.rs` (435 bytes)

**Account, sessions, billing, assets and workspace-related module groups**
- `analytics/`
- `api_keys/`
- `characters/`
- `common/responses/`
- `credits/`
- `folders/` (`common`, `folder`, `media_files`, `subfolder`)
- `jobs/`
- `mcp_sessions/` (`common`, create, delete, list, refresh, revoke)
- `media_file/`: `delete_media_file.rs`, `job/list_media_files_by_job.rs`, `list/by_type/` (`list_session_common.rs`, `list_session_mesh_media_files.rs`, `list_session_splat_media_files.rs`), `list_batch_generated_media_files.rs`, `list_session_project_media_files.rs`, and project uploaders for `editor_2d`, `mood_board`, `scene_3d`, and `video_timeline` (new and updated upload variants)
- `prompts/`
- `stripe_artcraft/` (checkout, credits-pack, subscription and customer-portal actions)
- `subscriptions/`
- `tags/` (add, bulk add/list/set, clear, delete, list, rename and set operations)
- `user_referral_codes/`
- `users/`
- `utils/`
- `video_info/`
- `web_referrals/`

**Generation, cost-estimation, Omni API and Omni Gen module groups**
- `generate/cost_estimate/`: `estimate_image_cost.rs`, `estimate_splat_cost.rs`, `estimate_video_cost.rs`
- `generate/image/`: angle, background removal, edit, inpaint, multi-function and text generation modules
- `generate/object/`: `generate_hunyuan_2_0_image_to_3d.rs`, `generate_hunyuan_2_1_image_to_3d.rs`, `hunyuan3d_v3_multi_function_object_gen.rs`
- `generate/splat/`: WorldLabs Marble mini and plus generation modules
- `generate/video/`: edit, image-to-video and multi-function modules
- `internal/minimax_jobs/`
- `omni_api/`: image/video generation requests, job-status requests and audio/image/video uploads
- `omni_gen/`: cost, generation response and model modules for audio, image, mesh, splat and video

Model/provider names present in the listed paths include Flux, Qwen, Gemini, GPT Image, Seedream, Veo, Kling, Seedance, Sora, Beeble, Hunyuan, WorldLabs Marble, Minimax and Nano Banana. Actual provider support, availability, terms and request behavior: [UNVERIFIED — inspect file].

**Moderation module groups**
- `alerts/`
- `debug_logs/`
- `jobs/`
- `top_spenders/`
- `user/`
- `user_daily_spends/`
- `user_referrals/`
- `user_spend_events/`
- `user_spend_summaries/`
- `user_stripe_data/`
- `wallet_ledger_entries/`
- `wallets/`

### E. API client crate: `crates/api_clients/artcraft/artcraft_client/`

**Crate files**
- `AGENTS.md` (1,489 bytes)
- `Cargo.toml` (1,130 bytes)

**Credentials and cookies**
- `src/credentials/mod.rs`
- `src/credentials/parse_multi_cookie_header.rs`
- `src/credentials/storyteller_avt_cookie.rs`
- `src/credentials/storyteller_credential_set.rs`
- `src/credentials/storyteller_session_cookie.rs`

**Generation enums**
- `src/datatypes/common_enums/generation/api_client_aspect_ratio.rs`
- `api_client_bitrate.rs`
- `api_client_generation_provider.rs`
- `api_client_image_model.rs`
- `api_client_model_creator.rs`
- `api_client_quality.rs`
- `api_client_resolution.rs`
- `api_client_video_model.rs`
- `mod.rs`

**Endpoints**
- `src/endpoints/` — endpoint client implementations across multiple domains. Exact list and behavior: [UNVERIFIED — inspect file].

## 4. Brightdesk baseline verified from its current repository

The following is grounded in the current `conz20/Brightdesk-suite` `main` branch files inspected for this evaluation.

### A. Product purpose and identity

The Suite README describes Brightdesk as an independent, local-first desktop productivity suite with original product names, code, interface design and artwork. It explicitly states that Brightdesk is not affiliated with Microsoft, Adobe or ArtCraft.

The README identifies exactly ten Brightdesk products:

1. **Pages** — documents, letters and reports.
2. **Sheets** — spreadsheets, formulas, calculations and data.
3. **Decks** — slide presentations.
4. **Notes** — notes and ideas.
5. **Database** — local tables, fields and records.
6. **Forms** — forms, question previews and local responses.
7. **Lists** — records with custom columns, search, filters and sorting.
8. **Planner** — plans, buckets, tasks, priorities and progress.
9. **To Do** — personal tasks, due dates and daily priorities.
10. **Workspace** — project pages, notes, checklists and information.

The Suite's own branding, icons, fonts, assets and visual design must remain Brightdesk-owned. Artcraft should not be allowed to replace or blur that identity.

### B. Technology and build facts inspected

**Root Node/Electron workspace**
- Root manifest: `package.json`
- Package name: `brightdesk-suite`
- Package version in the inspected manifest: `0.1.0`
- Application entry: `src/main.js`
- Workspaces include the ten app directories (with Workspace represented in the build scripts) and `packages/*`.
- Electron dependency: `45.6.1`
- electron-builder dependency: `26.18.1`
- Node engine declared by the manifest: `26.14.0`
- Root scripts include build, start, typecheck, tests, licence verification, native build, release preflight, artifact verification, and per-product distribution commands.

**Rust native engine**
- Rust workspace manifest: `rust/Cargo.toml`
- Workspace member: `crates/brightdesk-engine`
- Edition: Rust 2021
- Manifest minimum Rust version: `1.88`
- Native crate: `rust/crates/brightdesk-engine/Cargo.toml`
- Crate type: `cdylib`
- Node-API dependencies include `napi`, `napi-derive` and `napi-build`.
- `scripts/build-native.js` invokes Cargo with locked release builds, produces a Node native module, and on macOS combines Apple Silicon and Intel library outputs into a universal binary.

**Native-engine functions observed in `rust/crates/brightdesk-engine/src/lib.rs`**
- Engine capability metadata identifies source chunking, source analysis, embedding normalisation, cosine similarity and vector ranking.
- Exported functions include `engineInfo`, `normalizeEmbedding`, `cosineSimilarity`, `rankEmbeddings`, `chunkSource` and `analyzeSource`.
- The inspected source applies explicit bounds to source bytes, embedding dimensions, vector candidate counts, total vector values and chunk sizes.

These facts establish that Brightdesk already has a Node/Electron workspace and a Rust Node-API native engine. They do **not** establish that Artcraft's Rust desktop application or crates can be added directly, or that either project's APIs or dependency graphs are compatible.

### C. Brightdesk owner-supplied product constraints

The following are portfolio requirements supplied by the Brightdesk owner; they are not inferred from Artcraft's file listing:

- Support Windows, macOS and Linux.
- Remain permanently free: no subscriptions, trials, paid tiers, billing or customer accounts.
- No mandatory login, activation server or customer-account service.
- No telemetry, advertising, analytics, crash reporting, cloud sync, or external collaboration service.
- Do not upload customers' documents, prompts or other customer content to external AI services.
- Keep normal product use local and offline-capable.
- Permitted internet use is limited to official Brightdesk updates and official language resources.
- Preserve Brightdesk's original product names, brand, UI, icons, fonts and assets.
- Do not add Microsoft or Adobe runtime dependencies.

These restrictions are decision gates for every Artcraft integration candidate. A candidate that requires an external account, paid service, remote provider, customer-content upload, telemetry, cloud dependency or non-permitted internet access must be excluded or redesigned to remove that dependency before it can be considered.

## 5. Integration strategy

### Decision: selective extraction/adaptation, supported by reference architecture

The preferred approach is **selective subsystem extraction or adaptation** for code that is independently useful, legally reusable, technically compatible and consistent with Brightdesk's local-first requirements. Use **reference architecture** when direct extraction would import unwanted coupling. Do not adopt Artcraft as a default runtime dependency.

| Approach | Current decision | Reason |
| --- | --- | --- |
| Direct dependency on Artcraft crates | Not preferred; not approved | The actual dependency graph, endpoint coupling, platform requirements and licence compatibility are not yet inspected. |
| Selective module extraction/adaptation | Preferred for eligible components after review | Keeps scope narrow and allows Brightdesk-owned interfaces, tests and maintenance. |
| Reference architecture/schema patterns | Suitable where extraction is inappropriate | Allows learning from structure and design without importing runtime dependencies. |

### A. Candidate areas to inspect

These are inspection candidates inferred from Artcraft's inventory only. They are not verified reusable components.

| Artcraft area | Potential Brightdesk relevance | Initial treatment |
| --- | --- | --- |
| UI widgets, icons, overlays and interaction patterns | Potential design and interaction inspiration | Inspect source, framework, accessibility and licence; rebuild in Brightdesk style where useful. |
| Media cache and local asset organisation | Possible lessons for local file/media handling | Inspect paths, cache invalidation, size limits and persistence before considering adaptation. |
| Task/job lifecycle and status representation | Could inform local background task progress in product workflows | Only consider local/offline execution patterns; reject required remote workers or account-bound jobs. |
| Prompt editor, pickers and feed/grid UI | Possible interaction patterns for suitable Brightdesk tools | Conditional; do not import Artcraft branding, provider assumptions or cloud flows. |
| Provider/model enums and request schemas | Could offer naming or schema-design lessons | Reference only unless a provider-neutral, offline-compatible subset is proven useful. |
| Cost estimation, credits and subscriptions | No direct fit with Brightdesk's permanently free/no-billing model | Exclude billing, credit balances, payment and subscription logic. |
| Cookie/session/account/API-key management | Conflicts with the no-customer-account/no-mandatory-login boundary unless a separately approved local use is demonstrated | Exclude by default; inspect only for security review or to ensure unwanted coupling is not imported. |
| MCP sessions and external provider connections | May require external sessions or services | Out of scope unless a fully local, permitted use is demonstrated. |
| Moderation, wallets, spend reports and referrals | No identified Brightdesk product need | Exclude. |
| Image/audio/video/3D generation routes | May rely on remote model providers and customer-content transmission | Exclude by default; reconsider only for an explicitly permitted local implementation. |

### B. Explicit exclusions

Do not import Artcraft's:
- Stripe checkout, subscription management, credits-pack purchase or customer billing portal.
- Wallets, credit balances, customer spend tracking or payment-related records.
- Customer registration, login, password, email or username flows.
- Session cookies, AVT cookies, remote account credentials or provider API-key flows.
- Referral tracking, spend leaderboards or moderation administration.
- Remote job submission, external workers, or provider calls that require uploading customer content.
- Telemetry, analytics or cloud functionality that conflicts with Brightdesk's requirements.

An exclusion may be revisited only after the Brightdesk owner explicitly changes the relevant product requirement.

## 6. Priority inspection plan for the actual Artcraft archive

Inspect the actual files in this sequence. For each inspected file, record the path, relevant symbols, observed behavior, dependencies, tests, security implications, licensing notes and the resulting Brightdesk decision.

### Pass 1 — Purpose, architecture and development setup
1. `README.md`
2. `ROADMAP.md`
3. `AGENTS.md`
4. `CLAUDE.md`
5. `artcraft-native/README.md`
6. `_docs/dev_setup.md`
7. Root `Cargo.toml` and `artcraft-native/Cargo.toml`

Questions: What is the project intended to do? Which components are actually in the workspace? What operating systems and toolchains are required? Which constraints or non-goals are explicitly documented?

### Pass 2 — API conventions, schemas and database
1. `_docs/artcraft_omni_api.md`
2. `.claude/rules/api-conventions.md`
3. `.claude/rules/code-style.md`
4. `.claude/rules/testing.md`
5. `crates/api_clients/artcraft/artcraft_api_defs/Cargo.toml`
6. `crates/api_clients/artcraft/artcraft_api_defs/src/lib.rs`
7. `_database/sql/artcraft_migrations/20250708000000_create_tasks_table.sql`
8. Relevant `.sqlx/query-*.json` files

Questions: What is the real API contract and authentication model? Which SQL tables, columns, indexes and constraints exist? Which generated schemas are coupled to server-side APIs?

### Pass 3 — Credentials and external connectivity
1. `crates/api_clients/artcraft/artcraft_client/src/credentials/parse_multi_cookie_header.rs`
2. `storyteller_avt_cookie.rs`
3. `storyteller_session_cookie.rs`
4. `storyteller_credential_set.rs`
5. Relevant endpoint implementations under `src/endpoints/`

Questions: What secrets or cookies are stored, passed, refreshed or logged? Which domains are contacted? What are the timeouts, error paths, retries and rate limits? Would any code require external accounts or send customer content outside Brightdesk?

### Pass 4 — Native backend, jobs and media handling
1. `artcraft-native/src/backend/mod.rs`
2. `session.rs`
3. `wire.rs`
4. `media_cache.rs`
5. `providers/mod.rs`
6. `providers/accounts.rs`
7. `providers/jobs.rs`
8. `providers/submit.rs`
9. `providers/worker.rs`
10. `audio.rs` and `video.rs`

Questions: Which parts operate locally? Which require a network or account? How are files cached? How are jobs scheduled, cancelled and retried? What happens when a provider or connection is unavailable?

### Pass 5 — UI, tests, CI and legal
1. Relevant `feed/`, `overlays/`, `pages/`, `prompt_box/` and `ui/` modules.
2. `prompt_box/ui_tests.rs` and other relevant test files.
3. `.github/workflows/*`
4. `LICENSE-APACHE`, `LICENSE-MIT`, `NOTICE`
5. All relevant font `OFL-*.txt` files.
6. Dependency licences and third-party provider/model terms.

Questions: Can the UI pattern be recreated accessibly in Brightdesk? Are CI workflows safe and portable? What attribution, notice, source-offer or redistribution duties apply? Are there non-code terms that prevent Brightdesk use?

## 7. Risk and compliance checklist

Before any extraction or adaptation, complete all applicable checks:

- **Source provenance:** identify the exact upstream file, version and origin.
- **Copyright/licensing:** read the actual licence and notices; identify third-party code, fonts, generated files and assets; record attribution obligations.
- **Dependency review:** identify direct and transitive dependencies, minimum toolchain versions, native libraries and build-time downloads.
- **Security:** inspect credential storage, cookie handling, secrets in logs/errors, input validation, path traversal, unsafe deserialisation and privileged/admin operations.
- **Network/privacy:** identify every endpoint, DNS/network call, upload, remote worker, telemetry or analytics path.
- **Offline operation:** establish whether the candidate functions without network access, login, remote model providers or activation.
- **Cross-platform support:** verify Windows, macOS and Linux build behavior rather than assuming portability from a workflow filename.
- **Testing:** identify upstream tests and design Brightdesk-owned tests for any adapted code.
- **Brand and UI:** remove Artcraft-specific names, artwork and design identity; preserve Brightdesk's independent identity.
- **Maintenance:** record upstream version, source commit if available, local changes, owner, update method and removal strategy.

No code is approved for reuse until the relevant checks have evidence and a recorded decision.

## 8. Decision log

| ID | Decision | Status | Basis |
| --- | --- | --- | --- |
| D-001 | Brightdesk remains an independent product with original identity. | Confirmed | Brightdesk Suite README. |
| D-002 | The evaluation targets the ten Brightdesk products only. | Confirmed | Brightdesk Suite README. |
| D-003 | Prefer selective extraction/adaptation plus reference architecture over a wholesale Artcraft dependency. | Provisional strategy | Product boundaries and unverified Artcraft coupling. |
| D-004 | Do not import billing, subscriptions, credits, wallets or referral systems. | Confirmed exclusion | Brightdesk owner-supplied product constraints. |
| D-005 | Do not introduce mandatory accounts, external provider sessions or customer-content uploads. | Confirmed exclusion | Brightdesk owner-supplied product constraints. |
| D-006 | No Artcraft source code, assets or fonts are approved for copying yet. | Pending inspection | Archive file contents and licence terms not supplied. |

## 9. Open questions and evidence still needed

1. Obtain the actual `artcraft-artcraft-v0.41.1.zip` or its source files. The current inventory is insufficient to verify implementation.
2. Confirm the archive's exact upstream repository and commit/tag provenance, if available.
3. Inspect Artcraft root and crate manifests to calculate dependency and toolchain compatibility with Brightdesk's existing Node/Electron/Rust architecture.
4. Inspect the API documentation and endpoint clients to identify external hosts, authentication, upload behavior, and account coupling.
5. Inspect the SQL migration and SQLx cache to establish the actual persistence schema and query dependencies.
6. Inspect legal files and third-party notices before making any reuse decision.
7. For each accepted candidate, identify the exact Brightdesk product and target repository/path before proposing changes.

## 10. Iterative maintenance workflow

- **Pass 1 — Baseline:** this document records the supplied archive inventory and current Brightdesk baseline. No Artcraft implementation is claimed to have been inspected.
- **Pass 2 — Source verification:** inspect actual Artcraft files and replace only evidence-supported `[UNVERIFIED — inspect file]` entries with observed facts, exact symbols, and source paths.
- **Pass 3 — Fit matrix:** classify each candidate as `REUSE`, `ADAPT`, `REFERENCE ONLY`, or `REJECT`, with reasons, tests, licensing, privacy, dependency and platform evidence.
- **Pass 4 — Implementation plan:** identify the specific Brightdesk product repository and exact target path for each accepted change before writing. Do not modify other repositories as part of this evaluation without separately identifying them.
- **Pass 5 — Final evaluation:** consolidate verified findings, decisions, rejected items, open risks and maintenance responsibilities. Keep this document labelled as a working evaluation until the evidence is complete.

### Change history

- **Initial baseline:** created from the supplied archive inventory and Brightdesk Suite repository files. ArtCraft contents and terms were then inspected selectively, as recorded in Sections 8 and 11.


## 8. Verified source inspection and transfer decision

### 8.1 Source inspected

The public release-tagged source for `artcraft-v0.41.1` was inspected through the following files: `README.md`, `ROADMAP.md`, `AGENTS.md`, root `Cargo.toml`, `LICENSE-MIT`, `LICENSE-APACHE`, `NOTICE`, `_docs/dev_setup.md`, `_docs/artcraft_omni_api.md`, `artcraft-native/Cargo.toml`, `artcraft-native/src/main.rs`, `artcraft-native/src/backend/mod.rs`, `backend/session.rs`, `backend/wire.rs`, `backend/media_cache.rs`, `backend/providers/jobs.rs`, `backend/providers/submit.rs`, `backend/providers/worker.rs`, and selected file/media utility crates under `crates/lib`. This is a targeted source inspection, not a claim that all 7,321 archive entries have been reviewed.

### 8.2 Compatibility findings

- The project README describes a creative application for artists and filmmakers, not an office productivity suite.
- The native desktop entry point uses Rust with egui/eframe and identifies itself as a native application without Tauri or a webview. Brightdesk products use their own Electron/Node application architecture, with a separate shared Rust/N-API Engine. The native UI is therefore not a drop-in replacement.
- The source workspace contains ArtCraft-specific API definitions, client/router crates and external provider clients. The native backend calls those services.
- `backend/session.rs` stores a signed-in session and visitor cookie, imports a desktop cookie jar, and selects a hosted API origin. This conflicts with Brightdesk's no-account, no-cookie, local-only runtime boundary and is excluded.
- `backend/wire.rs` models service response payloads and provider job statuses. It is tied to that service contract and is excluded.
- `backend/media_cache.rs` demonstrates bounded asynchronous image loading/decoding and stale-preview eviction, but its implementation stores egui texture handles and performs HTTP/CDN downloads. Its code is not suitable for direct use in Brightdesk's Electron renderers.
- `backend/providers/jobs.rs` demonstrates persisted job checkpoints, atomic JSON replacement and stable idempotency tokens. Its job records also include external provider IDs, queue/status URLs, prompts, service tokens and remote library-batch state. The module itself is not a suitable local Office job store.
- The `sqlite_tasks` crate depends on internal workspace types and SQLx 0.7.4; it is not an isolated, portable task engine.
- The selected file utility crates contain potentially useful general techniques, such as content-based MIME inspection and aspect-preserving image resizing. Any Brightdesk implementation must still be checked against Brightdesk's current Rust workspace, limits, test conventions and dependency policy.

### 8.3 Licensing and identity boundary

The release contains MIT and Apache-2.0 licence texts and a `NOTICE` file. The notice explicitly excludes the source project's name, wordmark and logos from those software licences, and lists third-party material with separate terms or no grant from the repository. Third-party sounds, memes, skybox textures, provider/service logos and other excluded assets must not be copied. Fonts and dependencies require their own licence review.

Brightdesk must not use the source project's name, marks, icons, provider logos, UI identity, API hosts, service identifiers or branded assets. If actual source code is copied in a later change, the applicable MIT/Apache licence and required copyright/NOTICE material must still be retained; it would not be lawful to strip required attribution simply to remove the brand from legal notices. At the time of the initial evaluation transfer, no source code, logos, fonts, sounds, media assets or provider integrations were copied. The later, separately recorded repository-wide reuse pass is documented in Section 11 below.

### 8.4 Adopted Brightdesk-owned direction

Only general engineering patterns are carried forward into Brightdesk-owned implementation briefs:

1. bounded and asynchronous local preview processing;
2. image dimension/pixel and memory limits before rendering;
3. progress events without blocking the product UI;
4. versioned background-work state and validated checkpoints;
5. safe/atomic output writes, cancellation and restart recovery;
6. idempotent retry handling for multi-step local file operations.

Brightdesk implementations must be original, local-only and compatible with the existing Electron and shared Engine architecture. They must never introduce remote generation, provider accounts, cookies, cloud queues, billing, telemetry or automatic URL fetching.

### 8.5 Repository placement

The brand-neutral implementation briefs were committed to the following repositories:

- `Brightdesk-suite/docs/architecture/LOCAL_MEDIA_AND_BACKGROUND_WORK.md` — cross-product architecture.
- `Brightdesk-Common-Libs/docs/LOCAL_MEDIA_AND_BACKGROUND_WORK_CONTRACTS.md` — shared metadata and work-state contracts.
- `Brightdesk-Engine/docs/LOCAL_MEDIA_PROCESSING.md` — native local file/media boundary.
- Product-specific briefs: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace.

The Pages brief was merged through PR #291 after all three required checks passed. All shared and product-specific briefs are now present on their respective `main` branches.

### 8.6 Current completion status

- Source tag and selected source files inspected: **complete for the listed files only**.
- Brightdesk-owned architecture and per-product implementation briefs: **committed**, except Pages which is awaiting PR checks/merge.
- Direct ArtCraft code transfer: **none**.
- Native media processing, background-work contracts and product runtime integrations: **not yet implemented or tested**. The new briefs are implementation plans, not feature-completion evidence.


## 11. Additional repository-wide reuse pass — 14 December 2026

### 11.1 Verified source revision and method

The public ArtCraft release tag `artcraft-v0.41.1` resolves to commit `07ebde1454d4bc99f0d9add90618fb4d871f6b1d`. Its Git tree contains 7,326 entries. This count describes the release-tagged Git tree, not the supplied ZIP inventory.

This pass inspected actual source contents and repository trees, including the root MIT/Apache licences and `NOTICE`; native font assets and OFL files; the Rust MIME mapping, image/media/cache/audio/job modules; selected React/Tauri components and hooks; the task SQL migration; and the packaging-lint workflow. It also inspected the current Brightdesk destination repository trees, catalogue schemas, ownership documents and test commands before making the changes below.

Only compatible source material was copied. Files that depended on ArtCraft's private UI framework, hosted accounts, provider credentials, cloud queues, CDN downloads, payment services, branded icons or separately restricted assets were not copied.

### 11.2 Actual source and asset imports now committed

The following changes are real Git uploads to the named Brightdesk repositories' `main` branches, not merely proposed plans.

| Brightdesk repository | Imported or updated paths | What changed | Latest commit / verification |
|---|---|---|---|
| [Brightdesk-Fonts](https://github.com/conz20/Brightdesk-Fonts) | `assets/fonts/archivo/Archivo-Variable.ttf`, `assets/fonts/geist-mono/GeistMono-Variable.ttf`, their `licenses/*.txt`, `catalogue/fonts.json`, `README.md`, `docs/source-register.md`, `docs/artcraft-font-intake-2026-12-14.md` | Copied the original Archivo and Geist Mono variable TTF binaries with complete OFL 1.1 texts, per-file axis metadata, checksums, source provenance and attribution. Inter was already present and was not duplicated. | Commit `356568738e90c38b4c5020fa8894ae05b15c3f1b`; later Carter One addition below. CI runs failed before any steps were recorded. |
| [Brightdesk-Fonts](https://github.com/conz20/Brightdesk-Fonts) | `assets/fonts/carter-one/CarterOne.ttf`, `licenses/carter-one-OFL.txt`, `catalogue/fonts.json`, `README.md`, `docs/source-register.md`, `docs/carter-one-font-intake-2026-12-14.md` | Added Carter One's original static TTF from the pinned Google Fonts snapshot already used by Brightdesk-Fonts. ArtCraft bundled a generated Three.js JSON representation; Brightdesk did not copy that JSON. The exact OFL Reserved Font Names, `Carter` and `Carter One`, are recorded; the font is retained unchanged under its original family name. | Latest Fonts commit: `6c0e14aa63e68bf57342f2dbe0ecf8ff88d4a7ca`. CI run #413 failed before any steps were recorded. |
| [Brightdesk-Design-System](https://github.com/conz20/Brightdesk-Design-System) | `css/normalize.css`, `licenses/normalize.css-MIT.txt`, `THIRD_PARTY_NOTICES.md`, `README.md` | Copied normalize.css v8.0.1 as an optional unbranded browser baseline. Its original MIT licence and Nicolas Gallagher / Jonathan Neal attribution are retained. It is not automatically loaded and does not change any product's reset styles until a product deliberately opts in. | Commit `ef554cebea4b3f9362d2846ecad9dec334a98ffa`; quality workflow run #130 passed. |
| [Brightdesk-Engine](https://github.com/conz20/Brightdesk-Engine) | `crates/brightdesk-engine-core/src/media_file_type.rs`, `crates/brightdesk-engine-core/src/lib.rs`, `crates/brightdesk-engine-core/tests/media_file_types.rs`, `licenses/artcraft-MIT.txt`, `THIRD_PARTY_NOTICES.md`, `README.md`, `docs/LOCAL_MEDIA_PROCESSING.md` | Adapted ArtCraft's small Rust MIME-to-extension enum into a Brightdesk-owned shared helper and extended it for Office/OpenDocument, PDF, CSV and common file types. It has tests and retains the original MIT notice. It maps an already trusted MIME value; it is **not** a byte sniffer or content-validation/security boundary. | Commit `5dcdb7ddcf9975f6218006b4b05b23b29e9b8fcf`. The engine workflow failed before any steps were recorded; the Rust code has not been locally compiled in this environment. |
| [Brightdesk-Type-Preview](https://github.com/conz20/Brightdesk-Type-Preview) | `README.md`, `docs/font-face-metadata.md`, `test/preview-model.test.mjs` | Updated the hand-off to the canonical Brightdesk-Fonts catalogue and added tests for Archivo's weight/width axes, Geist Mono's weight axis, and Carter One's static Regular face. No font binary is duplicated here. | Latest Type Preview commit: `4bb738c5221b63fc7a9b310a126714369dd8b4cd`. CI run #56 failed before any steps were recorded. |

The font catalogue currently has eight family records: Inter, Roboto, Open Sans, IBM Plex Sans, Playfair Display, Archivo, Geist Mono and Carter One. The source of truth for font files, checksums and exact licence notices is Brightdesk-Fonts; Type Preview consumes the metadata contract and does not package fonts independently.

### 11.3 Source rights and attribution

- ArtCraft source code is offered under MIT or Apache-2.0, at the recipient's choice. The Engine MIME adaptation uses the MIT option and keeps the original MIT notice in `licenses/artcraft-MIT.txt` and attribution in `THIRD_PARTY_NOTICES.md`.
- normalize.css is a separately identified third-party MIT component. Its original licence text and copyright attribution are preserved in Brightdesk-Design-System.
- Archivo and Geist Mono have their own SIL Open Font License 1.1 texts and original font-project copyright notices. Carter One comes from the pinned Google Fonts source snapshot and carries its own OFL 1.1 text and reserved-name conditions.
- Removing ArtCraft branding from Brightdesk interfaces does not remove third-party copyright or licence obligations. Brightdesk must keep the exact source notices and preserve the typefaces' original names.
- No ArtCraft logo, wordmark, project icon, provider/service logo, Font Awesome brand icon, Nintendo sound, meme, skybox, Mixamo render, third-party motion file or other excluded `NOTICE` material was imported.

### 11.4 Repository-by-repository placement decisions

The additional 16 shared/support repositories were checked against their current ownership boundaries. A repository receives a direct source import only when the source component is both rights-cleared and compatible with the role it owns.

| Repository | Decision | Reason / destination |
|---|---|---|
| Brightdesk-AI | Exclude ArtCraft runtime clients | ArtCraft API, credentials, cookies, accounts, hosted model-provider and billing flows conflict with the Brightdesk trust and product boundaries. No ArtCraft client or provider code copied. |
| Brightdesk-Fonts | Import | Archivo and Geist Mono copied from ArtCraft's font folder. Carter One discovered through ArtCraft's bundled typeface reference but copied from the pinned official Google Fonts source, with its exact reserved-name licence conditions. |
| Brightdesk-Localization | No direct asset import | The inspected ArtCraft files did not contain a suitable language pack or local dictionary for Brightdesk. Font script metadata belongs to Brightdesk-Fonts; language resources still follow the official Brightdesk language-source policy. |
| Brightdesk-Design-System | Import | normalize.css v8.0.1 copied as an optional standalone baseline, with full MIT attribution. ArtCraft's React/egui components and provider/brand icons were not suitable shared Brightdesk components. |
| Brightdesk-Common-Actions | No workflow import | ArtCraft's packaging workflow delegates to a mutable `storytold/craft-common-actions@main` reusable workflow and is ArtCraft-specific. |
| Brightdesk-Developer-Tools | Reference only | The inspected ArtCraft testing rules assume its MySQL/SQLx fixtures and provider test harness. Brightdesk keeps its own repository-specific testing and validation rules. |
| Brightdesk-Extensions | No direct import | No compatible, self-contained extension API or component was established from the inspected source. |
| Brightdesk-Wiki | No source asset import | Third-party visual assets and ArtCraft product branding are excluded. This Suite evaluation remains the central record. |
| Brightdesk-Release-Tools | No packaging workflow import | ArtCraft's package workflow uses its own Rust/Tauri targets and mutable external workflow dependency; it is not a compatible Brightdesk release pipeline. |
| Brightdesk-Services | Exclude | Provider accounts, hosted API origins, external queue URLs, remote media transfer and remote job orchestration conflict with Brightdesk Services' optional loopback-only boundary. |
| Brightdesk-Type-Preview | Adapt shared contract | Updated documentation and tests to consume Brightdesk-Fonts metadata for the three newly admitted families. No duplicate font binary or ArtCraft renderer is included. |
| Brightdesk-Assets | Exclude third-party visual assets | ArtCraft logos, provider icons and assets named in `NOTICE` are not imported. Font binaries remain owned by Brightdesk-Fonts, not Brightdesk-Assets. |
| Brightdesk-Printing | No direct import | The inspected ArtCraft source did not provide a compatible local printer or document-printing component. No PDF conversion or printing dependency was introduced. |
| Brightdesk-Voice | Reference only | ArtCraft's egui/rodio audio player and HTTP/CDN playback implementation does not match Brightdesk-Voice's local capture and recognition pipeline. |
| Brightdesk-Archives | Exclude provider job store | ArtCraft job records persist prompts, provider IDs, status/response URLs, tokens and remote-library upload state. That is not a reusable Brightdesk archive format. |
| Brightdesk-Resource-Delivery | Exclude remote media cache | ArtCraft's cache downloads HTTP/CDN media and stores egui texture handles. It is not a suitable offline resource-delivery implementation. |

The ten customer app repositories retain their previously uploaded local media/background-work implementation briefs. Shared binaries and generic code are placed once in their owning shared repositories rather than duplicated into every product. Product integration and packaged consumption remain separate work and have not been completed by these imports.

### 11.5 Excluded implementation details

The following ArtCraft modules were inspected and intentionally not copied:

- `artcraft-native/src/backend/media_cache.rs`: downloads HTTP/CDN images, decodes asynchronously and stores egui texture handles. The general concurrency and eviction ideas remain references only.
- `artcraft-native/src/backend/audio.rs` and `artcraft-native/src/ui/waveform.rs`: egui/rodio playback of fetched remote audio; not a match for Brightdesk-Voice's local capture and recognition contract.
- `artcraft-native/src/backend/providers/jobs.rs` and `providers/worker.rs`: provider-specific jobs persist account credentials, prompts, remote queue IDs/URLs, provider state and remote library upload tokens. Not compatible with Brightdesk's offline/local task state.
- `artcraft-native/src/backend/session.rs`, the ArtCraft client credential modules and endpoint clients: account/session cookies, hosted API origins, provider credentials and service-specific API contracts. Excluded.
- The SQL migration `_database/sql/artcraft_migrations/20250708000000_create_tasks_table.sql`: contains provider job identifiers, prompts, queue URLs and remote media URLs. Its schema is not copied into Brightdesk Database, Planner or To Do.
- React/Tauri/egui application components and provider logo/icon assets: tied to ArtCraft's own frameworks or brand/service identity; not drop-in Brightdesk components.

### 11.6 CI and validation status

Exact-commit workflow evidence available at the time of this record:

| Repository | Workflow run | Result | What can be claimed |
|---|---|---|---|
| Brightdesk-Design-System | [Run #130](https://github.com/conz20/Brightdesk-Design-System/actions/runs/49155644100) | **Passed** | The repository's quality workflow completed successfully for the normalize.css import commit. |
| Brightdesk-Fonts | [Run #413](https://github.com/conz20/Brightdesk-Fonts/actions/runs/49156195194) | **Failed before steps** | GitHub reported the quality job failed, but exposed zero recorded job steps and no retrievable log. The new catalogue/binaries are uploaded but the exact commit is not CI-verified. |
| Brightdesk-Type-Preview | [Run #56](https://github.com/conz20/Brightdesk-Type-Preview/actions/runs/49156235449) | **Failed before steps** | GitHub reported the job failed with zero recorded steps and no retrievable log. The additional face tests are committed but not CI-verified. |
| Brightdesk-Engine | [Run #137](https://github.com/conz20/Brightdesk-Engine/actions/runs/49155968548) | **Failed before steps** | GitHub reported the job failed with zero recorded steps and no retrievable log. A Rust compiler was not available in this authoring environment, so the new Rust helper is not locally build-verified. |

Do not interpret these three early failures as proof that the code tests themselves failed: the available job data contains no step output from which to determine the cause. Equally, do not claim the tests passed. The Design System import is the only one in this pass with a successful exact-commit quality workflow result.

### 11.7 Remaining work and completion boundary

- The ArtCraft v0.41.1 source has been selectively inspected for the reusable areas listed above; this is not a claim that every file in the 7,326-entry Git tree has been audited.
- Three fonts and two small utility/style components have been uploaded; actual shared ownership, source and licence notices are recorded.
- Brightdesk-Type-Preview hand-off tests and documentation have been updated, but the test workflow has not completed successfully.
- The Engine MIME helper is in the shared Rust crate but is not yet exposed over N-API or integrated into the ten applications. It does not inspect bytes or validate actual files.
- No ArtCraft runtime account/provider code, logos, service marks, disallowed media assets or third-party brand icons have been imported.
- Fonts need a successful exact-head catalogue-verification workflow; Type Preview needs a successful exact-head test workflow; Engine needs Rust formatting, tests, Clippy and platform qualification.
- Product release inclusion, font package signing, application integration and cross-platform acceptance are separate gates. None is claimed complete by these imports.

### 11.8 Updated change history

- **Initial baseline:** supplied archive inventory and Brightdesk baseline review.
- **Initial source review:** selected ArtCraft v0.41.1 source files, licence notices and source boundaries inspected.
- **14 December 2026 — repository-wide reuse pass:** Archivo and Geist Mono copied to Brightdesk-Fonts; Carter One added from the pinned Google Fonts source; normalize.css copied to Brightdesk-Design-System; MIME-to-extension helper adapted into Brightdesk-Engine; Type Preview updated to consume/test the new catalogue face metadata; decisions and validation evidence recorded here.


## 12. Follow-up code adaptations and repository records — 14 December 2026

The additional source review created two code-review PRs after the imports described in Section 11:

- **Brightdesk-Common-Libs PR #24** adapts ArtCraft's framework-neutral command and grouped-command ideas into `src/command-history.mjs`, with bounded undo/redo, rollback-aware batch commands, documentation, package exports and regression tests. It is open and not merged. The exact-head quality workflow reported failure but exposed no retrievable step output; successful CI has not been established.
- **Brightdesk-Engine PR #25** adds a dependency-free `fit_dimensions` helper and Rust integration tests based on ArtCraft's aspect-fit image sizing pattern. It plans output dimensions only; it does not inspect or decode bytes, enforce a decoded-pixel ceiling, resize pixels or write a file. It is open and not merged. The exact-head Rust workflow reported failure before any retrievable step output; successful CI has not been established.

The font intake was extended after a binary check found the ArtCraft Inter variable-font file has the same Git blob ID as the existing Brightdesk Inter font. The exact source Inter OFL text is retained at `Brightdesk-Fonts/licenses/inter-artcraft-source-OFL.txt`; the existing Brightdesk licence file was not overwritten.

Source-review records for the remaining shared repositories were committed to their respective `main` branches. The exact list, destinations, status and exclusions are in the [29-repository transfer ledger](artcraft-v0.41.1-transfer-ledger.md).

**Current merge boundary:** Documentation and provenance records have been committed to `main`. The two new code adapters remain in pull requests and must not be reported as main-branch code until required exact-head checks pass and the PRs are merged.


### 12.1 Additional shared code added to `main`

Two additional Brightdesk-owned, framework-neutral utilities have now been committed directly to `Brightdesk-Common-Libs/main` after local tests and exact-blob read-back:

- **Shape geometry:** `src/shape-geometry.mjs` creates bounded SVG path geometry and point data for rectangles, ellipses, regular polygons and stars. The 14-test suite passes against the exact committed source. It replaces the upstream Canvas/Path2D and UI parameter model with pure SVG output. The complete selected MIT notice remains in `licenses/UPSTREAM-CODE-MIT.txt` and provenance is recorded in `THIRD_PARTY_NOTICES.md`.
- **Motion curves:** `src/motion-curves.mjs` evaluates cubic-Bezier coordinates, default tangent handles, bounded time-to-progress solving, scalar step/linear/Bezier segments and exact two-dimensional de Casteljau curve subdivision. The original 14 motion tests and four subdivision tests pass locally against the committed implementation. It deliberately excludes the upstream editor's timeline, WASM media-time layer, keyframe CRUD, playback UI and hosted services.

Both additions are published in the Common-Libs package exports and documented with API guides. Local tests used the available Node.js 22.16.0 runtime; the Common-Libs package pins Node.js 26.14.0, so a successful exact-target full GitHub Actions run is still outstanding. No customer application is claimed as an integrated consumer of either utility yet.

Brightdesk Decks received `docs/MOTION_CURVES_INTEGRATION.md` and a README note explaining that the shared scalar math is only a foundation. Decks still does not claim slide-object keyframes, an animation timeline, animation controls, animated playback or animated export.

The 29-repository transfer ledger has been updated to record both `main`-branch code additions and their validation boundaries.


### 12.2 Local audio waveform data helper added to `main`

A third focused utility was committed to `Brightdesk-Common-Libs/main`:

- **Waveform geometry:** `src/audio-waveform.mjs` reduces or stretches a trusted normalized peak envelope, creates bounded waveform-bar rectangles with played/unplayed flags, and formats elapsed time. It receives already-decoded local peak values only. It does not download, decode, store or play audio, open an audio device, or implement a customer-facing player.
- **Verification:** the 11 focused tests pass on the local Node.js 22.16.0 runtime. The source and test Git blob IDs read back from Common-Libs `main` match the tested files. The repository pins Node.js 26.14.0, so its full target-version CI remains outstanding.
- **Source/rights:** the adaptation uses generic peak resampling and bar-layout ideas from the inspected ArtCraft `artcraft-native/src/ui/waveform.rs` and `artcraft-native/src/backend/audio.rs`; provenance and the selected MIT licence are recorded in Common-Libs `THIRD_PARTY_NOTICES.md`.
- **Decks boundary:** `Brightdesk-Decks/docs/AUDIO_WAVEFORM_INTEGRATION.md` and the Decks README record the helper as groundwork for a future local audio clip preview. Decks does not claim local audio import, audio playback, audio timeline or audio export from this shared helper.

The [transfer ledger](artcraft-v0.41.1-transfer-ledger.md) now records the waveform transfer, test count, exact destination and integration boundary.


### 12.3 Exact cubic-curve subdivision

The source file `frontend/libs/components/video-editor/src/lib/animation/keyframes.ts` was inspected at the recorded immutable source commit. Its video-specific `splitAnimationsAtTime` manager uses linear interpolation of 2D control points and de Casteljau's q/r/s construction to split a Bezier segment while preserving its curve. Brightdesk adapted only that pure mathematical step as `splitCubicBezierAtProgress` in Common-Libs `src/motion-curves.mjs`.

The helper accepts four finite 2D control points and a curve parameter in the range 0–1. It returns two frozen four-point Bezier segments plus their shared split point. Tests compare each half against the original curve on its remapped parameter interval. The helper does not create keyframes, IDs, media-time values, animation channels or timeline records. Decks' motion-integration document now records this as groundwork only; no curve-editing feature is claimed as implemented in Decks.


### 12.4 Normalized cubic-Bezier handle conversion

The tagged source file `frontend/libs/components/video-editor/src/lib/animation/curve-bridge.ts` (blob `c18103de09284c8d051c17fe26f62e1986d9efc9`) was inspected. It maps absolute per-key tangent offsets to normalized cubic-Bezier control values and back, while preserving Y-axis overshoot and allowing a reference scale for flat segments.

Brightdesk adapted that conversion into Common-Libs:
- `getNormalizedBezierForScalarSegment({ leftKey, rightKey, referenceSpanValue? })`
- `getScalarSegmentHandlesFromNormalizedBezier({ leftKey, rightKey, cubicBezier, referenceSpanValue? })`

The implementation uses floating-point time offsets rather than ArtCraft's media-time rounding. Flat value segments return `null` unless a non-zero `referenceSpanValue` is supplied. A round-trip test now uses a numeric tolerance for floating-point offsets; five bridge-specific behavior cases passed in a local Node.js 22.16.0 harness. The combined 23-case `motion-curves.test.mjs` file has not yet been rerun end-to-end after this addition, and target Node.js 26.14.0 GitHub CI remains outstanding.

This remains only a curve-data conversion API. Brightdesk Decks does not yet provide an on-screen curve picker, draggable handles, animation keyframe editor, timeline, presentation clock, playback or animated export. The updated Decks README and `docs/MOTION_CURVES_INTEGRATION.md` explicitly retain that boundary.


### 12.5 Pixel aspect-ratio formatting

The tagged source utility `frontend/libs/components/video-editor/src/lib/utils/geometry.ts` (blob `d97a8a8455808d79cfb36e9b7df0d8d9e7f58aca`) reduces width/height values using the Euclidean greatest-common-divisor algorithm. Brightdesk adapted the small reusable operation as `dimensionToAspectRatio({ width, height })` in Common-Libs `src/aspect-ratio.mjs`.

The Brightdesk version requires positive safe-integer pixel dimensions, rejects fractional/invalid values, and returns a simplified `w:h` string. Six local tests pass under Node.js 22.16.0. The API does not resize, crop or decode media. Decks' existing presentation-media workflow documentation now references this shared helper for future ratio labels and metadata; no product UI integration is claimed.


### 12.6 Vendored CSS gradient parser

ArtCraft's `frontend/libs/components/video-editor/src/lib/gradients/parser.ts` (blob `bceac28632a497b48f908472d053975ba59b3b5f`) explicitly attributes its TypeScript gradient parser to Rafael Caricio's standalone `gradient-parser` project. Brightdesk did not copy the editor-specific TypeScript adaptation. Instead it vendors the original ESM distribution from `gradient-parser` v1.2.0 at immutable commit `b1f68a1d85444cf25ba4c4fa82af8d0069d55c0e`, preserving the full original MIT licence in Common-Libs `licenses/gradient-parser-MIT.txt`.

The Common-Libs integration adds:
- `src/vendor/gradient-parser-1.2.0.mjs`: upstream ESM parser/stringifier, pinned and vendored unchanged;
- `src/css-gradient-parser.mjs`: Brightdesk API aliases and a 65,536-character input limit;
- `parseCssGradient`, `stringifyCssGradient` and `MAX_GRADIENT_SOURCE_LENGTH` package/root exports;
- API documentation and seven focused tests covering linear, radial, conic, repeating and layered gradients, serialization round-trip, invalid input and input bounds.

The files are committed to Common-Libs `main`. The exact vendored file's Git blob matches the pinned upstream ESM blob. GitHub Actions reported failure on the push before running any job steps (`runner_id: 0`); the seven tests are present but are **not** claimed as passed. The local package target Node.js 26.14.0 CI gate remains outstanding.

Decks has `docs/CSS_GRADIENT_INTEGRATION.md` and a README reference. This is a parser/data foundation only: neither Pages nor Decks is claimed to have new gradient fill UI, palettes, rendering or document editing features from this shared library. ArtCraft palette presets, Pattern Craft colours, brand icons, canvas rendering and theme code were not copied.


## 12.6 Optional loading-dot indicators — 14 December 2026

ArtCraft's `frontend/apps/artcraft/app/src/styles/base.css` includes two generic loading animations from three-dots v0.3.2: typing dots and bricks dots. Brightdesk selected only those two MIT-licensed patterns and added them to Brightdesk-Design-System:

- `css/three-dots.css` — Brightdesk-prefixed `.bd-dot-typing` and `.bd-dot-bricks` classes; theme inheritance uses `currentColor`.
- `licenses/three-dots-MIT.txt` and `THIRD_PARTY_NOTICES.md` — retain the original copyright and complete upstream MIT terms.
- `docs/LOADING_DOT_INDICATORS.md` — documents visible status text, decorative markup, reduced-motion behaviour and opt-in loading.

The adaptation does not copy ArtCraft's theme palette, other application styling, fonts, wordmark, provider/service icons or app identity. Reduced-motion users receive static dots; the animation must not be the only source of status meaning. Files are on Brightdesk-Design-System `main` and are linked from its README. This small CSS import has been read back from GitHub but is not yet claimed as CI-verified.


## 12.7 Framework-neutral debounce helper — 14 December 2026

ArtCraft's `frontend/libs/components/pagedraw/src/lib/components/ui/SideToolbar.tsx` defines a local React hook that postpones callback execution until the input has remained stable. Brightdesk adapted only this timer pattern into a generic local ECMAScript helper:

- `src/debounce.mjs` in Brightdesk-Common-Libs provides trailing-call coalescing, latest-call argument and receiver preservation, `cancel()`, `flush()`, and `pending()`.
- Six focused tests cover burst coalescing, receiver and argument handling, cancellation, immediate flush, idle behaviour and validation. They passed under the available Node.js 22.16.0 runtime.
- The helper is in Brightdesk-Common-Libs PR #25, not on `main`. Exact Node.js 26.14.0 quality checks have not run yet; do not claim exact-target validation or product integration.
- The API explicitly leaves persistence, document durability, background jobs and teardown policy to the consuming product. No React hook, ArtCraft toolbar, theme, brand or remote service code is included.


## 12.8 Shared RGB/HSV colour conversion — 14 December 2026

ArtCraft's `frontend/libs/components/pagedraw/src/lib/components/ui/SideToolbar.tsx` includes a small RGB-to-HSV calculation to initialise a shape colour picker. Brightdesk adapted the calculation into a pure shared module rather than importing the React picker or its surrounding drawing toolbar.

- Brightdesk-Common-Libs PR #26 adds `src/color-conversion.mjs` with `hexToRgb`, `rgbToHex`, `rgbToHsv`, `hsvToRgb`, `hexToHsv` and `hsvToHex`.
- The adaptation adds strict `#RGB` / `#RRGGBB` parsing, finite/range validation, HSV hue degrees and saturation/value percentages, byte rounding, immutable records and ten focused tests.
- Exact module/test blobs were read back from the PR branch; all ten tests passed locally under Node.js 22.16.0 and the module syntax check passed. The Common-Libs target is Node.js 26.14.0; exact-target CI has not yet run.
- The change is in PR #26, not on `main`. It does not constitute a finished colour picker in any product. UI, alpha handling, palette choices, contrast evaluation, theme ownership and persistence remain separate product decisions.
- No ArtCraft React state, toolbar, icons, theme, colours or branding are included.


## 12.9 Refreshed command-history and aspect-fit PRs — 14 December 2026

Two source adaptations that had fallen behind their target branches have been carried forward without merging stale branches:

- **Command history:** Common-Libs PR #27 reapplies the bounded `CommandHistory` and `BatchCommand` implementation from old PR #24 onto current `main`. The exact source/test blobs were run locally: 15 passed, 0 failed. The local runtime is Node.js 22.16.0, while the project pins 26.14.0. GitHub run #114 failed before producing steps/logs; therefore exact-target CI remains unverified. Old PR #24 is closed as superseded.
- **Aspect-fit planning:** Engine PR #26 reapplies `fit_dimensions` and its seven integration tests from old PR #25 onto current `main`. The helper plans dimensions only and does not decode, resize or write image data. No Rust compiler/Cargo is available in this authoring environment, and the earlier workflow failed before steps or logs were available. Old PR #25 is closed as superseded; the refreshed PR still requires a successful GitHub Rust workflow.
- **Other Common-Libs reviews:** debounce PR #25 and RGB/HSV conversion PR #26 remain open. Their workflows also failed before any steps were recorded, with no logs available. Their focused tests passed locally under Node.js 22.16.0, but their exact Node.js 26.14.0 CI remains unverified.

All current branches target `main`; no code from these reviews has been merged or represented as integrated into customer products.


## 12.10 Audio level and display-curve mappings — 14 December 2026

ArtCraft's video-editor timeline includes a pure audio-display module that maps decibels to linear gain, to a curved volume-slider position, and from output amplitude to a normalized waveform-bar height. Brightdesk adapted these calculations into Common-Libs PR #28:

- `src/audio-levels.mjs` provides `decibelsToLinearGain`, `linearGainToDecibels`, `decibelsToSliderPosition`, `sliderPositionToDecibels` and `outputAmplitudeToBarFraction`.
- The default dB limits and curve exponents are configurable. Input values are validated, and pathological dB ranges that overflow linear-gain arithmetic are rejected.
- Nine focused tests pass against the exact source/test blobs under Node.js 22.16.0. The Common-Libs pinned target remains Node.js 26.14.0; exact-target CI has not yet appeared. This code is in PR #28, not on `main`.
- A -60 dB floor produces 0.001 linear gain, not guaranteed silence; explicit mute state remains caller-owned. The helper does not read or play audio, access devices, measure peaks/RMS, decode media, or implement a waveform UI.
- No video-editor timeline, playback engine, branded UI or remote service code is included.


## 12.11 Latest CI state for audio-level and Engine aspect-fit reviews

The exact-head GitHub workflow attempts for Common-Libs audio-level PR #28 (run #115) and Engine aspect-fit PR #26 (run #144) both completed with failure status but recorded no job steps and provided no retrievable logs. The nine local audio-level tests pass under Node.js 22.16.0. The Engine Rust tests could not be run locally because Rust/Cargo are not installed in this environment. Neither exact-target workflow therefore establishes a code-test pass or a code-test failure. Both changes remain unmerged.


## 12.12 Selection rectangle geometry — 14 December 2026

The ArtCraft video-editor selection hit-testing module includes pure rectangle normalization and inclusive rectangle intersection. Brightdesk adapted those two geometry operations into Common-Libs PR #29:

- `rectangleFromPoints(startPoint, endPoint)` normalizes the two pointer coordinates, supports reverse drag direction and returns a frozen rectangle.
- `rectanglesIntersect(first, second)` returns true for overlap, containment and edge/corner contact. Zero-width/height rectangles are allowed; non-finite or inverted rectangles are rejected.
- Nine focused tests pass against the exact branch source/test blobs under Node.js 22.16.0; `node --check` passes. The package pins Node.js 26.14.0, and exact-target CI has not yet run.
- This is only a pure geometry foundation. DOM measurements, scroll correction, timeline time/track mapping, object selection, drag/drop and product state remain outside the shared helper. No ArtCraft timeline or UI is copied.


## 12.13 Safe filename component and basename helpers — 14 December 2026

ArtCraft's local download filename module contains general safety rules for filename components. Brightdesk adapted only those rules into Common-Libs PR #30:

- `sanitizeFilenameComponent` strips path separators and unsafe punctuation, neutralizes repeated dot sequences, trims unsafe leading/trailing whitespace/dots, protects Windows reserved device names and truncates by UTF-8 byte length without splitting Unicode code points.
- `buildSafeFilename` combines a sanitized stem and a separately validated extension, with bounded byte budgets and neutral fallbacks.
- Nine focused tests pass against the exact source/test blobs read back from the branch under Node.js 22.16.0; `node --check` passes. Exact Node.js 26.14.0 CI has not yet run.
- The helper only constructs a basename. It does not validate or constrain destination paths, prevent overwrite/collision races, inspect file contents or sandbox filesystem writes. Products must continue to use their own trusted local file service.
- The upstream model/date filename templates, preference serialization, model slug rules, ArtCraft fallback names and product identity are excluded.


## 12.14 Safe-filename workflow status

Common-Libs PR #30 exact-head GitHub quality run #117 failed before recording any job steps; GitHub supplied no retrievable log. The nine focused safe-filename tests pass under Node.js 22.16.0, but exact-target Node.js 26.14.0 verification remains outstanding. This workflow result is neither a test pass nor evidence that the source tests themselves failed.
