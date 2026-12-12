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
    getProductOperationInstallConfirmation(completedJob(), { installed: true, version: '0.2.0' }),
    'confirmed'
  );
});

test('does not confirm an older or newer installed version as this package', () => {
  assert.equal(
    getProductOperationInstallConfirmation(completedJob(), { installed: true, version: '0.1.0' }),
    'different-version'
  );
  assert.equal(
    getProductOperationInstallConfirmation(completedJob(), { installed: true, version: '0.3.0' }),
    'different-version'
  );
});

test('keeps confirmed installation with an unreadable OS version unconfirmed', () => {
  assert.equal(
    getProductOperationInstallConfirmation(completedJob(), { installed: true, version: null }),
    'installed-version-unknown'
  );
});

test('does not claim installation when the OS explicitly reports that it is absent', () => {
  assert.equal(
    getProductOperationInstallConfirmation(completedJob(), { installed: false, version: null }),
    'not-installed'
  );
});

test('does not turn missing or unknown OS records into a positive installation claim', () => {
  assert.equal(getProductOperationInstallConfirmation(completedJob(), null), 'unknown');
  assert.equal(getProductOperationInstallConfirmation(completedJob(), { installed: null }), 'unknown');
});

test('rejects malformed, prerelease and missing package versions', () => {
  assert.equal(
    getProductOperationInstallConfirmation(completedJob('0.2.0-beta.1'), { installed: true, version: '0.2.0' }),
    'package-version-unknown'
  );
  assert.equal(
    getProductOperationInstallConfirmation(completedJob(null), { installed: true, version: '0.2.0' }),
    'package-version-unknown'
  );
});

test('does not compare versions for failed, queued or unverified operations', () => {
  const queued = { state: 'queued', result: { verified: true, version: '0.2.0' } };
  const failed = { state: 'failed', result: { verified: true, version: '0.2.0' } };
  const tampered = { state: 'completed', result: { verified: false, version: '0.2.0' } };
  const installation = { installed: true, version: '0.2.0' };
  assert.equal(getProductOperationInstallConfirmation(queued, installation), 'not-applicable');
  assert.equal(getProductOperationInstallConfirmation(failed, installation), 'not-applicable');
  assert.equal(getProductOperationInstallConfirmation(tampered, installation), 'not-applicable');
});

test('confirms an AppImage only when the OS record identifies the signed portable AppImage', () => {
  const job = completedJob();
  job.result.format = 'appimage';
  assert.equal(
    getProductOperationInstallConfirmation(job, {
      installed: true,
      version: '0.2.0',
      source: 'linux-appimage-desktop-entry'
    }),
    'confirmed'
  );
});

test('does not treat a DEB installation as registration of a separate AppImage', () => {
  const job = completedJob();
  job.result.format = 'appimage';
  assert.equal(
    getProductOperationInstallConfirmation(job, {
      installed: true,
      version: '0.2.0',
      source: 'dpkg-deb-package'
    }),
    'different-installation-type'
  );
});
