# Brightdesk 0.1.0 release preflight

**Result: READY**

Build host: mac

| Check | Result | Detail |
|---|---|---|
| Node.js version | PASS | Found 24.22.2; requires exactly 24.22.2. |
| Dependency lockfile | PASS | Verified lockfile v3 with 584 locked packages. |
| Installed dependencies | PASS | Run npm ci after a lockfile is present. |
| Electron | PASS | Electron must be installed from the locked dependency tree. |
| electron-builder | PASS | electron-builder must be installed from the locked dependency tree. |
| Exact ten-app scope | PASS | Catalogue IDs: pages, sheets, slides, notes, database, forms, lists, planner, todo, loop. |
| All ten approved apps available | PASS | Available: pages, sheets, slides, notes, database, forms, lists, planner, todo, loop; 0 approved apps remain planned. |
| Excluded apps absent | PASS | Excluded from the catalogue: Outlook, OneDrive, Teams. |
| Release metadata | PASS | Version 0.1.0; app ID org.brightdesk.suite. |
| Native platform icon sources | PASS | Verified 11 canonical SVG icon sources for automatic Windows, macOS and Linux conversion. |
| Native icon build resources | PASS | The Suite builder must use the same canonical SVG source on all three platforms. |
| Terms and Conditions | PASS | A readable Terms and Conditions document must ship with every installer. |
| Open-source licence bundle | PASS | MIT source licence and dependency notices must ship with each installer. |
| Windows installer agreement | PASS | NSIS must show the Terms and Conditions and require agreement. |
| macOS DMG agreement | PASS | The DMG must show the Terms and Conditions before the user opens the installed product. |
| macOS DMG agreement labels | PASS | The DMG agreement must use the explicit Accept and Decline labels. |
| macOS PKG agreement | PASS | The PKG must show the Terms and Conditions and require agreement. |
| Linux consent installer | PASS | Linux must include the yes/no agreement installer alongside the package formats. |
| First-launch agreement gate | PASS | The application must request agreement on first launch and when Terms change. |
| Native build host | PASS | Detected darwin; supported native build hosts are Windows, macOS and Linux. |

All release preflight checks passed.
