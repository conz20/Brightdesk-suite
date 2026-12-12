# Brightdesk signed release-manifest trust

## Purpose and boundary

This is the Suite's trusted main-process entry point for verifying the customer release catalogue. It consumes the detached Ed25519 signature format and the canonical hierarchical Brightdesk Release Tools v1 manifest.

- Common-Libs provides the exact-byte Ed25519 verifier.
- Release Tools owns the canonical schema, builder, artifact audit and signing workflow.
- The Suite owns customer-side signature verification, catalogue freshness policy and lifecycle coordination.
- The ten product repositories remain the source of truth for their own product code and build commits.

The Suite must not introduce a competing flat package-array manifest. The Release Tools v1 format is exactly 11 repository records and six artifacts per repository, or 66 artifacts total.

## Runtime helper

`src/release-manifest-trust.js` is CommonJS and must be loaded from the trusted Electron main process only. It provides:

- `verifyBrightdeskReleaseManifest({ manifestBytes, signatureBytes, trustedKeys })`
- `validateReleaseManifestV1(manifest)`
- `compareStableReleaseVersions(left, right)`
- `createReleaseAssetUrl(version, filename)`

The helper verifies the detached signature over the exact manifest bytes before using manifest content. It then checks the canonical 11-repository/66-artifact structure, source repository identities, exact source commit format, version consistency, platform/format pairs, safe filenames, byte sizes and SHA-256 values. It accepts either the current embedded-workspace release mode (all ten product packages and the Suite from the exact same Suite commit) or the proposed product-source mode (each product package from its own product repository); it rejects a mixed source mode or any embedded product commit that differs from the Suite build commit.

This validator does not fetch or download files, install or update applications, delete user files, or trust a public key supplied by a renderer. The separate `release-catalogue-client.js` fetches and verifies the signed catalogue in the main process; `release-installer-download.js` handles selected package downloads.

## Release collector and signing integration

The Suite's draft `.github/workflows/build-release.yml` collector is designed to run only for an owner-triggered `workflow_dispatch` from `main`, on a GitHub-hosted Linux runner after the Linux, Windows and macOS builds have uploaded their verified platform bundles.

The collector:
1. Creates a short-lived GitHub App installation token scoped to `conz20/Brightdesk-Release-Tools` with `contents:read`. The App ID and private key are read only by the token-minting step; the private Release Tools checkout uses `persist-credentials: false`.
2. Checks out Release Tools at immutable commit `a76d206f73fdf63823e96333f32668e134c04cdb` and runs its checked-in Node tests before using its builder or signer. The current Suite pin `a76d206f73fdf63823e96333f32668e134c04cdb` was inspected and its builder, auditor and schemas do not support `minimumOsVersion`. Draft Release Tools PR #17 proposes compatible support at head `52529b1e7cf617789914b31cf4d3dcb6afd63853`. Its CI has not executed: GitHub reported no runner assignment (`runner_id: 0`, empty runner name and no steps). Keep the Suite's immutable pin unchanged until that PR is reviewed and its full tests run successfully on a GitHub-hosted runner.
3. Stages one actual file for each of the eleven targets and six required platform/format pairs into a temporary flat directory. It rejects missing or duplicate files, symbolic links, unsafe filenames, incorrect versions and invalid source commits. Its manifest input records the exact Suite `github.sha` for all eleven outputs because the current main build uses the embedded product workspaces from that one Suite checkout.
4. Runs the Release Tools v1 manifest builder and 66-file SHA-256 audit, then signs the completed manifest's exact bytes with Ed25519 using the protected signing environment.
5. Removes the temporary staging copies and invokes the Suite's own trusted-manifest verifier against the final release folder. That final check requires a non-empty owner-approved public-key allow-list, verifies the detached signature, and rechecks all 66 actual installer byte sizes and SHA-256 digests before the combined bundle can be uploaded for the separate manual publication job.

