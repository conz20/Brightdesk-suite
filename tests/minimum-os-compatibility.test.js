'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  checkMinimumOsCompatibility,
  assertMinimumOsCompatibility,
  parseVersionParts
} = require('../src/minimum-os-compatibility');

test('accepts a Windows version at or above the signed minimum', () => {
  assert.equal(checkMinimumOsCompatibility({
    platform: 'win32',
    currentVersion: '10.0.22631',
    minimumOsVersion: '10.0.19045'
  }).compatible, true);
});

test('rejects a Windows version below the signed minimum', () => {
  const result = checkMinimumOsCompatibility({
    platform: 'win32',
    currentVersion: '10.0.18363',
    minimumOsVersion: '10.0.19045'
  });
  assert.equal(result.compatible, false);
  assert.equal(result.reason, 'below-minimum-version');
  assert.throws(() => assertMinimumOsCompatibility({
    platform: 'win32',
    currentVersion: '10.0.18363',
    minimumOsVersion: '10.0.19045'
  }), /requires Windows version 10\.0\.19045 or later/i);
});

test('accepts macOS actual system version using numeric component comparison', () => {
  assert.equal(checkMinimumOsCompatibility({
    platform: 'darwin',
    currentVersion: '14.4.1',
    minimumOsVersion: '13.0'
  }).compatible, true);
});

test('compares Linux kernel version prefixes while ignoring distribution suffixes', () => {
  assert.equal(checkMinimumOsCompatibility({
    platform: 'linux',
    currentVersion: '6.8.0-52-generic',
    minimumOsVersion: '6.1.0'
  }).compatible, true);
});

test('fails closed when a signed minimum or actual OS version is missing or malformed', () => {
  for (const minimumOsVersion of [undefined, '', 'Windows 10', '10..0', '01.0', '10.0\n']) {
    assert.equal(checkMinimumOsCompatibility({
      platform: 'win32',
      currentVersion: '10.0.22631',
      minimumOsVersion
    }).compatible, false);
  }
  assert.equal(checkMinimumOsCompatibility({
    platform: 'win32',
    currentVersion: '',
    minimumOsVersion: '10.0.19045'
  }).reason, 'version-unavailable-or-invalid');
  assert.throws(() => assertMinimumOsCompatibility({
    platform: 'win32',
    currentVersion: '',
    minimumOsVersion: '10.0.19045'
  }), /cannot verify this device/i);
});

test('rejects unsupported platforms instead of assuming compatibility', () => {
  const result = checkMinimumOsCompatibility({
    platform: 'freebsd',
    currentVersion: '14.0',
    minimumOsVersion: '13.0'
  });
  assert.equal(result.compatible, false);
  assert.equal(result.reason, 'unsupported-platform');
});

test('accepts only one to four numeric dotted version components', () => {
  assert.deepEqual(parseVersionParts('10.0.19045.4046'), [10, 0, 19045, 4046]);
  for (const value of ['10', '10.0', '10.0.19045', '10.0.19045.4046']) {
    assert.ok(parseVersionParts(value));
  }
  for (const value of ['  ', 'latest', '01.0', '10..1', '10.0.0.0.1']) {
    assert.equal(parseVersionParts(value), null);
  }
});

test('accepts a hyphenated Linux kernel suffix but rejects arbitrary trailing version text', () => {
  assert.deepEqual(parseVersionParts('6.8.0-52-generic', { allowSuffix: true }), [6, 8, 0]);
  for (const value of ['6.8.0garbage', '6.8.0+ubuntu', '6.8.0 (custom)', '6.8.0-']) {
    assert.equal(parseVersionParts(value, { allowSuffix: true }), null);
  }
});

test('does not accept Linux kernel suffixes for Windows or macOS host versions', () => {
  for (const platform of ['win32', 'darwin']) {
    const result = checkMinimumOsCompatibility({
      platform,
      currentVersion: '10.0.22631-garbage',
      minimumOsVersion: platform === 'win32' ? '10.0.19045' : '13.0'
    });
    assert.equal(result.compatible, false);
    assert.equal(result.comparable, false);
    assert.equal(result.reason, 'version-unavailable-or-invalid');
  }
});

test('rejects whitespace around the actual operating-system version', () => {
  for (const currentVersion of [' 10.0.22631', '10.0.22631 ']) {
    const result = checkMinimumOsCompatibility({
      platform: 'win32',
      currentVersion,
      minimumOsVersion: '10.0.19045'
    });
    assert.equal(result.compatible, false);
    assert.equal(result.comparable, false);
    assert.equal(result.reason, 'version-unavailable-or-invalid');
  }
});
