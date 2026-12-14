'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { verifyMacOSSystemFontHelpers } = require('../scripts/verify-macos-system-font-helper');

function createAppBundle(t, helperContents = 'universal test binary') {
  const releaseRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-macos-package-'));
  t.after(() => fs.rmSync(releaseRoot, { recursive: true, force: true }));
  const appPath = path.join(releaseRoot, 'mac-universal', 'Brightdesk Office Suite.app');
  const helperPath = path.join(
    appPath,
    'Contents',
    'Resources',
    'native',
    'system-font-discovery',
    'brightdesk-font-discovery'
  );
  fs.mkdirSync(path.dirname(helperPath), { recursive: true });
  fs.writeFileSync(helperPath, helperContents);
  fs.chmodSync(helperPath, 0o755);
  return { releaseRoot, appPath, helperPath };
}

test('accepts a packaged executable inside the universal app resources with both CPU architectures', t => {
  const { releaseRoot, appPath, helperPath } = createAppBundle(t);
  const result = verifyMacOSSystemFontHelpers({
    releaseRoot,
    inspectArchitectures: file => {
      assert.equal(file, helperPath);
      return ['arm64', 'x86_64'];
    }
  });

  assert.deepEqual(result.appBundles, [appPath]);
  assert.deepEqual(result.verifiedHelpers, [{
    appBundle: appPath,
    helperPath,
    architectures: ['arm64', 'x86_64']
  }]);
});

test('rejects an app bundle when the native helper is missing from Resources', t => {
  const { releaseRoot, helperPath } = createAppBundle(t);
  fs.rmSync(helperPath);
  assert.throws(() => verifyMacOSSystemFontHelpers({
    releaseRoot,
    inspectArchitectures: () => ['arm64', 'x86_64']
  }), /native system-font helper is missing/i);
});

test('rejects a packaged helper without both universal architecture slices', t => {
  const { releaseRoot } = createAppBundle(t);
  assert.throws(() => verifyMacOSSystemFontHelpers({
    releaseRoot,
    inspectArchitectures: () => ['arm64']
  }), /must contain both arm64 and x86_64/i);
});

test('rejects a native helper that is not executable', t => {
  const { releaseRoot, helperPath } = createAppBundle(t);
  fs.chmodSync(helperPath, 0o644);
  assert.throws(() => verifyMacOSSystemFontHelpers({
    releaseRoot,
    inspectArchitectures: () => ['arm64', 'x86_64']
  }), /must be executable/i);
});

test('rejects an installer build with no macOS app bundle', t => {
  const releaseRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-no-app-'));
  t.after(() => fs.rmSync(releaseRoot, { recursive: true, force: true }));
  assert.throws(() => verifyMacOSSystemFontHelpers({
    releaseRoot,
    inspectArchitectures: () => ['arm64', 'x86_64']
  }), /no packaged macOS app bundle/i);
});