The collector does not use product repository tips or unreviewed PR heads as build provenance, does not grant Release Tools write access, and does not expose App or signing private keys to product build jobs. The Release Tools revision is pinned, not a floating branch.

**This is draft workflow integration, not a completed release.** Release Tools PR #17 and Common-Libs PR #23 remain unmerged draft dependencies. Release Tools PR #17 contains the proposed minimum-OS compatibility implementation, but its test suite is not verified because GitHub did not allocate a runner. The GitHub App secrets `BRIGHTDESK_RELEASE_TOOLS_APP_ID` and `BRIGHTDESK_RELEASE_TOOLS_APP_PRIVATE_KEY`, plus signing secrets `BRIGHTDESK_RELEASE_SIGNING_PRIVATE_KEY` and `BRIGHTDESK_RELEASE_SIGNING_KEY_ID`, have not been created or changed here. The Suite trust file intentionally contains no production public key. Until the owner configures the App credentials, provisions the protected signing key and pins the matching reviewed public key in the Suite, the collector/final verifier must fail closed. No real 66-installer bundle has been built or published by this change.

## Source provenance

The Suite target must name `conz20/Brightdesk-suite` and record the exact Suite build commit. Each product target must name its own exact product repository and record the commit used for its platform builds. Do not use the latest product repository tip if it is not the commit that produced the package.

The current Suite main workflow and the proposed PR #143 source-of-truth pipeline differ. The existing workflow uses embedded product workspaces; the proposal builds the ten product sources from their owning repositories. The new release flow must not be enabled until PR #143 is reconciled with Release Tools v1 and its exact-source CI/installer evidence is complete.

## Signature trust, rotation and freshness

The detached signature format is defined by Common-Libs and Release Tools. The production public key is not included in this change. Until the owner-approved public key is reviewed and bundled, the runtime has no trusted production key and must fail closed.

A valid Ed25519 signature authenticates the exact bytes; it does not prove that a manifest is the newest one. Before showing an update, the Suite must compare the signed version against the installed and previously accepted release version and persist anti-downgrade state. Any deliberate downgrade requires a separate explicit user action and verified rollback path.

For key rotation, a Suite release should temporarily trust both old and new public keys before the release workflow starts signing with the new key. Remove an old key only after the customer channel has had a reviewed transition release.

## Signed-catalogue freshness and anti-downgrade

`src/release-catalogue-policy.js` evaluates a manifest only after the signature and v1 structural validator have returned a verified result. It rejects unsigned/unverified candidates, non-stable customer-channel versions, candidates below the installed version, and candidates below the highest stable version previously accepted. It returns the next high-water version so the trusted Suite main process can persist it.

The Suite main process now has a persistent store in its per-user application-data area. It writes the highest accepted stable version atomically after successful signature and policy verification, then loads that value before later checks. The store rejects malformed, oversized, non-regular and symbolic-link state files; it does not silently reset a damaged anti-replay record. This implementation is covered by the focused release-catalogue tests.

The main process also exposes a guarded IPC operation for checking the official latest GitHub release. The Apps screen can request a check and displays the returned status without accepting renderer-supplied keys, URLs or version state. The client verifies the exact signed manifest bytes, validates the 11/66 manifest, checks that the signed version matches the release tag, and only then passes the verified result to the persistent anti-replay store.

The bundled public-key allow-list is intentionally empty in this draft. Until an owner-approved public key is pinned and the matching protected signing secret is configured in GitHub, the client returns “not configured” without making a network request. The UI only offers installer downloads after a signed catalogue has been verified and accepted. `release-catalogue-client.js` selects the signed package for the running OS and architecture: Windows x64 NSIS `.exe`, macOS universal `.pkg`, or Linux x64 `.deb`. `release-installer-download.js` downloads in the main process, restricts redirects to approved GitHub asset hosts, streams into a private temporary file, checks the exact signed size and SHA-256, and atomically places the verified installer in `Downloads/Brightdesk Verified Installers`. With the public-key list currently empty, the download action is not available in this draft build.

