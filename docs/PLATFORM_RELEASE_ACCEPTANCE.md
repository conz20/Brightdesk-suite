# Brightdesk cross-platform release acceptance

## Purpose

Use this checklist to decide whether one exact Brightdesk release candidate is ready for customer installation. It covers the Brightdesk Office Suite and all ten standalone products. It is a test record, not proof that a test has been performed.

Do not mark a row as passed without recording the exact build revision, package checksum, test machine, operating-system version and evidence location. A GitHub Actions build passing does not replace a real installation and upgrade test on the target operating system.

## Release candidate identity

Record these values before testing:

| Field | Required record |
|---|---|
| Release version | Stable semantic version |
| Source revision | Full source revision SHA used by the build |
| Root dependency lock | SHA-256 of the exact root package-lock.json |
| Catalogue | Schema version, generation time and signature verification result |
| Build workflows | Exact GitHub Actions run IDs and conclusions |
| Test operator | Person performing the test |
| Test date | UTC date |
| Minimum supported OS | Explicit Windows, macOS and Linux values used in the catalogue |
| Evidence location | Links to retained logs, screenshots and test notes |

## Package inventory: all 66 files

The release candidate must contain exactly eleven product entries and six package files per product. Verify each file's exact name, non-zero byte size, SHA-256, catalogue URL and declared minimum OS before installation testing.

| Product | Windows x64 EXE | macOS universal DMG | macOS universal PKG | macOS universal ZIP | Linux x64 AppImage | Linux x64 DEB |
|---|---|---|---|---|---|---|
| Brightdesk Office Suite | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Pages | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Sheets | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Decks | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Notes | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Database | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Forms | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Lists | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Planner | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| To Do | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |
| Workspace | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |

A checked box means the package file and catalogue metadata have been independently inspected. It does not mean that the package has been installed successfully.

## Installation checks

Run these tests on clean supported Windows, macOS and Linux machines. Test all eleven product targets. On macOS, test the DMG, PKG and ZIP separately. On Linux, test AppImage and DEB separately.

For every package:

- [ ] The package opens or starts using its documented operating-system method.
- [ ] The installer identifies the correct Brightdesk product and release version.
- [ ] The customer can see and accept the applicable Brightdesk terms before installation completes.
- [ ] Declining or cancelling does not leave a partially installed application or corrupt an existing installation.
- [ ] The product installs into the expected location and can be launched from the operating system.
- [ ] The Suite detects a separately installed product where the operating system registers it.
- [ ] **Open desktop app** opens the standalone application; **Add to Suite** changes only Suite workspace membership.
- [ ] The first launch works without creating an account, subscription, activation or cloud dependency.
- [ ] The app works with the network disconnected after installation, except for explicitly approved update and official language-resource checks.
- [ ] No customer document or local settings are uploaded, replaced or removed by installation.

Platform-specific checks:

| Platform | Additional checks |
|---|---|
| Windows EXE | Check install-location choice, Start Menu entry, desktop shortcut, launch and uninstall entry. |
| macOS DMG | Open the image, confirm the app can be copied to Applications, eject the image and launch the copied app. |
| macOS PKG | Complete the package installation, confirm its destination and launch from Applications. |
| macOS ZIP | Extract the archive, move the app to Applications and launch it. |
| Linux AppImage | Confirm executable launch from a user-selected location without requiring a system install. |
| Linux DEB | Install through the supported package manager, launch the app, and confirm package-manager removal works. |

## Upgrade, cancellation and recovery checks

Perform these checks for every product and supported platform, using a real earlier Brightdesk build with representative local documents and settings.

- [ ] Upgrade from the previous supported stable release to the candidate release.
- [ ] Confirm existing documents, databases, attachments, settings and user-selected file locations remain intact.
- [ ] Confirm an upgrade does not create duplicate operating-system launch entries.
- [ ] Cancel an upgrade before it commits and confirm the previous installed version still launches.
- [ ] Interrupt a package download and confirm the incomplete file is not treated as verified or installable.
- [ ] Change a downloaded package after verification and confirm the size or SHA-256 check rejects it.
- [ ] Simulate a failed install and confirm the documented recovery path restores a launchable application without deleting customer data.
- [ ] Confirm the installer does not downgrade an installed stable release.
- [ ] Confirm the Suite and all ten products report a consistent stable release version.

A test must record what the installer actually does. Do not mark recovery or rollback as passed merely because the installer exits with an error.

## Release-catalogue checks

- [ ] The payload validates against schemas/brightdesk-release-catalogue.schema.json.
- [ ] The JavaScript validator accepts exactly eleven approved product records and 66 approved package records.
- [ ] The catalogue contains one unique record for every product and platform/architecture/format target.
- [ ] Every package URL is an HTTPS asset URL under the official Brightdesk Suite GitHub release path for the same version.
- [ ] Every package filename matches the product, version, architecture and format.
- [ ] Every declared size and SHA-256 matches the actual package bytes.
- [ ] The full source revision and root dependency-lock SHA-256 match the release build.
- [ ] Every minimum supported OS value was explicitly confirmed and matches the tested support baseline.
- [ ] The Ed25519 signature verifies against the production public key pinned in the released application.
- [ ] A changed payload, wrong key, missing signature, duplicate product, unsupported target or malformed package is rejected.
- [ ] Equal or older versions are not offered as upgrades.

Test keys generated by unit tests are not production release keys. Do not use them for a customer release.

## Results record

Keep one result row for each package and each real-device test. Use PASS, FAIL or NOT RUN; never leave an ambiguous blank result in the final review.

| Product | Package / OS | Test revision | Result | Evidence link | Defect / follow-up |
|---|---|---|---|---|---|
|  |  |  | NOT RUN |  |  |

## Release decision

A release candidate is not ready for customers until:

1. All 66 package files and catalogue entries have been verified.
2. The production catalogue signature has been verified using the pinned production public key.
3. Every required clean installation and upgrade test has passed on the supported operating systems and package formats.
4. Cancellation, interrupted-download, recovery and customer-data preservation checks have passed.
5. All failures are fixed and the complete exact-head CI suite passes again.
6. The release owner has reviewed the evidence and explicitly approved publication.

Until those conditions are met, keep the release in draft, keep customer update/download actions disabled, and describe untested platform behaviour as not yet verified.
