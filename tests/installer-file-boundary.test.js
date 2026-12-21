'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const rootManifest = require('../package.json');
const { PRODUCT_SOURCE_FOLDERS, PRODUCT_RENDERER_EXTRA_FOLDERS } = require('../src/product-source');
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

// These two files power the GitHub-only screenshot evidence workflow. Keep them
// in source control and tests, but do not ship them in customer installers.
const excludedDevelopmentFiles = [
  '!src/screenshot-capture.js',
  '!src/screenshot-evidence.js'
];

// The installed app needs runtime source, the generated native engine, and its
// required legal documents. Keep all development material out of the package.
const expectedFiles = [
  'src/**/*',
  ...excludedDevelopmentFiles,
  'native/brightdesk_engine.node',
  'package.json',
  'LICENSE',
  'THIRD_PARTY_NOTICES.md',
  'TERMS_AND_CONDITIONS.txt'
];

test('screenshot capture tooling remains in the repository but outside the installer', () => {
  for (const name of ['screenshot-capture.js', 'screenshot-evidence.js']) {
    assert.equal(fs.existsSync(path.join(root, 'src', name)), true, name + ' must remain in source control');
  }
  const source = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
  assert.match(
    source,
    /const runScreenshotCaptureTest = process\.env\.BRIGHTDESK_SCREENSHOT_CAPTURE_TEST === '1'\s*\?\s*require\('\.\/screenshot-capture'\)\.runScreenshotCaptureTest\s*:\s*null;/
  );
});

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

      const productFolder = PRODUCT_SOURCE_FOLDERS[appId];
      const expectedAppFiles = [
        'src/**/*',
        ...excludedDevelopmentFiles,
        `${productFolder}/src/**/*`,
        ...(PRODUCT_RENDERER_EXTRA_FOLDERS[appId] || []).map(extra => `${productFolder}/${extra}/**/*`),
        'native/brightdesk_engine.node',
        'package.json',
        'LICENSE',
        'THIRD_PARTY_NOTICES.md',
        'TERMS_AND_CONDITIONS.txt'
      ];
      assert.deepEqual(
        config.files,
        expectedAppFiles,
        appId + ' installer must use the approved runtime and its own product renderer only'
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

test('the Suite names a maintainer, which the Linux .deb package requires', () => {
  const { author } = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'package.json'), 'utf8'));
  assert.deepEqual(author, { name: 'Brightdesk', email: 'noreply@github.com' });
});
