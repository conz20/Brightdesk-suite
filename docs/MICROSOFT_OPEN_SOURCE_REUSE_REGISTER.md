# Microsoft open-source reuse register

**Last reviewed:** 13 December 2026  
**Purpose:** Keep Microsoft-published reusable source in one portfolio record so engineers do not repeat source discovery, licensing checks or product mapping.

This register covers selected public source snapshots acquired for Brightdesk's ten products. It does not mean those files are integrated into the running application. Each product's `docs/MICROSOFT_SOURCE_IMPORT_MAP.md` and local `src/vendor/microsoft/` tree remain the detailed source and licence record.

## Reuse map

| Upstream source | Licence / revision | Brightdesk repositories | Intended reuse | Current state |
|---|---|---|---|---|
| [Fluent UI Web Components](https://github.com/microsoft/fluentui/tree/master/packages/web-components) | MIT; package **3.2.6**, upstream commit `e94c027c56db4f2b5596fdcec57a2f7486c27ef0` | All ten products | Common UI building blocks such as buttons, inputs, dialogs, menus, tabs, listboxes and controls | Selected source snapshots copied with original MIT notice and per-file hashes. Not connected to product renderers. |
| [Open XML SDK](https://github.com/dotnet/Open-XML-SDK) | MIT; selected revision `431ab05cf160248cc3885a4a766026d4f8243792` where recorded | Pages, Sheets, Decks | WordprocessingML, SpreadsheetML and PresentationML package parts and document-format handling | Selected C# source and notices preserved. Not a complete SDK, not compiled, and not integrated into Electron/Node. |
| [Open XML PowerTools](https://github.com/OfficeDev/Open-Xml-PowerTools/tree/vNext) | MIT; archived upstream `vNext` snapshot | Pages, Sheets, Decks | Word, spreadsheet and presentation package conversion, manipulation and helper workflows | Selected C# modules and MIT notices preserved. Upstream is archived; dependency closure and compatibility are not established. |
| [Microsoft Power Fx](https://github.com/microsoft/Power-Fx) | MIT; `main` snapshot | Sheets, Database, Forms, Lists | Reusable formula/expression evaluation, candidate for calculated columns and validation rules | Selected C# source snapshots and notices preserved. Not connected; full .NET dependency closure and local runtime strategy remain unresolved. |

Product-specific details:
- [Pages source map](https://github.com/conz20/Brightdesk-Pages/blob/main/docs/MICROSOFT_SOURCE_IMPORT_MAP.md)
- [Sheets source map](https://github.com/conz20/Brightdesk-Sheets/blob/main/docs/MICROSOFT_SOURCE_IMPORT_MAP.md)
- [Decks source map](https://github.com/conz20/Brightdesk-Decks/blob/main/docs/MICROSOFT_SOURCE_IMPORT_MAP.md)
- [Notes source map](https://github.com/conz20/Brightdesk-Notes/blob/main/docs/MICROSOFT_SOURCE_IMPORT_MAP.md)
- [Database source map](https://github.com/conz20/Brightdesk-Database/blob/main/docs/MICROSOFT_SOURCE_IMPORT_MAP.md)
- [Forms source map](https://github.com/conz20/Brightdesk-Forms/blob/main/docs/MICROSOFT_SOURCE_IMPORT_MAP.md)
- [Lists source map](https://github.com/conz20/Brightdesk-Lists/blob/main/docs/MICROSOFT_SOURCE_IMPORT_MAP.md)
- Planner, To Do and Workspace have their per-repository Microsoft source maps at the same `docs/MICROSOFT_SOURCE_IMPORT_MAP.md` path.

## Brightdesk sharing rules

1. **Brightdesk Design System is the home of Brightdesk-owned UI.** Keep Brightdesk tokens, visual rules, accessibility conventions and original components there. Do not put Microsoft's trademarks, icons, fonts, product artwork or trade dress into Brightdesk branding.
2. **Product packages remain offline and independently buildable.** The current Fluent UI source snapshots are kept as local, pinned acquisition copies in the ten product trees. They are not runtime dependencies on another Brightdesk repository, a CDN or a Microsoft service.
3. **Do not update ten copies by hand.** When an upstream Fluent UI snapshot is deliberately refreshed, use its exact upstream commit and manifest, preserve the MIT licence and per-file hashes, and update each affected product's source map and regression checks in the same reviewed change. The current local copies are not yet a shared, integrated component package.
4. **Keep file-format and formula code in their actual product scope.** Open XML document-package code is relevant to Pages, Sheets and Decks. Power Fx is a possible shared expression engine for Sheets, Database, Forms and Lists. Do not add these C# projects to unrelated products merely to create uniformity.
5. **Share through tested interfaces before runtime reuse.** A future .NET helper, native bridge or shared component package must have a stable API, an explicit owner, a licence/dependency inventory, offline operation and tests on Windows, macOS and Linux. Do not use copied source folders as a substitute for a working package integration.
6. **Retain every upstream notice.** Each local vendor folder must retain the original licence and any NOTICE / attribution obligations. Check the current source map and upstream manifest before changing, deleting or redistributing material.

## Brightdesk-owned implementation inspired by the research

Brightdesk Sheets has a separate, Brightdesk-written offline formula-library foundation:
- `src/formula-library.js` expands named ranges and reusable custom formula functions grouped in local formula modules.
- `src/formula.js` passes expanded formulas into the existing Sheets calculator.
- `src/workbook-model.js` preserves definitions when a workbook is normalized and reopened.
- `tests/formula-library.test.js` contains regression coverage for normalization, custom functions, named ranges, nesting, circular definitions and workbook persistence.

This is not copied Microsoft Excel code and is not the full Excel formula language. A customer-facing formula-library editor and broader formula coverage are not yet implemented.

## Screened but not imported

These projects were inspected and deliberately excluded from the current product source imports:

- [Advanced Formula Environment](https://github.com/microsoft/advanced-formula-environment) and [Excel Labs](https://github.com/microsoft/Excel-Labs): MIT, but the former repository contains documentation and examples only; the sample custom functions target Excel's ScriptLab runtime and include external HTTP requests. Excel Labs is an Office add-in, and its generative-AI and Agent Mode features rely on hosted model/Excel capabilities.
- [Connected Workbooks](https://github.com/microsoft/connected-workbooks): MIT TypeScript code for workbook/table generation, but online-opening uploads files to Excel for the web and Power Query helpers target Microsoft's hosted workbook environment. The remaining table/grid helpers overlap the existing ExcelJS-based Brightdesk implementation, so adding a second XLSX writer would add duplicate functionality and dependencies.
- [Power Fx host samples](https://github.com/microsoft/power-fx-host-samples): sample hosts, not a drop-in Electron engine. The actual Power Fx source snapshot is already preserved in the four relevant product repositories.
- [Monaco Editor](https://github.com/microsoft/monaco-editor): MIT browser code editor. It is a possible future query/code editor building block, but it does not replace a document editor, spreadsheet formula editor or database UI; no additional dependency was justified for the current product scope.
- [Python in Excel](https://github.com/microsoft/python-in-excel), [Data Science Editor for Excel](https://github.com/microsoft/data-science-editor-excel), [PPT-Eval](https://github.com/microsoft/ppteval), [Presentations](https://github.com/microsoft/presentations) and [PowerPoint Generator](https://github.com/microsoft/IF-PowerPoint-Generator): rely on Office hosts, OneDrive/PowerPoint Online, hosted execution, Azure or remote AI, or are evaluation tools rather than offline product engines.
- [Microsoft FORMULA](https://github.com/microsoft/formula): an old .NET Framework / Visual Studio / Python 2 formal-verification project, not a practical Electron or Rust runtime dependency.

The complete proprietary Microsoft Office applications are not provided as public source repositories. Only explicitly published, appropriately licensed source has been acquired. No Microsoft Office proprietary application code, Microsoft logos, product icons, fonts or visual identity assets have been copied.

## Status and verification

- The source snapshots are present on the listed product `main` branches.
- Runtime integration is **not verified** for Fluent UI, Open XML SDK, Open XML PowerTools or Power Fx.
- Sheets' Brightdesk-owned formula-library tests, lock verification, licence verification, release preflight and high-severity npm audit passed on GitHub Actions before the Microsoft source-import merge. The merged Sheets installer and README checks also passed.
- Pages, Decks, Database, Forms, Planner, To Do and Workspace completed their corresponding post-merge product installer/quality and README checks successfully.
- Notes and Lists source imports reached `main`, but their post-commit Actions jobs failed before any steps were recorded and GitHub provided no job logs. Those checks are **not verified**; no claim is made that the imported source passed their CI.
- No installers or public releases were built or published as part of this source-reuse work.

A copied source file is an acquired option, not a working feature. Mark a feature implemented only after its dependency closure, build, runtime behaviour, offline use, licence obligations and cross-platform tests are all verified.
