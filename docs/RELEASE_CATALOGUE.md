# Brightdesk signed release catalogue

## Purpose

The Suite can build the approved installer formats and calculate SHA-256 checksums, but those checksums alone do not prove that a release catalogue came from Brightdesk. This contract adds a verification boundary for a future GitHub-only release flow.

The implementation is in `src/release-catalogue.js`. It is deliberately not connected to the updater, download controls or installer actions yet. Update delivery remains unavailable until a trusted Brightdesk signing public key is pinned, a corresponding release-signing workflow is approved, and real platform installation/update tests pass.

## Required release scope

One stable catalogue must contain exactly eleven release entries:

- Brightdesk Office Suite.
- Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace.

Each entry must contain exactly six package records:

| Operating system | Architecture | Package formats |
|---|---|---|
| Windows | x64 | NSIS installer (.exe) |
| macOS | universal | DMG, PKG and ZIP |
| Linux | x64 | AppImage and DEB |

That is 66 packages across the Suite and ten products. This is the current approved build matrix, not a promise that unsupported processor builds exist. The resolver refuses Windows ARM64 and Linux ARM64 packages unless the build matrix is explicitly changed and retested. The catalogue records Linux architecture as the normalized value `x64`; electron-builder's actual package filenames use `x86_64` for AppImage and `amd64` for DEB. The builder and validator account for those filename labels without changing the device architecture recorded in the catalogue.

The default customer-facing choice is the Windows EXE, macOS DMG or Linux AppImage. The macOS universal build supports both Intel and Apple Silicon. Linux DEB remains an explicit alternative for customers who want the Debian package.

## Catalogue payload

The signed payload is JSON with these top-level fields:

- `schemaVersion`: integer `1`.
- `generatedAt`: UTC ISO 8601 timestamp with milliseconds.
- `channel`: `stable` only. Prerelease channels and versions are rejected.
- `releases`: exactly eleven product records.

Each product record contains:

- `productId`: `suite` or one of the ten approved product IDs.
- `version`: stable semantic version.
- `sourceCommit`: full 40- or 64-character source commit ID.
- `dependencyLockSha256`: SHA-256 of the exact dependency lockfile used for the build.
- `artifacts`: exactly six package records.

Each package record contains `platform`, `architecture`, `format`, `fileName`, `downloadUrl`, `bytes`, `sha256` and `minimumOsVersion`. The verifier permits only HTTPS downloads from the official `conz20/Brightdesk-suite` GitHub release-asset path. File names must be safe basenames; package size must be a positive safe integer; and SHA-256 must be a 64-character lowercase hexadecimal digest.

## Signature and verification order

The release envelope has exactly two fields: `payload` and `signature`. The signature is a 64-byte Ed25519 signature encoded as base64. It covers the UTF-8 bytes returned by `canonicalizeCataloguePayload(payload)`, which recursively sorts object keys while preserving array order.

A future release client must:

1. Obtain the catalogue only from the official Brightdesk GitHub release location.
2. Validate the schema and complete 11-product/66-package matrix.
3. Verify the Ed25519 signature with a trusted public key pinned in the application.
4. Compare the candidate version with the installed version and reject equal or older versions.
5. Select only the operating-system, architecture and package format supported by the current device.
6. Download to a temporary location and verify both declared byte size and SHA-256 before exposing an install action.
7. Keep installation behind a separate customer confirmation.
8. Preserve existing product data and settings, and support cancellation/recovery before any release can be marked as accepted.

The verifier provides the reusable operations for steps 2–6: `validateCatalogue`, `verifySignedCatalogue`, `isUpgradeAvailable`, `selectReleaseArtifact` and `verifyArtifactFile`.

## Signing-key handling

No signing key is included in this change. Do not create a signing key from an ordinary development checkout, publish a test key, or silently trust a key received beside the catalogue. The production public key must be confirmed through an independent owner-approved process and pinned in the application. The private key must remain outside the repository and must never appear in build logs or release artifacts.

Tests use a temporary Ed25519 key pair generated in memory. Those test keys prove the verification code works; they are not Brightdesk release keys and must never be used to sign a customer release.

## Current status

