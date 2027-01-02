# Microsoft and open-source source reuse register

**Reviewed:** 12 December 2026  
**Scope:** Brightdesk's ten customer products and shared engineering repositories.  
**Status:** Source discovery and compatibility register. This document does not claim that upstream code has already been imported or integrated.

## The repository catalogues

- [All Microsoft organisation repositories](https://github.com/orgs/microsoft/repositories?type=all)
- [OfficeDev organisation repositories](https://github.com/orgs/OfficeDev/repositories)
- [dotnet organisation repositories](https://github.com/orgs/dotnet/repositories)

The Microsoft organisation catalogue contains many kinds of repositories: libraries, samples, developer tools, operating-system projects, APIs and infrastructure. It is not a source-code download for the commercial Word, Excel, PowerPoint, OneNote, Access, Forms, Planner or To Do applications. Microsoft has not published the complete source code for those commercial desktop applications in these catalogues.

Use public source code only. Do not try to access private repositories, private build systems, protected product code or restricted assets.

## Source selection rules

1. Prefer a small, relevant component over copying an entire upstream application.
2. Inspect the exact source files, dependency graph, generated files, build requirements and per-file licensing before import.
3. Keep each imported component in the repository that owns the feature. Put genuinely shared, small and language-native utilities in the relevant Brightdesk shared repository.
4. Do not duplicate Brightdesk source between repositories as a substitute for a documented package or integration contract. Where local vendoring is needed for offline builds, record the exact upstream commit, source paths and blob hashes, as already done for Brightdesk's own shared libraries.
5. Retain the complete upstream copyright and licence notices. For Apache-2.0 code, also retain required NOTICE content and record modifications. A repository-level licence does not automatically cover every bundled icon, font, image, sample document or dataset.
6. Do not import third-party logos, names, icons, fonts, screenshots, product artwork or other brand assets. Fluent UI's root MIT licence specifically notes that referenced fonts and icons have separate terms.
7. Keep Brightdesk fully offline-capable. Do not introduce an Office.js CDN, Microsoft account, Graph API, cloud collaboration service, telemetry, subscription or remote document-processing dependency.
8. Import through a review branch and pull request. Update dependency manifests, lockfiles, third-party notices, product documentation and tests together. Do not merge or publish releases as part of source intake.

## Microsoft-owned and Microsoft-maintained source candidates

The commit identifiers below pin the inspected source snapshot. Re-check the upstream default branch and licence before each later import; a pin is evidence of what was inspected, not a claim that it is the latest future revision.

| Source | Inspected revision | Licence / technical fit | Intended Brightdesk use |
|---|---|---|---|
| [microsoft/roosterjs](https://github.com/microsoft/roosterjs) | `b88c6b30ca70a1fc2c151fc3e78f60d2df2ed795` | MIT. Framework-independent rich-text editor, but the current source is a multi-package TypeScript workspace. Its checked-in package manifests use workspace package versions of `0.0.0`; its editor facade depends on the content-model core, API, DOM, plugins, types and related packages. | Highest-priority Microsoft code candidate for Pages and Notes. Import as a complete, pinned, tested package set or use the published build only after its exact version and dependency licences are verified. Do not copy one isolated file and claim the editor is integrated. |
| [microsoft/fluentui](https://github.com/microsoft/fluentui) | `e94c027c56db4f2b5596fdcec57a2f7486c27ef0` | MIT for software. Primarily a large React component monorepo, with a separate Web Components project. Referenced fonts and icons have separate licensing terms. | Design-System research and selected component code only where the existing vanilla HTML/CSS/Electron architecture can consume it. Do not import Microsoft fonts, icons, logos or branded artwork. |
| [microsoft/fast](https://github.com/microsoft/fast) | `cc7d9f5c47f8cd36c9b1cd5fc7058db33f8bb2a6` | MIT. Native Web Components based on web standards; designed to integrate with different frameworks and build systems. TypeScript/package integration is still required. | Design-System candidate for isolated accessible Web Components. Assess whether a small subset adds value over Brightdesk's existing components before importing. |
| [microsoft/monaco-editor](https://github.com/microsoft/monaco-editor) | `e9e9150579fa9c3681559eb8370e8df10d9f01b3` | MIT for Monaco. It is the editor component from VS Code, not a general database or document editor. The distribution contains additional language assets and third-party notices that must be audited. | Database query/script editor only; not the Database table, relationship or storage engine. Bundle locally and verify offline operation if selected. |
| [microsoft/Extensible-Storage-Engine](https://github.com/microsoft/Extensible-Storage-Engine) | `7030fe7407615160e54d152e4ef704eede2fdd7e` | MIT. C++/CMake storage-engine source. Compatibility with Brightdesk's supported Windows, macOS and Linux builds has not been demonstrated. | Database research only until a cross-platform build, storage format, maintenance status and native integration are proven. Do not adopt as the shared Database engine by repository name alone. |
| [microsoft/FluidFramework](https://github.com/microsoft/FluidFramework) | `b3cd0b4bbf14e2d30b5215f6d783f77a33c820ed` | MIT. Designed for distributed, real-time collaborative applications. | **Not selected for implementation.** Brightdesk's approved local-first scope excludes cloud sync and collaboration. Retain as background research only; do not introduce its distributed runtime. |
| [OfficeDev/office-add-in-samples](https://github.com/OfficeDev/office-add-in-samples) | `213fba1124f261959c58a8ac09c5f027ce3a748a` | MIT sample repository. Examples target the Office Add-ins host and Office JavaScript APIs. | Study Word, Excel and PowerPoint workflows, commands, tables, charts and dialogs. Copy an individual example only after removing the Office-host dependency and proving the adapted code is self-contained and offline. |
| [OfficeDev/office-js](https://github.com/OfficeDev/office-js) | Repository README inspected 12 December 2026 | The README says its associated npm package is no longer officially supported and directs add-ins to load Office.js from Microsoft's CDN. | **Do not add as a Brightdesk runtime dependency.** It is an Office-host API, not the source code for Word/Excel/PowerPoint, and the CDN approach conflicts with Brightdesk's offline requirement. |
| [dotnet/Open-XML-SDK](https://github.com/dotnet/Open-XML-SDK) | `431ab05cf160248cc3885a4a766026d4f8243792` | MIT. C#/.NET SDK for OPC packages and WordprocessingML, SpreadsheetML and PresentationML. | Strong technical reference for DOCX/XLSX/PPTX structure and validation. The current Brightdesk JavaScript/Electron product architecture cannot simply paste C# files into its renderer. Consider a native/service boundary only if a measured need justifies the additional runtime and toolchain. |

## Ten-product acquisition map

| Brightdesk product | Microsoft source coverage | Additional source to assess when Microsoft has no reusable implementation | Destination |
|---|---|---|---|
| **Pages** | RoosterJS editor; OfficeDev Word examples; Open XML SDK format reference | [WordCraft](https://github.com/storytold/wordcraft), whose source offers MIT OR Apache-2.0 licensing. Its Rust architecture is not a drop-in JavaScript module; exclude all ArtCraft branding and assets. | Brightdesk-Pages for editor/document code; Brightdesk-Common-Libs only for genuinely shared primitives. |
| **Sheets** | OfficeDev Excel examples/custom-function samples; Open XML SDK SpreadsheetML reference | [GridCraft](https://github.com/storytold/gridcraft), MIT OR Apache-2.0. It is a Rust spreadsheet application, so import selected compatible crates or integrate through an explicit native boundary rather than copying app-level UI wholesale. | Brightdesk-Sheets and Brightdesk-Engine where the native engine contract belongs. |
| **Decks** | OfficeDev PowerPoint samples; Open XML SDK PresentationML reference | Use existing presentation-format libraries already present in the Brightdesk source before selecting another library. Inspect the Decks manifest and lockfile before adding dependencies. | Brightdesk-Decks. |
| **Notes** | RoosterJS editing/content-model work; Fluent UI / FAST for component research | Assess a small, local rich-text or Markdown implementation only if RoosterJS does not meet the product's needs. | Brightdesk-Notes; shared UI components belong in Brightdesk-Design-System. |
| **Database** | Monaco for a query editor; ESE for storage-engine research only | [DuckDB](https://github.com/duckdb/duckdb), MIT, is an in-process analytical database candidate. It is a substantial C++ project and needs native build and cross-platform packaging proof before adoption. | Brightdesk-Database for product UI/query tools; Brightdesk-Engine for a proven native database boundary. |
| **Forms** | OfficeDev examples for question/input interactions and dialog patterns; no Microsoft Forms application source identified | [FormKit](https://github.com/formkit/formkit), MIT, is a React/Vue form framework. Its framework dependencies must be assessed before reuse in Brightdesk's existing renderer. | Brightdesk-Forms. |
| **Lists** | Fluent UI table/list patterns and Web Components research | [Tabulator](https://github.com/tabulator-tables/tabulator), MIT, is a framework-agnostic interactive JavaScript data-grid library with sorting, filtering, editing and other table features. Its GitHub repository contains source modules but no committed `dist/` build output, so a local offline build and dependency review are required. [TanStack Table](https://github.com/TanStack/table), MIT, remains an alternative headless table/grid logic candidate. | Brightdesk-Lists; Tabulator is a promising UI-grid candidate but has not been copied or integrated. |
| **Planner** | Fluent UI interaction patterns; no public Microsoft Planner application source identified | [Frappe Gantt](https://github.com/frappe/gantt), MIT, is a small JavaScript SVG Gantt chart library suitable for a local task-timeline view. [Super Productivity](https://github.com/super-productivity/super-productivity), MIT, is a larger offline-first task/planner reference; inspect and adapt individual logic only. | Brightdesk-Planner. Frappe Gantt v1.2.2 source has been staged in `src/vendor/frappe-gantt/` on draft PR [#54](https://github.com/conz20/Brightdesk-Planner/pull/54); it is not yet wired into the Planner UI. |
| **To Do** | Fluent UI interaction patterns; no public Microsoft To Do application source identified | Super Productivity (MIT) for local task, recurrence and daily-planning behaviour; use only selected, compatible code after dependency and feature review. | Brightdesk-To-Do. |
| **Workspace** | FAST / Fluent UI for reusable interface ideas; RoosterJS for rich text; Fluid Framework is explicitly excluded from runtime adoption | Reuse selected local editor, list and document primitives from the product sources and approved shared libraries. Do not introduce a collaborative/cloud engine. | Brightdesk-Workspace and the shared Design-System/Common-Libs where ownership is truly shared. |

## Verified licensing notes for non-Microsoft candidates

- WordCraft and GridCraft each contain both `LICENSE-MIT` and `LICENSE-APACHE`. Their READMEs identify the projects as MIT OR Apache-2.0. Preserve the selected licence's complete terms, upstream notices and any required attribution for every imported component. Do not import their product names, logos, icons, screenshots, fonts or other brand assets.
- TanStack Table declares MIT. Its framework adapters are separate from the core; select only the required packages.
- FormKit declares MIT but its framework implementation is React/Vue-oriented.
- DuckDB declares MIT and is an in-process analytical database, but source licence compatibility does not prove native packaging or cross-platform suitability.
- Super Productivity declares MIT and describes itself as private/offline-first. The whole application is not a drop-in Brightdesk module and contains integrations that are outside Brightdesk's approved scope.

A project being MIT or Apache-2.0 licensed means its covered code may be reused under the applicable conditions; it does not make the code automatically compatible with Brightdesk, and it does not grant rights to the project's trademarks or separately licensed assets.

## Immediate import order

1. **Pages / Notes:** complete a source-level RoosterJS package and integration assessment. If adopted, bring in the complete compatible package set with provenance, notices, local build output and editor regression tests.
2. **Sheets:** continue the GridCraft source-level transfer already being evaluated for Sheets; compare each imported crate to existing spreadsheet code and keep Rust/native boundaries explicit.
3. **Design-System:** evaluate FAST's Web Components and selected Fluent UI code separately. Do not copy icons/fonts or import a React framework solely to obtain visual styling.
4. **Database:** evaluate Monaco as a local query editor and DuckDB as a separate native storage/analytics option. They solve different problems and must not be treated as interchangeable.
5. **Planner:** Frappe Gantt v1.2.2 is staged as a pinned source snapshot in draft PR [Brightdesk-Planner #54](https://github.com/conz20/Brightdesk-Planner/pull/54). It still needs local bundler integration and runtime/UX tests before it becomes a feature. **Forms, Lists, To Do and Workspace:** continue evaluating the external candidates listed above feature-by-feature; no Microsoft commercial product source has been found for these products in the public repositories reviewed here.

## Current completion truth

- The ten Brightdesk product repositories were located and their README files were read during this source discovery stage.
- Microsoft and OfficeDev source repositories and the listed licences/readmes were inspected.
- This register has not imported, compiled or run any upstream application code. No feature should be marked implemented because it appears in this register.
- Actual code import must be delivered as focused pull requests in the owning repositories. Each import must identify the exact upstream commit and paths, include required notices, update lockfiles/build steps, run targeted tests and prove offline packaging before it is described as integrated.
