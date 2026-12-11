'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateSignedReleasePolicy } = require('../src/release-catalogue-policy');

function verified(version) {
  return { valid: true, manifest: { releaseVersion: version } };
}

test('refuses an unverified manifest', () => {
  const result = evaluateSignedReleasePolicy({
    verification: { valid: false, manifest: { releaseVersion: '0.2.0' } }
  });
  assert.equal(result.accepted, false);
  assert.equal(result.reason, 'signature-not-verified');
});

test('accepts the current installed version without claiming an update', () => {
  const result = evaluateSignedReleasePolicy({
    verification: verified('0.1.0'),
    installedVersion: '0.1.0',
    highestAcceptedVersion: '0.1.0'
  });
  assert.equal(result.accepted, true);
  assert.equal(result.updateAvailable, false);
  assert.equal(result.alreadyInstalled, true);
  assert.equal(result.nextHighestAcceptedVersion, '0.1.0');
});

test('recognises a newer signed release and advances the high-water mark', () => {
  const result = evaluateSignedReleasePolicy({
    verification: verified('0.10.0'),
    installedVersion: '0.9.0',
    highestAcceptedVersion: '0.9.0'
  });
  assert.equal(result.accepted, true);
  assert.equal(result.updateAvailable, true);
  assert.equal(result.nextHighestAcceptedVersion, '0.10.0');
});

test('rejects a signed catalogue older than the installed application', () => {
  const result = evaluateSignedReleasePolicy({
    verification: verified('0.8.0'),
    installedVersion: '0.9.0',
    highestAcceptedVersion: '0.9.0'
  });
  assert.equal(result.accepted, false);
  assert.equal(result.reason, 'downgrade-blocked');
});

test('rejects replay of an older signed release even when installed version is not known', () => {
  const result = evaluateSignedReleasePolicy({
    verification: verified('0.8.0'),
    highestAcceptedVersion: '0.9.0'
  });
  assert.equal(result.accepted, false);
  assert.equal(result.reason, 'replayed-release-blocked');
});

test('rejects malformed or prerelease versions in the stable customer channel', () => {
  for (const version of ['latest', 'v0.2.0', '0.2.0-rc.1']) {
    const result = evaluateSignedReleasePolicy({ verification: verified(version) });
    assert.equal(result.accepted, false, version);
    assert.equal(result.reason, 'unsupported-release-version');
  }
});

test('rejects malformed persisted version state rather than guessing', () => {
  const result = evaluateSignedReleasePolicy({
    verification: verified('0.2.0'),
    highestAcceptedVersion: 'latest'
  });
  assert.equal(result.accepted, false);
  assert.equal(result.reason, 'invalid-highest-accepted-version');
});
