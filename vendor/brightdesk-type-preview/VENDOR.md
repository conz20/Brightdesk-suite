# Brightdesk Type Preview vendor snapshot

This offline snapshot is copied from the Brightdesk-owned
[Brightdesk-Type-Preview](https://github.com/conz20/Brightdesk-Type-Preview)
repository at exact source commit
[\`911557657bdfc10f034877851a0f90c1bab1c6e2\`](https://github.com/conz20/Brightdesk-Type-Preview/commit/911557657bdfc10f034877851a0f90c1bab1c6e2).

## Source files

| Vendored file | Source blob SHA-1 |
|---|---|
| \`src/system-fonts.mjs\` | \`a6f8e7decbfa473fd4ec87f29a9061822a9efcf8\` |
| \`src/native-system-fonts.mjs\` | \`205f190045956e16c328813ee96565a89ca7f153\` |
| \`src/font-catalogue.mjs\` | \`f0c6d7ac42e07df7ae20bc291cd1d82ddb1dcf88\` |

The local \`src/index.mjs\` is a deliberately narrow Suite entry point exporting only the vendored modules above. It does not include preview rendering APIs.

## Scope and safety

- This is a local source snapshot; Suite builds and tests do not fetch Type Preview at runtime.
- The copied modules validate OS-reported font-family/face metadata and provide secure native-helper adapters.
- Native collectors are not copied or built by this snapshot. Windows DirectWrite, macOS Core Text and Linux Fontconfig executables still require separately reviewed build and installer-staging work.
- No Aptos, Microsoft or other font binaries are included.
- System font records must contain OS-reported names and face metadata only; they cannot add font paths, URLs, checksums or Brightdesk asset paths.
- Do not alter this snapshot silently. Refresh from a specific reviewed Type Preview commit, record each source blob SHA and re-run the consuming Suite tests.

This package is intentionally not added as an npm registry dependency. It has no third-party runtime dependencies and is kept outside the root \`packages/*\` workspace glob so the existing lockfile remains unchanged.
