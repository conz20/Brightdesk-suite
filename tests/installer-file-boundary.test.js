'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const rootManifest = require('../package.json');
const approvedProducts = [
  'pages',
  'sheets',
  'slides',
  'notes',
  'database',
  'forms',
  'lists',
  'planner',
  'todo',
  'loop'
];

// Keep the packaged application small and intentional. These are runtime files,
// the generated root native engine, and the legal documents required by installers.
// Tests, docs, embedded product snapshots, reports, source archives and build output
// must not be added through broad packaging globs.
const expectedFiles = [
  'src/**/*',
  'native/brightdesk_engine.node',
  'package.json',
  'LICENSE',
  'THIRD_PARTY_NOTICES.md',
  'TERMS_AND_CONDITIONS.txt'
];

test('Suite installer includes only its approved runtime and legal files', () => {
  assert.deepEqual(rootManifest.build.files, expectedFiles);
  assert.deepEqual(rootManifest.build.asarUnpack, ['native/brightdesk_engine.node']);
});

test('all ten standalone app installers use the same narrow file allow-list', () => {
  const configPath = require.resolve('../electron-builder.app.config.js');
  const previousAppId = process.env.BRIGHTDESK_APP_ID;

  try {
    for (const appId of approvedProducts) {
      process.env.BRIGHTDESK_APP_ID = appId;
      delete require.cache[configPath];
      const config = require(configPath);

      assert.deepEqual(
        config.files,
        expectedFiles,
        appId + ' installer must use the approved runtime and legal files only'
      );
      assert.deepEqual(
        config.asarUnpack,
        ['native/brightdesk_engine.node'],
        appId + ' installer must unpack only the native engine'
      );
      assert.equal(
        path.basename(config.directories.output),
        appId,
        appId + ' installer output must remain scoped to its product'
      );
    }
  } finally {
    delete require.cache[configPath];
    if (previousAppId === undefined) delete process.env.BRIGHTDESK_APP_ID;
    else process.env.BRIGHTDESK_APP_ID = previousAppId;
  }
});
