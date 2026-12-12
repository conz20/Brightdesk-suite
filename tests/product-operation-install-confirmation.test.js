'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { getProductOperationInstallConfirmation } = require('../src/product-operation-install-confirmation');

function completedJob(version = '0.2.0') {
  return {
    state: 'completed',
    result: { verified: true, version, format: 'nsis', stage: 'installer-ready' }
  };
}

test('confirms only an installed version that exactly matches the verified package', () => {
  assert.equal(
    getProductOperationInstallConfirmation(completedJob(), { installed: true, version: '0.2.0', source: 'windows-uninstall-registry' }),
    'confirmed'
  );
});

test('does not confirm an older or newer installed version as this package', () => {
  assert.equal(
    getProductOperationInstallConfirmation(completedJob(), { installed: true, version: '0.1.0', source: 'windows-uninstall-registry' }),
    'different-version'
  );
  assert.equal(
    getProductOperationInstallConfirmation(completedJob(), { installed: true, version: '0.3.0', source: 'windows-uninstall-registry' }),
    'different-version'
  );
});

test('keeps confirmed installation with an unreadable OS version unconfirmed', () => {
  assert.equal(
    getProductOperationInstallConfirmation(completedJob(), { installed: true, version: null, source: 'windows-uninstall-registry' }),
    'installed-version-unknown'
  );
});

test('does not claim installation when the OS explicitly reports that it is absent', () => {
  assert.equal(
    getProductOperationInstallConfirmation(completedJob(), { installed: false, version: null, source: 'windows-uninstall-registry' }),
    'not-installed'
  );
});

test('does not turn missing or unknown OS records into a positive installation claim', () => {
  assert.equal(getProductOperationInstallConfirmation(completedJob(), null), 'unknown');
  assert.equal(getProductOperationInstallConfirmation(completedJob(), { installed: null }), 'unknown');
});

test('rejects malformed, prerelease and missing package versions', () => {
  assert.equal(
    getProductOperationInstallConfirmation(completedJob('0.2.0-beta.1'), { installed: true, version: '0.2.0', source: 'windows-uninstall-registry' }),
    'package-version-unknown'
  );
  assert.equal(
    getProductOperationInstallConfirmation(completedJob(null), { installed: true, version: '0.2.0', source: 'windows-uninstall-registry' }),
    'package-version-unknown'
  );
});

test('does not compare versions for failed, queued or unverified operations', () => {
  const queued = { state: 'queued', result: { verified: true, version: '0.2.0', source: 'windows-uninstall-registry' } };
  const failed = { state: 'failed', result: { verified: true, version: '0.2.0', source: 'windows-uninstall-registry' } };
  const tampered = { state: 'completed', result: { verified: false, version: '0.2.0', source: 'windows-uninstall-registry' } };
  const installation = { installed: true, version: '0.2.0', source: 'windows-uninstall-registry' };
  assert.equal(getProductOperationInstallConfirmation(queued, installation), 'not-applicable');
  assert.equal(getProductOperationInstallConfirmation(failed, installation), 'not-applicable');
  assert.equal(getProductOperationInstallConfirmation(tampered, installation), 'not-applicable');
});

test('requires the matching native installation type for every supported installer', () => {
  const matchingSources = [
    ['nsis', 'windows-uninstall-registry'],
    ['pkg', 'macos-app-bundle'],
    ['deb', 'dpkg-deb-package'],
    ['appimage', 'linux-appimage-desktop-entry']
  ];

  for (const [format, source] of matchingSources) {
    const job = completedJob();
    job.result.format = format;
    assert.equal(
      getProductOperationInstallConfirmation(job, {
        installed: true,
        version: '0.2.0',
        source
      }),
      'confirmed',
      format + ' should be confirmed only by its matching native installation record'
    );
  }
});

test('does not treat a different installer type as confirmation of the prepared package', () => {
  const mismatchedSources = [
    ['nsis', 'macos-app-bundle'],
    ['pkg', 'windows-uninstall-registry'],
    ['deb', 'linux-appimage-desktop-entry'],
    ['appimage', 'dpkg-deb-package']
  ];

  for (const [format, source] of mismatchedSources) {
    const job = completedJob();
    job.result.format = format;
    assert.equal(
      getProductOperationInstallConfirmation(job, {
        installed: true,
        version: '0.2.0',
        source
      }),
      'different-installation-type',
      format + ' must not match a different native package type'
    );
  }
});
