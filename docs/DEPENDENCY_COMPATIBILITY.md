# Dependency compatibility notes

## Locked glob 7 absolute-ignore backport

The current lockfile resolves `glob@7.2.3` as a CommonJS dependency of the desktop packaging/archive toolchain. Its absolute-ignore matcher incorrectly treats filesystem metacharacters in a literal absolute path as glob syntax. With a working directory/root containing braces or brackets, an intended absolute ignore can therefore fail to exclude the target.

Brightdesk applies a narrow backport to the installed copy from the root `postinstall` script:

- It refuses to run unless the installed version is exactly `7.2.3`.
- It checks the expected upstream source fragments before editing.
- It escapes literal filesystem metacharacters in absolute ignore paths and evaluates those paths against absolute candidates.
- It preserves the existing CommonJS entry point, `.sync` API, package version and lockfile.
- Re-running the patcher is idempotent; an unknown or partially patched source layout fails closed.

The regression tests use the actual installed `glob` package. They cover absolute file ignores beneath brace-containing roots, relative ignores under brace-containing working directories, and absolute directory-subtree ignores beneath bracket-containing roots.

## Audit interpretation

The upstream dependency version remains `7.2.3`, so npm audit continues to report GHSA-c6wh-w8c3-cv3g against the upstream package. The behavioral backport passes Brightdesk's current regression suite, but it does not change package metadata or make npm report the upstream advisory as cleared. Keep the audit result visible until a patched upstream package or a supported parent-dependency migration replaces the affected package.

Do not run `npm audit fix --force`: its current proposal downgrades the approved `electron-builder@26.18.1` toolchain. Do not apply a blanket glob major-version override without verifying every legacy consumer's CommonJS API.

The separate `tar` 8 compatibility work remains tracked in [issue #174](https://github.com/conz20/Brightdesk-suite/issues/174), particularly the native Electron-header download/extraction path and platform installer checks.