- Catalogue schema and strict validation: implemented.
- Ed25519 signature verification helper: implemented and tested with ephemeral test keys.
- Stable-version / no-downgrade check: implemented.
- Platform and architecture package selection: implemented for the current matrix.
- Download size and SHA-256 verification helper: implemented.
- Trusted production key: not supplied or pinned.
- Catalogue generation/signing in GitHub Actions: not configured.
- Update publisher and customer download/install integration: not enabled.
- Real Windows, macOS and Linux upgrade, cancellation, interrupted-download, recovery and data-preservation tests: still required.

Do not describe update delivery as available until the remaining gates pass on one coherent release candidate.




## Pull-request installer verification

Changes to application or packaging inputs run dedicated GitHub-hosted installer checks on Windows, macOS and Linux. Each platform job builds the Suite installer, verifies its files and checksums, builds all ten standalone products, and verifies the product package matrix. These jobs are separate from the full manual release workflow and have read-only repository permissions.

The Suite artifact verifier checks only files directly in the Suite release output directory. Standalone product artifacts are verified separately in their product-specific output folders, so one product's package cannot accidentally satisfy a missing Suite package check. It also checks the exact versioned Suite package filenames for Windows x64, macOS universal and Linux x86_64/amd64 outputs before generating the Suite checksums.

## Platform acceptance checklist

Use the [cross-platform release acceptance checklist](PLATFORM_RELEASE_ACCEPTANCE.md) to record package verification, clean installation, upgrade, cancellation, recovery and data-preservation results for all supported products and package formats. It is a manual evidence record; CI build success alone does not mark these tests as passed.

## Machine-readable schema

The [JSON Schema](../schemas/brightdesk-release-catalogue.schema.json) describes both the unsigned payload and the signed envelope. It is an offline Draft 2020-12 schema, with the approved product identifiers, package fields, package counts and platform/architecture/format combinations.

The schema is the structural contract for editors and external tooling. The JavaScript validator remains authoritative for cross-record checks that the schema cannot express by itself, including one unique record for each of the eleven products, one unique record for each of the six targets per product, product-specific file names and exact versioned GitHub release URLs.

## Building the unsigned catalogue payload

After the Suite and all ten standalone products have been built, run:

```sh
npm run release:catalogue:prepare
```

The builder supports both the local combined `release/` layout and the GitHub collector layout with separate `release/Windows`, `release/macOS` and `release/Linux` folders. It accepts the separated layout only when all three platform folders are present. The builder checks the exact versioned file name for every expected package, refuses missing or duplicate packages, rejects symbolic links and non-regular files, and calculates the actual file size and SHA-256 digest from each installer. It also calculates the SHA-256 digest of the exact root `package-lock.json` and records the full source revision supplied by GitHub Actions. The collector hashes the lockfile in place and does not copy the raw lockfile into the public installer asset directory.

The builder requires these values to be supplied by the release job rather than guessing minimum supported operating-system versions:

- `GITHUB_SHA` (or `BRIGHTDESK_SOURCE_COMMIT`) for the full source revision.
- `BRIGHTDESK_MINIMUM_WINDOWS_VERSION`.
- `BRIGHTDESK_MINIMUM_MACOS_VERSION`.
- `BRIGHTDESK_MINIMUM_LINUX_VERSION`.

The result is written to `release/brightdesk-release-catalogue.payload.json`. It is **unsigned**: this step does not create a signature, access a private key, publish a GitHub release, or enable customer update actions. The payload must still pass the separately approved production signing and release process before it can be trusted by customers.

## Manual GitHub release collection

The manual `Build and verify Brightdesk installers` workflow now asks for the minimum supported Windows, macOS and Linux versions as explicit inputs. After downloading the three verified platform build artifacts, its collector prepares the catalogue from those separated folders.

The unsigned payload is uploaded as a separate, 14-day GitHub Actions review artifact. It is written under the runner's temporary directory, outside `release/`, so it is not included in the complete installer bundle or in the public release assets. The existing public release step still publishes only the verified installer bundle and remains behind its explicit `publish_release` input, which defaults to `false`.

This review artifact is not a signed release catalogue. Production signing, public-key pinning and customer update delivery remain separate approval gates.
