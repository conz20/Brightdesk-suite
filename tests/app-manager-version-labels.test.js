'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { getAppManagerVersionLabels } = require('../src/app-manager-filter');

test('shows the package version as included with the Suite, not as an independently installed module', () => {
  assert.deepEqual(getAppManagerVersionLabels({ suiteVersion: '0.1.0' }), {
    suite: 'Included with Suite · v0.1.0',
    installed: null,
    update: null
  });
});

test('shows the confirmed installed version and signed update version separately', () => {
  assert.deepEqual(getAppManagerVersionLabels({
    suiteVersion: '0.1.0',
    installation: { installed: true, version: '0.1.0' },
    updateAvailable: true,
    latestVersion: '0.2.0'
  }), {
    suite: 'Included with Suite · v0.1.0',
    installed: 'Installed on this device · v0.1.0',
    update: 'Update available · v0.2.0'
  });
});

test('does not invent an installed version when the operating system has no version record', () => {
  assert.deepEqual(getAppManagerVersionLabels({
    suiteVersion: '0.1.0',
    installation: { installed: true, version: null },
    updateAvailable: true,
    latestVersion: '0.2.0'
  }), {
    suite: 'Included with Suite · v0.1.0',
    installed: 'Installed on this device · version unknown',
    update: null
  });
});

test('does not show an update label unless the update has been confirmed', () => {
  const result = getAppManagerVersionLabels({
    suiteVersion: '0.1.0',
    installation: { installed: false, version: null },
    updateAvailable: false,
    latestVersion: '0.2.0'
  });
  assert.equal(result.update, null);
  assert.equal(result.installed, null);
});

test('rejects malformed and prerelease version strings in customer-facing labels', () => {
  assert.deepEqual(getAppManagerVersionLabels({
    suiteVersion: '0.2.0-beta.1',
    installation: { installed: true, version: '../latest' },
    updateAvailable: true,
    latestVersion: 'v0.3.0'
  }), {
    suite: 'Included with Suite',
    installed: 'Installed on this device · version unknown',
    update: null
  });
});