This policy does not implement a downgrade. Any later rollback feature must be a separate, explicit, reviewed action with a platform recovery point and must never bypass signature, package-hash or user-data-preservation checks.

## Verified package download

The Apps screen does not accept a URL, filename, version, size or digest from the renderer. After a successful signed-catalogue check, the main process resolves the product's manifest record and selects the approved package for the running platform and architecture:

| Platform | Selected format |
|---|---|
| Windows x64 | NSIS \`.exe\` |
| macOS x64 / ARM64 | Universal \`.pkg\` |
| Linux x64 | DEB \`.deb\` or portable AppImage \`.AppImage\` |

The selected filename, exact byte size, SHA-256 and minimum OS version come from the signed manifest. Before queueing, downloading or opening a package, the trusted main process checks the signed minimum against Electron `process.getSystemVersion()`. Missing, malformed or unreadable host OS versions and devices below the signed minimum are blocked. Linux customers can choose either the DEB package or the portable AppImage. The download helper rebuilds the official Suite GitHub release URL from the signed release version and filename, follows only approved GitHub asset redirects, streams to a private temporary file, rejects a size or digest mismatch, and publishes the completed file into the customer's `Downloads/Brightdesk Verified Installers` folder without overwriting an existing file. A verified AppImage receives executable permission only after its signed size and SHA-256 checks pass. The Apps screen offers separate Download DEB and Download AppImage (portable) actions.

This is a **verified download and user-confirmed OS hand-off**, not an automatic installation. The main process re-verifies the saved package and displays a confirmation dialog with Cancel as the default. Windows/macOS/DEB packages are handed to the OS installer; a Linux AppImage is launched directly through the existing no-shell product launcher after confirming its executable path. Brightdesk never opens packages automatically, does not elevate privileges itself, and does not mark a DEB/OS-managed application installed merely because an installer opened or an AppImage ran. Existing customer documents are not changed by the download/open flow. After the OS hand-off, the Apps manager provides a manual **Check installation** action: it refreshes the native OS record and confirms only when the recorded installer type and product version match the signed package. This is a manual status check, not an automatic callback from the operating-system installer. Standalone uninstall handlers are implemented for registered Windows NSIS, macOS app bundles, Linux DEB packages and user-owned AppImages. They require explicit confirmation, remove only the registered application and preserve user documents/settings. Real-device Windows/macOS/Linux acceptance and data-preservation evidence remain outstanding. Native repair and rollback still require their own platform handlers.

## Product manager integration

The existing Suite Apps screen remains the customer-facing place for installation management. Keep these states separate: available, in Suite, OS-installed, running, update available, and downloaded/verified.

The Suite's installation-state detector follows a conservative rule: a positive native record confirms installation; missing or unreadable evidence is not automatically interpreted as absence. A negative or unknown state must not be used to launch an app. Only the main process can return installation state, and the Open installed app handler performs a fresh native check immediately before launching.

The Suite draft now includes read-only native installation detection:
- Windows x64 queries the current-user and machine-wide uninstall registry records, requiring the exact Brightdesk product display name and a non-conflicting Brightdesk publisher.
- macOS checks standard system and user Applications folders, then verifies the bundle's `CFBundleIdentifier` from `Contents/Info.plist`.
- Linux x64 checks the exact DEB package name. It also recognises a portable AppImage only when the exact Brightdesk desktop entry points to a real executable `.AppImage` whose filename, byte size and SHA-256 match the product's AppImage in the latest accepted signed catalogue. The AppImage is labelled **Portable AppImage registered**, not Installed on this device, because it is not a DEB installation.

The main process returns confirmed installed or unknown for the current supported sources. Missing Windows uninstall registration and no matching macOS bundle in the standard Applications folders remain unknown rather than confirmed absent. On Linux, a valid DEB record confirms a DEB installation; a valid signed AppImage registration confirms only a portable AppImage. Missing or unreadable records and unsigned/mismatched AppImages remain unknown. Unreadable registry/bundle/package data and unsupported architectures also fail to unknown. The Apps manager shows OS-installed state separately from `in Suite` membership. Its Open installed app action rechecks native state in the main process before launching; Open in Suite opens the bundled workspace and is a separate action. A downloaded file or opened installer never sets OS-installed state.

The Suite draft stages downloads in the customer's Downloads folder, checks the package's full SHA-256 and exact size against the signed manifest, and hands off only after explicit customer confirmation. AppImages are launched directly without a shell and remain portable rather than DEB-installed. It does not elevate privileges or claim that the OS installer succeeded. Installer completion is verified manually against native OS records. Native update and repair require further platform adapters; standalone uninstall handlers exist for Windows NSIS, macOS app bundles, Linux DEB packages and user-registered AppImages, with confirmation and explicit user-data preservation. These uninstall handlers still need real-device Windows/macOS/Linux acceptance and rollback/data-preservation evidence. The ten product repositories do not need duplicate private signing keys or independent signed catalogues.

Do not expose this module through renderer globals, do not fetch from third-party hosts, and do not bundle Brightdesk-AI.


## Signed minimum operating-system requirements

The Suite v1 manifest validator requires a numeric dotted `minimumOsVersion` value on every artifact. The value must contain one to four numeric components. All six artifact formats for a platform and all eleven release targets must use the same minimum value for that platform.

The protected owner-only release workflow requires three explicit inputs: minimum Windows version, minimum macOS version, and minimum Linux kernel version. The Suite staging step places the matching platform value into all 66 artifact inputs; the Suite's own manifest verifier rejects missing, malformed or inconsistent values. No customer minimum is inferred or filled with a default.

**External release-builder gate:** The pinned private Release Tools revision `a76d206f73fdf63823e96333f32668e134c04cdb` was inspected and confirmed incompatible: the input builder rejects/drops `minimumOsVersion`, and the auditor plus both JSON schemas do not allow it. Draft Release Tools PR #17 adds minimum-OS validation and preservation to the builder, auditor and schemas. However, its test job has not run because GitHub failed before runner assignment (`runner_id: 0`, no runner name and no steps). The Suite pin is deliberately unchanged. Do not collect or sign a real 66-installer bundle until PR #17 is tested and reviewed and the Suite pin is updated in a separate reviewed change. No real 66-installer collection or signing run has been performed by this draft.

The Suite checks the signed value in the trusted main process before a product package is queued, before any verified download is started, and again before the saved package is opened. Windows and macOS use Electron's host OS version; Linux uses the kernel version returned by Electron. A missing or incomparable host version fails closed. This is an installer compatibility gate; it does not confirm that an installation has completed.


## Signed minimum operating-system requirements

The canonical Release Tools v1 schema requires a numeric dotted `minimumOsVersion` on every one of the 66 artifact records. Values contain one to four numeric components, for example `10.0.19045`. All artifacts for the same platform must use the same minimum value across all eleven targets. Missing, malformed or inconsistent values cause the builder, auditor and Suite consumer to reject the manifest.

The owner supplies three explicit inputs to the protected manual release dispatch: minimum Windows version, minimum macOS version and minimum Linux kernel version. The Suite staging helper validates and writes those inputs into all artifacts before the canonical builder hashes them and the signing step signs the exact manifest bytes. No version is guessed or silently defaulted.

At runtime the trusted Suite main process compares the signed requirement with the actual OS version reported by Electron before queueing, downloading or opening a package. Windows and macOS use the host OS version; Linux uses the kernel version. If the host version cannot be read or is below the signed minimum, the action fails closed. This gate does not itself confirm that installation completed.
