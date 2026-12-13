# ArtCraft v0.41.1 transfer ledger

**Source snapshot:** `storytold/artcraft`, tag `artcraft-v0.41.1`, immutable commit `07ebde1454d4bc99f0d9add90618fb4d871f6b1d`.
**Review date:** 14 December 2026.
**Brightdesk scope:** exactly the 29 repositories listed below. The separate, unrelated non-Brightdesk repository is outside the 29-repository scope and was not touched.

## How to read this ledger

- **On main** means the named file or code is present on the Brightdesk repository's `main` branch.
- **PR in review** means the source adaptation is on a feature branch and is not yet on `main`.
- **Reference/excluded** means a source idea was examined but no ArtCraft code or asset was copied because it was incompatible, redundant, unlicensed or outside Brightdesk's product requirements.
- This is a selective source review, not a claim that every file in ArtCraft's 7,326-entry Git tree has been audited.

## Code and asset transfers

| Source item | Brightdesk destination | Status | Notes |
|---|---|---|---|
| ArtCraft keyboard shortcut matcher and formatter | Brightdesk-Common-Libs `src/keyboard-shortcuts.mjs` | On main before this pass | Framework-neutral local shortcut functions; source MIT attribution retained in `THIRD_PARTY_NOTICES.md`. |
| ArtCraft audio playback coordination | Brightdesk-Common-Libs `src/audio-playback-controller.mjs` | On main before this pass | Coordinates local audio playback; not microphone capture, speech recognition or remote media loading. |
| ArtCraft general command and grouped-command pattern | Brightdesk-Common-Libs `src/command-history.mjs` | PR #27 — not merged | Bounded in-memory history, grouped commands, rollback and failure reporting. Refreshed on current `main`; 15 focused tests pass locally under Node.js 22.16.0. Exact Node.js 26.14.0 CI still required. [PR #27](https://github.com/conz20/Brightdesk-Common-Libs/pull/27). |
| ArtCraft rectangle, ellipse, polygon and star geometry patterns | Brightdesk-Common-Libs `src/shape-geometry.mjs` | **On main** (commit `fe3be196584eeb5c6b4ab875276256346a3713f2`, corrected source in `ab74069a2deee1e0638c43fec6e1ee44bb1e8f1f`) | Pure SVG path helpers with bounded dimensions and parameter ranges; 14 tests pass locally. Source UI, theme, fill/stroke controls and editor state excluded. MIT notice retained. |
| ArtCraft cubic-Bezier interpolation, de Casteljau subdivision and normalized handle bridge | Brightdesk-Common-Libs `src/motion-curves.mjs` | **On main** (handle-bridge commit `f97c7a57cc24848be82223bdf74ec10a8110c98f`, test-tolerance fix `496e70c356d633171104febc3e7c8f6e751f2762`) | Scalar step/linear/Bezier math, exact curve splitting, and conversion between key tangent offsets and normalized `[x1,y1,x2,y2]` controls. Five bridge-specific behavior checks passed in a local Node harness; the full combined 23-case file has not yet been rerun as one suite. No timeline, WASM media-time layer, keyframe manager or UI copied. MIT notice retained. |
| ArtCraft waveform peak resampling and bar geometry | Brightdesk-Common-Libs `src/audio-waveform.mjs` | **On main** (latest repair commit `47ef52f013ec951feab4edaf4c0efd909239207e`) | Takes already-decoded local peak arrays and returns bounded bar geometry/time labels. 11 tests pass locally against exact source/test blobs; no decoder, downloads, player or device code copied. MIT notice retained. |
| ArtCraft pixel aspect-ratio reduction | Brightdesk-Common-Libs `src/aspect-ratio.mjs` | **On main** (commit `665bf52c2bfab1223c0c4cadb2ae1284add1fe84`) | Reduces positive safe-integer pixel dimensions to simplest `w:h` ratio. Six local tests pass. Does not resize or crop media; MIT attribution retained. |
| ArtCraft CSS gradient parser feature (original MIT library referenced by ArtCraft) | Brightdesk-Common-Libs `src/vendor/gradient-parser-1.2.0.mjs` and `src/css-gradient-parser.mjs` | **On main** (commit `43066ec37559b2a40044e0914a403a73f30c41ed`) | Vendored upstream MIT v1.2.0 ESM parser/stringifier with 65,536-character input bound; full MIT text retained at `licenses/gradient-parser-MIT.txt`. Seven test cases added; GitHub Actions failed before job steps started (`runner_id: 0`), so tests are not claimed as passed. |
| ArtCraft solid formatting-colour values | Brightdesk-Design-System `css/formatting-palette.css` | **On main** (commit `8c0048eb00738e6cd92056164ab993551661d421`) | 242 local swatches in 22 hue families with neutral `--bd-format-*` names. Optional stylesheet only; workspace/product tokens unchanged. Six regression tests added and present; source MIT licence retained. |
| ArtCraft local debounce callback pattern | Brightdesk-Common-Libs `src/debounce.mjs` | PR #25 — not merged | Framework-neutral trailing debounce with cancellation, flush and pending-state controls; six focused tests pass locally under Node.js 22.16.0. Exact Node.js 26.14.0 CI still required. [PR #25](https://github.com/conz20/Brightdesk-Common-Libs/pull/25). |
| ArtCraft RGB-to-HSV colour-picker calculation | Brightdesk-Common-Libs `src/color-conversion.mjs` | PR #26 — not merged | Framework-neutral hex/RGB/HSV conversion with strict validation and immutable results; ten focused tests pass against exact branch blobs locally under Node.js 22.16.0. Exact Node.js 26.14.0 CI still required. [PR #26](https://github.com/conz20/Brightdesk-Common-Libs/pull/26). |
| ArtCraft decibel/gain and waveform display curves | Brightdesk-Common-Libs `src/audio-levels.mjs` | PR #28 — not merged | dB/linear-gain conversions, configurable volume-slider mapping and logarithmic waveform-bar fraction; nine focused tests pass against exact branch blobs locally under Node.js 22.16.0. Exact Node.js 26.14.0 CI still required. [PR #28](https://github.com/conz20/Brightdesk-Common-Libs/pull/28). |
| ArtCraft timeline selection rectangle geometry | Brightdesk-Common-Libs `src/selection-geometry.mjs` | PR #29 — not merged | DOM-independent drag-rectangle normalization and inclusive rectangle intersection; nine focused tests pass and exact branch blobs match local test inputs under Node.js 22.16.0. Exact Node.js 26.14.0 CI still required. [PR #29](https://github.com/conz20/Brightdesk-Common-Libs/pull/29). |
| ArtCraft portable download filename-component rules | Brightdesk-Common-Libs `src/safe-filename.mjs` | PR #30 — not merged | Neutral basename sanitizer and filename builder with unsafe-character removal, repeated-dot handling, Windows device-name protection and UTF-8 byte limits; nine focused tests pass against exact branch blobs locally under Node.js 22.16.0. Exact Node.js 26.14.0 CI still required. [PR #30](https://github.com/conz20/Brightdesk-Common-Libs/pull/30). |
| ArtCraft aspect-preserving image sizing pattern | Brightdesk-Engine `crates/brightdesk-engine-core/src/media_dimensions.rs` | PR #26 — not merged | Dependency-free dimension planning and Rust integration tests; does not decode, resize or write image bytes. Refreshed on current `main`; Rust tests are not locally verified because Rust/Cargo are unavailable here. [PR #26](https://github.com/conz20/Brightdesk-Engine/pull/26). |
| ArtCraft MIME-to-extension enum | Brightdesk-Engine `crates/brightdesk-engine-core/src/media_file_type.rs` | On main before this pass | Existing Brightdesk adaptation with attribution; it maps a trusted MIME value and is not a file-signature sniffer. |
| ArtCraft normalize.css reference | Brightdesk-Design-System `css/normalize.css` | On main before this pass | Optional, unbranded standalone baseline with its complete MIT text and original author attribution. |
| ArtCraft-bundled three-dots v0.3.2 indicators | Brightdesk-Design-System `css/three-dots.css` | **On main** | Only the generic typing and bricks loading patterns were adapted with `bd-` class names, `currentColor`, and a reduced-motion static fallback. Original MIT text and attribution are retained in `licenses/three-dots-MIT.txt` and `THIRD_PARTY_NOTICES.md`; usage is documented in `docs/LOADING_DOT_INDICATORS.md`. |
| Archivo variable font | Brightdesk-Fonts `assets/fonts/archivo/Archivo-Variable.ttf` | Already on main | OFL 1.1 text and original family/copyright provenance retained. |
| Geist Mono variable font | Brightdesk-Fonts `assets/fonts/geist-mono/GeistMono-Variable.ttf` | Already on main | OFL 1.1 text and original family/copyright provenance retained. |
| Inter variable font | Brightdesk-Fonts `assets/fonts/inter/Inter[opsz,wght].ttf` | Already on main; exact match verified | Source and destination Git blob ID are both `047c92f6e2212473dc436020afed689527076d44`. Added exact source Inter OFL notice at `licenses/inter-artcraft-source-OFL.txt`; existing Inter licence not overwritten. |
| Carter One font family | Brightdesk-Fonts `assets/fonts/carter-one/CarterOne.ttf` | Already on main; no new binary available in ArtCraft tag | ArtCraft contains `CarterOneRegular.json` glyph-outline data and lists Carter One under OFL 1.1; Brightdesk already has the TTF and `licenses/carter-one-OFL.txt`, so no duplicate was added. |

