# Dependency compatibility notes

## Locked glob 7 absolute-ignore backport

The current lockfile resolves `glob@7.2.3` as a CommonJS dependency of the desktop packaging/archive toolchain. A root-relative absolute ignore such as `/skip.log` is combined with the configured `root` path and reparsed as a glob. When that path contains braces, it can be expanded instead of treated literally, so the intended exclusion can be bypassed. The same backport covers bracket and other glob metacharacters in the literal root path.

Brightdesk applies a narrow backport to the installed copy from the root `postinstall` script:

- It refuses to run unless the installed version is exactly `7.2.3`.
- It checks the expected upstream source fragments before editing.
- It resolves root-relative absolute ignores only after the configured root is known, escapes metacharacters in the literal root prefix, and preserves glob operators in the caller-supplied suffix (for example `/private/**`).
- It creates the absolute matcher with Windows path escaping explicitly enabled after normalising the path separators.
- It preserves the existing CommonJS entry point, `.sync` API, package version and lockfile.
- Re-running the patcher is idempotent; an unknown or partially patched source layout fails closed.

The regression tests use the actual installed `glob` package. They mirror the advisory's `/skip.log` plus `root{7,8}` case, retain relative-ignore control coverage, and check `/private/**` beneath a bracket-containing root. The caller's glob suffix remains active rather than being converted into a literal path.

## Audit interpretation

The upstream dependency version remains `7.2.3`, so npm audit continues to report GHSA-c6wh-w8c3-cv3g against the upstream package. The behavioral backport passes Brightdesk's current regression suite, but it does not change package metadata or make npm report the upstream advisory as cleared. Keep the audit result visible until a patched upstream package or a supported parent-dependency migration replaces the affected package.

Do not run `npm audit fix --force`: its current proposal downgrades the approved `electron-builder@26.18.1` toolchain. Do not apply a blanket glob major-version override without verifying every legacy consumer's CommonJS API.

The separate `tar` 8 compatibility work remains tracked in [issue #174](https://github.com/conz20/Brightdesk-suite/issues/174), particularly the native Electron-header download/extraction path and platform installer checks.
