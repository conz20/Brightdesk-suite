# Dependency maintenance notes

## glob 7.2.3 absolute-ignore backport — 14 December 2026

The Suite's locked dependency graph includes `glob@7.2.3` in the Electron packaging/archive toolchain. GitHub Advisory Database advisory [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g), CVE-2026-144291, affects glob versions through 14.0.5. An absolute ignore pattern can stop matching when the filesystem root or working directory contains braces or brackets; this can cause files intended to be excluded to be returned.

### Brightdesk mitigation

No safe patched release exists in the 7.x line, and replacing the legacy CommonJS package with glob 14 would change the callable `glob(pattern, options)` / `.sync` API used by older tooling. Brightdesk therefore keeps the locked `glob@7.2.3` version and applies a narrow behavioural backport in `scripts/apply-glob-7-security-patch.js`.

The root `postinstall` lifecycle hook applies the backport immediately after a clean dependency install. The script:

- Requires exactly `glob@7.2.3`; it fails closed if another version is resolved.
- Checks the expected upstream `common.js` source shape and refuses partial or unexpected modifications.
- Adds literal absolute-path matchers that escape glob metacharacters in filesystem path names.
- Checks absolute candidates in both file-ignore and directory-pruning paths, including absolute `/**` directory ignores.
- Preserves the original dependency version, lockfile graph and CommonJS entry points.

The patch is applied only to the installed dependency under `node_modules`; it does not modify the published package or alter the committed npm lockfile.

### Regression coverage and verification

`tests/glob-absolute-ignore.test.js` exercises the real installed package and checks:

- An absolute file ignore under a brace-containing root excludes the target.
- A relative ignore still works under a brace-containing working directory.
- An absolute directory-wide ignore under a bracket-containing root excludes descendants while retaining an unrelated file.

The original unpatched implementation was reproduced as failing in both macOS and Linux GitHub Actions runs. After applying the backport, the brace case, relative control and bracket/subtree case all passed in the real locked dependency. The quality run on the first implementation commit reported 340 passed tests and zero failures; Linux Suite CI with the native engine required also passed. The latest strengthened test commit is undergoing a fresh full workflow run.

### npm audit status — intentionally not concealed

Because the lockfile continues to resolve the upstream package as `glob@7.2.3`, `npm audit` continues to report the upstream advisory even though the installed copy is behaviourally patched by the postinstall hook. This is a mitigation, not removal of the advisory from npm's database. Do not claim npm audit is clear or close the tracking issue until the dependency is replaced by a patched compatible upstream release or an independently validated migration.

Do not use `npm audit fix --force`: the current npm suggestion would downgrade the approved `electron-builder@26.18.1` to 25.1.8. Keep the audit gate intact and retain the moderate finding transparently until the dependency replacement is safe.

Related tracking: [glob remediation issue #202](https://github.com/conz20/Brightdesk-suite/issues/202), [tar/native packaging compatibility issue #174](https://github.com/conz20/Brightdesk-suite/issues/174).