The font source record is [docs/artcraft-font-intake-2026-12-14.md](https://github.com/conz20/Brightdesk-Fonts/blob/main/docs/artcraft-font-intake-2026-12-14.md).

## All 29 Brightdesk repositories

| Repository | Main-branch record / transfer state |
|---|---|
| Brightdesk-suite | This ledger and the living evaluation are on `main`; local media/background-work architecture briefs remain in place. |
| Brightdesk-Pages | Existing `docs/LOCAL_DOCUMENT_MEDIA_WORKFLOW.md`, `docs/SHAPE_GEOMETRY_INTEGRATION.md` and `docs/CSS_GRADIENT_INTEGRATION.md` merged in PR #295. `docs/FORMATTING_COLOR_PALETTE_INTEGRATION.md` is in review PR (protected `main`); not yet merged. |
| Brightdesk-Sheets | Existing `docs/LOCAL_SPREADSHEET_IMPORT_AND_PREVIEW.md` and `docs/FORMATTING_COLOR_PALETTE_INTEGRATION.md` on `main`; palette note keeps cell/chart formatting distinct from semantic status colours. |
| Brightdesk-Decks | `docs/LOCAL_PRESENTATION_MEDIA_WORKFLOW.md`, motion/waveform/shape/gradient integration notes and `docs/FORMATTING_COLOR_PALETTE_INTEGRATION.md` on `main`; README references shape, ratio, motion, waveform and gradient foundations. Product UI/animation/playback not claimed complete. |
| Brightdesk-Notes | Existing `docs/LOCAL_NOTE_ATTACHMENTS_AND_MEDIA.md` and `docs/FORMATTING_COLOR_PALETTE_INTEGRATION.md` on `main`; palette is optional for user-selected note/highlight/tag colours, not system states. |
| Brightdesk-Database | Existing `docs/LOCAL_DATABASE_IMPORT_AND_EXPORT.md` on `main`. |
| Brightdesk-Forms | Existing `docs/LOCAL_FORM_RESPONSE_IMPORT_AND_EXPORT.md` and `docs/FORMATTING_COLOR_PALETTE_INTEGRATION.md` on `main`; optional palette for authored form theme colours only, not validation/status states. |
| Brightdesk-AI | `docs/ARTCRAFT_REFERENCE_AND_EXCLUSIONS.md` added to `main`. |
| Brightdesk-Lists | Existing `docs/LOCAL_LIST_BULK_OPERATIONS.md` and `docs/FORMATTING_COLOR_PALETTE_INTEGRATION.md` on `main`; palette may serve user-defined tags and highlights, not status/priority semantics. |
| Brightdesk-Planner | Existing `docs/LOCAL_PLANNER_BACKGROUND_WORK.md` on `main`. |
| Brightdesk-To-Do | Existing `docs/LOCAL_TO_DO_REMINDER_AND_JOB_STATE.md` on `main`. |
| Brightdesk-Workspace | Existing `docs/LOCAL_WORKSPACE_ASSET_WORKFLOW.md` on `main`. |
| Brightdesk-Fonts | Archivo, Geist Mono, Inter and Carter One are already on `main`; the three ArtCraft variable-font binaries and their OFL notices have exact source/destination Git blob matches. `docs/THIRD_PARTY_FONT_LICENSING_REVIEW.md` records the comparison and the README links it; Carter One source cross-check retained. |
| Brightdesk-Localization | `docs/LOCALIZATION_AND_LANGUAGE_RESOURCE_GUIDANCE.md` added to `main`; no language pack was imported. |
| Brightdesk-Engine | Existing MIME and local-file helpers and media contract are on `main`; refreshed aspect-fit helper and tests remain in PR #26, not merged. Superseded stale PR #25 was closed. |
| Brightdesk-Design-System | Existing normalize.css and three-dot indicators are on `main`; optional formatting palette `css/formatting-palette.css` (242 swatches/22 families), API guide, six tests and full MIT notice are on `main`. Palette is isolated from product/workspace accent tokens. |
| Brightdesk-Common-Libs | Keyboard, local playback, shape geometry, motion curves, waveform geometry, aspect-ratio and CSS gradient parser utilities are on `main`; command history, debounce, RGB/HSV colour conversion, audio level mappings, selection geometry and safe filename helpers remain in PRs #27, #25, #26, #28, #29 and #30, not merged. Superseded stale PR #24 was closed. |
| Brightdesk-Common-Actions | `docs/BACKGROUND_ACTION_AND_RECOVERY_PATTERNS.md` added to `main`; hosted ArtCraft job workflows excluded. |
| Brightdesk-Developer-Tools | `docs/BUILD_AND_VALIDATION_LESSONS.md` added to `main`; no ArtCraft build workspace or workflow copied. |
| Brightdesk-Extensions | `docs/EXTENSION_BOUNDARIES_AND_LOCAL_PROCESSING.md` added to `main`; no extension runtime or provider code copied. |
| Brightdesk-Wiki | `docs/ARTCRAFT_EVALUATION_INDEX.md` added to `main`; customer-facing help remains Brightdesk-original. |
| Brightdesk-Release-Tools | `docs/CROSS_PLATFORM_RELEASE_REVIEW.md` added to `main`; no ArtCraft packaging or release workflow copied. |
| Brightdesk-Services | `docs/OPTIONAL_SERVICE_BOUNDARIES.md` added to `main`; ArtCraft session/API/job services excluded. |
| Brightdesk-Type-Preview | `docs/OFFLINE_PREVIEW_AND_RESOURCE_LIMITS.md` added to `main`; ArtCraft remote font-loading UI excluded. |
| Brightdesk-Assets | `docs/THIRD_PARTY_ASSET_AND_LICENCE_REVIEW.md` added to `main`; ArtCraft branded or separately restricted media excluded. |
| Brightdesk-Printing | `docs/LOCAL_MEDIA_AND_PRINT_WORKFLOWS.md` added to `main`; no compatible upstream print subsystem identified in reviewed files. |
| Brightdesk-Voice | `docs/LOCAL_AUDIO_PROCESSING_PATTERNS.md` added to `main`; playback utility is not speech recognition; third-party sounds excluded. |
| Brightdesk-Archives | `docs/SAFE_CHECKPOINT_AND_RECOVERY_PATTERNS.md` added to `main`; remote provider job checkpoints excluded from Git backup/recovery. |
| Brightdesk-Resource-Delivery | `docs/LOCAL_RESOURCE_DELIVERY_PATTERNS.md` added to `main`; remote media/CDN cache excluded. |

## Source exclusions that remain in force

Do not copy:
- ArtCraft project identity, logos, wordmark, product marks or provider/service logos;
- external generation/provider API clients, credentials, session cookies, account flows, cost estimation, credits, subscriptions or billing;
- remote queues, job status URLs, provider polling or customer-content uploads;
- HTTP/CDN media caches, remote font loading or arbitrary external download URLs;
- third-party sounds, meme/likeness imagery, skybox textures, motion-capture assets or other content that the upstream NOTICE excludes from its general code licence;
- framework-specific UI that would replace Brightdesk's Electron, Design-System or local native contracts without a separately approved architecture decision.

Preserve third-party copyright lines, exact licence texts, reserved font names and attribution when reuse is permitted. Removing a product's branding does not remove legal notice obligations.


## Template and preset audit

A full tagged-tree filename search for template/preset/example resources found only three separately defined preset files:

- `frontend/libs/components/keybinds/src/lib/presets.ts`: a `Gamer` default and `Blender-like` 3D-editor keymap. This is tied to ArtCraft's camera, scene-transform, timeline, recording, PageDraw and moodboard actions. It is not a Word/Pages, spreadsheet, slide, notes or task template.
- `frontend/libs/components/video-editor/src/lib/fps/presets.ts`: a small frame-rate list (24, 25, 30, 60 and 120 fps).
- `frontend/libs/components/video-editor/src/lib/retime/presets.ts`: a constant-rate video retiming configuration helper.

No standalone document, spreadsheet, slide-deck, notebook or note-template collection was identified in the `artcraft-v0.41.1` tree. The README's references to sibling products (including WordCraft) do not make those separate projects part of this tagged source tree; only `frontend/apps/artcraft` is present under `frontend/apps/`.

The 3D keymap was not copied. Brightdesk-Common-Libs already provides physical-key matching, preset/base/override resolution, binding conflict detection with context gating, editable-field handling and platform-aware shortcut formatting. Brightdesk products should define their own action IDs and product-appropriate shortcut sets. The frame-rate and retime presets have no identified role in the ten Office-style products and were not imported.

This is a verified absence from the separately named template/preset files in this tag, not proof that no sample content or defaults are embedded inside every source file. Any embedded template candidate would need its exact file contents and licence reviewed before reuse.

## Verification state

- Repository documentation and font notice updates listed above were written to their respective `main` branches. They are source-review and provenance records, not claims that a customer feature is finished.
- Common-Libs shape geometry (`src/shape-geometry.mjs`), motion curve/interpolation/subdivision/normalized-handle helpers (`src/motion-curves.mjs`), local waveform geometry (`src/audio-waveform.mjs`), pixel aspect-ratio formatting (`src/aspect-ratio.mjs`) and the vendored CSS gradient parser (`src/vendor/gradient-parser-1.2.0.mjs` with the Brightdesk wrapper `src/css-gradient-parser.mjs`) are committed to `main`. The Design-System formatting palette is also committed to `main` as an optional stylesheet. The shape suite (14 cases), the 18 existing motion/subdivision cases and the waveform suite (11 cases) were separately checked locally under Node.js 22.16.0. Five new bridge-specific motion checks passed in a separate local Node harness after the test was changed to use a 1e-12 tolerance for floating-point handle offsets. The full combined 23-case motion test file has not yet been rerun as one suite. The six aspect-ratio tests pass locally. The CSS gradient parser has seven focused tests in the repository; its GitHub Actions job failed before running steps with `runner_id: 0`, so those tests are not claimed as passed. Common-Libs pinned Node.js 26.14.0 full CI remains unverified.
- PR #24 (Common-Libs command history) is open. The GitHub quality workflow failed with no retrievable step output; do not treat it as a successful run.
- PR #25 (Engine dimension planning) is open. The Rust workflow failed before any step output was available; do not treat it as a successful run.
- The earlier Engine/Design-System/font imports have their own recorded validation statuses in the living evaluation. A later documentation commit does not retroactively turn an earlier failed or absent workflow into a pass.
- No unverified code change has been merged to bypass required checks.

The next code merge gate is successful exact-head CI on PR #24 and PR #25. Product-by-product integration is a separate step; the shared shape, motion, waveform, aspect-ratio and CSS gradient parser helpers are available on Common-Libs `main`, but the ledger does not claim they are already integrated into the ten apps.


## Additional filesystem safety review

The ArtCraft `filesys` helpers were inspected against Brightdesk Engine's existing local-file helper. No filesystem code was imported: the source cross-device rename can overwrite a destination, the source file-size helper uses metadata that follows symlinks, and the source recursive-delete helper logs and continues rather than surfacing errors. Brightdesk Engine already has a Brightdesk-owned helper based on `symlink_metadata`, explicit I/O results and bounded text reads. The exact source paths, blob IDs and compatibility findings are recorded in `Brightdesk-Engine/docs/LOCAL_MEDIA_PROCESSING.md`.


## Additional licensing and UI transfer — 14 December 2026

- Brightdesk-Fonts now has `docs/THIRD_PARTY_FONT_LICENSING_REVIEW.md`, linked from its README. It records exact Git blob matches for the Archivo, Geist Mono and Inter variable-font binaries and their three SIL OFL 1.1 notice files at the pinned ArtCraft tag. No duplicate font binary was required.
- Brightdesk-Design-System now has `css/three-dots.css`, `licenses/three-dots-MIT.txt`, `docs/LOADING_DOT_INDICATORS.md`, an updated `THIRD_PARTY_NOTICES.md`, and a README link. Only the generic `.dot-typing` and `.dot-bricks` indicators bundled in ArtCraft's `base.css` were adapted from three-dots v0.3.2. The CSS uses Brightdesk-prefixed classes, inherits `currentColor`, and stops animation under `prefers-reduced-motion`.
- The exact three-dots MIT licence Git blob was compared with the upstream `v0.3.2` licence and matches. The new CSS and documents were read back from `main`. This import has not yet been reported as CI-verified.


## Pages shape and gradient notes merged

Pages PR #295 merged successfully to `main` at commit `cc779e08e7ca7678fe2e8be682438fff637d6f7e`. The pull request added:
- `docs/SHAPE_GEOMETRY_INTEGRATION.md`, describing the shared Common-Libs geometry helpers as a foundation only;
- `docs/CSS_GRADIENT_INTEGRATION.md`, describing local gradient AST parsing without claiming gradient UI or rendering.

All three required workflows passed: Brightdesk archive validation, README freshness and Brightdesk Pages desktop installers. Both files were subsequently fetched from Pages `main` and verified.


## Additional local interaction utility — 14 December 2026

- ArtCraft's Pagedraw `SideToolbar.tsx` contains a small React-hook-based trailing debounce. Brightdesk adapted only the timer behaviour into `src/debounce.mjs` on a dedicated branch; no React, toolbar, styling or product UI was copied.
- Common-Libs PR #25 (`https://github.com/conz20/Brightdesk-Common-Libs/pull/25`) adds the framework-neutral helper, package subpath and root export, six focused tests, a public API guide, and the upstream MIT attribution. The helper exposes cancellation, immediate flush and pending-state inspection; it does not persist documents or own background saves.
- Six focused tests passed under the available Node.js 22.16.0 runtime. The Common-Libs repository pins Node.js 26.14.0; no exact-target workflow run is available yet. The helper is therefore **not on main** and must remain unmerged until exact-head quality checks pass.
- Common-Libs PR #24 (command history) and Engine PR #25 (aspect-fit dimension planning) are also still not on `main`. Their recent GitHub jobs completed with failure status but exposed no steps or retrievable logs. Do not interpret those results as successful tests or confirmed test-code failures.


## Exact-commit workflow check after the 14 December additions

- **Brightdesk-Fonts:** push run [#418](https://github.com/conz20/Brightdesk-Fonts/actions/runs/49163097646) for the font review/README commit completed with failure status. The single job exposed zero steps and no retrievable log. This is not evidence that font licence tests ran or failed; the new review file is committed to `main`, but this exact commit is not CI-verified.
- **Brightdesk-Design-System:** no push workflow run or combined status was returned for the loading-indicator README commit. The stylesheet, guide, exact MIT licence and notice were read back from `main`, but this addition is not CI-verified.
- **Brightdesk-suite:** no push workflow run or combined status was returned for the evaluation update. The ledger and evaluation are on `main`; this documentation update is not a product build or code test.
- Do not infer a test pass from an empty status list or a missing workflow run. Do not rerun these private-repository workflows automatically; first resolve the repository's hosted-runner availability and confirm the intended CI capacity.


## Formatting-palette consumer routing

The optional solid-colour formatting palette is canonical in Brightdesk-Design-System and is referenced by three formatting-focused apps:

- Pages: text, highlight, shape/border and table shading; note remains in review PR because `main` is protected.
- Notes: optional user-selected note, highlight and tag colours; no system-state colours.
- Forms: optional authored form theme colours; no required/invalid/success state colours.
- Lists: optional user-defined tag/category/highlight colours; no status/priority colours.
- Sheets: cell font/fill/borders and chart/data-point colours; semantic success/warning/error/selection colours remain product-owned.
- Decks: text, shape fills, outlines, charts and tables; product theme and interface accent tokens remain unchanged.

No palette CSS file is duplicated into the app repositories. They point to the canonical optional Design-System stylesheet to avoid divergent copies. The optional palette is not imported globally and does not replace Brightdesk workspace colours.


## RGB/HSV colour conversion helper — 14 December 2026

- The source `frontend/libs/components/pagedraw/src/lib/components/ui/SideToolbar.tsx` contains an inline RGB-to-HSV conversion used to initialise a shape-colour picker. Brightdesk has adapted the basic calculation into `src/color-conversion.mjs` on a dedicated Common-Libs branch.
- Common-Libs PR #26 (`https://github.com/conz20/Brightdesk-Common-Libs/pull/26`) adds six pure conversion functions covering short/long hex, RGB byte channels and HSV degrees/percentages. It includes strict validation, immutable return values, ten focused tests, package exports, documentation and upstream MIT provenance.
- The exact module and test Git blobs were read back from the branch and matched the local test inputs. `node --check` passed and ten focused tests passed under Node.js 22.16.0. The repository pins Node.js 26.14.0; an exact-target workflow run has not appeared yet. This is **not on main** and no product integration is claimed.
- Alpha, palettes, contrast decisions, theme tokens, UI and persistence remain product-owned; no React picker or ArtCraft visual styling was copied.


## Refreshed code-review branches — 14 December 2026

- **Common-Libs command history:** the earlier PR #24 had diverged two commits ahead and thirteen behind current `main`. Its implementation, tests, API documentation, package exports and attribution have been reapplied in current-main PR #27. The 15 focused test cases pass locally under Node.js 22.16.0; the repository requires Node.js 26.14.0. PR #24 was closed as superseded; PR #27 is the active review.
- **Engine aspect-fit planning:** the earlier PR #25 had drifted one commit behind current `main`. Its source, seven Rust integration tests, module export, documentation and attribution have been reapplied in current-main PR #26. Rust/Cargo are not available in this local environment, so no local Rust test pass is claimed. PR #25 was closed as superseded; PR #26 is the active review.
- The Common-Libs exact-head workflow for PR #27 (run [#114](https://github.com/conz20/Brightdesk-Common-Libs/actions/runs/49164233021)) completed with failure status but exposed zero job steps and no retrievable log. This does not establish a test pass or a code-test failure.
- The Common-Libs workflows for debounce PR #25 (run [#112](https://github.com/conz20/Brightdesk-Common-Libs/actions/runs/49163499386)) and colour conversion PR #26 (run [#113](https://github.com/conz20/Brightdesk-Common-Libs/actions/runs/49164002996)) likewise completed with failure status before any steps were recorded; logs were unavailable.
- Refreshed Engine PR #26 now has workflow run [#144](https://github.com/conz20/Brightdesk-Engine/actions/runs/49164348140), which completed with failure status but exposed zero job steps and no retrievable logs. This does not establish a Rust test pass or a code-test failure; the implementation remains unverified. The original PR #25 run was blocked in the same way.
- All four code PRs remain unmerged. No branch protection or validation gate was bypassed.


## Audio level and display-curve helper — 14 December 2026

- ArtCraft's `frontend/libs/components/video-editor/src/lib/timeline/audio-display.ts` and `audio-constants.ts` contain reusable decibel/linear-gain mappings, a curved volume-slider mapping and a logarithmic waveform-height calculation. Brightdesk adapted these into `src/audio-levels.mjs` in Common-Libs.
- PR #28 (`https://github.com/conz20/Brightdesk-Common-Libs/pull/28`) adds configurable dB limits and curve exponents, five pure conversions/display functions, package exports, API documentation, provenance and nine focused tests. The minimum dB floor is not treated as mute; mute remains an explicit caller-owned state.
- The exact module and test Git blobs were read back from the feature branch and matched the local test inputs. Nine tests pass under Node.js 22.16.0 and the source syntax check passes. Common-Libs pins Node.js 26.14.0; no exact-target workflow run had appeared when this entry was written. The helper is **not on main** and no product integration is claimed.
- No ArtCraft video-editor timeline state, audio playback engine, device access, media decoding or UI was included.


## Latest audio-level CI result

- Common-Libs audio-level PR #28 exact-head workflow [run #115](https://github.com/conz20/Brightdesk-Common-Libs/actions/runs/49164702572) completed with failure status. The job exposed zero steps and no retrievable log. The nine focused tests passed locally under Node.js 22.16.0, but GitHub's exact-target Node.js 26.14.0 run did not execute a recorded test step. Do not report it as a pass or as a confirmed code-test failure.


## Selection rectangle geometry — 14 December 2026

- ArtCraft's `frontend/libs/components/video-editor/src/lib/timeline/components/selection-hit-testing.ts` contains two pure geometric rules used by marquee selection: normalizing a rectangle from two pointer positions and testing inclusive axis-aligned rectangle intersection. Brightdesk extracted only those rules into `src/selection-geometry.mjs`.
- Common-Libs PR #29 (`https://github.com/conz20/Brightdesk-Common-Libs/pull/29`) adds `rectangleFromPoints` and `rectanglesIntersect`, nine focused tests, package subpath/root exports, API documentation and MIT provenance.
- The exact source and test Git blob IDs read back from the branch match the files used for the local test run. All nine tests pass under Node.js 22.16.0 and the source syntax check passes. The Common-Libs pinned target is Node.js 26.14.0; exact-target CI has not yet appeared. This change is **not on main**.
- The adaptation excludes DOM measurement, scroll offsets, timeline time-to-pixel mapping, track/layer models, editor selection state and drag/drop UI. Products must supply both rectangles in the same coordinate space.


## Latest selection-geometry CI result

- Common-Libs PR #29 exact-head quality workflow [run #116](https://github.com/conz20/Brightdesk-Common-Libs/actions/runs/49165014329) completed with failure status. Its single job recorded zero steps and no retrievable log. The nine focused tests pass locally under Node.js 22.16.0, but the repository pins 26.14.0 and the exact-target workflow did not record test execution. This is not evidence of either a test pass or a code-test failure.


## Safe filename component helper — 14 December 2026

- ArtCraft's `crates/desktop/artcraft/src/core/state/app_preferences/preferred_download_filename.rs` contains generic unsafe-character filtering, repeated-dot neutralization, UTF-8 filename length bounds and Windows device-name protection. Brightdesk adapted those generic rules into Common-Libs `src/safe-filename.mjs`.
- Common-Libs PR #30 (`https://github.com/conz20/Brightdesk-Common-Libs/pull/30`) adds `sanitizeFilenameComponent` and `buildSafeFilename`, nine focused tests, package subpath/root exports, documentation and upstream MIT provenance.
- The adaptation uses neutral `file` fallback and `file_` reserved-name prefix; it excludes ArtCraft's filename preferences, model slug conventions, date tokens and product settings.
- The exact module and test Git blob IDs read back from the branch match the local files used for testing. All nine tests pass under Node.js 22.16.0 and the source syntax check passes. Common-Libs pins Node.js 26.14.0; exact-target CI has not yet appeared. This addition is **not on main**.
- The helper returns a basename only and does not replace trusted destination resolution, safe file creation, collision handling or filesystem access controls.


## Latest safe-filename CI result

- Common-Libs PR #30 exact-head quality workflow [run #117](https://github.com/conz20/Brightdesk-Common-Libs/actions/runs/49165317198) completed with failure status. Its job recorded zero steps and no retrievable log. The nine focused tests pass locally under Node.js 22.16.0, but this does not establish a run on the repository's pinned Node.js 26.14.0. Do not interpret the workflow status as a code-test pass or a confirmed code-test failure.
